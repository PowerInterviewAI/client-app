import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';
import { Speaker, type Transcript } from '@/types/transcript';

/**
 * The live turns the panel shows. A stopped turn was superseded or cut off mid-stream: half an
 * answer is not something to read out, and in a conversation it reads as a reply that trailed
 * off. Shared with the page, whose decision to mount the panel at all has to agree with it.
 *
 * Kept out of `lib/suggestions.ts`, which tests load straight from source and so must have no
 * runtime imports.
 */
export function visibleLiveSuggestions(suggestions: LiveSuggestion[]): LiveSuggestion[] {
  return suggestions.filter((s) => s.state !== SuggestionState.Stopped);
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
export function liveInterviewerText(
  transcripts: Transcript[],
  suggestions: LiveSuggestion[]
): string | null {
  const last = transcripts[transcripts.length - 1];
  if (!last || last.speaker !== Speaker.Other) return null;

  const latest = suggestions[suggestions.length - 1];
  if (latest && (last.endTimestamp ?? last.timestamp) <= latest.timestamp) return null;

  let text = last.text.trim();
  const taken = latest?.last_question.trim();
  if (taken && text.startsWith(taken)) text = text.slice(taken.length).trim();
  return text || null;
}
