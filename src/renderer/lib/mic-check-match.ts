/**
 * Whether the microphone check has heard the candidate. No imports, so `test/mic-check.test.mjs`
 * can run it as it is.
 *
 * The check proves that this microphone, this voice and this language produce words, not that the
 * sentence was read perfectly. Accents and ASR mistakes must never fail a working microphone, so
 * the rule is lenient: a few of the sentence's words, or plainly enough speech of any kind.
 */

/** Words that must be heard before the sentence is compared at all. */
export const MIC_CHECK_MIN_WORDS = 3;

/** Share of the sentence's words that must be heard. */
export const MIC_CHECK_MIN_OVERLAP = 0.4;

/** Speech of any kind that passes on its own: someone talking this much is being heard. */
export const MIC_CHECK_ENOUGH_WORDS = 6;

export interface SentencePart {
  text: string;
  /** Normalized word, or null for spaces and punctuation. */
  word: string | null;
}

function segmenter(locale: string): Intl.Segmenter {
  try {
    return new Intl.Segmenter(locale, { granularity: 'word' });
  } catch {
    // An unknown tag (an ISO 639-3 code the runtime has no data for) throws rather than falling
    // back; word breaks from the default locale are still right for every spaced script.
    return new Intl.Segmenter(undefined, { granularity: 'word' });
  }
}

/**
 * Case, width and accents folded on both sides, so "Ẹ n lẹ" heard as "E n le" still matches. Marks
 * are removed from Indic and Thai words too, which loses nothing: both sides lose the same ones.
 */
function normalizeWord(text: string): string {
  return (
    text
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      // Armenian writes its stress, exclamation and question marks inside the word ("լսո՞ւմ"), and
      // the speech-to-text leaves them out.
      .replace(/[\u055B-\u055E]/g, '')
      // The sentences are typeset with ’ and the speech-to-text writes ', which split "l’entretien"
      // and "ddechrau’r" from what was heard.
      .replace(/[’‘ʼ`´]/g, "'")
      .toLowerCase()
  );
}

/** The sentence split for display, each word marked so it can light up once heard. */
export function sentenceParts(sentence: string, locale: string): SentencePart[] {
  return Array.from(segmenter(locale).segment(sentence), (s) => ({
    text: s.segment,
    word: s.isWordLike ? normalizeWord(s.segment) : null,
  }));
}

export function heardWords(text: string, locale: string): string[] {
  return Array.from(segmenter(locale).segment(text))
    .filter((s) => s.isWordLike)
    .map((s) => normalizeWord(s.segment));
}

/** Indexes into `parts` of the sentence's words that were heard. */
export function matchedParts(parts: SentencePart[], heard: string[]): Set<number> {
  const set = new Set(heard);
  const matched = new Set<number>();
  parts.forEach((part, index) => {
    if (part.word !== null && set.has(part.word)) matched.add(index);
  });
  return matched;
}

/** Share of the sentence's words that were heard, or null when there is no sentence to compare. */
export function matchShare(parts: SentencePart[] | null, heard: string[]): number | null {
  const sentenceWords = parts?.filter((part) => part.word !== null).length ?? 0;
  if (!parts || sentenceWords === 0) return null;
  return matchedParts(parts, heard).size / sentenceWords;
}

/** Whether enough of the sentence was heard to say the words came through in its language. */
export function matchesSentence(parts: SentencePart[] | null, heard: string[]): boolean {
  const share = matchShare(parts, heard);
  return share !== null && share >= MIC_CHECK_MIN_OVERLAP;
}

/** `parts` is null for a language with no example sentence, where any speech is enough. */
export function micCheckPassed(parts: SentencePart[] | null, heard: string[]): boolean {
  if (heard.length >= MIC_CHECK_ENOUGH_WORDS) return true;
  const sentenceWords = parts?.filter((part) => part.word !== null).length ?? 0;
  if (!parts || sentenceWords === 0) return heard.length >= MIC_CHECK_MIN_WORDS;
  if (heard.length < Math.min(MIC_CHECK_MIN_WORDS, sentenceWords)) return false;
  return matchesSentence(parts, heard);
}
