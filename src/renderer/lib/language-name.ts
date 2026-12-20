import { htmlLangFor } from '@/i18n';
import { UiLanguage } from '@/types/ui-language';

/**
 * Tags `Intl.DisplayNames` names as the language offered rather than as a region. CLDR calls
 * `zh-hk` "Chinese (Hong Kong)" and `zh-tw` "Chinese (Taiwan)"; the interview languages are
 * Cantonese and Traditional Chinese.
 */
const INTL_TAG: Record<string, string> = {
  'zh-hk': 'yue',
  'zh-tw': 'zh-Hant',
};

/**
 * The interview language named in the app's own language, for use inside a sentence.
 *
 * A sentence needs the reader's word for the language: "Di algo en inglés", "Sprichst du
 * Englisch?". The endonym (`English`, `日本語`) is right on a chip or in a picker, where it is a
 * name the speaker recognises, and wrong mid-sentence, where it reads as a foreign word with the
 * wrong case and gender. When the runtime has no name for the code, an English UI falls back to
 * the English name and any other to the endonym.
 */
export function languageNameIn(
  code: string,
  uiLanguage: UiLanguage,
  option: { name: string; nativeName: string }
): string {
  const fallback = uiLanguage === UiLanguage.English ? option.name : option.nativeName;
  const tag = INTL_TAG[code] ?? code;
  try {
    // `fallback: 'none'` rather than comparing the result with the code: Electron's trimmed ICU
    // has no name for ten of the interview languages, and for some it hands back a canonicalised
    // code instead (`mhr` comes back as "chm"), which a comparison with `mhr` lets through.
    const name = new Intl.DisplayNames([htmlLangFor(uiLanguage)], {
      type: 'language',
      fallback: 'none',
    }).of(tag);
    return name || fallback;
  } catch {
    return fallback;
  }
}
