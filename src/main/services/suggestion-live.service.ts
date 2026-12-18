import { LLMApi } from '../api/llm.js';
import {
  LIVE_SUGGESTION_RENDER_DELAY_MS,
  LIVE_SUGGESTION_TTFB_MS,
  SUGGESTION_CONNECT_MS,
  SUGGESTION_STALL_MS,
  TRANSCRIPT_UPLOAD_LIMIT,
} from '../consts.js';
import { configStore } from '../store/config.store.js';
import {
  InterviewerTurn,
  LiveSuggestion,
  Speaker,
  SuggestionState,
  Transcript,
} from '../types/app-state.js';
import { GenerateLiveSuggestionRequest, RequestTurnVerdict, SuggestionMode } from '../types/llm.js';
import { DateTimeUtil } from '../utils/datetime.js';
import { profileForRequest } from '../utils/profile-for-request.js';
import {
  getStallMessage,
  getSuggestionErrorMessage,
  isTransientError,
  type SuggestionStallStage,
} from '../utils/suggestion-error.js';
import { isNoSuggestionSentinel } from '../utils/suggestion-sentinel.js';
import { uiStrings } from '../utils/ui-strings.js';
import { appStateService } from './app-state.service.js';

/** The interviewer words a request answers, from `utils/question-span.ts`. */
export interface QuestionSpan {
  /** The turn these words are the whole of, so far. See `turnStart`. */
  turn: number;
  text: string;
  /** Exclusive end, as a position in the transcript service's interviewer finals. */
  through: number;
}

/**
 * Told when a request's question reaches the screen, leaves it, and has been answered, so the
 * interviewer's own bubbles can drop the words a card now shows. Returns those turns as they stand
 * after that, which is written in the same state update as the card: two separate writes would
 * show the question twice, or not at all, for a frame.
 */
export interface QuestionTracker {
  covered(question: QuestionSpan, answered: boolean, visible: boolean): InterviewerTurn[];
}

interface RunningTask {
  controller: AbortController;
  timestamp: number;
  turn?: number;
  /** Something to read has arrived. */
  hasText: boolean;
  /** A question, which takes the place of earlier ones still blank once it has words of its own. */
  replacesAll: boolean;
}

class LiveSuggestionService {
  private llmApi: LLMApi = new LLMApi();
  private suggestions: Map<number, LiveSuggestion> = new Map();
  private tasks: Set<RunningTask> = new Set();
  private questionByTimestamp: Map<number, QuestionSpan> = new Map();
  private tracker: QuestionTracker | null = null;

  setQuestionTracker(tracker: QuestionTracker): void {
    this.tracker = tracker;
  }

  // Cards are kept by timestamp, and two requests can start in the same millisecond.
  private lastTimestamp = 0;

  // Bumped by clear(). An aborted task's rejection lands a microtask after clear() has emptied
  // the map, and without this its terminal write would re-insert a dead session's suggestion
  // into the freshly cleared state.
  private epoch = 0;

  async clear(): Promise<void> {
    this.epoch += 1;
    this.stopRunningTasks();
    this.suggestions.clear();
    this.questionByTimestamp.clear();
    // Update app state
    appStateService.updateState({ liveSuggestions: [] });
  }

  /** Whether a card for this turn has something to read on it. */
  hasAnswerTo(turn: number): boolean {
    return [...this.suggestions.values()].some((s) => s.turn === turn && s.answer.trim() !== '');
  }

  private appendSuggestion(timestamp: number, suggestion: LiveSuggestion, epoch: number): void {
    if (epoch !== this.epoch) {
      return;
    }

    const sentinel = isNoSuggestionSentinel(suggestion.answer);
    if (sentinel) {
      this.suggestions.delete(timestamp);
    } else {
      this.suggestions.set(timestamp, suggestion);
    }

    // A stopped request was superseded, and its words belong to the question that replaced it; a
    // sentinel is the backend deciding those words needed no answer. Either way nothing more is
    // owed to them once this lands, except that a card stopped before it had any text leaves them
    // unanswered. It does not count as showing them either: the panel drops it, and its question
    // would go with it.
    const question = this.questionByTimestamp.get(timestamp);
    const answered =
      sentinel ||
      suggestion.state === SuggestionState.Success ||
      suggestion.state === SuggestionState.Error ||
      // Being written counts too, or a question asked after a long pause joined the turn of the
      // answer still streaming and took its place.
      suggestion.answer.trim() !== '';
    const interviewerTurns =
      question && this.tracker
        ? this.tracker.covered(
            question,
            answered,
            !sentinel &&
              (suggestion.state !== SuggestionState.Stopped || suggestion.answer.trim() !== '')
          )
        : undefined;

    appStateService.updateState({
      // By when each was asked, not when its card appeared: two can be running at once.
      liveSuggestions: Array.from(this.suggestions.values()).sort(
        (a, b) => a.timestamp - b.timestamp
      ),
      ...(interviewerTurns ? { interviewerTurns } : {}),
    });
  }

  private async generateSuggestion(
    task: RunningTask,
    transcripts: Transcript[],
    turnVerdict: RequestTurnVerdict,
    question: QuestionSpan | null,
    isRetry = false
  ): Promise<void> {
    // No empty-transcript guard here on purpose. startGenerateSuggestion already returns
    // before registering a task, and a second check would return ahead of the finally that
    // drops the task, leaking it.
    const epoch = this.epoch;
    const { controller, timestamp } = task;
    if (question) this.questionByTimestamp.set(timestamp, question);

    // Read once, up front. The card and the request must agree on the mode even if the user
    // toggles while this stream is in flight, or the panel would render prose as Markdown.
    const conf = configStore.getConfig();
    const mode = conf.hintOnlyMode ? SuggestionMode.HintOnly : SuggestionMode.FullSentence;

    const suggestion: LiveSuggestion = {
      timestamp,
      turn: question?.turn,
      // The whole turn this request answers, not the last merged block, which misses half of a
      // question split by a longer pause or by a candidate "mm-hmm".
      last_question: question?.text || transcripts[transcripts.length - 1].text,
      answer: '',
      state: SuggestionState.Pending,
      error: '',
      mode,
    };

    // The card is *not* appended yet. A turn the backend suppresses resolves in a few hundred
    // milliseconds, and appending here would put a spinner on screen only to delete it again -
    // exactly the flicker the gate exists to remove. The card appears on whichever comes first:
    // real content, an error, or LIVE_SUGGESTION_RENDER_DELAY_MS of waiting, which is what keeps
    // a genuinely slow answer from looking like a dropped one.
    let renderTimer: NodeJS.Timeout | null = setTimeout(() => {
      renderTimer = null;
      this.appendSuggestion(timestamp, suggestion, epoch);
    }, LIVE_SUGGESTION_RENDER_DELAY_MS);

    // Every write after the first goes through here, so the pending card can never be scheduled
    // into existence after the sentinel has already decided there is nothing to show.
    const publish = (): void => {
      if (renderTimer) {
        clearTimeout(renderTimer);
        renderTimer = null;
      }
      this.appendSuggestion(timestamp, suggestion, epoch);
    };

    // Refresh a card that is already on screen, without bringing one into existence. Used for
    // state changes that carry nothing for the candidate to read.
    const refresh = (): void => {
      if (this.suggestions.has(timestamp)) {
        this.appendSuggestion(timestamp, suggestion, epoch);
      }
    };

    // A plain resettable timer, not a race against reader.read(): a losing read promise stays
    // pending and has already consumed a read request, so looping would leave two outstanding
    // reads on one reader. Aborting makes the read reject on its own.
    let stallTimer: NodeJS.Timeout | null = null;
    // Which of the three deadlines is currently armed, so a stall can say what actually failed.
    // All three abort the same controller with the same `TimeoutError`, and reporting them with
    // one message asked the candidate to "try again" for a request that never left the machine -
    // which is the one case where trying again on the same connection cannot help.
    let stallStage: SuggestionStallStage = 'connect';
    // One automatic retry, and only while nothing has streamed: the candidate is waiting on this
    // answer with no hands free to ask again. Never for a task that is no longer registered: it was
    // superseded or stopped while its failure was on the way here.
    const canRetry = () =>
      !isRetry && epoch === this.epoch && this.tasks.has(task) && !suggestion.answer.trim();
    const retry = async (): Promise<void> => {
      if (stallTimer) clearTimeout(stallTimer);
      if (renderTimer) clearTimeout(renderTimer);
      console.warn('[LiveSuggestionService] no answer arrived, trying once more');
      // The stall abort spent this controller. The same task, so a newer question still finds it.
      task.controller = new AbortController();
      await this.generateSuggestion(task, transcripts, turnVerdict, question, true);
    };
    const armStallTimer = (ms: number, stage: SuggestionStallStage): void => {
      stallStage = stage;
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = setTimeout(() => {
        controller.abort(new DOMException('stalled', 'TimeoutError'));
      }, ms);
    };

    try {
      const interviewConfig = appStateService.getState().interviewConfig;
      const requestBody: GenerateLiveSuggestionRequest = {
        profile_data: profileForRequest(interviewConfig.profileData),
        context: interviewConfig.context,
        transcripts: transcripts.slice(-TRANSCRIPT_UPLOAD_LIMIT),
        mode,
        turn_verdict: turnVerdict,
        language: conf.language,
      };

      armStallTimer(SUGGESTION_CONNECT_MS, 'connect');
      const response = await this.llmApi.generateLiveSuggestions(requestBody, controller.signal);
      if (!response) {
        throw new Error('No response from suggestion API');
      }

      // Re-armed on the headers, which is where one deadline becomes two: everything up to here
      // is the request reaching the backend, and everything after it is the model. Measured as a
      // single budget - which is what this was - a large profile on a slow uplink spent the
      // model's allowance before the model had been asked anything, and reported the result as a
      // timeout.
      armStallTimer(LIVE_SUGGESTION_TTFB_MS, 'first-token');

      const reader = response.getReader();
      const decoder = new TextDecoder('utf-8');

      // Promote out of Pending as soon as the response exists, not on the first chunk. A
      // stream that yields zero chunks used to leave the card Pending forever: the terminal
      // check below only fires for Loading, and no timeout rescues it because the stream
      // ended rather than stalled. A model reply carrying no content at all still reaches here
      // that way - the backend logs it and closes the stream, with nothing to forward.
      // Refresh, not publish. The response headers land before the backend's gate has decided
      // anything - it holds the body back, not the response - so publishing here would render
      // the exact card the delay above exists to withhold.
      suggestion.state = SuggestionState.Loading;
      refresh();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            armStallTimer(SUGGESTION_STALL_MS, 'stream');
            const chunk = decoder.decode(value, { stream: true });
            suggestion.answer += chunk;

            task.hasText ||=
              suggestion.answer.trim() !== '' && !isNoSuggestionSentinel(suggestion.answer);
            publish();
            if (task.hasText && task.replacesAll) {
              task.replacesAll = false;
              this.stopTasks((other) => !other.hasText && other.timestamp < task.timestamp);
            }
          }
        }

        if (suggestion.state === SuggestionState.Loading) {
          if (suggestion.answer.trim() === '') {
            if (canRetry()) return await retry();
            // Indistinguishable from a provider failure, and a stated error beats a card
            // that never resolves.
            suggestion.state = SuggestionState.Error;
            suggestion.error = uiStrings().suggestionErrors.emptyResponse;
          } else {
            suggestion.state = SuggestionState.Success;
          }
          publish();
        }
      } finally {
        // releaseLock alone does not cancel the body. Undici documents that an unconsumed,
        // uncancelled response body leaks the connection and can stall or deadlock later
        // requests, which is the whole reason superseding used to break suggestions.
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    } catch (error) {
      // Keyed on the signal rather than the error name. An abort rejects with the *reason*,
      // so a stall surfaces as TimeoutError and a check for AbortError would miss it and
      // report a deliberate cancellation as a network failure.
      const aborted = controller.signal.aborted;
      const stalled =
        aborted &&
        controller.signal.reason instanceof Error &&
        controller.signal.reason.name === 'TimeoutError';

      if (aborted && !stalled) {
        // Superseded by a newer question. Expected, not a failure.
        suggestion.state = SuggestionState.Stopped;
        // Refresh: a card superseded before it was ever shown has no partial answer on it, and
        // a Stopped ghost appearing for a question the candidate never saw asked reads as a bug.
        refresh();
      } else if (canRetry() && (stalled ? stallStage !== 'connect' : isTransientError(error))) {
        await retry();
      } else {
        if (!aborted) {
          console.error('[LiveSuggestionService] Failed to generate suggestion:', error);
        }
        suggestion.state = SuggestionState.Error;
        if (stalled) {
          console.warn(`[LiveSuggestionService] stalled at the ${stallStage} deadline`);
        }
        suggestion.error = stalled ? getStallMessage(stallStage) : getSuggestionErrorMessage(error);
        // Publish: a failure is always worth surfacing, even one that failed fast.
        publish();
      }
    } finally {
      if (stallTimer) clearTimeout(stallTimer);
      if (renderTimer) clearTimeout(renderTimer);
      this.tasks.delete(task);
    }
  }

  async startGenerateSuggestion(
    transcripts: Transcript[],
    turnVerdict: RequestTurnVerdict = RequestTurnVerdict.Uncertain,
    question: QuestionSpan | null = null,
    // Sent together with the one before it, which it must not stop.
    alongside = false
  ): Promise<void> {
    // Remove trailing SELF transcripts (same logic as Python)
    const filteredTranscripts = [...transcripts];
    while (
      filteredTranscripts.length > 0 &&
      filteredTranscripts[filteredTranscripts.length - 1].speaker === Speaker.Self
    ) {
      filteredTranscripts.pop();
    }

    if (filteredTranscripts.length === 0) {
      return;
    }

    // An answer that has started to appear is always finished: the candidate may be reading it out,
    // and it used to be cut off mid-sentence by whatever the interviewer said next. Only requests
    // with nothing to show yet give way: the one for this same turn now, since it is asked again here
    // in full, and any other once a question has an answer arriving. Not before: "Can you hear me?"
    // reads as a question, gets no answer, and took the one still on its way with it.
    const turn = question?.turn;
    this.stopTasks((t) => !t.hasText && t.turn === turn);

    this.lastTimestamp = Math.max(DateTimeUtil.now(), this.lastTimestamp + 1);
    const task: RunningTask = {
      controller: new AbortController(),
      timestamp: this.lastTimestamp,
      turn,
      hasText: false,
      replacesAll: turnVerdict === RequestTurnVerdict.Answer && !alongside,
    };
    this.tasks.add(task);

    // generateSuggestion drops its task in its own finally, but it can throw before reaching the
    // try that guards it - the config and state reads sit above it.
    this.generateSuggestion(task, filteredTranscripts, turnVerdict, question).catch((error) => {
      console.error('[LiveSuggestionService] generateSuggestion rejected:', error);
      this.tasks.delete(task);
    });
  }

  private stopTasks(which: (task: RunningTask) => boolean): void {
    // Aborting tears down the HTTP request itself, so a parked reader.read() rejects
    // immediately instead of waiting for a chunk that may never arrive.
    for (const task of [...this.tasks]) {
      if (!which(task)) continue;
      this.tasks.delete(task);
      task.controller.abort();
    }
  }

  stopRunningTasks(): void {
    this.stopTasks(() => true);
  }

  async stop(): Promise<void> {
    this.stopRunningTasks();
  }
}

export const liveSuggestionService = new LiveSuggestionService();
