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
 * What the microphone check asks the candidate to read: "Hello, we can start the interview now."
 * About two to three seconds aloud, everyday words the speech model knows, no names or numbers,
 * and no grammatical gender for the speaker to trip over.
 *
 * Typed against every other language, so a new one fails `tsc` until it has a sentence or is
 * named above. Written by Claude; wants a native-speaker pass like the UI locales.
 */
const SENTENCES: Record<Exclude<Language, NoSentenceLanguage>, string> = {
  [Language.English]: 'Hello, we can start the interview now.',
  [Language.Spanish]: 'Hola, ahora podemos empezar la entrevista.',
  [Language.German]: 'Hallo, wir können jetzt mit dem Interview beginnen.',
  [Language.French]: 'Bonjour, nous pouvons commencer l’entretien maintenant.',
  [Language.Portuguese]: 'Olá, podemos começar a entrevista agora.',
  [Language.Italian]: 'Buongiorno, possiamo iniziare il colloquio adesso.',
  [Language.Dutch]: 'Hallo, we kunnen nu met het gesprek beginnen.',
  [Language.Polish]: 'Dzień dobry, możemy teraz zacząć rozmowę.',
  [Language.Russian]: 'Здравствуйте, мы можем начать собеседование прямо сейчас.',
  [Language.Ukrainian]: 'Добрий день, ми можемо почати співбесіду зараз.',
  [Language.Czech]: 'Dobrý den, můžeme teď začít pohovor.',
  [Language.Romanian]: 'Bună ziua, putem începe interviul acum.',
  [Language.Greek]: 'Γεια σας, μπορούμε να ξεκινήσουμε τη συνέντευξη τώρα.',
  [Language.Hungarian]: 'Jó napot, most elkezdhetjük az interjút.',
  [Language.Swedish]: 'Hej, vi kan börja intervjun nu.',
  [Language.Danish]: 'Hej, vi kan starte samtalen nu.',
  [Language.Norwegian]: 'Hei, vi kan begynne intervjuet nå.',
  [Language.Finnish]: 'Hei, voimme aloittaa haastattelun nyt.',
  [Language.Turkish]: 'Merhaba, şimdi görüşmeye başlayabiliriz.',
  [Language.Hindi]: 'नमस्ते, हम अब इंटरव्यू शुरू कर सकते हैं।',
  [Language.Japanese]: 'こんにちは、面接の準備ができました。',
  [Language.Korean]: '안녕하세요, 지금 면접을 시작할 수 있습니다.',
  [Language.Chinese]: '你好，我们现在可以开始面试了。',
  [Language.Vietnamese]: 'Xin chào, chúng ta có thể bắt đầu phỏng vấn bây giờ.',
  [Language.Thai]: 'สวัสดี เราเริ่มการสัมภาษณ์ได้แล้ว',
  [Language.Indonesian]: 'Halo, kita bisa mulai wawancaranya sekarang.',
  [Language.Arabic]: 'مرحبا، يمكننا أن نبدأ المقابلة الآن.',
  [Language.Hebrew]: 'שלום, אפשר להתחיל את הראיון עכשיו.',
  [Language.Afrikaans]: 'Hallo, ons kan nou met die onderhoud begin.',
  [Language.Albanian]: 'Përshëndetje, mund ta fillojmë intervistën tani.',
  [Language.Amharic]: 'ሰላም፣ አሁን ቃለ መጠይቁን መጀመር እንችላለን።',
  [Language.Armenian]: 'Բարև, հիմա կարող ենք սկսել հարցազրույցը։',
  [Language.Assamese]: 'নমস্কাৰ, আমি এতিয়া সাক্ষাৎকাৰ আৰম্ভ কৰিব পাৰোঁ।',
  [Language.Azerbaijani]: 'Salam, indi müsahibəyə başlaya bilərik.',
  [Language.Basque]: 'Kaixo, orain elkarrizketa has dezakegu.',
  [Language.Belarusian]: 'Добры дзень, мы можам пачаць сумоўе зараз.',
  [Language.Bengali]: 'নমস্কার, আমরা এখন সাক্ষাৎকার শুরু করতে পারি।',
  [Language.Bosnian]: 'Zdravo, sada možemo početi intervju.',
  [Language.Bulgarian]: 'Здравейте, можем да започнем интервюто сега.',
  [Language.Catalan]: 'Hola, ara podem començar l’entrevista.',
  [Language.CentralKurdish]: 'سڵاو، ئێستا دەتوانین چاوپێکەوتنەکە دەست پێ بکەین.',
  [Language.Cantonese]: '你好，我哋而家可以開始面試喇。',
  [Language.ChineseTraditional]: '你好，我們現在可以開始面試了。',
  [Language.Croatian]: 'Dobar dan, sada možemo započeti intervju.',
  [Language.Estonian]: 'Tere, me võime nüüd intervjuuga alustada.',
  [Language.Galician]: 'Ola, agora podemos comezar a entrevista.',
  [Language.Georgian]: 'გამარჯობა, ახლა შეგვიძლია გასაუბრების დაწყება.',
  [Language.Gujarati]: 'નમસ્તે, આપણે હવે ઇન્ટરવ્યૂ શરૂ કરી શકીએ છીએ.',
  [Language.Hausa]: 'Sannu, yanzu za mu iya fara hirar.',
  [Language.Icelandic]: 'Halló, við getum byrjað viðtalið núna.',
  [Language.Kannada]: 'ನಮಸ್ಕಾರ, ನಾವು ಈಗ ಸಂದರ್ಶನವನ್ನು ಪ್ರಾರಂಭಿಸಬಹುದು.',
  [Language.Kazakh]: 'Сәлеметсіз бе, қазір сұхбатты бастай аламыз.',
  [Language.Kyrgyz]: 'Саламатсызбы, азыр маекти баштасак болот.',
  [Language.Latvian]: 'Labdien, mēs varam sākt interviju tagad.',
  [Language.Lithuanian]: 'Laba diena, dabar galime pradėti pokalbį.',
  [Language.Macedonian]: 'Здраво, сега можеме да го започнеме интервјуто.',
  [Language.Malay]: 'Helo, kita boleh mulakan temu duga sekarang.',
  [Language.Malayalam]: 'നമസ്കാരം, നമുക്ക് ഇപ്പോൾ അഭിമുഖം ആരംഭിക്കാം.',
  [Language.Marathi]: 'नमस्कार, आपण आता मुलाखत सुरू करू शकतो.',
  [Language.Mongolian]: 'Сайн байна уу, одоо ярилцлагаа эхэлж болно.',
  [Language.Nepali]: 'नमस्ते, हामी अब अन्तर्वार्ता सुरु गर्न सक्छौं।',
  [Language.NorthernKurdish]: 'Silav, em niha dikarin dest bi hevpeyvînê bikin.',
  [Language.Pashto]: 'سلام، موږ اوس مرکه پیلولی شو.',
  [Language.Persian]: 'سلام، الان می‌توانیم مصاحبه را شروع کنیم.',
  [Language.Punjabi]: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਅਸੀਂ ਹੁਣ ਇੰਟਰਵਿਊ ਸ਼ੁਰੂ ਕਰ ਸਕਦੇ ਹਾਂ।',
  [Language.Serbian]: 'Здраво, сада можемо да почнемо интервју.',
  [Language.Sinhala]: 'ආයුබෝවන්, අපට දැන් සම්මුඛ පරීක්ෂණය ආරම්භ කළ හැකියි.',
  [Language.Slovak]: 'Dobrý deň, teraz môžeme začať pohovor.',
  [Language.Slovenian]: 'Pozdravljeni, zdaj lahko začnemo razgovor.',
  [Language.Swahili]: 'Habari, sasa tunaweza kuanza mahojiano.',
  [Language.Tagalog]: 'Kumusta, puwede na nating simulan ang interbyu ngayon.',
  [Language.Tamil]: 'வணக்கம், நாம் இப்போது நேர்காணலைத் தொடங்கலாம்.',
  [Language.Telugu]: 'నమస్కారం, మనం ఇప్పుడు ఇంటర్వ్యూ ప్రారంభించవచ్చు.',
  [Language.Urdu]: 'السلام علیکم، ہم اب انٹرویو شروع کر سکتے ہیں۔',
  [Language.Uzbek]: 'Salom, endi suhbatni boshlashimiz mumkin.',
  [Language.Welsh]: 'Helo, gallwn ni ddechrau’r cyfweliad nawr.',
  [Language.Yoruba]: 'Ẹ n lẹ, a le bẹrẹ ifọrọwanilẹnuwo naa bayi.',
  [Language.Zulu]: 'Sawubona, singaqala inhlolokhono manje.',
};

/** The sentence to read, or null where any sentence in the language will do. */
export function micCheckSentence(language: Language): string | null {
  return (SENTENCES as Partial<Record<Language, string>>)[language] ?? null;
}
