import { type ActionSuggestion, SuggestionState } from '@/types/suggestion';

/** The captures waiting for the next trigger travel as one entry among the answers. */
export function isPendingPrompt(s: ActionSuggestion): boolean {
  return s.state === SuggestionState.Idle || s.state === SuggestionState.Uploading;
}
