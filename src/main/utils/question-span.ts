import { Transcript } from '../types/app-state.js';
import { classifyInterviewerTurn, TurnVerdict } from './interviewer-turn.js';
import { transcriptSeparator } from './transcript-join.js';

/**
 * Which interviewer words a question - or the live bubble - consists of.
 *
 * The panel shows each question once, under the answer it belongs to. Reading that off the merged
 * transcript blocks could not do it: blocks merge across a 5-second window, so a follow-up asked
 * right after an answer arrived glued to the question above it, and a question split by a longer
 * pause showed only its last fragment. The renderer then cut the previous question off the front
 * by string matching, which failed whenever the ASR revised a word between partial and final.
 *
 * So the span is kept here, as positions in the raw interviewer finals (append-only for a
 * session), and bounded on the other side by the last time the candidate actually took the floor.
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

/** Joined the way `mergeAdjacentTranscripts` joins: each piece under its own language. */
export function joinTranscriptText(pieces: Transcript[]): string {
  let text = '';
  for (const t of pieces) {
    const piece = t.text.trim();
    if (!piece) continue;
    text = text ? text + transcriptSeparator(t.language) + piece : piece;
  }
  return text;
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
