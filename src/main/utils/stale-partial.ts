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

const lettersOf = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');

/**
 * Whether `next` is `stale` again, after a stall held it back, rather than something new. The ASR
 * revises the end of a sentence far more than its start, so half of the old words is enough; two
 * questions that only open alike ("Tell me about") share less.
 */
export function isSameUtterance(stale: string, next: string): boolean {
  const before = lettersOf(stale);
  const after = lettersOf(next);
  let shared = 0;
  while (shared < before.length && before[shared] === after[shared]) shared++;
  return shared * 2 >= before.length;
}
