import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';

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
