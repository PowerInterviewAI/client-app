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

// A word, or one character of a script written without spaces.
const WORDS =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])[\p{L}\p{M}\p{N}])+/gu;

const wordsOf = (text: string): string[] => text.toLowerCase().match(WORDS) ?? [];

// Fillers come and go between a partial and its final, most often the "Um" it opens on.
const contentOf = (text: string): string[] =>
  wordsOf(text).filter((word) => classifyInterviewerTurn(word) !== TurnVerdict.Skip);

// "one hundred twenty five" is written 125.
const NUMBER_WORDS = 4;

/** Whether `next` opens with all of `old`, its numbers possibly written in figures by now. */
function opensWith(next: string[], old: string[]): boolean {
  let at = 0;
  for (const [i, word] of next.entries()) {
    if (at >= old.length) return true;
    if (word === old[at] || (at === old.length - 1 && word.startsWith(old[at]))) {
      at++;
    } else if (/\p{Nd}/u.test(word)) {
      const after = next[i + 1];
      const resumes = after === undefined ? old.length : old.indexOf(after, at + 1);
      // Going on with words that were not heard, it can only stand for the last one that was.
      if (resumes < 0 && at < old.length - 1) return false;
      const end = resumes < 0 ? old.length : resumes;
      // Figures that were heard as such are not rewritten: 25 and 30 are two things said.
      if (end - at > NUMBER_WORDS || old.slice(at, end).some((w) => /\p{Nd}/u.test(w)))
        return false;
      at = end;
    } else {
      return false;
    }
  }
  return at >= old.length;
}

/**
 * Whether `next` is `stale` again, after a stall held it back, rather than something new. All of the
 * old words have to be there, numbers aside. Likeness is not enough: "I would add a cache to the
 * database" and the same with an index differ in two, and a sentence shown twice costs less than one
 * that is lost.
 */
export function isSameUtterance(stale: string, next: string): boolean {
  const old = contentOf(stale);
  if (old.length === 0) return false;
  const words = contentOf(next);
  // Joined too, since a name may be split differently: "node js" and "Node.js", "back end".
  return words.join('').startsWith(old.join('')) || opensWith(words, old);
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
