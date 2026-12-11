import type { LiveInterviewerTurn } from '@/types/app-state';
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

export interface LiveTurnGroup {
  /** Stable for the life of the turn, so replacing its answer does not remount it. */
  key: string;
  question: string;
  /** Oldest first: the answer to read, then a newer attempt that has nothing to read yet. */
  cards: LiveSuggestion[];
  /** Set while the turn has words no card shows: the time its latest words arrived. */
  speakingSince?: number;
}

const isReadable = (s: LiveSuggestion) =>
  s.state !== SuggestionState.Error && s.answer.trim().length > 0;

/**
 * The panel's turns. Cards answering the same interviewer turn are one group: the newest with
 * something to read stands, and a newer attempt still waiting or failed goes under it rather than
 * over it, so the candidate is never left without the answer they had.
 *
 * Grouped by the turn main stamped on each card, never by comparing text. A card without one, which
 * is every mock hint, is a turn of its own.
 */
export function groupLiveTurns(
  suggestions: LiveSuggestion[],
  liveTurn: LiveInterviewerTurn | null = null
): LiveTurnGroup[] {
  const runs: LiveSuggestion[][] = [];
  for (const s of visibleLiveSuggestions(suggestions)) {
    const run = runs[runs.length - 1];
    if (run && s.turn !== undefined && run[0].turn === s.turn) run.push(s);
    else runs.push([s]);
  }

  const groups = runs.map((run): LiveTurnGroup => {
    const newest = run[run.length - 1];
    const readable = run.filter(isReadable).pop();
    return {
      key: newest.turn === undefined ? `card-${newest.timestamp}` : `turn-${newest.turn}`,
      question: newest.last_question,
      cards: readable && readable !== newest ? [readable, newest] : [newest],
    };
  });

  if (liveTurn) {
    const key = `turn-${liveTurn.turn}`;
    const live = { question: liveTurn.text, speakingSince: liveTurn.endTimestamp };
    const index = groups.findIndex((g) => g.key === key);
    if (index >= 0) groups[index] = { ...groups[index], ...live };
    else groups.push({ key, cards: [], ...live });
  }
  return groups;
}
