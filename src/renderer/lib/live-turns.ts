import { type LiveSuggestion, SuggestionState } from '@/types/suggestion';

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
