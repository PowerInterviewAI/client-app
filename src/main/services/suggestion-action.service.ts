import { BrowserWindow, desktopCapturer, screen } from 'electron';
import sharp from 'sharp';

import { LLMApi } from '../api/llm.js';
import {
  ACTION_SUGGESTION_MAX_CAPTURES,
  ACTION_SUGGESTION_TTFB_MS,
  ACTION_TIMEOUT_MS,
  BACKEND_BASE_URL,
  CAPTURE_MAX_EDGE_PX,
  CAPTURE_UPLOAD_TIMEOUT_MS,
  SUGGESTION_CONNECT_MS,
  SUGGESTION_STALL_MS,
  TRANSCRIPT_UPLOAD_LIMIT,
} from '../consts.js';
import { configStore } from '../store/config.store.js';
import { ActionSuggestion, RunningState, SuggestionState, Transcript } from '../types/app-state.js';
import { Language } from '../types/language.js';
import { GenerateActionSuggestionRequest, SuggestionMode } from '../types/llm.js';
import { isMockInterviewSessionActive } from '../types/mock-interview.js';
import { appendActionHistory, selectActionImages } from '../utils/action-images.js';
import { DateTimeUtil } from '../utils/datetime.js';
import { classifyInterviewerTurn, TurnVerdict } from '../utils/interviewer-turn.js';
import { profileForRequest } from '../utils/profile-for-request.js';
import { isFiller } from '../utils/question-span.js';
import {
  getStallMessage,
  getSuggestionErrorMessage,
  isTransientError,
  type SuggestionStallStage,
} from '../utils/suggestion-error.js';
import { uiStrings } from '../utils/ui-strings.js';
import { appStateService } from './app-state.service.js';
import { pushNotificationService } from './push-notification.service.js';
import { type AskedQuestion, type SaidSince, transcriptService } from './transcript.service.js';
import { withContentProtection } from './window-control.service.js';

/** A request abandoned at one of its deadlines. */
class StallError extends Error {
  constructor(readonly stage: SuggestionStallStage) {
    super(`stalled at the ${stage} deadline`);
  }
}

/** The stream ended without a word in it. */
class EmptyAnswerError extends Error {}

/** One screenshot waiting for the next trigger. `name` is null until its upload finishes. */
interface Capture {
  name: string | null;
  startedAt: number;
  /** A trigger has waited for it as long as one does. */
  waitedFor?: boolean;
  /** The question when the candidate first pressed for it and was told that it is still going up. */
  overdueAt?: AskedQuestion;
  /** Where the words began that a press was refused for, since they might be only a remark. */
  inDoubtAt?: number;
  upload?: Promise<void>;
}

/**
 * Whether the interviewer has moved on from the question asked about. Their turn grows with everything
 * they add to it, and "Okay." or "You can use any language." is still about the same screenshot.
 */
function asksSomethingElse(since: SaidSince): boolean {
  const verdict = classifyInterviewerTurn(since.text);
  // The rest of a sentence asked about half-way is not looked at, however long: the key was pressed
  // for that question with the screenshot in hand, and sending it again loses nothing.
  return since.newTurn ? verdict !== TurnVerdict.Skip : verdict === TurnVerdict.Answer;
}

/** Whether nothing but an "okay" has been said since, or the last word or two of the question. */
function isSameQuestion(since: SaidSince): boolean {
  return !since.grew && (since.text === '' || isFiller(since.text));
}

interface RunningTask {
  controller: AbortController;
  question: AskedQuestion;
  /** Clear was pressed while it ran, so its captures are not to be sent again. */
  cleared?: boolean;
}

export class ActionSuggestionService {
  private llmApi: LLMApi = new LLMApi();
  private captures: Capture[] = [];
  // Captures already sent with earlier triggers this session, oldest first; they ride along with
  // the next trigger's own (utils/action-images.ts). Emptied with the session and by Clear.
  private sentImageNames: string[] = [];
  private suggestions: Map<number, ActionSuggestion> = new Map();
  private running: RunningTask | null = null;

  // The screen is grabbed one at a time. Uploads are not: the next page can be captured while the
  // last one is still going up.
  private grabbing = false;
  // The trigger waiting for screenshots to go up, so a second press has nothing to add. Dropped with
  // the screenshots it waits for.
  private waitingTrigger: symbol | null = null;

  // The newest trigger, for as long as it has produced no text. A trigger that fails or is replaced
  // before that has answered nothing, so the next one takes its captures over and its card away.
  // Or one whose answer was cut short by an error, with the question it was asked under: asking
  // again under the same one is about the same captures, but the text that did arrive stays.
  private unanswered: {
    timestamp: number;
    imageNames: string[];
    cutShort?: { question: AskedQuestion };
  } | null = null;

  // Bumped by clear(), so an aborted task's last write cannot land in the state that replaced it.
  private epoch = 0;

  hasCaptures(): boolean {
    return this.captures.length > 0;
  }

  /** Those still going up that a trigger waits for, which it does for only so long. */
  private awaitedCaptures(): Capture[] {
    return this.captures.filter(
      (c) => c.name === null && !c.waitedFor && Date.now() - c.startedAt < ACTION_TIMEOUT_MS
    );
  }

  private hasReadyCaptures(): boolean {
    return this.captures.some((c) => c.name !== null);
  }

  /**
   * Refuse action suggestions during a mock interview, with its own message.
   *
   * This block is already true today as a side effect of mock mode never setting
   * `RunningState.Running` - the three callers below all gate on that first. That is emergent,
   * not designed: the day mock interview reuses `RunningState` for its own surface-hiding
   * purposes (a genuinely tempting refactor), the four global hotkeys that reach these methods
   * go live during practice with nothing failing anywhere. This explicit check is what survives
   * that change; it is a belt to the `RunningState` brace, not a replacement for it.
   */
  private refuseDuringMockInterview(message: string): boolean {
    if (!isMockInterviewSessionActive(appStateService.getState().mockInterview)) return false;
    pushNotificationService.pushNotification({ type: 'warning', message });
    return true;
  }

  /**
   * The answers, then the captures waiting for the next trigger as one entry of their own. That
   * entry is always last and always included: captures can arrive while an answer is streaming.
   */
  getSuggestions(): ActionSuggestion[] {
    const answers = Array.from(this.suggestions.values());
    if (this.captures.length === 0) return answers;
    const uploading = this.captures.some((c) => c.name === null);
    return [
      ...answers,
      {
        timestamp: DateTimeUtil.now(),
        last_question: '',
        answer: '',
        image_urls: this.captures.map((c) => (c.name ? this.getBackendImageUrl(c.name) : null)),
        state: uploading ? SuggestionState.Uploading : SuggestionState.Idle,
        error: '',
      },
    ];
  }

  private publish(): void {
    appStateService.updateState({ actionSuggestions: this.getSuggestions() });
  }

  private warn(message: string): void {
    pushNotificationService.pushNotification({ type: 'warning', message });
  }

  async clearImages(): Promise<void> {
    if (this.refuseDuringMockInterview(uiStrings().actionDuringMock)) {
      return;
    }
    if (appStateService.getState().runningState !== RunningState.Running) {
      pushNotificationService.pushNotification({
        type: 'warning',
        message: uiStrings().cannotClearImages,
      });
      return;
    }

    // Clear starts again: the pending captures and the earlier ones that would ride along. An
    // upload still going finds its capture gone and drops what it gets back.
    this.dropCaptures();
    this.sentImageNames = [];
    if (this.running) this.running.cleared = true;
    if (this.unanswered) {
      this.unanswered.imageNames = [];
      // A failure with nothing to read goes too: the key it names would have nothing to ask about.
      if (!this.running && !this.unanswered.cutShort) {
        this.suggestions.delete(this.unanswered.timestamp);
        this.unanswered = null;
      }
    }
    this.publish();
  }

  /** Resolves once the screenshot is uploaded, or has failed. */
  async captureScreenshot(): Promise<void> {
    this.beginCapture();
    await this.uploadsDone();
  }

  private async uploadsDone(): Promise<void> {
    await Promise.allSettled(this.captures.map((c) => c.upload));
  }

  /** Capture the screen and ask about it. With captures already waiting, ask about those. */
  async captureAndTrigger(): Promise<void> {
    // One long overdue is no reason not to take another.
    const usable = this.hasReadyCaptures() || this.awaitedCaptures().length > 0;
    if (!usable && !this.beginCapture()) return;
    await this.startGenerateSuggestion();
  }

  /** Whether a capture started. When it did not, the user has been told why. */
  private beginCapture(): boolean {
    if (this.refuseDuringMockInterview(uiStrings().actionDuringMock)) return false;
    if (appStateService.getState().runningState !== RunningState.Running) {
      this.warn(uiStrings().cannotCaptureScreenshot);
      return false;
    }
    if (this.grabbing) {
      this.warn(uiStrings().actionBlocked(uiStrings().actionNames.screenshotCapture));
      return false;
    }
    if (this.captures.length >= ACTION_SUGGESTION_MAX_CAPTURES) {
      // One long overdue makes room, or six of them would leave both keys refused until they end.
      const awaited = this.awaitedCaptures();
      const overdue = this.captures.find((c) => c.name === null && !awaited.includes(c));
      if (overdue && !this.hasReadyCaptures()) {
        this.captures = this.captures.filter((c) => c !== overdue);
        this.warn(uiStrings().captureFailed);
      }
    }
    if (this.captures.length >= ACTION_SUGGESTION_MAX_CAPTURES) {
      this.warn(uiStrings().maxCaptures(ACTION_SUGGESTION_MAX_CAPTURES));
      return false;
    }

    // Takes its place now, so captures stay in the order they were pressed whichever uploads first.
    const capture: Capture = { name: null, startedAt: Date.now() };
    this.captures.push(capture);
    this.publish();

    capture.upload = this.captureAndUpload(capture);
    return true;
  }

  private async captureAndUpload(capture: Capture): Promise<void> {
    try {
      this.grabbing = true;
      let imageBytes: Uint8Array;
      try {
        imageBytes = await this.captureScreenshotAsGrayscale();
      } finally {
        this.grabbing = false;
      }

      const formData = new FormData();
      const blob = new Blob([new Uint8Array(imageBytes)], { type: 'image/png' });
      formData.append('image_file', blob, 'screenshot.png');

      const response = await this.llmApi.uploadImage(formData, CAPTURE_UPLOAD_TIMEOUT_MS);
      if (response.error || !response.data) {
        throw new Error(`Upload failed: ${response.error?.message || 'No filename returned'}`);
      }
      if (!this.captures.includes(capture)) return;
      capture.name = response.data;
      this.publish();
    } catch (error) {
      console.error('[ActionSuggestionService] Failed to capture/upload image:', error);
      if (!this.captures.includes(capture)) return;
      this.captures = this.captures.filter((c) => c !== capture);
      this.publish();
      pushNotificationService.pushNotification({
        type: 'error',
        message: uiStrings().captureFailed,
      });
    }
  }

  async startGenerateSuggestion(): Promise<void> {
    if (this.refuseDuringMockInterview(uiStrings().actionDuringMock)) {
      return;
    }
    if (appStateService.getState().runningState !== RunningState.Running) {
      this.warn(uiStrings().cannotGenerateSuggestion);
      return;
    }
    if (this.waitingTrigger) return;

    // Capture then trigger is the ordinary sequence, and the second press usually lands before the
    // screenshot has gone up. One that has had its time already is not waited for again.
    const asked = transcriptService.currentQuestion();
    const awaited = this.awaitedCaptures();
    if (awaited.length > 0) {
      const waitMs = ACTION_TIMEOUT_MS - (Date.now() - awaited[awaited.length - 1].startedAt);
      const trigger = Symbol('trigger');
      this.waitingTrigger = trigger;
      // Not for as long as an upload may take: one that hangs would keep the key dead, and hold back
      // the screenshots that did go up.
      let cap: NodeJS.Timeout | undefined;
      await Promise.race([
        Promise.allSettled(awaited.map((c) => c.upload)),
        new Promise<void>((resolve) => (cap = setTimeout(resolve, waitMs))),
      ]);
      clearTimeout(cap);
      for (const c of awaited) c.waitedFor = true;
      // Cleared or stopped meanwhile, and possibly asked again since.
      if (this.waitingTrigger !== trigger) return;
      this.waitingTrigger = null;
      // The screenshot this was about failed, which has been reported. Answering without it would be
      // answering something else.
      if (!this.hasReadyCaptures() && !awaited.some((c) => this.captures.includes(c))) return;
      if (appStateService.getState().runningState !== RunningState.Running) return;
    }

    // The same for one still going up, until the interviewer asks something after that was said.
    const newest = this.captures.at(-1);
    const since = newest?.overdueAt && transcriptService.saidSince(newest.overdueAt);
    // The first thing the interviewer asks at all needs no more than to be finished.
    const isFirst =
      newest?.overdueAt?.start === null && asked.start !== null && asked.arriving === null;
    // Going ahead gives the screenshot up, so not for a remark, where one can be told from a question.
    // Pressing again for the same words says that they are not one.
    const verdict =
      configStore.getConfig().language === Language.English
        ? classifyInterviewerTurn(asked.text)
        : TurnVerdict.Answer;
    const inDoubt = verdict === TurnVerdict.Uncertain && asked.start !== null;
    const isRemark =
      verdict !== TurnVerdict.Answer && !(inDoubt && newest?.inDoubtAt === asked.start);
    const hasMore = since !== undefined && (since.grew || isFirst || asksSomethingElse(since));
    const movedOn = hasMore && !isRemark;
    if (newest && !this.hasReadyCaptures() && !movedOn) {
      if (hasMore && inDoubt) newest.inDoubtAt = asked.start ?? undefined;
      // Once: moved on with every press, it would come to include the question being asked.
      newest.overdueAt ??= asked;
      this.warn(uiStrings().actionBlocked(uiStrings().actionNames.screenshotCapture));
      return;
    }

    const { transcripts } = appStateService.getState();
    const question = transcriptService.currentQuestion();
    const hasCaptures = this.hasReadyCaptures();

    // Asking again about the same thing would only throw away the answer being written. A new
    // capture or a new question is something else to answer, and replaces it.
    if (
      this.running &&
      !hasCaptures &&
      isSameQuestion(transcriptService.saidSince(this.running.question))
    ) {
      this.warn(uiStrings().actionBlocked(uiStrings().actionNames.captureSuggestion));
      return;
    }
    if (!hasCaptures && this.sentImageNames.length === 0 && transcripts.length === 0) {
      this.warn(uiStrings().nothingToAnswer);
      return;
    }

    this.stopRunningTask();
    const task: RunningTask = { controller: new AbortController(), question };
    this.running = task;
    this.generateSuggestion(task, transcripts).catch((error) => {
      console.error('[ActionSuggestionService] generateSuggestion rejected:', error);
      if (this.running === task) this.running = null;
    });
  }

  private dropCaptures(): void {
    this.captures = [];
    this.waitingTrigger = null;
  }

  private stopRunningTask(): void {
    this.running?.controller.abort();
    this.running = null;
  }

  async clear(): Promise<void> {
    this.epoch += 1;
    this.stopRunningTask();
    this.suggestions.clear();
    this.dropCaptures();
    this.sentImageNames = [];
    this.unanswered = null;
    appStateService.updateState({ actionSuggestions: [] });
  }

  async stop(): Promise<void> {
    this.stopRunningTask();
    // Captures only wait for a trigger, and there will not be one.
    if (this.hasCaptures()) {
      this.dropCaptures();
      this.publish();
    }
  }

  private async generateSuggestion(task: RunningTask, transcripts: Transcript[]): Promise<void> {
    const { controller } = task;
    const epoch = this.epoch;
    const timestamp = DateTimeUtil.now();
    const conf = configStore.getConfig();
    const interviewConfig = appStateService.getState().interviewConfig;

    const captured = this.captures.flatMap((c) => c.name ?? []);
    const previous = this.unanswered;
    if (previous && !previous.cutShort) this.suggestions.delete(previous.timestamp);
    // After a cut answer, a new capture or a new question is what is being asked about.
    const movedOn =
      previous?.cutShort &&
      (captured.length > 0 ||
        asksSomethingElse(transcriptService.saidSince(previous.cutShort.question)));
    const carried = movedOn ? [] : (previous?.imageNames ?? []);
    const imageNames = [...carried, ...captured];

    const payload: GenerateActionSuggestionRequest = {
      profile_data: profileForRequest(interviewConfig.profileData),
      context: interviewConfig.context,
      transcripts: transcripts.slice(-TRANSCRIPT_UPLOAD_LIMIT),
      ...selectActionImages(imageNames, this.sentImageNames),
      mode: conf.hintOnlyMode ? SuggestionMode.HintOnly : SuggestionMode.FullSentence,
      language: conf.language,
    };

    const suggestion: ActionSuggestion = {
      timestamp,
      last_question: task.question.text,
      answer: '',
      image_urls: payload.image_names.map((name) => this.getBackendImageUrl(name)),
      state: SuggestionState.Pending,
      error: '',
    };
    const publish = (): void => {
      if (epoch !== this.epoch) return;
      // Cancelled before a word of it arrived: an empty card saying so is nothing to read.
      if (suggestion.state === SuggestionState.Stopped && !suggestion.answer.trim()) {
        this.suggestions.delete(timestamp);
      } else {
        this.suggestions.set(timestamp, suggestion);
      }
      this.publish();
    };

    this.unanswered = { timestamp, imageNames: payload.image_names };
    this.sentImageNames = appendActionHistory(this.sentImageNames, payload.image_names);
    // One pressed while this trigger was waiting is still going up, and belongs to the next.
    this.captures = this.captures.filter((c) => c.name === null);
    // One this went ahead without is given up on. Landing later, it would be taken for the screen of
    // whatever is asked next, and until then it would stand in the way of asking.
    const awaited = this.awaitedCaptures();
    if (awaited.length < this.captures.length) {
      this.captures = awaited;
      this.warn(uiStrings().captureFailed);
    }
    publish();

    try {
      try {
        await this.streamAnswer(payload, controller, suggestion, publish);
      } catch (error) {
        // One quiet retry, for a failure another try can fix and only before any text.
        const worthRetrying =
          !controller.signal.aborted &&
          !suggestion.answer.trim() &&
          // A deadline has already cost the candidate most of a minute.
          !(error instanceof StallError) &&
          isTransientError(error);
        if (!worthRetrying) throw error;
        console.warn('[ActionSuggestionService] no answer arrived, trying once more');
        await this.streamAnswer(payload, controller, suggestion, publish);
      }
      suggestion.state = SuggestionState.Success;
    } catch (error) {
      // See the live-suggestion service: an abort rejects with the reason, so the signal is
      // the reliable source, not the error name.
      if (controller.signal.aborted && !(error instanceof StallError)) {
        console.info('[ActionSuggestionService] Action suggestion generation stopped');
        suggestion.state = SuggestionState.Stopped;
      } else {
        console.error('[ActionSuggestionService] Failed to generate action suggestion:', error);
        suggestion.state = SuggestionState.Error;
        suggestion.error =
          error instanceof StallError
            ? getStallMessage(error.stage)
            : error instanceof EmptyAnswerError
              ? uiStrings().suggestionErrors.emptyResponse
              : getSuggestionErrorMessage(error);
        if (suggestion.answer.trim() && this.running === task) {
          this.unanswered = {
            timestamp,
            imageNames: task.cleared ? [] : payload.image_names,
            cutShort: { question: task.question },
          };
        }
      }
    } finally {
      if (this.running === task) this.running = null;
    }
    publish();
  }

  /** One attempt: ask, and write the answer into `suggestion` as it streams. */
  private async streamAnswer(
    payload: GenerateActionSuggestionRequest,
    task: AbortController,
    suggestion: ActionSuggestion,
    publish: () => void
  ): Promise<void> {
    // See the live-suggestion service: a resettable timer, not a race against reader.read(). On a
    // controller of its own, so that a deadline and a cancellation cannot be taken for each other.
    const attempt = new AbortController();
    const signal = AbortSignal.any([task.signal, attempt.signal]);
    let stage: SuggestionStallStage = 'connect';
    let stallTimer: NodeJS.Timeout | null = null;
    const armStallTimer = (ms: number, next: SuggestionStallStage): void => {
      stage = next;
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = setTimeout(() => attempt.abort(), ms);
    };

    try {
      // Two deadlines, not one. This first covers the request reaching the backend at all - the
      // screenshots have already been uploaded by this point, but the profile and the context
      // still ride on this body and can run to 128,000 characters each.
      armStallTimer(SUGGESTION_CONNECT_MS, 'connect');
      const stream = await this.llmApi.generateActionSuggestionStream(payload, signal);
      if (!stream) {
        throw new Error('Failed to get stream response');
      }

      // The second is the model's, measured from the headers. Action requests carry up to twelve
      // screenshots that the backend base64-encodes before the provider emits a token, so they
      // legitimately start much slower than live ones - and folding the upload into the same
      // budget was what made a slow uplink read as a slow model.
      armStallTimer(ACTION_SUGGESTION_TTFB_MS, 'first-token');

      const reader = stream.getReader();
      const decoder = new TextDecoder();
      suggestion.state = SuggestionState.Loading;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            armStallTimer(SUGGESTION_STALL_MS, 'stream');
            suggestion.answer += decoder.decode(value, { stream: true });
            if (suggestion.answer.trim() && this.unanswered?.timestamp === suggestion.timestamp) {
              this.unanswered = null;
            }
            publish();
          }
        }
      } finally {
        // releaseLock does not cancel the body; an abandoned body leaks the connection.
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      if (!suggestion.answer.trim()) throw new EmptyAnswerError();
    } catch (error) {
      if (attempt.signal.aborted && !task.signal.aborted) throw new StallError(stage);
      throw error;
    } finally {
      if (stallTimer) clearTimeout(stallTimer);
    }
  }

  private getBackendImageUrl(imageName: string): string {
    return `${BACKEND_BASE_URL}/api/llm/get-thumb/${imageName}`;
  }

  private async captureScreenshotAsGrayscale(): Promise<Uint8Array> {
    try {
      // Identify which display the main window is currently on, so we only
      // capture that screen rather than all displays.
      const win = BrowserWindow.getAllWindows()[0];
      const targetDisplay = win
        ? screen.getDisplayMatching(win.getBounds())
        : screen.getPrimaryDisplay();

      const physicalWidth = Math.round(targetDisplay.size.width * targetDisplay.scaleFactor);
      const physicalHeight = Math.round(targetDisplay.size.height * targetDisplay.scaleFactor);

      // Scale at capture time rather than after. thumbnail.toPNG() below is synchronous and
      // runs on the main process, so shrinking the bitmap first is what keeps it from stalling
      // the event loop; doing it in sharp afterwards would be too late.
      const scale = Math.min(1, CAPTURE_MAX_EDGE_PX / Math.max(physicalWidth, physicalHeight));
      const captureWidth = Math.round(physicalWidth * scale);
      const captureHeight = Math.round(physicalHeight * scale);

      // desktopCapturer is Electron's built-in screen-capture API.
      // A timeout guards against indefinite hangs on restricted or virtual display adapters.
      const sources = await withContentProtection(() =>
        Promise.race([
          desktopCapturer.getSources({
            types: ['screen'],
            thumbnailSize: { width: captureWidth, height: captureHeight },
          }),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error(`Screenshot timed out after ${ACTION_TIMEOUT_MS}ms`)),
              ACTION_TIMEOUT_MS
            )
          ),
        ])
      );

      if (!sources || sources.length === 0) {
        throw new Error('No screen sources captured from any display');
      }

      // Match the source to the target display using display_id.
      // Fall back to the first source if no match (e.g. on Linux where display_id may be empty).
      const targetSource =
        sources.find((s) => s.display_id === String(targetDisplay.id)) ?? sources[0];

      const capturedBuffer: Buffer = targetSource.thumbnail.toPNG();

      const grayscalePngBuffer = await sharp(capturedBuffer)
        .greyscale()
        .png({
          compressionLevel: 6,
          quality: 85,
        })
        .toBuffer();

      return new Uint8Array(grayscalePngBuffer);
    } catch (error) {
      console.error('[ActionSuggestionService] Failed to capture screenshot:', error);
      throw new Error(
        `Screenshot capture failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}

export const actionSuggestionService = new ActionSuggestionService();
