import { TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS } from '../consts.js';
import { InterviewerTurn, Transcript } from '../types/app-state.js';
import { classifyInterviewerTurn, mayBecomeBackchannel, TurnVerdict } from './interviewer-turn.js';
import { transcriptSeparator } from './transcript-join.js';

/**
 * Which interviewer words each turn on the live panel consists of.
 *
 * Pieces within the merge window run together, and a longer pause starts a new line in the same
 * turn. Each turn is shown once, with the answer to all of it when there is one.
 *
 * It is worked out from positions in the raw interviewer finals (append-only for a session) rather
 * than read off the merged blocks. Those are cut in two by any candidate "mm-hmm", and only a
 * position can say which card a turn's words belong to: matching the text fails whenever the ASR
 * revises a word between partial and final.
 */

/**
 * Whether the candidate really took the floor. A "mm-hmm" mid-question is not a reply and must not
 * cut the interviewer's turn in two.
 */
export function isReply(t: Transcript): boolean {
  return classifyInterviewerTurn(t.text) !== TurnVerdict.Skip;
}

// A candidate's final lands this soon after the interviewer's when they were only finishing off.
const REPLY_TAIL_MS = 1500;

/**
 * When each of the candidate's real replies ended, oldest first.
 *
 * One the interviewer started talking over is a reply to what came before that, so it ends where
 * they began. Its final lands after their first one, and taken as it stands it cut the question in
 * two. Only a tail: someone who talked on past the question did take the floor.
 */
export function replyEnds(selfFinals: Transcript[], otherFinals: Transcript[] = []): number[] {
  let heard = 0;
  return selfFinals
    .filter(isReply)
    .flatMap((t) => {
      while (heard < otherFinals.length && otherFinals[heard].endTimestamp < t.endTimestamp)
        heard++;
      let first = heard - 1;
      const last = otherFinals[first];
      if (
        !last ||
        last.timestamp <= t.timestamp ||
        t.endTimestamp - last.endTimestamp > REPLY_TAIL_MS
      ) {
        return [t.endTimestamp];
      }
      while (
        first > 0 &&
        otherFinals[first - 1].timestamp > t.timestamp &&
        !isLongPause(otherFinals[first - 1], otherFinals[first])
      ) {
        first--;
      }
      // Before its end too: one too short for a partial has no length, and would be left behind.
      const began = Math.min(otherFinals[first].timestamp, otherFinals[first].endTimestamp - 1);
      switch (classifyInterviewerTurn(joinTranscriptText(otherFinals.slice(first, heard)))) {
        // A "Right." said over the reply is not how the next question begins.
        case TurnVerdict.Skip:
          return [t.endTimestamp];
        // Already whole, so neither the question before it nor the one after is part of it.
        case TurnVerdict.Answer:
          return [began, t.endTimestamp];
        default:
          return [began];
      }
    })
    .sort((a, b) => a - b);
}

// A line this long gets a break at the next sentence end, so a long introduction reads as
// paragraphs rather than one block.
const PARAGRAPH_CHARS = 240;
const SENTENCE_END = /[.!?\u3002\uff01\uff1f\u061f\u0964]["'\u2019\u201d)\]]*$/;

/** Whether the words read as finished, in any language whose ASR punctuates. */
export function endsSentence(text: string): boolean {
  return SENTENCE_END.test(text);
}

function isLongPause(before: Transcript, after: Transcript): boolean {
  return after.timestamp - before.endTimestamp > TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS;
}

/**
 * Joined the way `mergeAdjacentTranscripts` joins, each piece under its own language, with a line
 * break at a long pause and where a line has grown past a paragraph.
 */
export function joinTranscriptText(pieces: Transcript[]): string {
  let text = '';
  let previous: Transcript | null = null;
  for (const t of pieces) {
    const piece = t.text.trim();
    if (!piece) continue;
    if (!previous) {
      text = piece;
    } else {
      const lineLength = text.length - (text.lastIndexOf('\n') + 1);
      const breaks =
        isLongPause(previous, t) || (lineLength >= PARAGRAPH_CHARS && SENTENCE_END.test(text));
      text += (breaks ? '\n' : transcriptSeparator(t.language)) + piece;
    }
    previous = t;
  }
  return text;
}

/** Whether the words are only backchannel. Nothing at all is not a filler. */
export function isFiller(text: string): boolean {
  return text !== '' && classifyInterviewerTurn(text) === TurnVerdict.Skip;
}

// Every partial asks this of every final again, and late in an interview there are hundreds.
const fillerFinals = new WeakMap<Transcript, boolean>();

function isFillerPiece(piece: Transcript): boolean {
  if (!piece.isFinal) return isFiller(piece.text);
  let filler = fillerFinals.get(piece);
  if (filler === undefined) {
    filler = isFiller(piece.text);
    fillerFinals.set(piece, filler);
  }
  return filler;
}

/**
 * Where each of the interviewer's turns starts, as positions in their finals. A position doubles as
 * the turn's id: a partial in flight counts as the position its final will take, so the id holds
 * when that final lands.
 *
 * A turn runs from one real candidate reply to the next. It also ends at a pause longer than the
 * merge window once everything before that pause has been answered - without that, a candidate
 * whose microphone is muted would have one endless turn, each answer replacing the last.
 * `answeredEnds` is every position an answer ended at and not just the furthest, because a pause
 * inside a question that was then answered as a whole must not split it afterwards.
 *
 * `splits` are starts decided elsewhere: words added after a question that has already been asked.
 *
 * Replies are tested against each piece's end, not its start: see `interviewerSpan`.
 */
export function turnStarts(
  pieces: Transcript[],
  replies: readonly number[],
  answeredEnds: ReadonlySet<number>,
  splits: ReadonlySet<number> = new Set()
): number[] {
  const starts: number[] = [];
  let reply = 0;
  let answered = -1;
  pieces.forEach((piece, i) => {
    let replied = false;
    while (reply < replies.length && replies[reply] < piece.endTimestamp) {
      reply++;
      replied = true;
    }
    if (answeredEnds.has(i)) answered = i;
    if (i === 0 || replied || splits.has(i)) {
      starts.push(i);
      return;
    }
    if (answered <= starts[starts.length - 1] || !isLongPause(pieces[answered - 1], piece)) return;
    // An "okay" after the answer is owed nothing, so it neither keeps the turn open, however many
    // there are, nor opens one.
    if (isFillerPiece(piece)) return;
    if (answered === i || isFiller(joinTranscriptText(pieces.slice(answered, i)))) starts.push(i);
  });
  return starts;
}

/** Where the current turn starts: the position after the finals when the candidate has the floor. */
export function turnStart(
  otherFinals: Transcript[],
  replies: readonly number[],
  answeredEnds: ReadonlySet<number>,
  splits: ReadonlySet<number> = new Set(),
  partial: Transcript | null = null
): number {
  const pieces = partial ? [...otherFinals, partial] : otherFinals;
  const last = pieces[pieces.length - 1];
  const lastReply = replies[replies.length - 1] ?? 0;
  if (!last || last.endTimestamp <= lastReply) return otherFinals.length;
  return turnStarts(pieces, replies, answeredEnds, splits).pop() ?? otherFinals.length;
}

/**
 * Every turn with words no card shows, oldest first: the one being spoken, and each earlier one
 * that got no answer, or only an answer to part of it. This is the only place the interviewer's
 * words appear on screen, so a turn is left out only when what is missing is pure backchannel.
 *
 * `shown` is how far the cards on screen reach, per turn. Not one furthest position: answering the
 * third turn says nothing about the second.
 */
export function uncoveredTurns(input: {
  otherFinals: Transcript[];
  partial: Transcript | null;
  replies: readonly number[];
  answeredEnds: ReadonlySet<number>;
  splits: ReadonlySet<number>;
  answeredThrough: number;
  shown: ReadonlyMap<number, number>;
  active: boolean;
}): InterviewerTurn[] {
  const { otherFinals, partial, replies, answeredEnds, splits, answeredThrough, shown, active } =
    input;
  const pieces = partial ? [...otherFinals, partial] : otherFinals;
  const starts = turnStarts(pieces, replies, answeredEnds, splits);
  const lastReply = replies[replies.length - 1] ?? 0;

  const turns: InterviewerTurn[] = [];
  // Words still arriving are held back while they may yet be only backchannel.
  const nothingToShow = (from: number, end: number): boolean => {
    const text = joinTranscriptText(pieces.slice(from, end));
    if (!text || isFiller(text)) return true;
    return partial !== null && end === pieces.length && mayBecomeBackchannel(text);
  };
  starts.forEach((start, k) => {
    const isLast = k === starts.length - 1;
    const end = isLast ? pieces.length : starts[k + 1];
    let shownTo = start;
    for (const [turn, through] of shown) if (turn <= start) shownTo = Math.max(shownTo, through);
    // A reply can cut a turn in two after its card was asked for. The card still shows the words past
    // the cut, so only what follows them is left to show.
    const from = shown.has(start) ? start : shownTo;

    if (nothingToShow(shownTo, end)) return;

    const own = pieces.slice(from, end);
    const endTimestamp = own[own.length - 1].endTimestamp;
    turns.push({
      turn: from,
      text: joinTranscriptText(own),
      endTimestamp,
      open:
        active &&
        isLast &&
        endTimestamp > lastReply &&
        !nothingToShow(Math.max(start, answeredThrough), end),
    });
  });
  return turns;
}

export interface InterviewerSpan {
  text: string;
  /** When its latest words arrived. */
  endTimestamp: number;
  /** Exclusive end, as a position in the interviewer finals: where the next span starts. */
  through: number;
}

/**
 * The interviewer's words from final `fromIndex` on that were still being said after `boundary`,
 * plus the in-flight partial when there is one. Null when there are none.
 *
 * Tested on each final's end, not its start. A final's start is when its first partial arrived and
 * the candidate's end is when their final arrived, which lags speech by the ASR's endpointing
 * delay - so an interviewer who starts the next question as the candidate finishes has a start
 * before the boundary, and testing that would drop the question outright.
 */
export function interviewerSpan(
  otherFinals: Transcript[],
  fromIndex: number,
  boundary: number,
  partial: Transcript | null = null
): InterviewerSpan | null {
  const pieces = otherFinals.slice(fromIndex).filter((t) => t.endTimestamp > boundary);
  if (partial && partial.endTimestamp > boundary) pieces.push(partial);
  const text = joinTranscriptText(pieces);
  if (!text) return null;
  return {
    text,
    endTimestamp: Math.max(...pieces.map((t) => t.endTimestamp)),
    through: otherFinals.length,
  };
}
