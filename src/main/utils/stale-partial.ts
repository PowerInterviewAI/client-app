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

// English, and the numerals Chinese and Japanese share. In other languages a sentence whose number was
// rewritten after a stall shows twice, which loses nothing.
const SMALL = new Map<string, number>([
  ...'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
    .split(' ')
    .map((word, n): [string, number] => [word, n]),
  ...'twenty thirty forty fifty sixty seventy eighty ninety'
    .split(' ')
    .map((word, n): [string, number] => [word, (n + 2) * 10]),
  ...[...'〇一二三四五六七八九'].map((char, n): [string, number] => [char, n]),
  ['零', 0],
  ['两', 2],
]);
const TIMES = new Map([
  ['hundred', 100],
  ['十', 10],
  ['百', 100],
  ['千', 1000],
]);
const GROUPS = new Map([
  ['thousand', 1e3],
  ['million', 1e6],
  ['billion', 1e9],
  ...[...'万萬'].map((char): [string, number] => [char, 1e4]),
  ...[...'億亿'].map((char): [string, number] => [char, 1e8]),
]);

/** The number these words say, or null when they are not one. */
function numberIn(words: string[]): number | null {
  let total = 0;
  let group = 0;
  let last = 0;
  for (const word of words) {
    const small = SMALL.get(word);
    const times = TIMES.get(word);
    const groups = GROUPS.get(word);
    if (small !== undefined) last += small;
    else if (times) {
      group += (last || 1) * times;
      last = 0;
    } else if (groups) {
      total += (group + last || 1) * groups;
      group = 0;
      last = 0;
    } else if (word !== 'and') return null;
  }
  return words.length > 0 ? total + group + last : null;
}

const figureOf = (word: string): number => Number(word.replace(/,/g, ''));

/**
 * How many words of `next` repeat all of `old`, or -1 when they do not.
 *
 * Every word has to be there, with one exception: numbers are heard as words and written as figures.
 * A figure stands for the same number between two words that did match, and for nothing else: "we had
 * ten outages" and "we had 2 outages" are two things said.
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
    if (resumes < 0 || numberIn(old.slice(at, resumes)) !== figureOf(word)) return -1;
    at = resumes;
  }
  return at === old.length ? next.length : -1;
}

const QUESTION_END = /[?？؟]$/;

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
  const repeated = repeatedWords(wordsOf(next), old);
  // "And then?" is no beginning of "And then we'll talk about the team."
  if (old.length < FEW_WORDS && QUESTION_END.test(stale.trim())) {
    return repeated === wordsOf(next).length;
  }
  if (repeated >= 0) return true;
  const content = contentOf(stale);
  return content.length >= FEW_WORDS && repeatedWords(contentOf(next), content) >= 0;
}

// What may finish a question without changing what it is about. Any other word may be its subject:
// "what do you know about" Rust. Asking again costs a few seconds, and an answer that never saw that
// word is no answer.
const ONLY_FINISHES = new Set(
  'it this that these those them there here now then please js'.split(' ')
);

// Scripts whose words are not told apart by spaces: two characters may be no more than an ending.
const UNSPACED = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]$/u;

const SENTENCE_BREAK = /(?<=[.!?؟।])\s+|(?<=[。！？])(?=.)/u;

/**
 * Whether a sentence asked about while it was arriving has since become a different question: a word it
 * may be about was added, or a question of its own ("... at peak. Why?").
 */
export function hasGrown(before: string, after: string): boolean {
  const old = wordsOf(before);
  const words = wordsOf(after);

  const sentences = after.trim().split(SENTENCE_BREAK);
  const last = sentences[sentences.length - 1];
  if (sentences.length > 1 && QUESTION_END.test(last)) {
    if (wordsOf(last).some((word) => !old.includes(word))) return true;
  }

  const repeated = repeatedWords(words, old);
  // Corrected on the way, only its length says whether more was said.
  if (repeated < 0) return words.length > old.length + 1;
  const added = words.slice(repeated).filter((word) => !ONLY_FINISHES.has(word));
  return added.every((word) => UNSPACED.test(word)) ? added.length > 2 : added.length > 0;
}
