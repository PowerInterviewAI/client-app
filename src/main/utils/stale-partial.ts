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

// How long after its last partial a final may still be the one that was held up.
const LATE_FINAL_MS = 15_000;

function sharesMostWords(stale: string, next: string): boolean {
  const left: string[] = next.toLowerCase().match(WORDS) ?? [];
  const words: string[] = stale.toLowerCase().match(WORDS) ?? [];
  const shared = words.filter((word) => {
    const at = left.indexOf(word);
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  });
  return shared.length * 2 > words.length;
}

/**
 * Whether `next` is `stale` again, after a stall held it back, rather than something new.
 *
 * Something new opens with a partial, so a final with none of its own is the one that was held up,
 * with whatever numbers and words it corrects. For a partial all of the old words have to be there:
 * "What is your experience with React" and the same with Docker differ in one, and a question shown
 * twice costs less than one that is lost.
 */
export function isSameUtterance(
  stale: string,
  next: { text: string; isFinal: boolean },
  ageMs: number
): boolean {
  const before = contentOf(stale);
  if (before !== '' && contentOf(next.text).startsWith(before)) return true;
  return next.isFinal && ageMs <= LATE_FINAL_MS && sharesMostWords(stale, next.text);
}
