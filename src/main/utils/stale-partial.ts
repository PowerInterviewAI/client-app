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

/**
 * Whether `next` is `stale` again, after a stall held it back, rather than something new. All of the
 * old words have to be there: "What is your experience with React" and the same with Docker differ in
 * one, and a question shown twice costs less than one that is lost.
 */
export function isSameUtterance(stale: string, next: string): boolean {
  const before = contentOf(stale);
  return before !== '' && contentOf(next).startsWith(before);
}
