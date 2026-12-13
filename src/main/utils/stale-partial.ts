import { classifyInterviewerTurn, TurnVerdict } from './interviewer-turn.js';

// A word or two, and never a question. Scripts written without spaces fit a whole one in as much, so
// there it is a few characters.
const WITHDRAWABLE =
  /^(?!.*[?？؟])(?:[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]{1,3}|(?!.*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])(?=.{1,12}$)\S+(?:\s+\S+)?)$/u;

/**
 * Whether a partial whose final never came may be a cough the ASR heard as a word and took back.
 * Anything longer was speech, and is kept.
 */
export function mayBeWithdrawn(partial: string): boolean {
  return WITHDRAWABLE.test(partial);
}

// Fillers come and go between a partial and its final, most often the "Um" it opens on.
function contentOf(text: string): string {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((word) => word && classifyInterviewerTurn(word) !== TurnVerdict.Skip)
    .join('');
}

// A word, or one character of a script written without spaces.
const WORDS =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]|[\p{L}\p{M}\p{N}]+/gu;

// How long after its last partial a sentence may still be one that was held up.
const LATE_MS = 15_000;

const wordsOf = (text: string): string[] => text.toLowerCase().match(WORDS) ?? [];

/** How much of `words` is also in `next`, from 0 to 1. */
function sharedWith(words: string[], next: string[]): number {
  const left = [...next];
  const shared = words.filter((word) => {
    const at = left.indexOf(word);
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  });
  return shared.length / words.length;
}

/**
 * Whether `next` is `stale` again, after a stall held it back, rather than something new.
 *
 * Something new opens with a partial, so a final with none of its own is the one that was held up,
 * with whatever numbers and words it corrects. A partial has to go on from where the old one stopped:
 * "What is your experience with React" and the same with Docker differ only there, and a question
 * shown twice costs less than one that is lost.
 */
export function isSameUtterance(
  stale: string,
  next: { text: string; isFinal: boolean },
  ageMs: number
): boolean {
  const before = contentOf(stale);
  if (before !== '' && contentOf(next.text).startsWith(before)) return true;
  if (ageMs > LATE_MS) return false;

  const old = wordsOf(stale);
  const words = wordsOf(next.text);
  if (old.length === 0) return false;
  const shared = sharedWith(old, words);
  if (next.isFinal) return shared > 0.5;
  // One utterance's partials only grow, give or take a number written in figures.
  const last = old[old.length - 1];
  return (
    shared >= 0.7 && words.length >= old.length - 2 && words.some((word) => word.startsWith(last))
  );
}

// Letters of one character each in a script that packs a word into one or two of them.
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const sizeOf = (text: string): number =>
  [...wordsOf(text).join('')].reduce((size, char) => size + (DENSE.test(char) ? 4 : 1), 0);
// About two words.
const FEW_LETTERS = 12;
// "Why?"
const SHORTEST_QUESTION = 3;

/**
 * Whether a sentence asked about while it was arriving has since become a different question: it went
 * on for more than a word or two, or was no question until those came ("... at peak. Why?").
 */
export function hasGrown(before: string, after: string): boolean {
  const added = sizeOf(after) - sizeOf(before);
  // Less than a word is the end of the last one, and the question mark came with the final.
  if (added < SHORTEST_QUESTION) return false;
  return (
    added > FEW_LETTERS ||
    (classifyInterviewerTurn(after) === TurnVerdict.Answer &&
      classifyInterviewerTurn(before) !== TurnVerdict.Answer)
  );
}
