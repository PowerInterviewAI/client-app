import { classifyInterviewerTurn, TurnVerdict } from './interviewer-turn.js';

// A word or two, and never a question. Scripts that pack a whole one into as much get a few
// characters.
const WITHDRAWABLE =
  /^(?!.*[?？؟])(?:[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]{1,3}|\p{Script=Hangul}{1,4}[.]?|(?!.*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Hangul}])(?=.{1,12}$)\S+(?:\s+\S+)?)$/u;

/**
 * Whether a partial whose final never came may be a cough the ASR heard as a word and took back.
 * Anything longer was speech, and is kept.
 */
export function mayBeWithdrawn(partial: string): boolean {
  return WITHDRAWABLE.test(partial);
}

// A figure with its separators, one character of a script written without spaces, or a word.
const WORDS =
  /\p{Nd}+(?:[.,]\p{Nd}+)+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])[\p{L}\p{M}\p{N}])+/gu;

// Turkish "İ" lowercases to an "i" and a combining dot, and is heard as either.
const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/\u0307/g, '')
    .replace(/ı/g, 'i')
    .match(WORDS) ?? [];

// Fillers come and go between a partial and its final, most often the "Um" it opens on.
const contentOf = (text: string): string[] =>
  wordsOf(text).filter((word) => classifyInterviewerTurn(word) !== TurnVerdict.Skip);

// Not a name with a digit in it: S3, K8s.
const isFigure = (word: string): boolean => /^\p{Nd}+(?:[.,]\p{Nd}+)*$/u.test(word);

// What a figure may have been heard as. English and the numerals Chinese and Japanese share: in other
// languages a sentence whose number was rewritten after a stall shows twice, which loses nothing.
const NUMBER_WORD =
  /^(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundred|thousand|million|billion|point|and|a|[〇零一二两三四五六七八九十百千万萬億亿])$/;

/**
 * How many words of `next` repeat all of `old`, or -1 when they do not.
 *
 * Every word has to be there, with one exception: numbers are heard as words and written as figures.
 * A figure stands for number words between two words that did match, and for nothing else: "we had no
 * outages" and "we had 2 outages" are two things said.
 */
function repeatedWords(next: string[], old: string[]): number {
  let at = 0;
  for (const [i, word] of next.entries()) {
    if (at === old.length) return i;
    if (word === old[at]) {
      at++;
      continue;
    }
    const resumes = isFigure(word) && i + 1 < next.length ? old.indexOf(next[i + 1], at + 1) : -1;
    if (resumes < 0 || !old.slice(at, resumes).every((w) => NUMBER_WORD.test(w))) return -1;
    at = resumes;
  }
  return at === old.length ? next.length : -1;
}

// Less than this without its fillers could be the start of anything.
const FEW_WORDS = 3;

/**
 * Whether `next` is `stale` again, after a stall held it back, rather than something new. Being alike
 * is not enough: a sentence shown twice, because some word of it was corrected, costs less than one
 * that is lost.
 */
export function isSameUtterance(stale: string, next: string): boolean {
  const old = wordsOf(stale);
  if (old.length === 0) return false;
  if (repeatedWords(wordsOf(next), old) >= 0) return true;
  const content = contentOf(stale);
  return content.length >= FEW_WORDS && repeatedWords(contentOf(next), content) >= 0;
}

// Scripts that pack a word into a character or two.
const DENSE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Hangul}]/u;
const sizeOf = (words: string[]): number =>
  [...words.join('')].reduce((size, char) => size + (DENSE.test(char) ? 4 : 1), 0);
// "it", "this". A longer word may be what the question is about: "what do you know about" Kafka.
// Asking again costs a few seconds, and an answer that never saw that word is no answer.
const FEW_LETTERS = 4;
// "Why?"
const SHORTEST_QUESTION = 3;

const SENTENCE_BREAK = /(?<=[.!?؟।])\s+|(?<=[。！？])(?=.)/u;

/**
 * Whether a sentence asked about while it was arriving has since become a different question: it went
 * on for more than an "it", or the rest is a question of their own ("... at peak. Why?").
 */
export function hasGrown(before: string, after: string): boolean {
  const old = wordsOf(before);
  const words = wordsOf(after);
  const repeated = repeatedWords(words, old);
  // Corrected on the way, only its length says what was added.
  const added = repeated >= 0 ? sizeOf(words.slice(repeated)) : sizeOf(words) - sizeOf(old);
  // Less than a word is the end of the last one.
  if (added < SHORTEST_QUESTION) return false;
  if (added > FEW_LETTERS) return true;
  const last = after.trim().split(SENTENCE_BREAK).at(-1) ?? '';
  return /[?？؟]$/.test(last) && sizeOf(wordsOf(last)) <= added;
}
