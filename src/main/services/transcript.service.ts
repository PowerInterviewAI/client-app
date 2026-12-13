import {
  INTERVIEWER_PARTIAL_FRESH_MS,
  INTERVIEWER_TURN_SETTLE_MS,
  INTERVIEWER_UNHEARD_MS,
  LIVE_SUGGESTION_GAP_MS,
  PARTIAL_STALE_MS,
  SELF_STALL_MAX_MS,
  TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS,
} from '../consts.js';
import { configStore } from '../store/config.store.js';
import { InterviewerTurn, Speaker, Transcript } from '../types/app-state.js';
import { RequestTurnVerdict } from '../types/llm.js';
import {
  classifyInterviewerTurn,
  mayBecomeBackchannel,
  TurnVerdict,
} from '../utils/interviewer-turn.js';
import {
  endsSentence,
  type InterviewerSpan,
  interviewerSpan,
  isFiller,
  isReply,
  joinTranscriptText,
  replyEnds,
  turnStart,
  turnStarts,
  uncoveredTurns,
} from '../utils/question-span.js';
import { hasGrown, isSameUtterance, mayBeWithdrawn } from '../utils/stale-partial.js';
import { transcriptSeparator } from '../utils/transcript-join.js';
import { appStateService } from './app-state.service.js';
import { liveSuggestionService, type QuestionSpan } from './suggestion-live.service.js';

/** A question waiting to be sent, kept whole: the candidate's reply may close its turn meanwhile. */
interface HeldQuestion extends QuestionSpan {
  verdict: RequestTurnVerdict;
  /** When its last words arrived. */
  askedAt: number;
  /** Not sent before this: it may still be half of a sentence. See INTERVIEWER_TURN_SETTLE_MS. */
  readyAt: number;
}

/** An interviewer question as it stood when it was asked about. */
export interface AskedQuestion {
  text: string;
  /** Where its turn starts in the interviewer finals, or null when nothing has been asked. */
  start: number | null;
  /** How many interviewer finals there were. */
  heard: number;
  /** The words still arriving then. */
  arriving: { startedAt: number; text: string } | null;
}

export interface SaidSince {
  /** Everything but the rest of the sentence that was still arriving. */
  text: string;
  /** Whether that sentence has become more than what was asked about. */
  grew: boolean;
  /** Whether the interviewer is on another turn. */
  newTurn: boolean;
}

// Long enough to have thought about it and said something short.
const ANSWERED_AFTER_MS = 20_000;

// The question the candidate is stalling on, and the last thing said since.
const MAX_HELD = 2;
// One more when what followed is a question: the first may be a remark, and dropping one of two
// questions behind it left that question without an answer.
const MAX_HELD_QUESTIONS = 3;

/**
 * Collapse runs of same-speaker transcripts that arrived close together into one block each.
 *
 * The ASR delivers a sentence as several finals when the speaker pauses inside it, so without
 * this the request and the exported report read as a column of fragments. Anything further apart than TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS stays its own block.
 *
 * Each transcript is joined under *its own* language, which is why `Transcript` carries one. The
 * caller rebuilds this from every stored transcript on each ingest, so reading the current
 * setting once here would re-join the whole session under it: switch to Japanese an hour in and
 * every English block merged so far loses its spaces, in the report and in the transcript the next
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

  // What the interviewer said that has not been sent yet, oldest first, and the timer that looks at
  // it again.
  private held: HeldQuestion[] = [];
  private heldTimer: NodeJS.Timeout | null = null;

  // Positions in `otherTranscripts`, each an exclusive end - see `utils/question-span.ts`.
  private answeredThrough = 0;
  // Every position an answer ended at; `turnStarts` says why the furthest alone is not enough.
  private answeredEnds = new Set<number>();
  // Where the last request's question ended, whatever became of that request.
  private requestedThrough = 0;
  /** The turn those words were asked about in. */
  private requestedTurn = 0;
  // Whether that was certainly a question, rather than words that might be one.
  private requestedQuestion = false;
  // Turns started by words added to a question already asked: see `scheduleSuggestion`.
  private splits = new Set<number>();
  // The ends of the cards on screen, by turn. Several per turn: a superseded card coming off must
  // not take words off that an earlier one still shows.
  private shownEnds = new Map<number, Set<number>>();

  // When the candidate's real replies ended. Kept as they arrive rather than classified again from
  // every stored final on each partial.
  private replies: number[] = [];

  private startedAt = 0;
  private hearingTimer: NodeJS.Timeout | null = null;
  private partialTimers = new Map<Speaker, NodeJS.Timeout>();

  constructor() {
    liveSuggestionService.setQuestionTracker({
      covered: ({ turn, through }, answered, visible) => {
        if (answered) {
          this.answeredThrough = Math.max(this.answeredThrough, through);
          this.answeredEnds.add(through);
        }
        const ends = this.shownEnds.get(turn) ?? new Set<number>();
        if (visible) ends.add(through);
        else ends.delete(through);
        this.shownEnds.set(turn, ends);
        return this.interviewerTurns();
      },
    });
  }

  /**
   * Words being added to a question whose answer is on screen are drawn below it while they arrive.
   * In the question they pushed the answer down a line at a time, and back up when they turned out
   * to be a remark. Only a question, once it is whole, joins the one above.
   */
  private drawnSplits(): ReadonlySet<number> {
    const at = this.requestedThrough;
    const partial = this.otherPartialTranscript;
    if (!partial) return this.splits;
    // Anything more than an "okay" since then has been placed already, and these words go with it.
    const since = this.otherTranscripts.slice(at);
    if (since.length > 0 && !isFiller(joinTranscriptText(since))) return this.splits;
    // With the words in flight: a long pause may have ended the turn already.
    const start = turnStart(
      this.otherTranscripts,
      this.replies,
      this.answeredEnds,
      this.splits,
      partial
    );
    if (at <= start || !liveSuggestionService.hasAnswerTo(start)) return this.splits;
    return this.isAskedAndComplete(start, since[0] ?? partial)
      ? new Set([...this.splits, at])
      : this.splits;
  }

  private interviewerTurns(): InterviewerTurn[] {
    const shown = new Map<number, number>();
    for (const [turn, ends] of this.shownEnds) if (ends.size) shown.set(turn, Math.max(...ends));
    return uncoveredTurns({
      otherFinals: this.otherTranscripts,
      partial: this.otherPartialTranscript,
      replies: this.replies,
      answeredEnds: this.answeredEnds,
      splits: this.drawnSplits(),
      answeredThrough: this.answeredThrough,
      shown,
      active: this.isActive,
    });
  }

  private currentTurnStart(replies: readonly number[]): number {
    return turnStart(this.otherTranscripts, replies, this.answeredEnds, this.splits);
  }

  // The start of a sentence held up by a stall, by the start it was given when it came again.
  private firstHeardAt = new Map<number, number>();

  private startOf(t: Transcript): number {
    return this.firstHeardAt.get(t.timestamp) ?? t.timestamp;
  }

  /** The words still arriving, once they can be neither a filler nor a cough. */
  private arrivingWords(): Transcript | null {
    const partial = this.otherPartialTranscript;
    return partial && !mayBecomeBackchannel(partial.text) && !mayBeWithdrawn(partial.text)
      ? partial
      : null;
  }

  /**
   * The last thing the interviewer said that was more than a filler, as the whole turn. Words still
   * arriving count: asked about mid-question, it is that question.
   */
  currentQuestion(): AskedQuestion {
    const arriving = this.arrivingWords();
    const pieces = arriving ? [...this.otherTranscripts, arriving] : this.otherTranscripts;
    const heard = this.otherTranscripts.length;
    const asked = arriving && { startedAt: this.startOf(arriving), text: arriving.text };
    const starts = turnStarts(pieces, this.replies, this.answeredEnds, this.drawnSplits());
    let end = pieces.length;
    for (const start of starts.reverse()) {
      const text = joinTranscriptText(pieces.slice(start, end));
      if (text && !isFiller(text)) return { text, start, heard, arriving: asked };
      end = start;
    }
    return { text: '', start: null, heard, arriving: asked };
  }

  /**
   * What the interviewer has said since `asked`. By position, never by comparing text: the ASR
   * rewrites words, case and numbers between a partial and its final.
   */
  saidSince(asked: AskedQuestion): SaidSince {
    const arriving = this.arrivingWords();
    const since = this.otherTranscripts.slice(asked.heard);
    if (arriving) since.push(arriving);
    // A final keeps the start of the partial it completes.
    const isRest = (t: Transcript): boolean => this.startOf(t) === asked.arriving?.startedAt;
    const rest = since.find(isRest);
    const now = this.currentQuestion();
    return {
      text: joinTranscriptText(since.filter((t) => !isRest(t))),
      grew: rest !== undefined && hasGrown(asked.arriving?.text ?? '', rest.text),
      newTurn:
        asked.start !== null &&
        now.start !== null &&
        now.start >= asked.heard + (asked.arriving ? 1 : 0),
    };
  }

  private spanFrom(index: number, replies: readonly number[]): InterviewerSpan | null {
    return interviewerSpan(this.otherTranscripts, index, replies[replies.length - 1] ?? 0);
  }

  private addSelfFinal(transcript: Transcript): void {
    this.selfTranscripts.push(transcript);
    this.replies = replyEnds(this.selfTranscripts, this.otherTranscripts);
  }

  private isOnlyCandidateHeard(): boolean {
    return (
      this.isActive &&
      Date.now() - this.startedAt >= INTERVIEWER_UNHEARD_MS &&
      this.replies.length > 0 &&
      this.otherTranscripts.length === 0 &&
      !this.otherPartialTranscript
    );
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

    // Heard in the same millisecond, the reply came first, or these words would be before it and no
    // turn of their own.
    const lastReply = this.replies[this.replies.length - 1] ?? 0;
    if (speaker === Speaker.Other && now <= lastReply) transcript.endTimestamp = lastReply + 1;

    // Left behind: words the ASR took back, or a sentence whose final was lost on the way. Dropping
    // the second took it off the screen, out of the request and out of the report.
    const left = this.partialOf(speaker);
    if (left && now - left.endTimestamp > PARTIAL_STALE_MS) {
      // Dropped when it has come again, too: what arrives holds its words, and was said when it
      // arrives. With the old start, a reply could be put before the question it answers.
      if (mayBeWithdrawn(left.text)) {
        this.dropPartial(speaker);
      } else if (isSameUtterance(left.text, text)) {
        this.firstHeardAt.set(now, this.startOf(left));
        this.dropPartial(speaker);
      } else {
        // Answered already, and they are on to the next thing: kept, but no longer waiting.
        this.promotePartial(speaker, speaker === Speaker.Self || !this.isAnswered(left, now));
      }
    }

    if (transcript.speaker === Speaker.Self) {
      if (isFinal) {
        transcript.timestamp = this.selfPartialTranscript?.timestamp ?? transcript.timestamp;
        this.addSelfFinal(transcript);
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

    this.watchPartial(speaker);

    if (transcript.speaker === Speaker.Other && transcript.isFinal) {
      this.scheduleSuggestion();
    } else if (transcript.speaker === Speaker.Self && this.held.length > 0) {
      this.sendHeldWhenReady();
    }
    this.publish();
  }

  /** "Let me think" is no answer, unless the interviewer left it at that for long. */
  private isAnswered(question: Transcript, now: number): boolean {
    const asked = question.endTimestamp;
    const replies = this.selfTranscripts.filter((t) => t.endTimestamp > asked && isReply(t));
    const spokenMs = replies.reduce(
      (ms, t) => ms + t.endTimestamp - Math.max(t.timestamp, asked),
      0
    );
    return replies.length > 0 && (spokenMs > SELF_STALL_MAX_MS || now - asked > ANSWERED_AFTER_MS);
  }

  private partialOf(speaker: Speaker): Transcript | null {
    return speaker === Speaker.Self ? this.selfPartialTranscript : this.otherPartialTranscript;
  }

  private dropPartial(speaker: Speaker): void {
    if (speaker === Speaker.Self) this.selfPartialTranscript = null;
    else this.otherPartialTranscript = null;
  }

  private publish(): void {
    let allTranscripts = [...this.selfTranscripts, ...this.otherTranscripts];
    if (this.selfPartialTranscript) allTranscripts.push(this.selfPartialTranscript);
    if (this.otherPartialTranscript) allTranscripts.push(this.otherPartialTranscript);
    allTranscripts = allTranscripts.filter(Boolean).sort((a, b) => a.timestamp - b.timestamp);

    const cleaned = mergeAdjacentTranscripts(allTranscripts);

    appStateService.updateState({
      transcripts: cleaned,
      interviewerTurns: this.interviewerTurns(),
      onlyCandidateHeard: this.isOnlyCandidateHeard(),
    });
  }

  /**
   * Take a cough heard as a word off the screen: the ASR withdraws it without saying so. Only a word
   * or two. Anything longer was speech whose connection has died and will be kept when that shows.
   */
  private watchPartial(speaker: Speaker): void {
    clearTimeout(this.partialTimers.get(speaker));
    this.partialTimers.delete(speaker);
    const partial = this.partialOf(speaker);
    if (!partial || !mayBeWithdrawn(partial.text)) return;
    this.partialTimers.set(
      speaker,
      setTimeout(() => {
        this.dropPartial(speaker);
        this.publish();
      }, PARTIAL_STALE_MS)
    );
  }

  private clearPartialTimers(): void {
    this.partialTimers.forEach((timer) => clearTimeout(timer));
    this.partialTimers.clear();
  }

  /**
   * Decide what to do with the interviewer turn that just ended.
   *
   * Runs on the whole turn, as `turnStart` draws it, rather than the single final, so a question
   * the ASR split across two finals is classified whole. Re-arming on every final is what makes
   * that work: a fragment parks on the settle timer, and its continuation replaces the held
   * question with one taken on the complete sentence.
   *
   * Not read off the merged blocks. A question followed by a long pause and an "Okay?" is two of
   * them, the last pure backchannel; and a candidate "mm-hmm" inside a question sorts *after* it,
   * since the question's timestamp is its first partial's, which left no interviewer turn at the
   * end at all. Either one dropped a real question with no request, no card and no error.
   */
  private scheduleSuggestion(): void {
    // Words promoted from a dropped connection can be older than the candidate's "let me think".
    // That reply is weighed like any other while they wait to be sent, not taken as their answer.
    const endedAt = this.otherTranscripts[this.otherTranscripts.length - 1].endTimestamp;
    const replies = this.replies.filter((reply) => reply < endedAt);
    let start = this.currentTurnStart(replies);
    if (this.requestedThrough > start) {
      const added = this.spanFrom(this.requestedThrough, replies);
      // A filler after a question that has already been sent changes nothing about it. Classified
      // together with that question it read as a question again, and its new answer replaced the one
      // the candidate was reading.
      if (added && isFiller(added.text)) {
        console.info('[TranscriptService] filler after a requested question, ignored');
        return;
      }
      // So did any other remark: "Take your time." asked the question again. Words added to a
      // question that has been asked are a turn of their own, with an answer of their own if they
      // need one, unless they are a question too.
      // Nor are words asked about under an earlier turn asked again, when a reply heard since has
      // cut that turn in front of them.
      const isMoved = this.requestedTurn < start;
      if (added && (isMoved || (this.isAskedAndComplete(start) && !this.isQuestion(added.text)))) {
        start = this.requestedThrough;
        this.splits.add(start);
      }
    }

    const span = this.spanFrom(start, replies);
    const verdict = classifyInterviewerTurn(span?.text ?? '');

    console.info(`[TranscriptService] turn verdict=${verdict}`);

    // No request and no bubble. The NO_SUGGESTION_NEEDED sentinel still backs this up for turns the
    // lexicon cannot settle, but a turn caught here never reaches the panel at all, so nothing
    // flashes on screen and nothing is billed. A question still waiting to be sent keeps waiting:
    // "Sure." is what an interviewer says to a candidate who asked for a moment to think.
    if (verdict === TurnVerdict.Skip || !span) return;

    const same = this.held.find((h) => h.turn === start);
    // Words added to a complete question do not make it less of one.
    const answer = verdict === TurnVerdict.Answer || same?.verdict === RequestTurnVerdict.Answer;
    this.held = [
      // One that began inside this turn is in its text, now that the two are one.
      ...this.held.filter((h) => h.turn < start).flatMap((h) => this.upTo(h, start)),
      {
        turn: start,
        text: span.text,
        through: span.through,
        verdict: answer ? RequestTurnVerdict.Answer : RequestTurnVerdict.Uncertain,
        askedAt: span.endTimestamp,
        readyAt: answer ? 0 : Date.now() + INTERVIEWER_TURN_SETTLE_MS,
      },
    ];
    // The first is what the candidate is thinking about, and the last is what was just said. "Take
    // a minute, okay?" reads as a question, so not even a question takes the first one's place.
    // Remarks make room before questions do, the newest only when there is no other way: it may be a
    // request the classifier is not sure of.
    if (this.held.length > MAX_HELD) {
      const full = this.held.length > MAX_HELD_QUESTIONS;
      const end = full ? this.held.length : this.held.length - 1;
      const remark = this.held.findIndex(
        (h, i) => i > 0 && i < end && h.verdict !== RequestTurnVerdict.Answer
      );
      if (remark > 0) this.held.splice(remark, 1);
      else if (full) this.held.splice(1, 1);
    }
    this.sendHeldWhenReady();
  }

  private isQuestion(text: string): boolean {
    return classifyInterviewerTurn(text) === TurnVerdict.Answer;
  }

  /**
   * Whether what was last asked about was whole, so that words after it are not the rest of it.
   *
   * With no answer yet, asking again in full costs nothing on screen. So only a certain question
   * counts, and only after a pause: the ASR can end "Tell me about a time." with a full stop in the
   * middle of the sentence. Nor do statements, which are one introduction and stay one turn.
   */
  private isAskedAndComplete(
    turn: number,
    next: Transcript = this.otherTranscripts[this.requestedThrough]
  ): boolean {
    const last = this.otherTranscripts[this.requestedThrough - 1];
    const paused = next.timestamp - last.endTimestamp > INTERVIEWER_PARTIAL_FRESH_MS;
    if (!liveSuggestionService.hasAnswerTo(turn)) return this.requestedQuestion && paused;
    return this.requestedQuestion || paused || endsSentence(last.text);
  }

  /**
   * Send what is held, or look again once the candidate has been quiet long enough.
   *
   * Waiting rather than dropping is the point. Dropping a question because the candidate was mid-word
   * lost the answer to everyone who says "Good question, let me think" - the moment it is wanted
   * most - and nothing on screen said why. It is dropped only when they have spoken long enough to
   * be answering it themselves.
   */
  private sendHeldWhenReady(): void {
    if (this.heldTimer) clearTimeout(this.heldTimer);
    this.heldTimer = null;
    if (!this.isActive) return;

    const now = Date.now();
    // A partial that has gone quiet is treated as absent: see PARTIAL_STALE_MS.
    const partial = this.selfPartialTranscript;
    const speaking =
      partial && isReply(partial) && now - partial.endTimestamp <= PARTIAL_STALE_MS
        ? partial
        : null;
    const replies = (speaking ? [...this.selfTranscripts, speaking] : this.selfTranscripts).filter(
      isReply
    );

    this.held = this.held.filter((h) => {
      const spokenMs = replies.reduce(
        (ms, t) => ms + Math.max(0, t.endTimestamp - Math.max(t.timestamp, h.askedAt)),
        0
      );
      if (spokenMs <= SELF_STALL_MAX_MS) return true;
      console.info('[TranscriptService] question dropped, the candidate is answering it');
      // Dealt with, so an interviewer "yes" while they finish does not bring it back.
      this.markRequested(h);
      return false;
    });
    if (this.held.length === 0) return;

    const lookAgainIn = (ms: number): void => {
      this.heldTimer = setTimeout(() => this.sendHeldWhenReady(), ms);
    };

    const waitMs = speaking
      ? speaking.endTimestamp + PARTIAL_STALE_MS - now + 1
      : (replies[replies.length - 1]?.endTimestamp ?? 0) + LIVE_SUGGESTION_GAP_MS - now;
    if (waitMs > 0) {
      console.info(`[TranscriptService] question waits for the candidate, ${waitMs}ms`);
      lookAgainIn(waitMs);
      return;
    }

    // Words still arriving are very likely the rest of a sentence the ASR finalised on a pause.
    const more = this.otherPartialTranscript;
    const unfinishedUntil = more ? more.endTimestamp + INTERVIEWER_PARTIAL_FRESH_MS : 0;
    const readyAt = (h: HeldQuestion): number =>
      h.verdict === RequestTurnVerdict.Answer ? 0 : Math.max(h.readyAt, unfinishedUntil);

    // With everything before it, or the older of two would be answered under the newer.
    const upTo = this.held.map((h) => readyAt(h) <= now).lastIndexOf(true) + 1;
    const ready = this.held.slice(0, upTo);
    this.held = this.held.slice(upTo);
    if (this.held.length > 0) lookAgainIn(Math.min(...this.held.map(readyAt)) - now);

    ready
      .flatMap((h) => this.asItStands(h))
      .forEach((h, i) => {
        this.markRequested(h);
        const { turn, text, through } = h;
        // Its card is under this turn for good. The candidate's final can move where their reply
        // ended, and without this the same words became part of another turn, on screen twice.
        this.splits.add(turn);
        void liveSuggestionService.startGenerateSuggestion(
          this.conversationUpTo(h),
          h.verdict,
          { turn, text, through },
          i > 0
        );
      });
  }

  /**
   * An answer or a reply that began while these words waited can have cut their turn in two. Sent as
   * one they would be on screen twice: under the first turn, and as the new one the rest now is.
   *
   * Each part is asked about, unless it has been already. Only the last one used to be, which lost
   * the first of two questions put over a "Good question, let me think".
   */
  private asItStands(h: HeldQuestion): HeldQuestion[] {
    const cuts = turnStarts(
      this.otherTranscripts,
      this.replies,
      this.answeredEnds,
      this.splits
    ).filter((start) => start > h.turn && start < h.through);
    if (cuts.length === 0) return [h];
    return [h.turn, ...cuts].flatMap((from, i) => {
      const through = cuts[i] ?? h.through;
      // Past the cut, what was asked about before it came is on the card of the turn it was in.
      const asked = this.requestedThrough;
      const turn = i > 0 && asked > from && asked < through ? asked : from;
      if (turn !== from) this.splits.add(turn);
      const pieces = this.otherTranscripts.slice(turn, through);
      const text = joinTranscriptText(pieces);
      if (!this.hasUnasked(turn, through)) return [];
      return {
        ...h,
        turn,
        text,
        through,
        verdict: this.isQuestion(text) ? RequestTurnVerdict.Answer : RequestTurnVerdict.Uncertain,
        askedAt: pieces[pieces.length - 1].endTimestamp,
      };
    });
  }

  /** Whether these words hold any not asked about yet. An "okay" said after a question is none. */
  private hasUnasked(from: number, end: number): boolean {
    const start = Math.max(from, this.requestedThrough);
    const text = joinTranscriptText(this.otherTranscripts.slice(start, end));
    return text !== '' && !isFiller(text);
  }

  /** What is left of a held question once the words from `end` on belong to a later turn. */
  private upTo(h: HeldQuestion, end: number): HeldQuestion[] {
    if (h.through <= end) return [h];
    const pieces = this.otherTranscripts.slice(h.turn, end);
    if (!this.hasUnasked(h.turn, end)) return [];
    return [
      {
        ...h,
        text: joinTranscriptText(pieces),
        through: end,
        askedAt: pieces[pieces.length - 1].endTimestamp,
      },
    ];
  }

  private markRequested(h: HeldQuestion): void {
    if (h.through < this.requestedThrough) return;
    this.requestedThrough = h.through;
    this.requestedTurn = h.turn;
    this.requestedQuestion = h.verdict === RequestTurnVerdict.Answer;
  }

  /**
   * The conversation a request carries, ending on the words it is about, as one message. The backend
   * judges the last interviewer message, so a "Sure." said while the question waited, or split off it
   * by a pause, would be what it answered - with nothing.
   */
  private conversationUpTo({ turn, through, askedAt }: HeldQuestion): Transcript[] {
    const asked = this.otherTranscripts.slice(turn, through);
    const self = this.selfPartialTranscript
      ? [...this.selfTranscripts, this.selfPartialTranscript]
      : this.selfTranscripts;
    const before = [
      ...this.otherTranscripts.slice(0, turn),
      ...self.filter((t) => t.timestamp <= askedAt),
    ].sort((a, b) => a.timestamp - b.timestamp);
    return [
      ...mergeAdjacentTranscripts(before),
      { ...asked[0], text: joinTranscriptText(asked), endTimestamp: askedAt },
    ];
  }

  private dropHeld(): void {
    if (this.heldTimer) clearTimeout(this.heldTimer);
    this.heldTimer = null;
    this.held = [];
  }

  /**
   * Promote an in-flight partial to a final when its ASR socket drops.
   *
   * A reconnect opens a brand-new backend session, so the final for the interrupted utterance
   * is never sent. Without this the partial is orphaned: for `ch_1` it holds back every live
   * suggestion until the candidate next finishes speaking, and its text is silently overwritten
   * by the next utterance rather than kept.
   */
  handleChannelDisconnected(channelRaw: string): void {
    if (!this.isActive) return;

    const speaker = String(channelRaw).toLowerCase() === 'ch_0' ? Speaker.Other : Speaker.Self;
    const partial = this.partialOf(speaker);
    if (!partial) return;
    this.promotePartial(speaker, speaker === Speaker.Self || !this.isAnswered(partial, Date.now()));

    console.info(`[TranscriptService] promoted orphaned ${channelRaw} partial after disconnect`);
    appStateService.updateState({ interviewerTurns: this.interviewerTurns() });
  }

  private promotePartial(speaker: Speaker, ask = true): void {
    const partial = this.partialOf(speaker);
    if (!partial) return;

    // Keep the original endTimestamp. Stamping it with the current time would make this the
    // "recent self" the suggestion gate measures against, holding the next suggestion back for
    // LIVE_SUGGESTION_GAP_MS at exactly the moment the user is recovering from a dropped socket.
    partial.isFinal = true;
    clearTimeout(this.partialTimers.get(speaker));
    this.dropPartial(speaker);
    if (speaker === Speaker.Self) {
      this.addSelfFinal(partial);
      this.sendHeldWhenReady();
    } else {
      this.otherTranscripts.push(partial);
      if (ask) this.scheduleSuggestion();
    }
  }

  async start(): Promise<void> {
    this.isActive = true;
    this.startedAt = Date.now();
    this.clearHearingTimer();
    // A candidate who spoke early and then waited would otherwise never be told: nothing more
    // arrives to check it on.
    this.hearingTimer = setTimeout(() => {
      appStateService.updateState({ onlyCandidateHeard: this.isOnlyCandidateHeard() });
      // Past it, not on it: the check reads the clock, which a timer can run ahead of.
    }, INTERVIEWER_UNHEARD_MS + 1000);
  }

  async stop(): Promise<void> {
    this.isActive = false;
    // A question left held here would fire a request against a stopped session.
    this.dropHeld();
    this.clearHearingTimer();
    this.clearPartialTimers();
    // The turns stay on screen behind the save prompt; none of them is open any more.
    appStateService.updateState({
      interviewerTurns: this.interviewerTurns(),
      onlyCandidateHeard: false,
    });
  }

  clear(): void {
    this.dropHeld();
    this.clearPartialTimers();
    this.selfTranscripts = [];
    this.selfPartialTranscript = null;
    this.otherTranscripts = [];
    this.otherPartialTranscript = null;
    this.replies = [];
    this.answeredThrough = 0;
    this.answeredEnds.clear();
    this.requestedThrough = 0;
    this.requestedTurn = 0;
    this.requestedQuestion = false;
    this.splits.clear();
    this.firstHeardAt.clear();
    this.shownEnds.clear();
    appStateService.updateState({
      transcripts: [],
      interviewerTurns: [],
      onlyCandidateHeard: false,
    });
  }

  private clearHearingTimer(): void {
    if (this.hearingTimer) clearTimeout(this.hearingTimer);
    this.hearingTimer = null;
  }
}

export const transcriptService = new TranscriptService();
