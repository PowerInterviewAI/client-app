import {
  INTERVIEWER_TURN_SETTLE_MS,
  LIVE_SUGGESTION_GAP_MS,
  SELF_PARTIAL_STALE_MS,
  TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS,
} from '../consts.js';
import { configStore } from '../store/config.store.js';
import { LiveInterviewerTurn, Speaker, Transcript } from '../types/app-state.js';
import { RequestTurnVerdict } from '../types/llm.js';
import { classifyInterviewerTurn, TurnVerdict } from '../utils/interviewer-turn.js';
import {
  type InterviewerSpan,
  interviewerSpan,
  isFiller,
  selfBoundary,
  turnStart,
} from '../utils/question-span.js';
import { transcriptSeparator } from '../utils/transcript-join.js';
import { appStateService } from './app-state.service.js';
import { liveSuggestionService } from './suggestion-live.service.js';

/**
 * Collapse runs of same-speaker transcripts that arrived close together into one block each.
 *
 * The ASR delivers a sentence as several finals when the speaker pauses inside it, so without
 * this the panel reads as a column of fragments and the interviewer-turn gate classifies half a
 * question. Anything further apart than TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS stays its own block.
 *
 * Each transcript is joined under *its own* language, which is why `Transcript` carries one. The
 * caller rebuilds this from every stored transcript on each ingest, so reading the current
 * setting once here would re-join the whole session under it: switch to Japanese an hour in and
 * every English block merged so far loses its spaces, on screen and in the transcript the next
 * suggestion request carries. The separator sits in front of the text being appended, so it is
 * that text's language that decides it.
 *
 * Exported standalone so the merge is testable on a plain array, without driving real wall-clock gaps through `ingest()`.
 */
export function mergeAdjacentTranscripts(allTranscripts: Transcript[]): Transcript[] {
  const cleaned: Transcript[] = [];
  for (const t of allTranscripts) {
    const lastIndex = cleaned.length - 1;
    if (lastIndex < 0) {
      cleaned.push({ ...t });
      continue;
    }

    const lastCleaned = cleaned[lastIndex];
    if (
      lastCleaned.speaker === t.speaker &&
      t.timestamp - lastCleaned.endTimestamp <= TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS
    ) {
      lastCleaned.text += transcriptSeparator(t.language) + t.text;
      lastCleaned.endTimestamp = t.endTimestamp;
    } else {
      cleaned.push({ ...t });
    }
  }
  return cleaned;
}

class TranscriptService {
  private isActive = false;

  private selfTranscripts: Transcript[] = [];
  private selfPartialTranscript: Transcript | null = null;
  private otherTranscripts: Transcript[] = [];
  private otherPartialTranscript: Transcript | null = null;

  private turnSettleTimer: NodeJS.Timeout | null = null;
  private latestCleaned: Transcript[] = [];

  // Positions in `otherTranscripts`, each an exclusive end - see `utils/question-span.ts`.
  // A question is always the whole turn, so these only decide whether the turn has words no card
  // shows yet: answered, on screen in a card, or a filler that will get no answer.
  private answeredThrough = 0;
  private renderedThrough = 0;
  private dismissedThrough = 0;
  // Every position an answer ended at; `turnStart` says why the furthest alone is not enough.
  private answeredEnds = new Set<number>();
  // Where the last request's question ended, whatever became of that request.
  private requestedThrough = 0;

  constructor() {
    liveSuggestionService.setQuestionTracker({
      covered: (through, answered, visible) => {
        if (answered) {
          this.answeredThrough = Math.max(this.answeredThrough, through);
          this.answeredEnds.add(through);
        }
        // Only the card that put a span on screen can take it off: a superseded request that
        // never rendered must not pull back words a still-visible card above it shows.
        if (visible) this.renderedThrough = Math.max(this.renderedThrough, through);
        else if (through === this.renderedThrough) this.renderedThrough = this.answeredThrough;
        return this.liveTurn();
      },
    });
  }

  private liveTurn(): LiveInterviewerTurn | null {
    if (!this.isActive) return null;
    const partial = this.otherPartialTranscript;
    const start = this.currentTurnStart(partial);
    const seen = Math.max(this.answeredThrough, this.renderedThrough, this.dismissedThrough);
    const unseen = this.spanFrom(Math.max(start, seen), partial);
    if (!unseen) return null;
    // An "okay" under an answer would grow its question and shrink it again, moving the answer
    // the candidate is reading twice for nothing.
    if (seen > start && this.requestedThrough > start && isFiller(unseen.text)) return null;

    const turn = this.spanFrom(start, partial);
    return turn ? { turn: start, text: turn.text, endTimestamp: turn.endTimestamp } : null;
  }

  private currentTurnStart(partial: Transcript | null = null): number {
    return turnStart(
      this.otherTranscripts,
      selfBoundary(this.selfTranscripts),
      this.answeredEnds,
      partial
    );
  }

  private spanFrom(index: number, partial: Transcript | null = null): InterviewerSpan | null {
    return interviewerSpan(
      this.otherTranscripts,
      index,
      selfBoundary(this.selfTranscripts),
      partial
    );
  }

  private dismissLiveTurn(): void {
    this.dismissedThrough = this.otherTranscripts.length;
    appStateService.updateState({ liveInterviewer: this.liveTurn() });
  }

  async ingest(channelRaw: string, typeRaw: string, textRaw: string): Promise<void> {
    if (!this.isActive) return;

    const text = String(textRaw ?? '').trim();
    if (!text) return;

    const speaker = String(channelRaw).toLowerCase() === 'ch_0' ? Speaker.Other : Speaker.Self;
    const isFinal = String(typeRaw).toLowerCase() === 'final';
    const now = Date.now();

    // Stamped as the text arrives, not read later where it is used. A mid-session switch moves
    // the setting and leaves every word already spoken in the language it was spoken in.
    const language = configStore.getConfig().language;

    const transcript: Transcript = {
      timestamp: now,
      text,
      isFinal,
      speaker,
      endTimestamp: now,
      language,
    };

    if (transcript.speaker === Speaker.Self) {
      if (isFinal) {
        transcript.timestamp = this.selfPartialTranscript?.timestamp ?? transcript.timestamp;
        this.selfTranscripts.push(transcript);
        this.selfPartialTranscript = null;
      } else if (this.selfPartialTranscript) {
        this.selfPartialTranscript.text = transcript.text;
        this.selfPartialTranscript.endTimestamp = transcript.endTimestamp;
        this.selfPartialTranscript.language = transcript.language;
      } else {
        this.selfPartialTranscript = transcript;
      }
    } else if (isFinal) {
      transcript.timestamp = this.otherPartialTranscript?.timestamp ?? transcript.timestamp;
      this.otherTranscripts.push(transcript);
      this.otherPartialTranscript = null;
    } else if (this.otherPartialTranscript) {
      this.otherPartialTranscript.text = transcript.text;
      this.otherPartialTranscript.endTimestamp = transcript.endTimestamp;
      this.otherPartialTranscript.language = transcript.language;
    } else {
      this.otherPartialTranscript = transcript;
    }

    let allTranscripts = [...this.selfTranscripts, ...this.otherTranscripts];
    if (this.selfPartialTranscript) allTranscripts.push(this.selfPartialTranscript);
    if (this.otherPartialTranscript) allTranscripts.push(this.otherPartialTranscript);
    allTranscripts = allTranscripts.filter(Boolean).sort((a, b) => a.timestamp - b.timestamp);

    const cleaned = mergeAdjacentTranscripts(allTranscripts);

    // Read by the settle timer, which fires after this call has returned and must see the turn as
    // it stands then, not as it stood when the timer was armed.
    this.latestCleaned = cleaned;

    if (transcript.speaker === Speaker.Other && transcript.isFinal) {
      this.scheduleSuggestion();
    }

    appStateService.updateState({ transcripts: cleaned, liveInterviewer: this.liveTurn() });
  }

  /**
   * Decide what to do with the interviewer turn that just ended.
   *
   * Runs on the whole turn, as `turnStart` draws it, rather than the single final, so a question
   * the ASR split across two finals is classified whole. Re-arming on every final is what makes
   * that work: a fragment parks on the settle timer, and its continuation replaces the pending
   * decision with one taken on the complete sentence.
   *
   * Not read off the merged blocks. A question followed by a long pause and an "Okay?" is two of
   * them, the last pure backchannel; and a candidate "mm-hmm" inside a question sorts *after* it,
   * since the question's timestamp is its first partial's, which left no interviewer turn at the
   * end at all. Either one dropped a real question with no request, no card and no error.
   */
  private scheduleSuggestion(): void {
    // A filler after a question that has already been sent changes nothing about it. Classified
    // together with that question it read as a question again, and its new answer replaced the one
    // the candidate was reading.
    const start = this.currentTurnStart();
    if (this.requestedThrough > start) {
      const added = this.spanFrom(this.requestedThrough);
      if (added && isFiller(added.text)) {
        console.info('[TranscriptService] filler after a requested question, ignored');
        return;
      }
    }

    this.clearTurnSettleTimer();

    const verdict = classifyInterviewerTurn(this.spanFrom(start)?.text ?? '');

    console.info(`[TranscriptService] turn verdict=${verdict}`);

    if (verdict === TurnVerdict.Skip) {
      // No request and no card. The NO_SUGGESTION_NEEDED sentinel still backs this up for turns
      // the lexicon cannot settle, but a turn caught here never reaches the panel at all, so
      // nothing flashes on screen and nothing is billed. Its words leave the live bubble too.
      this.dismissLiveTurn();
      return;
    }

    if (verdict === TurnVerdict.Answer) {
      void this.fireSuggestion(RequestTurnVerdict.Answer);
      return;
    }

    this.turnSettleTimer = setTimeout(() => {
      this.turnSettleTimer = null;
      void this.fireSuggestion(RequestTurnVerdict.Uncertain);
    }, INTERVIEWER_TURN_SETTLE_MS);
  }

  private async fireSuggestion(verdict: RequestTurnVerdict): Promise<void> {
    if (!this.isActive) return;

    const cleaned = this.latestCleaned;
    const now = Date.now();
    const lastSelf = cleaned.filter((t) => t.speaker === Speaker.Self).slice(-1)[0];

    // These two conditions are the only ways a suggestion is silently suppressed, and
    // neither surfaces anywhere. Logged so a field or local repro can distinguish
    // "the request was never made" from "the request was made and stalled".

    // A partial that has gone quiet is almost certainly orphaned by a dropped ASR socket
    // whose final never arrived. Treat it as absent rather than gating indefinitely.
    const blockedByPartial =
      !!this.selfPartialTranscript &&
      now - this.selfPartialTranscript.endTimestamp <= SELF_PARTIAL_STALE_MS;
    const selfAgeMs = lastSelf ? now - lastSelf.endTimestamp : null;
    const skipDueToRecentSelf =
      !!lastSelf && lastSelf.isFinal && selfAgeMs !== null && selfAgeMs <= LIVE_SUGGESTION_GAP_MS;

    console.info(
      `[TranscriptService] suggestion gate: blockedByPartial=${blockedByPartial}` +
        ` skipDueToRecentSelf=${skipDueToRecentSelf}` +
        ` lastSelfAgeMs=${selfAgeMs ?? 'none'}`
    );

    // Not dismissed from the bubble: unlike a Skip this is not a verdict on the words, and the
    // bubble is the one visible trace of a question this gate suppressed. It goes when the
    // candidate takes the floor.
    if (blockedByPartial || skipDueToRecentSelf) return;

    const turn = this.currentTurnStart();
    const span = this.spanFrom(turn);
    if (span) this.requestedThrough = span.through;
    await liveSuggestionService.startGenerateSuggestion(
      cleaned,
      verdict,
      span ? { turn, text: span.text, through: span.through } : null
    );
  }

  private clearTurnSettleTimer(): void {
    if (this.turnSettleTimer) {
      clearTimeout(this.turnSettleTimer);
      this.turnSettleTimer = null;
    }
  }

  /**
   * Promote an in-flight partial to a final when its ASR socket drops.
   *
   * A reconnect opens a brand-new backend session, so the final for the interrupted utterance
   * is never sent. Without this the partial is orphaned: for `ch_1` it gates every live
   * suggestion until the candidate next finishes speaking, and its text is silently overwritten
   * by the next utterance rather than kept.
   */
  handleChannelDisconnected(channelRaw: string): void {
    if (!this.isActive) return;

    const speaker = String(channelRaw).toLowerCase() === 'ch_0' ? Speaker.Other : Speaker.Self;
    const partial =
      speaker === Speaker.Self ? this.selfPartialTranscript : this.otherPartialTranscript;
    if (!partial) return;

    // Keep the original endTimestamp. Stamping it with the current time would make this the
    // "recent self" the suggestion gate measures against, suppressing the next suggestion for
    // LIVE_SUGGESTION_GAP_MS at exactly the moment the user is recovering from a dropped socket.
    partial.isFinal = true;
    if (speaker === Speaker.Self) {
      this.selfTranscripts.push(partial);
      this.selfPartialTranscript = null;
    } else {
      this.otherTranscripts.push(partial);
      this.otherPartialTranscript = null;
    }

    console.info(`[TranscriptService] promoted orphaned ${channelRaw} partial after disconnect`);
  }

  async start(): Promise<void> {
    this.isActive = true;
  }

  async stop(): Promise<void> {
    this.isActive = false;
    appStateService.updateState({ liveInterviewer: null });
    // A timer left armed here would fire a request against a stopped session. `fireSuggestion`
    // re-checks `isActive` as well, so this is belt and braces on the cheaper of the two paths.
    this.clearTurnSettleTimer();
  }

  clear(): void {
    this.clearTurnSettleTimer();
    this.selfTranscripts = [];
    this.selfPartialTranscript = null;
    this.otherTranscripts = [];
    this.otherPartialTranscript = null;
    this.latestCleaned = [];
    this.answeredThrough = 0;
    this.renderedThrough = 0;
    this.dismissedThrough = 0;
    this.answeredEnds.clear();
    this.requestedThrough = 0;
    appStateService.updateState({ transcripts: [], liveInterviewer: null });
  }
}

export const transcriptService = new TranscriptService();
