import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';
import { Speaker, type Transcript } from '@/types/transcript';

/**
 * The live turns the panel shows. A stopped turn was superseded or cut off mid-stream: half an
 * answer is not something to read out, and in a conversation it reads as a reply that trailed
 * off. Shared with the page, whose decision to mount the panel at all has to agree with it.
 *
 * The one exception is a stopped turn that is still the newest and has text. Its replacement is
 * not on screen yet - a card appears on its first chunk or after the render delay - and dropping
 * it at once would take the answer the candidate is reading away with nothing in its place. It
 * goes as soon as anything newer renders.
 *
 * Kept out of `lib/suggestions.ts`, which tests load straight from source and so must have no
 * runtime imports.
 */
export function visibleLiveSuggestions(suggestions: LiveSuggestion[]): LiveSuggestion[] {
  const lastIndex = suggestions.length - 1;
  return suggestions.filter(
    (s, i) => s.state !== SuggestionState.Stopped || (i === lastIndex && s.answer.trim().length > 0)
  );
}

export interface LiveInterviewerTurn {
  text: string;
  /** When the latest words of it arrived, so the panel can tell speaking from finished. */
  endTimestamp: number;
}

/**
 * What the interviewer is saying that no suggestion has been requested for yet, or null.
 *
 * Read off the transcript, which carries the in-flight partial merged into its last block, so it
 * updates word by word the way the transcript panel does. It is the trailing interviewer block
 * when that block was still being spoken after the newest request started: a request is stamped
 * when it starts, and the turn it answers had ended by then. Once the candidate speaks the
 * trailing block is theirs and there is no live turn.
 *
 * A turn the ASR split is merged into the block it continues, so the text an earlier request
 * already took is dropped from the front rather than shown twice.
 */
export function liveInterviewerTurn(
  transcripts: Transcript[],
  suggestions: LiveSuggestion[]
): LiveInterviewerTurn | null {
  const last = transcripts[transcripts.length - 1];
  if (!last || last.speaker !== Speaker.Other) return null;

  const endTimestamp = last.endTimestamp ?? last.timestamp;
  const latest = suggestions[suggestions.length - 1];
  if (latest && endTimestamp <= latest.timestamp) return null;

  let text = last.text.trim();
  const taken = latest?.last_question.trim();
  if (taken && text.startsWith(taken)) text = text.slice(taken.length).trim();
  return text ? { text, endTimestamp } : null;
}
