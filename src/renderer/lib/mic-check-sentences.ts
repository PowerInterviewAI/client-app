import { Language } from '@/types/language';

/**
 * Languages with no example sentence: the same low-resource set `export-labels.ts` leaves in
 * English, for the same reason. A sentence nobody has checked can be wrong, and a wrong one fails
 * the overlap for reasons that have nothing to do with the microphone. The check asks for any
 * sentence in the language instead, and passes on words alone.
 */
type NoSentenceLanguage =
  | Language.Abkhazian
  | Language.Adyghe
  | Language.Akan
  | Language.Bodo
  | Language.Divehi
  | Language.EasternMari
  | Language.Kabardian
  | Language.Kabyle
  | Language.Kalenjin
  | Language.Kashmiri
  | Language.Kinyarwanda
  | Language.Konkani
  | Language.Luganda
  | Language.Luo
  | Language.Sindhi
  | Language.Taita
  | Language.Tswana
  | Language.Uyghur
  | Language.Venda;

/**
 * What the microphone check asks the candidate to read: "Hello, can you hear me?", the phrase people
 * already say when they test a call. About a second aloud, everyday words the speech model knows,
 * no names or numbers, and no grammatical gender for the speaker to trip over.
 *
 * Typed against every other language, so a new one fails `tsc` until it has a sentence or is
 * named above. Written by Claude; wants a native-speaker pass like the UI locales.
 */
const SENTENCES: Record<Exclude<Language, NoSentenceLanguage>, string> = {
  [Language.English]: 'Hello, can you hear me?',
  [Language.Spanish]: 'Hola, ¿me oyes bien?',
  [Language.German]: 'Hallo, können Sie mich hören?',
  [Language.French]: 'Bonjour, vous m’entendez bien ?',
  [Language.Portuguese]: 'Olá, você consegue me ouvir?',
  [Language.Italian]: 'Buongiorno, mi sente bene?',
  [Language.Dutch]: 'Hallo, kunt u mij horen?',
  [Language.Polish]: 'Dzień dobry, czy mnie słychać?',
  [Language.Russian]: 'Здравствуйте, вы меня слышите?',
  [Language.Ukrainian]: 'Добрий день, ви мене чуєте?',
  [Language.Czech]: 'Dobrý den, slyšíte mě?',
  [Language.Romanian]: 'Bună ziua, mă auziți?',
  [Language.Greek]: 'Γεια σας, με ακούτε;',
  [Language.Hungarian]: 'Jó napot, hall engem?',
  [Language.Swedish]: 'Hej, hör du mig?',
  [Language.Danish]: 'Hej, kan du høre mig?',
  [Language.Norwegian]: 'Hei, kan du høre meg?',
  [Language.Finnish]: 'Hei, kuuletko minut hyvin?',
  [Language.Turkish]: 'Merhaba, beni duyabiliyor musunuz?',
  [Language.Hindi]: 'नमस्ते, क्या आप मुझे सुन पा रहे हैं?',
  [Language.Japanese]: 'もしもし、聞こえますか？',
  [Language.Korean]: '안녕하세요, 제 목소리 들리세요?',
  [Language.Chinese]: '你好，能听到我说话吗？',
  [Language.Vietnamese]: 'Xin chào, bạn có nghe tôi nói không?',
  [Language.Thai]: 'สวัสดี ได้ยินเสียงไหม',
  [Language.Indonesian]: 'Halo, apakah Anda bisa mendengar saya?',
  [Language.Arabic]: 'مرحبا، هل تسمعني جيدا؟',
  [Language.Hebrew]: 'שלום, אתם שומעים אותי טוב?',
  [Language.Afrikaans]: 'Hallo, kan jy my goed hoor?',
  [Language.Albanian]: 'Përshëndetje, më dëgjoni mirë?',
  [Language.Amharic]: 'ሰላም፣ ድምፄ በደንብ ይሰማል ወይ?',
  [Language.Armenian]: 'Բարև, լսում եք ինձ։',
  [Language.Assamese]: 'নমস্কাৰ, আপুনি মোক শুনিব পাইছেনে?',
  [Language.Azerbaijani]: 'Salam, məni yaxşı eşidirsiniz?',
  [Language.Basque]: 'Kaixo, entzuten didazu ondo?',
  [Language.Belarusian]: 'Добры дзень, вы мяне чуеце?',
  [Language.Bengali]: 'নমস্কার, আপনি কি আমাকে শুনতে পাচ্ছেন?',
  [Language.Bosnian]: 'Zdravo, čujete li me?',
  [Language.Bulgarian]: 'Здравейте, чувате ли ме?',
  [Language.Catalan]: 'Hola, em sents bé?',
  [Language.CentralKurdish]: 'سڵاو، دەنگم بە باشی دەبیستیت؟',
  [Language.Cantonese]: '你好，聽唔聽到我講嘢呀？',
  [Language.ChineseTraditional]: '你好，能聽到我說話嗎？',
  [Language.Croatian]: 'Dobar dan, čujete li me?',
  [Language.Estonian]: 'Tere, kas te kuulete mind?',
  [Language.Galician]: 'Ola, óesme ben agora?',
  [Language.Georgian]: 'გამარჯობა, კარგად გესმით ჩემი ხმა?',
  [Language.Gujarati]: 'નમસ્તે, શું તમે મને સાંભળી શકો છો?',
  [Language.Hausa]: 'Sannu, kuna jin muryata sosai?',
  [Language.Icelandic]: 'Halló, heyrirðu í mér?',
  [Language.Kannada]: 'ನಮಸ್ಕಾರ, ನಿಮಗೆ ನನ್ನ ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿದೆಯೇ?',
  [Language.Kazakh]: 'Сәлеметсіз бе, мені естіп тұрсыз ба?',
  [Language.Kyrgyz]: 'Саламатсызбы, мени угуп жатасызбы?',
  [Language.Latvian]: 'Labdien, vai jūs mani dzirdat?',
  [Language.Lithuanian]: 'Laba diena, ar girdite mane?',
  [Language.Macedonian]: 'Здраво, дали ме слушате?',
  [Language.Malay]: 'Helo, boleh dengar saya?',
  [Language.Malayalam]: 'നമസ്കാരം, എന്റെ ശബ്ദം കേൾക്കാമോ?',
  [Language.Marathi]: 'नमस्कार, तुम्हाला माझा आवाज ऐकू येतोय का?',
  [Language.Mongolian]: 'Сайн байна уу, намайг сонсож байна уу?',
  [Language.Nepali]: 'नमस्ते, के तपाईं मलाई सुन्न सक्नुहुन्छ?',
  [Language.NorthernKurdish]: 'Silav, tu min dibihîzî?',
  [Language.Pashto]: 'سلام، زما غږ اورئ؟',
  [Language.Persian]: 'سلام، صدای من را می‌شنوید؟',
  [Language.Punjabi]: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਕੀ ਤੁਹਾਨੂੰ ਮੇਰੀ ਆਵਾਜ਼ ਆ ਰਹੀ ਹੈ?',
  [Language.Serbian]: 'Здраво, да ли ме чујете?',
  [Language.Sinhala]: 'ආයුබෝවන්, මගේ කටහඬ ඇහෙනවාද?',
  [Language.Slovak]: 'Dobrý deň, počujete ma?',
  [Language.Slovenian]: 'Pozdravljeni, ali me dobro slišite?',
  [Language.Swahili]: 'Habari, unaweza kunisikia vizuri?',
  [Language.Tagalog]: 'Kumusta, naririnig mo ba ako?',
  [Language.Tamil]: 'வணக்கம், என் குரல் கேட்கிறதா?',
  [Language.Telugu]: 'నమస్కారం, నా మాట వినిపిస్తోందా?',
  [Language.Urdu]: 'السلام علیکم، کیا آپ مجھے سن سکتے ہیں؟',
  [Language.Uzbek]: 'Salom, meni yaxshi eshityapsizmi?',
  [Language.Welsh]: 'Helo, allwch chi fy nghlywed i?',
  [Language.Yoruba]: 'Ẹ n lẹ, ṣe ẹ n gbọ mi?',
  [Language.Zulu]: 'Sawubona, uyakwazi ukungizwa kahle?',
};

/** The sentence to read, or null where any sentence in the language will do. */
export function micCheckSentence(language: Language): string | null {
  return (SENTENCES as Partial<Record<Language, string>>)[language] ?? null;
}
