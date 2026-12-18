import { ApiRequestError } from '../api/client.js';
import { LLMApi } from '../api/llm.js';
import { MockInterviewApi } from '../api/mock-interview.js';
import {
  LIVE_SUGGESTION_TTFB_MS,
  MOCK_ANSWER_SILENCE_MS,
  MOCK_HINT_DELAY_MS,
  MOCK_LISTENING_SILENCE_MS,
  MOCK_MAX_FOLLOW_UPS_PER_QUESTION,
  MOCK_TTS_PRIME_MS,
  PARTIAL_STALE_MS,
  SUGGESTION_CONNECT_MS,
  SUGGESTION_STALL_MS,
} from '../consts.js';
import { configStore } from '../store/config.store.js';
import {
  LiveSuggestion,
  RunningState,
  Speaker,
  SuggestionState,
  Transcript,
} from '../types/app-state.js';
import { Language, TTS_LANGUAGES } from '../types/language.js';
import { GenerateLiveSuggestionRequest, RequestTurnVerdict, SuggestionMode } from '../types/llm.js';
import {
  EvaluateMockTurnRequest,
  GenerateMockQuestionRequest,
  GenerateMockReportRequest,
  isMockInterviewSessionActive,
  MockAnswer,
  MockCurrentQuestion,
  MockHearing,
  MockInterviewSessionState,
  MockInterviewSetup,
  MockInterviewState,
  MockQuestionKind,
  MockTurnAction,
} from '../types/mock-interview.js';
import { profileForRequest } from '../utils/profile-for-request.js';
import { splitIntoSpeechChunks } from '../utils/speech-chunks.js';
import { isSameUtterance, mayBeWithdrawn } from '../utils/stale-partial.js';
import {
  getStallMessage,
  getSuggestionErrorMessage,
  isTransientError,
  type SuggestionStallStage,
} from '../utils/suggestion-error.js';
import { transcriptSeparator } from '../utils/transcript-join.js';
import { uiStrings } from '../utils/ui-strings.js';
import { appStateService } from './app-state.service.js';

/**
 * A description of a failed request that names what actually went wrong.
 *
 * `ApiRequestError.message` is only the HTTP status text ("Unprocessable Entity"), which does not
 * distinguish the cases a user can act on - a session that has expired, a field this build sends
 * that the deployed backend rejects, a provider outage - so the status and the body come with it.
 * The body is what carries a validation error's actual field, and is bounded because it is put in
 * front of a person.
 */
function describeApiError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    const body =
      typeof error.content === 'string' ? error.content : JSON.stringify(error.content ?? '');
    const detail = body && body !== '""' ? ` - ${body.slice(0, 300)}` : '';
    return `${error.status} ${error.message}${detail}`;
  }
  return error instanceof Error ? error.message : String(error);
}

/** A refusal for credits - no longer sent by any backend; see `generateNextQuestion`. */
const HTTP_PAYMENT_REQUIRED = 402;

function initialSession(): MockInterviewSessionState {
  return {
    state: MockInterviewState.Idle,
    setup: null,
    currentQuestion: null,
    questionNumber: 0,
    answers: [],
    currentAnswerText: '',
    answerDeadline: null,
    awaitingAnswerReady: false,
    liveHints: [],
    report: null,
    reportError: null,
    rescoring: false,
    exported: false,
    error: null,
  };
}

/**
 * A question's first sentence, synthesized before the question is put on screen.
 *
 * Held as the in-flight promise rather than the finished bytes, so a request the prime timed out
 * on is *joined* by the renderer's own request for chunk 0 instead of being duplicated by it -
 * one synthesis, billed once, whichever side ends up waiting on it.
 *
 * Matched by the chunk's own text and language rather than by an index, because the index is the
 * one thing two different questions always have in common.
 */
interface PrimedChunk {
  text: string;
  language: Language;
  request: Promise<ArrayBuffer | null>;
}

/**
 * The mock interview's state machine and in-memory session.
 *
 * Mirrors the terminal-state invariant `use-assistant-service.ts` documents for `RunningState`:
 * whatever fails on the way, the state always lands on `Idle` or `Finished`, and no control is
 * left permanently disabled. `sessionSeq` is the generation token that makes that safe against
 * overlapping async calls - the same shape `switchSeq` gives `AudioWsStream` in the renderer - so
 * a response for a session that has since ended or restarted is discarded rather than applied.
 *
 * Fully ephemeral: nothing here is written to Mongo or to disk. It never calls `transcriptService`
 * or `appStateService`'s `transcripts`/`liveSuggestions` keys, so a mock session cannot flip
 * `hasHistory` or enter the live transcript export.
 */
class MockInterviewService {
  private api = new MockInterviewApi();
  private llmApi = new LLMApi();
  private session: MockInterviewSessionState = initialSession();
  private sessionSeq = 0;
  private followUpCount = 0;
  private finalAnswerText = '';
  /** The words after `finalAnswerText` still being recognised, when they last grew, and the timer
   * that takes back a word or two which never became final. */
  private answerPartial: { text: string; at: number; kept?: boolean } | null = null;
  private answerPartialTimer: NodeJS.Timeout | null = null;
  /** Why the last question generation failed, for the message the setup screen shows. */
  private lastQuestionError = '';
  /**
   * Whether that failure was a refused charge rather than a fault.
   *
   * Kept apart because the two want different sentences. Every other failure is something the
   * candidate can only retry, so it is reported as the question having failed; this one names a
   * price and a balance and has a button to press, so the backend's own wording is what reaches
   * the screen.
   */
  private lastQuestionUnaffordable = false;
  private silenceTimer: NodeJS.Timeout | null = null;
  /** See `primeFirstChunk`. Null between questions and for a language with no voice. */
  private primedChunk: PrimedChunk | null = null;
  /**
   * True between installing a question that will not be spoken and the candidate saying they are
   * ready to answer it.
   *
   * A voiced question has a natural boundary: the microphone is gated shut for the whole of the
   * interviewer's speech, so nothing can be transcribed into the answer until the question is
   * over. A language with no Flux voice has no such boundary - `installQuestion` goes straight to
   * `Listening` with the question on screen as text and the microphone already open - so
   * everything said, coughed or overheard while the candidate is *reading* landed in the answer,
   * and `MOCK_ANSWER_SILENCE_MS` could then submit it eight seconds later without a word of it
   * having been meant as one.
   *
   * The renderer already gates the turn behind an "I'm ready" button for exactly this question,
   * and `answerReady()` is where the silence backstop is armed for it. This makes that button
   * gate the transcript too, rather than only the clock.
   *
   * Not set by `speechFailed()`, which also clears `hasAudio`: there the question has already
   * been read out, at least in part, and a candidate who starts answering the moment the voice
   * cuts out is answering - dropping that would be the same defect pointed the other way.
   */
  private get awaitingAnswerReady(): boolean {
    return this.session.awaitingAnswerReady;
  }
  private set awaitingAnswerReady(value: boolean) {
    if (value !== this.session.awaitingAnswerReady) {
      this.session = { ...this.session, awaitingAnswerReady: value };
    }
  }
  /** Whether the microphone and its connection work, as the renderer last reported. */
  private hearing: MockHearing = 'ok';
  /** Captured at `start()` and fixed for the session - see the docstring on `start`. */
  private language: Language = Language.English;

  /**
   * One hint per question, keyed by its own timestamp the way `LiveSuggestionService` keys its
   * suggestions - a Map rather than mutating `session.liveHints` in place, so a superseded stream
   * (skip/next while a hint is still generating) cannot resurrect a hint for a question the
   * candidate has already moved past.
   */
  private hintsByTimestamp: Map<number, LiveSuggestion> = new Map();
  /** The one hint that can be generating at a time - questions are asked one at a time. */
  private hintAbortController: AbortController | null = null;
  private hintTimer: NodeJS.Timeout | null = null;

  isActive(): boolean {
    return isMockInterviewSessionActive(this.session);
  }

  private broadcast(): void {
    appStateService.updateState({ mockInterview: { ...this.session } });
  }

  private setState(state: MockInterviewState): void {
    this.session = { ...this.session, state };
  }

  /**
   * Append a finished turn, and retire any earlier export along with it.
   *
   * `exported` means "everything this session holds is already in a file", and a new answer makes
   * that untrue. The three callers - a submitted answer, a backstopped skip, and the pending
   * answer `endSession` rescues - all had their own spread over `answers`, which is exactly the
   * shape where a fourth would be added without the flag.
   */
  private appendAnswer(answer: MockAnswer): void {
    this.session = {
      ...this.session,
      answers: [...this.session.answers, answer],
      exported: false,
    };
  }

  /**
   * Record that the session has been written to a file.
   *
   * Called by `toolsService.exportMockReport` after the write succeeds - never on a cancelled
   * save dialog or a failed write, which are the two cases where the content is still only in
   * memory and the prompt still has something to ask about.
   */
  markExported(): void {
    if (this.session.exported) return;
    this.session = { ...this.session, exported: true };
    this.broadcast();
  }

  /**
   * Start a new session.
   *
   * The language is read once, here, and held for the rest of the session rather than re-read
   * from `configStore` on every request: it selects the TTS voice as well as the question
   * generation language, so switching it mid-session would leave a voice reading questions in a
   * language it was never chosen for. The setup screen is the only place it is chosen.
   */
  async start(setup: MockInterviewSetup): Promise<void> {
    if (this.isActive()) return;

    // Mutually exclusive with the live assistant, for the same reason use-assistant-service.ts's
    // startAssistant() refuses while a mock session is active: both want the microphone and an
    // ASR socket, and running both would bill twice. That check only protects the other
    // direction - there is no start hotkey into a mock session for it to intercept the way it
    // intercepts every route into the live assistant, so this side needed its own guard.
    if (appStateService.getState().runningState !== RunningState.Idle) {
      throw new Error(uiStrings().mockErrors.liveRunning);
    }

    const seq = ++this.sessionSeq;
    this.hearing = 'ok';
    this.followUpCount = 0;
    this.finalAnswerText = '';
    this.setAnswerPartial(null);
    this.awaitingAnswerReady = false;
    this.lastQuestionError = '';
    this.lastQuestionUnaffordable = false;
    this.stopLiveHint();
    this.hintsByTimestamp.clear();
    this.language = configStore.getConfig().language;
    this.session = { ...initialSession(), setup, state: MockInterviewState.Starting };
    this.broadcast();

    try {
      this.setState(MockInterviewState.Generating);
      this.broadcast();
      await this.generateNextQuestion(seq, /* isFollowUp */ false);

      // generateNextQuestion fails forward to Scoring (and, with nothing yet answered, straight
      // to Idle) rather than throwing - the right behaviour mid-session, where a skip or a
      // "next" already has a report's worth of progress to fall back on. The very first question
      // has none: landing back on Idle here is not a graceful degradation, it is Start doing
      // nothing with no explanation, so this is the one call site that turns that silence into
      // an error the setup screen can show.
      if (seq === this.sessionSeq && this.session.state === MockInterviewState.Idle) {
        // Carrying what actually failed, not just that something did. Both attempts are gone by
        // here and the reason was the one thing the candidate was never told - which, for the
        // failures this hits in practice (a session that has expired, a request a deployed
        // backend rejects), is the whole of what they need to act on.
        if (this.lastQuestionUnaffordable) throw new Error(this.lastQuestionError);
        throw new Error(
          this.lastQuestionError
            ? uiStrings().mockErrors.firstQuestionFailedWith(this.lastQuestionError)
            : uiStrings().mockErrors.firstQuestionFailed
        );
      }
    } catch (error) {
      if (seq !== this.sessionSeq) return;
      this.session = {
        ...initialSession(),
        error: error instanceof Error ? error.message : uiStrings().mockErrors.startFailed,
      };
      this.broadcast();
      throw error;
    }
  }

  /**
   * Fetch and install the next question, advancing `questionNumber` unless it is a follow-up.
   *
   * Shared by session start, "next", and skip - all three want the same thing: ask the backend
   * for a question given what has been asked so far, then decide whether it can be spoken.
   */
  private async generateNextQuestion(seq: number, isFollowUp: boolean): Promise<void> {
    if (!this.session.setup) return;

    const interviewConfig = appStateService.getState().interviewConfig;

    const request: GenerateMockQuestionRequest = {
      language: this.language,
      setup: this.session.setup,
      profile_data: profileForRequest(interviewConfig.profileData),
      context: interviewConfig.context,
      history: this.session.answers.map((a) => ({ question: a.question, answer: a.answer })),
      // The number this question will carry once installed. `installQuestion` advances the
      // counter only for a new question, so a follow-up keeps the one on screen.
      question_number: isFollowUp ? this.session.questionNumber : this.session.questionNumber + 1,
    };

    let attempt = 0;
    // One retry, then fall through to scoring with whatever answers exist - a session that
    // cannot get a single further question generated is unrecoverable by retrying forever, and
    // the answers already given are worth a report more than an endless spinner is worth trying.
    for (;;) {
      try {
        const response = await this.api.generateQuestion(request);
        if (seq !== this.sessionSeq) return;

        // Not expected from any backend now: a mock is billed by the minute on its ASR socket,
        // the current backend never answers 402 here, and an older one did only for a client
        // that declared per-turn billing, which this one does not. Kept as a guard: if a refusal
        // for credits ever does arrive, it is not retried (a balance that cannot pay once cannot
        // pay twice) and its message is passed through rather than prefixed with "could not
        // generate the question", which describes a fault the candidate does not have.
        if (response.status === HTTP_PAYMENT_REQUIRED) {
          this.lastQuestionError =
            response.error?.message || uiStrings().mockErrors.notEnoughCredits;
          this.lastQuestionUnaffordable = true;
          console.warn(
            `[MockInterviewService] question refused for credits: ${this.lastQuestionError}`
          );
          await this.finishToScoring(seq);
          return;
        }

        if (response.error || !response.data) {
          throw new Error(response.error?.message || 'Failed to generate the next question');
        }
        await this.installQuestion(seq, response.data.text, response.data.kind, isFollowUp);
        return;
      } catch (error) {
        if (seq !== this.sessionSeq) return;

        // The failure the candidate actually meets, and the only path in this service that
        // recorded nothing whatsoever: a bare `catch {}` discarded the reason, so a question that
        // could not be generated - a rejected request, an expired session, a provider error -
        // reached the screen as "please try again" with nothing anywhere saying what to try
        // differently, and nothing in the log to read afterwards either.
        this.lastQuestionError = describeApiError(error);
        console.error(
          `[MockInterviewService] question generation failed (attempt ${attempt + 1}): ${this.lastQuestionError}`,
          error
        );

        attempt += 1;
        if (attempt > 1) {
          await this.finishToScoring(seq);
          return;
        }
      }
    }
  }

  /**
   * Silence backstop, covering two different ways "Done answering" never gets pressed.
   *
   * Armed at two points, with two different delays and a shared decision at the deadline: if
   * `spokenAnswer()` holds anything, treat it as "Done answering" was pressed
   * (`answerFinished()`); if it is still empty, there is nothing to submit, so treat it as
   * "Skip question" instead (`skipQuestion()`).
   *
   * - `ingestAnswer`, once real speech has actually arrived, with `MOCK_ANSWER_SILENCE_MS` - a
   *   candidate who stops talking without pressing the button. Short, because the candidate is
   *   mid-answer and has already engaged.
   * - Entering `Listening` with nothing said yet (`installQuestion` for a text-only question,
   *   `speechFinished`/`speechFailed` for a voiced one), with the far longer
   *   `MOCK_LISTENING_SILENCE_MS` - a dead microphone that produces no transcript at all, not a
   *   candidate who is merely thinking. Without this half, a mic that failed before the candidate
   *   said a word left the session waiting forever, recoverable only by noticing and ending
   *   the interview by hand.
   */
  private clearSilenceTimer(): void {
    if (this.silenceTimer !== null) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.session.answerDeadline !== null) {
      this.session = { ...this.session, answerDeadline: null };
    }
  }

  /**
   * Everything heard of the answer in progress, the words still being recognised included.
   *
   * Reading the finals alone recorded less than the candidate could see: "Done answering" pressed
   * on the last word lost the sentence it belonged to, and an answer given in one breath was
   * recorded as no answer at all.
   */
  private spokenAnswer(): string {
    return this.session.currentAnswerText.trim();
  }

  private setAnswerPartial(text: string | null): void {
    if (this.answerPartialTimer) clearTimeout(this.answerPartialTimer);
    this.answerPartialTimer = null;
    this.answerPartial =
      text === null ? null : { text, at: Date.now(), kept: this.hearing === 'no-microphone' };
    // Without a microphone nothing more can be heard, and a one-word answer is all there will be.
    if (text === null || this.hearing === 'no-microphone' || !mayBeWithdrawn(text)) return;
    // A cough heard as a word: the ASR takes it back without saying so, and left standing it was
    // scored as the answer, or held a finished one back for the long deadline.
    this.answerPartialTimer = setTimeout(() => {
      this.setAnswerPartial(null);
      this.session = { ...this.session, currentAnswerText: this.finalAnswerText };
      if (this.finalAnswerText) this.armSilenceTimer(MOCK_ANSWER_SILENCE_MS);
      this.broadcast();
    }, PARTIAL_STALE_MS);
  }

  private clearSpokenAnswer(): void {
    this.setAnswerPartial(null);
    this.finalAnswerText = '';
    if (this.session.currentAnswerText) {
      this.session = { ...this.session, currentAnswerText: '' };
    }
  }

  /**
   * The connection or the microphone was lost, or is back. Lost, no deadline runs, or an answer
   * nobody could hear is sent, or its question skipped. Without a connection nothing will finalise
   * the words still being recognised and the next utterance would replace them, so they are kept.
   * Back, the long one starts again: the candidate may have stopped to see what was wrong.
   */
  setHearing(hearing: MockHearing): void {
    if (hearing === this.hearing) return;
    this.hearing = hearing;
    if (this.session.state !== MockInterviewState.Listening || this.awaitingAnswerReady) return;
    // Not for the microphone alone: its connection is still up and may yet finalise them itself.
    if (hearing === 'disconnected') {
      this.finalAnswerText = this.spokenAnswer();
      this.setAnswerPartial(null);
    } else if (hearing === 'no-microphone' && this.answerPartialTimer) {
      // For good. A cough left in the answer costs less than a one-word answer taken out of it.
      clearTimeout(this.answerPartialTimer);
      this.answerPartialTimer = null;
      if (this.answerPartial) this.answerPartial.kept = true;
    }
    this.armSilenceTimer(MOCK_LISTENING_SILENCE_MS);
    this.broadcast();
  }

  private armSilenceTimer(delayMs: number): void {
    this.clearSilenceTimer();
    if (this.hearing !== 'ok') return;
    // On the session so the screen can count down to it. Ending a turn on a pause with no warning
    // reads as being cut off.
    this.session = { ...this.session, answerDeadline: Date.now() + delayMs };
    this.silenceTimer = setTimeout(() => {
      this.silenceTimer = null;
      if (this.spokenAnswer()) {
        void this.answerFinished();
      } else {
        void this.skipQuestion();
      }
    }, delayMs);
  }

  /**
   * Put a question on screen, and start its voice at the same moment.
   *
   * **The first sentence is synthesized before any of this is broadcast.** It used to be
   * synthesized after: the question was installed, `Speaking` went out, the renderer saw it and
   * only then asked for chunk 0 over IPC, which is a network round trip to /speak. So the words
   * appeared and the voice began a second or two later, every question - the reveal animation in
   * `streaming-question.tsx` was written to paper over exactly that gap and could not, because
   * waiting for a thing cannot make it simultaneous with the wait.
   *
   * The wait is paid in `Generating` instead, where the question's own LLM call already has a
   * spinner on screen, and the question goes up with its audio in hand. `MOCK_TTS_PRIME_MS` caps
   * it; past that this falls back to what it did before, minus the second billed synthesis - see
   * `primeFirstChunk`.
   *
   * Nothing is written or broadcast before the wait, so a session ended during it (`seq`) leaves
   * no half-installed question behind: the counter is not advanced, `finalAnswerText` still holds
   * whatever `endSession`'s resurrect branch may need, and the state is whatever it was.
   */
  private async installQuestion(
    seq: number,
    text: string,
    kind: MockQuestionKind,
    isFollowUp: boolean
  ): Promise<void> {
    // Cleared before the wait, not after: the previous question's backstop must not fire into
    // the gap this opens.
    this.clearSilenceTimer();
    const hasAudio = TTS_LANGUAGES.has(this.language);
    const chunks = hasAudio ? splitIntoSpeechChunks(text, this.language) : [];

    await this.primeFirstChunk(chunks[0]);
    if (seq !== this.sessionSeq) return;

    // A question that will be spoken is gated by the speech itself; one that will not needs the
    // candidate to say when their answer starts. See `awaitingAnswerReady`.
    this.awaitingAnswerReady = !hasAudio;
    const question: MockCurrentQuestion = {
      text,
      kind,
      hasAudio,
      isFollowUp,
      chunks,
    };

    this.finalAnswerText = '';
    this.setAnswerPartial(null);
    if (!isFollowUp) {
      this.followUpCount = 0;
      this.session = { ...this.session, questionNumber: this.session.questionNumber + 1 };
    }

    this.session = {
      ...this.session,
      currentQuestion: question,
      currentAnswerText: '',
      state: hasAudio ? MockInterviewState.Speaking : MockInterviewState.Listening,
    };
    // Not armed here for a no-audio question: the renderer gates a question with no audio behind
    // its own "I'm ready" confirmation (session.tsx), and arming the silence backstop before the
    // candidate has even said they are ready to answer starts counting down against time spent
    // reading the question, not against silence after being asked for an answer - a long question
    // could time out and auto-skip before "I'm ready" is ever clicked. `answerReady()` arms it
    // instead, at the same "candidate can now answer" moment `speechFinished`/`speechFailed` arm
    // it for a question that does have audio.
    this.broadcast();

    // Superseded by this question, whether or not it gets a hint of its own.
    this.stopLiveHint();
  }

  /**
   * Synthesize a question's first sentence ahead of putting the question on screen, so the two
   * start together. A no-op for a question with no chunks - a language with no Flux voice.
   *
   * Never throws and never rejects, because it runs inside `generateNextQuestion`'s retry loop,
   * where a throw would be read as the *question* having failed and would bill a second one.
   * A synthesis that fails is dropped rather than cached, so the renderer's own request for
   * chunk 0 goes out fresh and gets one more chance before the turn falls back to text-only.
   *
   * The promise is stored, not the bytes, and stored before the wait. That is what makes the cap
   * safe: when it expires the question goes up while this is still in flight, the renderer asks
   * for chunk 0, and `synthesizeChunk` hands back this same promise instead of starting a second
   * synthesis of the same sentence.
   */
  private async primeFirstChunk(chunk: string | undefined): Promise<void> {
    this.primedChunk = null;
    if (!chunk) return;

    const language = this.language;
    let entry: PrimedChunk | null = null;
    const request = this.api.speak({ text: chunk, language }).catch((error: unknown) => {
      console.warn('[MockInterviewService] pre-synthesis of the first chunk failed:', error);
      if (entry && this.primedChunk === entry) this.primedChunk = null;
      return null;
    });
    // Assigned synchronously, so the handler above always sees it: a rejection cannot run before
    // the current task finishes.
    entry = { text: chunk, language, request };
    this.primedChunk = entry;

    let timer: NodeJS.Timeout | undefined;
    await Promise.race([
      request,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, MOCK_TTS_PRIME_MS);
      }),
    ]);
    if (timer) clearTimeout(timer);
  }

  /** One chunk's audio, by index into the current question's `chunks`. Null if Flux has no voice. */
  async synthesizeChunk(index: number): Promise<ArrayBuffer | null> {
    const chunk = this.session.currentQuestion?.chunks[index];
    if (!chunk) return null;

    // Chunk 0 is normally already in hand, or already on its way - `installQuestion` starts it
    // before the question is broadcast. Matched on the sentence rather than the index, because a
    // stale prime and a new question share indices but never share text.
    const primed = this.primedChunk;
    if (primed && primed.text === chunk && primed.language === this.language) {
      return primed.request;
    }

    return this.api.speak({ text: chunk, language: this.language });
  }

  /** Playback of every chunk finished normally. */
  async speechFinished(): Promise<void> {
    if (this.session.state !== MockInterviewState.Speaking) return;
    this.enterListeningAfterSpeech();
  }

  /**
   * Playback failed - decode error, missing audio device, or a `synthesizeChunk` that itself
   * failed. Falls through to the text-only path for this question rather than stranding the
   * session: `hasAudio` flips to false so the question is shown whole, and the candidate may answer
   * at once.
   */
  async speechFailed(): Promise<void> {
    if (this.session.state !== MockInterviewState.Speaking) return;
    if (this.session.currentQuestion) {
      this.session = {
        ...this.session,
        currentQuestion: { ...this.session.currentQuestion, hasAudio: false },
      };
    }
    this.enterListeningAfterSpeech();
  }

  /**
   * The common tail of leaving `Speaking`, whether it ended normally or failed: move to
   * `Listening`, arm the backstop that catches a dead microphone or a candidate who never answers,
   * and tell the renderer. Split out so the one difference between `speechFinished` and
   * `speechFailed` - the `hasAudio` patch the latter applies first - is the only thing left in
   * either of them.
   */
  private enterListeningAfterSpeech(): void {
    this.setState(MockInterviewState.Listening);
    this.scheduleLiveHint();
    this.armSilenceTimer(MOCK_LISTENING_SILENCE_MS);
    this.broadcast();
  }

  /** A partial or final transcript segment of the answer in progress. */
  ingestAnswer(type: 'partial' | 'final', text: string): void {
    if (this.session.state !== MockInterviewState.Listening) return;
    // The question is on screen as text and the microphone is open, but the candidate is still
    // reading it - see `awaitingAnswerReady`. Dropped rather than buffered: what is said while
    // reading a question is not the beginning of the answer to it.
    if (this.awaitingAnswerReady) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    // A sentence whose final was lost. What comes next would replace it.
    const left = this.answerPartial;
    if (
      left &&
      Date.now() - left.at > PARTIAL_STALE_MS &&
      (left.kept || !mayBeWithdrawn(left.text)) &&
      !isSameUtterance(left.text, trimmed)
    ) {
      this.finalAnswerText = this.spokenAnswer();
    }
    this.setAnswerPartial(type === 'partial' ? trimmed : null);

    const sep = this.finalAnswerText ? transcriptSeparator(this.language) : '';

    if (type === 'final') {
      this.finalAnswerText = `${this.finalAnswerText}${sep}${trimmed}`;
      this.session = { ...this.session, currentAnswerText: this.finalAnswerText };
    } else {
      const partialSep = this.finalAnswerText ? transcriptSeparator(this.language) : '';
      this.session = {
        ...this.session,
        currentAnswerText: `${this.finalAnswerText}${partialSep}${trimmed}`,
      };
    }
    // The short deadline belongs to finals only, because the deadline's own decision does: it
    // submits when `finalAnswerText` holds something and *skips* when it does not. A partial
    // arming it therefore demoted the 60s think-time backstop to 8s on the strength of speech
    // that had not been finalised yet - and if that utterance never finalised (a dropped socket,
    // an utterance the ASR discarded) the deadline took the skip branch, recording the turn as
    // skipped and throwing away the words already on screen. A partial still re-arms the long
    // one: it is evidence the candidate is talking, which is a reason to keep waiting.
    this.armSilenceTimer(type === 'final' ? MOCK_ANSWER_SILENCE_MS : MOCK_LISTENING_SILENCE_MS);
    this.broadcast();
  }

  /** "Done answering" - evaluate the turn and advance. */
  async answerFinished(): Promise<void> {
    if (this.session.state !== MockInterviewState.Listening || !this.session.currentQuestion) {
      return;
    }
    this.clearSilenceTimer();
    this.awaitingAnswerReady = false;
    const seq = this.sessionSeq;
    const question = this.session.currentQuestion;
    const answerText = this.spokenAnswer();
    // Consumed now, not left for `installQuestion` to clear later: `endSession`'s "resurrect a
    // pending answer" branch below reads this same field, and the round trip to `evaluateTurn`
    // and then to the next `installQuestion` can take long enough for End to land in between -
    // finding this text still here and `currentQuestion` still pointing at the question it was
    // just folded into `answers` for, and pushing the identical answer a second time.
    this.clearSpokenAnswer();

    this.appendAnswer({
      question: question.text,
      kind: question.kind,
      answer: answerText,
      skipped: false,
    });
    this.setState(MockInterviewState.Evaluating);
    this.broadcast();

    let action: MockTurnAction = MockTurnAction.Next;
    let followUpQuestion = '';
    try {
      const request: EvaluateMockTurnRequest = {
        language: this.language,
        question: question.text,
        answer: answerText,
        kind: question.kind,
        follow_up_count: this.followUpCount,
      };
      const response = await this.api.evaluateTurn(request);
      if (seq !== this.sessionSeq) return;
      if (response.data) {
        action = response.data.action;
        followUpQuestion = response.data.follow_up_question;
      }
    } catch {
      // Fails forward to NEXT - a stalled session is worse than moving on one question early.
      action = MockTurnAction.Next;
    }
    if (seq !== this.sessionSeq) return;

    if (
      action === MockTurnAction.FollowUp &&
      this.followUpCount < MOCK_MAX_FOLLOW_UPS_PER_QUESTION &&
      followUpQuestion
    ) {
      this.followUpCount += 1;
      await this.installQuestion(seq, followUpQuestion, question.kind, /* isFollowUp */ true);
      return;
    }

    if (action === MockTurnAction.Finish) {
      await this.finishToScoring(seq);
      return;
    }

    await this.advanceOrScore(seq);
  }

  /**
   * The candidate confirmed they are ready to answer a question that has no audio.
   *
   * Arms the silence backstop at the moment answering can actually start, the same moment
   * `speechFinished`/`speechFailed` arm it for a question that does have audio - see the comment
   * in `installQuestion` for why arming it any earlier (when the question is merely installed,
   * before the candidate has read it) is the bug this exists to avoid.
   */
  answerReady(): void {
    if (
      this.session.state !== MockInterviewState.Listening ||
      this.session.currentQuestion?.hasAudio
    ) {
      return;
    }
    // Not for a question whose voice failed: that one was scheduled when it did.
    if (this.awaitingAnswerReady) this.scheduleLiveHint();
    this.awaitingAnswerReady = false;
    this.armSilenceTimer(MOCK_LISTENING_SILENCE_MS);
    this.broadcast();
  }

  /**
   * Record the current question as unanswered and move on. Always advances, never follows up.
   *
   * **No longer reachable from the UI.** Skip was a button on the session bar until it was
   * removed: it recorded the turn as skipped and scored it as one, which is a cost the candidate
   * could not see on a control that reads as "move past this". What is left is the one caller
   * that has to exist - the silence backstop, which reaches here when a question is met with
   * nothing at all (a dead microphone, or a candidate who has walked away). There is no IPC
   * channel for it any more, so this is internal to the state machine.
   */
  async skipQuestion(): Promise<void> {
    if (
      this.session.state !== MockInterviewState.Listening &&
      this.session.state !== MockInterviewState.Speaking
    ) {
      return;
    }
    this.clearSilenceTimer();
    this.awaitingAnswerReady = false;
    const seq = this.sessionSeq;
    const question = this.session.currentQuestion;
    // A partial the candidate had spoken but not submitted no longer applies to a question they
    // just chose to skip - left alone, it is still here (and `currentQuestion` still names this
    // same question) for the entire `advanceOrScore` round trip, which is exactly the window
    // `endSession`'s "resurrect a pending answer" branch reads from. See `answerFinished` for the
    // same fix on the submit path.
    this.clearSpokenAnswer();
    if (question) {
      this.appendAnswer({
        question: question.text,
        kind: question.kind,
        answer: '',
        skipped: true,
      });
    }
    await this.advanceOrScore(seq);
  }

  private async advanceOrScore(seq: number): Promise<void> {
    if (!this.session.setup) return;
    if (this.session.questionNumber >= this.session.setup.question_count) {
      await this.finishToScoring(seq);
      return;
    }
    this.setState(MockInterviewState.Generating);
    this.broadcast();
    await this.generateNextQuestion(seq, /* isFollowUp */ false);
  }

  private hasRealAnswers(): boolean {
    return this.session.answers.some((a) => !a.skipped && a.answer.trim().length > 0);
  }

  private async finishToScoring(seq: number): Promise<void> {
    if (seq !== this.sessionSeq) return;
    this.stopLiveHint();

    // The mock analogue of the export guard: a billed report call over a session with no real
    // answers would produce a document scoring an interview that did not happen.
    //
    // Reached without the user asking for it, though - the silence backstop skipping its way to
    // the end of a session nobody was heard in, which is what a dead microphone looks like from
    // here. Resetting silently put them back on the setup form with no explanation and nothing
    // to act on, so the reset carries the reason: `start()`'s own failure path already renders
    // `error` on that screen, and this is the same kind of dead end.
    if (!this.hasRealAnswers()) {
      const answered = this.session.answers.length > 0;
      // The hint just stopped still has a last write to make, and it would land in the empty session.
      this.hintsByTimestamp.clear();
      this.session = {
        ...initialSession(),
        error: answered ? uiStrings().mockErrors.nothingRecorded : null,
      };
      this.broadcast();
      return;
    }

    this.setState(MockInterviewState.Scoring);
    this.broadcast();
    await this.requestReport(seq);
  }

  /**
   * Ask the backend to score the session, landing on `Finished` whatever happens.
   *
   * Split out of `finishToScoring` because `retryScoring()` re-runs exactly this and nothing
   * around it - the guards, the state change and the reset-with-a-reason above all belong to
   * reaching the end of an interview, not to the request itself.
   *
   * A missing setup is a failure rather than an early return, which is what it used to be. By
   * here the state is already `Scoring`, and `Scoring` has no control that ends it except End -
   * so returning stranded the session on a spinner instead of holding the terminal-state
   * invariant this file's tests pin.
   */
  private async requestReport(seq: number): Promise<void> {
    try {
      const setup = this.session.setup;
      if (!setup) throw new Error('The interview setup is no longer available.');

      const interviewConfig = appStateService.getState().interviewConfig;
      const request: GenerateMockReportRequest = {
        language: this.language,
        setup,
        profile_data: profileForRequest(interviewConfig.profileData),
        context: interviewConfig.context,
        questions: this.session.answers.map((a) => ({ question: a.question, answer: a.answer })),
      };
      const response = await this.api.generateReport(request);
      if (seq !== this.sessionSeq) return;
      if (response.error || !response.data) {
        throw new Error(response.error?.message || 'Failed to score the interview');
      }
      this.session = {
        ...this.session,
        report: response.data,
        reportError: null,
        rescoring: false,
        // The same rule `appendAnswer` follows: a score that arrives after an export is content
        // that file does not contain. Unreachable before `retryScoring` existed - a report only
        // ever arrived before there was anything to export it from - but the report screen offers
        // Export beside the failure, so a candidate can save the answers, retry, and otherwise be
        // waved past by Done and Practise again for a score that was never written anywhere.
        exported: false,
        state: MockInterviewState.Finished,
      };
    } catch (error) {
      if (seq !== this.sessionSeq) return;
      // Logged for the same reason the question path logs its own failures: this is the end of a
      // session the candidate has paid for, and the reason it produced nothing was the one thing
      // neither the screen nor the log recorded.
      const message = describeApiError(error);
      console.error(`[MockInterviewService] scoring failed: ${message}`, error);
      this.session = {
        ...this.session,
        report: null,
        reportError: message,
        rescoring: false,
        state: MockInterviewState.Finished,
      };
    }
    this.broadcast();
  }

  /**
   * Score the session again after a failed attempt, because the candidate asked.
   *
   * The report is the only charged call in a session whose failure was terminal: the answers stay
   * on screen and stay exportable, but the score they were billed for could not be obtained by any
   * route short of paying for a whole second interview.
   *
   * Deliberately a button rather than the automatic retry `generateNextQuestion` has. A timeout on
   * this call says nothing about whether the backend finished and billed the attempt that timed
   * out, so a silent second attempt can spend twice on the candidate's behalf - and at this call's
   * deadline it would also double the wait before they are told anything at all. Asked for on a
   * screen that already has their answers on it, the spend is their decision.
   *
   * Stays on `Finished` rather than returning to `Scoring`: `Scoring` is an active session, so it
   * would re-arm the navigation lock and swap the report screen the candidate is looking at for
   * the session screen, which has no question left to show. `rescoring` carries the in-flight
   * state instead.
   */
  async retryScoring(): Promise<void> {
    if (this.session.state !== MockInterviewState.Finished) return;
    if (this.session.rescoring || !this.session.reportError) return;
    // The same guard `finishToScoring` applies before the first attempt - a billed report over a
    // session with no real answers scores an interview that did not happen.
    if (!this.hasRealAnswers()) return;

    const seq = this.sessionSeq;
    this.session = { ...this.session, rescoring: true };
    this.broadcast();
    await this.requestReport(seq);
  }

  /**
   * End the session from any point. Scores whatever was answered so far, the same as reaching
   * the last question naturally - the answers already given are worth a report, not a discard.
   */
  async endSession(): Promise<void> {
    if (!this.isActive()) return;
    this.clearSilenceTimer();
    this.awaitingAnswerReady = false;
    this.stopLiveHint();

    // Whatever the candidate has already said for the question on screen counts as an answer.
    // It was dropped: `finalAnswerText` is only folded into `answers` by `answerFinished`, so
    // ending part-way through the first answer left `hasRealAnswers()` false and the branch
    // below reset the whole session - no report, nothing to export, and the setup form back with
    // no explanation. The silence backstop already treats this same text as "Done answering",
    // which made the explicit End button the one path that threw it away.
    const pending = this.spokenAnswer();
    if (pending && this.session.currentQuestion) {
      const question = this.session.currentQuestion;
      this.clearSpokenAnswer();
      this.appendAnswer({
        question: question.text,
        kind: question.kind,
        answer: pending,
        skipped: false,
      });
    }

    // Ending *during* scoring abandons the report rather than starting another one. The control
    // bar deliberately leaves End reachable while an action is in flight - it is the way out of a
    // session that has stopped responding, and a hung report is one of the ways that happens - so
    // this is reachable, and falling through would discard the in-flight report only to bill a
    // second one for the same session. The answers are still on screen and still exportable,
    // which is what `reportError` already means everywhere else.
    if (this.session.state === MockInterviewState.Scoring) {
      this.sessionSeq += 1;
      this.session = {
        ...this.session,
        report: null,
        reportError: uiStrings().mockErrors.endedBeforeScoring,
        state: MockInterviewState.Finished,
      };
      this.broadcast();
      return;
    }

    const seq = ++this.sessionSeq;
    this.setState(MockInterviewState.Stopping);
    this.broadcast();

    if (!this.hasRealAnswers()) {
      this.session = { ...initialSession() };
      this.broadcast();
      return;
    }
    await this.finishToScoring(seq);
  }

  /**
   * Clear a finished (or never-started) session back to Idle.
   *
   * Called by both report-screen exits - "Practise again" and "Done" - so a finished session
   * cannot linger with `hasMockContent` still true after the user has moved past it, and so
   * "Practise again" never scores a new session's answers against the previous one's.
   */
  clear(): void {
    this.clearSilenceTimer();
    this.awaitingAnswerReady = false;
    this.stopLiveHint();
    this.hintsByTimestamp.clear();
    this.primedChunk = null;
    this.sessionSeq += 1;
    this.followUpCount = 0;
    this.finalAnswerText = '';
    this.setAnswerPartial(null);
    this.session = initialSession();
    this.broadcast();
  }

  getState(): MockInterviewSessionState {
    return { ...this.session };
  }

  /**
   * The language this session is actually running in - frozen at `start()`, not the live config.
   *
   * `exportMockReport` needs this rather than reading `configStore.getConfig().language` itself:
   * a `Finished` session sits on screen until the candidate navigates away or exports, and nothing
   * clears it just because the app's language setting changed in the meantime (`LanguageGroup` is
   * reachable again once the mock session stops holding the mic). Exporting with the live value
   * there would produce a report with headings in one language wrapped around a transcript and
   * questions generated in another - the exact "half-translated report" `export-labels.ts` exists
   * to prevent for the live path.
   */
  getLanguage(): Language {
    return this.language;
  }

  /**
   * Called when the candidate may start answering, which is when the question is over: the end of
   * the voice, or "I'm ready" for one that was only written. The turn never waits on it.
   */
  private scheduleLiveHint(): void {
    this.stopLiveHint();
    const seq = this.sessionSeq;
    const question = this.session.currentQuestion;
    if (!question) return;
    this.hintTimer = setTimeout(() => {
      this.hintTimer = null;
      // Already answered: it would arrive beside the next question.
      if (seq !== this.sessionSeq || this.session.state !== MockInterviewState.Listening) return;
      void this.generateLiveHint(seq, question.text);
    }, MOCK_HINT_DELAY_MS);
  }

  /**
   * Ask for the current question's hint unless there is one: hints turned on part-way through it,
   * or another try at one that failed.
   */
  requestHint(): void {
    const question = this.session.currentQuestion;
    if (!question || this.session.state !== MockInterviewState.Listening) return;
    if (this.awaitingAnswerReady || this.hintTimer) return;
    const latest = this.session.liveHints.at(-1);
    if (latest?.last_question === question.text) {
      if (latest.state !== SuggestionState.Error) return;
      this.hintsByTimestamp.delete(latest.timestamp);
    }
    void this.generateLiveHint(this.sessionSeq, question.text);
  }

  private stopLiveHint(): void {
    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.hintTimer = null;
    this.hintAbortController?.abort();
    this.hintAbortController = null;
  }

  private publishHints(seq: number): void {
    if (seq !== this.sessionSeq) return;
    this.session = { ...this.session, liveHints: Array.from(this.hintsByTimestamp.values()) };
    this.broadcast();
  }

  /**
   * Build the transcript `GenerateLiveSuggestionRequest` expects out of the session so far, ending
   * on the question just asked. Every prior turn is included, unlike the live path's rolling
   * `TRANSCRIPT_UPLOAD_LIMIT` window - a mock session runs a handful of questions, not an hour of
   * conversation, so there is nothing to trim.
   */
  private buildHintTranscripts(question: string): Transcript[] {
    const transcripts: Transcript[] = [];
    let t = 0;
    for (const a of this.session.answers) {
      transcripts.push({
        timestamp: t++,
        text: a.question,
        speaker: Speaker.Other,
        isFinal: true,
        endTimestamp: t,
        language: this.language,
      });
      if (a.answer) {
        transcripts.push({
          timestamp: t++,
          text: a.answer,
          speaker: Speaker.Self,
          isFinal: true,
          endTimestamp: t,
          language: this.language,
        });
      }
    }
    transcripts.push({
      timestamp: t++,
      text: question,
      speaker: Speaker.Other,
      isFinal: true,
      endTimestamp: t,
      language: this.language,
    });
    return transcripts;
  }

  /**
   * What the live assistant would have suggested for this question - the same request
   * `LiveSuggestionService` makes, aimed at the mock session's own history instead of the live
   * transcript, and written to `session.liveHints` rather than `AppState.liveSuggestions` so a
   * mock session never touches the live panels or `hasHistory` (see the class docstring).
   *
   * `turn_verdict` is always `Answer`: every question here is the interviewer's whole turn, never
   * an ASR fragment, so there is nothing for the backend's own classifier to resolve - unlike the
   * live path, this never reaches `NO_SUGGESTION_NEEDED`.
   *
   * No render-delay gate either. That exists on the live path to stop a card flashing onto screen
   * only to be retracted when the backend's speculative classifier suppresses the turn a moment
   * later - `Answer` skips that classifier entirely, so there is nothing here to be retracted.
   */
  private async generateLiveHint(
    seq: number,
    question: string,
    retryOf: number | null = null
  ): Promise<void> {
    const conf = configStore.getConfig();
    if (!conf.mockLiveHintsEnabled) return;

    const controller = new AbortController();
    this.hintAbortController = controller;

    const mode = conf.hintOnlyMode ? SuggestionMode.HintOnly : SuggestionMode.FullSentence;
    const timestamp = retryOf ?? Date.now();
    const hint: LiveSuggestion = {
      timestamp,
      last_question: question,
      answer: '',
      state: SuggestionState.Loading,
      error: '',
      mode,
    };
    this.hintsByTimestamp.set(timestamp, hint);
    this.publishHints(seq);

    // Once, and only while nothing has streamed, as on the live path.
    const canRetry = () =>
      retryOf === null && !hint.answer.trim() && this.hintAbortController === controller;
    let retry = false;
    let stallTimer: NodeJS.Timeout | null = null;
    // Which of the three deadlines is currently armed, so a stall can say what actually failed.
    // All three abort the same controller with the same `TimeoutError`, and reporting them with
    // one message asked the candidate to "try again" for a request that never left the machine -
    // which is the one case where trying again on the same connection cannot help.
    let stallStage: SuggestionStallStage = 'connect';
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
        transcripts: this.buildHintTranscripts(question),
        mode,
        turn_verdict: RequestTurnVerdict.Answer,
        language: this.language,
      };

      armStallTimer(SUGGESTION_CONNECT_MS, 'connect');
      const response = await this.llmApi.generateLiveSuggestions(requestBody, controller.signal);
      if (!response) throw new Error('No response from suggestion API');

      // Re-armed on the headers, which is where one deadline becomes two: everything up to here
      // is the request reaching the backend, and everything after it is the model. Measured as a
      // single budget - which is what this was - a large profile on a slow uplink spent the
      // model's allowance before the model had been asked anything, and reported the result as a
      // timeout.
      armStallTimer(LIVE_SUGGESTION_TTFB_MS, 'first-token');

      const reader = response.getReader();
      const decoder = new TextDecoder('utf-8');
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            armStallTimer(SUGGESTION_STALL_MS, 'stream');
            hint.answer += decoder.decode(value, { stream: true });
            this.publishHints(seq);
          }
        }
        if (!hint.answer.trim()) {
          retry = canRetry();
          hint.state = SuggestionState.Error;
          hint.error = uiStrings().suggestionErrors.emptyResponse;
        } else {
          hint.state = SuggestionState.Success;
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    } catch (error) {
      // Keyed on the signal rather than the error, the same way the live path reads it: an abort
      // rejects with its *reason*, so a stall surfaces as TimeoutError and a check on the error
      // itself would miss it.
      const aborted = controller.signal.aborted;
      const stalled =
        aborted &&
        controller.signal.reason instanceof Error &&
        controller.signal.reason.name === 'TimeoutError';

      if (aborted && !stalled) {
        // Superseded by the next question before this one finished streaming. Kept in the session
        // as Stopped rather than removed; the panel shows only the hint for the question on screen,
        // so this mostly decides what the session record holds.
        hint.state = SuggestionState.Stopped;
      } else {
        retry = canRetry() && (stalled ? stallStage !== 'connect' : isTransientError(error));
        hint.state = SuggestionState.Error;
        if (stalled) {
          console.warn(`[MockInterviewService] hint stalled at the ${stallStage} deadline`);
        }
        hint.error = stalled ? getStallMessage(stallStage) : getSuggestionErrorMessage(error);
      }
    } finally {
      if (stallTimer) clearTimeout(stallTimer);
      if (this.hintAbortController === controller) this.hintAbortController = null;
    }
    if (retry) return this.generateLiveHint(seq, question, timestamp);
    this.publishHints(seq);
  }
}

export const mockInterviewService = new MockInterviewService();
