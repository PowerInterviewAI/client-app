import { TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS } from '../consts.js';
import { Transcript } from '../types/app-state.js';
import { classifyInterviewerTurn, TurnVerdict } from './interviewer-turn.js';
import { transcriptSeparator } from './transcript-join.js';

/**
 * Which interviewer words a question - or the live bubble - consists of.
 *
 * Interviewer speech is grouped into turns the way the transcript panel groups it: pieces within
 * the merge window run together, and a longer pause starts a new line under the same speaker. Each
 * turn is shown once, with the answer to all of it.
 *
 * It is worked out from positions in the raw interviewer finals (append-only for a session) rather
 * than read off the merged blocks. Those are cut in two by any candidate "mm-hmm", and only a
 * position can say which card a turn's words belong to: matching the text fails whenever the ASR
 * revises a word between partial and final.
 */

/**
 * When the candidate last took the floor: the end of their latest final that is more than a
 * backchannel. A candidate "mm-hmm" mid-question is not a reply and must not cut the interviewer's
 * turn in two. Speaker echo of a whole question is not caught here - it reads as a real reply,
 * which is the headphones problem (#111), not one a lexicon can solve.
 */
export function selfBoundary(selfFinals: Transcript[]): number {
  for (let i = selfFinals.length - 1; i >= 0; i--) {
    const t = selfFinals[i];
    if (classifyInterviewerTurn(t.text) !== TurnVerdict.Skip) return t.endTimestamp;
  }
  return 0;
}

function isLongPause(before: Transcript, after: Transcript): boolean {
  return after.timestamp - before.endTimestamp > TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS;
}

/**
 * Joined the way `mergeAdjacentTranscripts` joins, each piece under its own language, with a line
 * break where it would have started a new block.
 */
export function joinTranscriptText(pieces: Transcript[]): string {
  let text = '';
  let previous: Transcript | null = null;
  for (const t of pieces) {
    const piece = t.text.trim();
    if (!piece) continue;
    if (!previous) text = piece;
    else text += (isLongPause(previous, t) ? '\n' : transcriptSeparator(t.language)) + piece;
    previous = t;
  }
  return text;
}

/** Whether the words are only backchannel. Nothing at all is not a filler. */
export function isFiller(text: string): boolean {
  return text !== '' && classifyInterviewerTurn(text) === TurnVerdict.Skip;
}

/**
 * Where the interviewer's current turn starts, as a position in their finals. Doubles as the
 * turn's id: with only a partial in flight it is the position that partial will take, so the id
 * holds when its final lands.
 *
 * A turn runs from the candidate's last real reply. It also ends at a pause longer than the merge
 * window once everything before that pause has been answered - without that, a candidate whose
 * microphone is muted would have one endless turn, each answer replacing the last. `answeredEnds`
 * is every position an answer ended at and not just the furthest, because a pause inside a
 * question that was then answered as a whole must not split it afterwards.
 */
export function turnStart(
  otherFinals: Transcript[],
  boundary: number,
  answeredEnds: ReadonlySet<number>,
  partial: Transcript | null = null
): number {
  const pieces = partial ? [...otherFinals, partial] : otherFinals;
  let start = pieces.findIndex((t) => t.endTimestamp > boundary);
  if (start < 0) return otherFinals.length;

  let answered = -1;
  for (let i = start + 1; i < pieces.length; i++) {
    if (answeredEnds.has(i)) answered = i;
    if (answered <= start || !isLongPause(pieces[i - 1], pieces[i])) continue;
    // An "okay" after the answer is owed nothing, so it does not keep the turn open.
    if (answered === i || isFiller(joinTranscriptText(pieces.slice(answered, i)))) start = i;
  }
  return start;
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
