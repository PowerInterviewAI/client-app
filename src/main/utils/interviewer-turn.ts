/**
 * Deterministic first stage of the "does this interviewer turn need an answer?" gate.
 *
 * The `NO_SUGGESTION_NEEDED` sentinel is the last stage, not the first. By the time it fires the
 * request has already uploaded the profile, the context and up to 60 transcripts, engaged the
 * model, and rendered a pending card that then has to be retracted on screen. A turn that is only
 * "mhm" costs exactly what a real question costs. This runs in-process on the merged turn text, in
 * microseconds, before any of that.
 *
 * Precision, not recall, is what this stage optimises for. A missed filler costs one request; a
 * skipped question costs the candidate the answer they were waiting for, and fails silently
 * mid-interview. So `Skip` is returned only when the backchannel lexicon consumes the turn
 * *entirely*; anything it does not fully consume falls through for the model to judge.
 */

export enum TurnVerdict {
  /** Pure backchannel or non-speech. No request, no card. */
  Skip = 'skip',
  /** A complete question or directive. Generate now, without waiting for the turn to settle. */
  Answer = 'answer',
  /** Could be either, or could be half a sentence. Let the turn settle, then generate. */
  Uncertain = 'uncertain',
}

/** Transcribed non-speech events: `[laugh]`, `(inaudible)`, `<noise>`. */
const NON_LEXICAL = /[[(<][^\])>]*[\])>]/g;

const TERMINAL_PUNCTUATION = /[.!?]["')\]]*\s*$/;

/**
 * Question marks that are not `?`.
 *
 * Japanese and Chinese use the fullwidth form, Arabic and Persian the mirrored one, Greek the
 * semicolon. They are folded to `?` in `normalize` so the completeness check below reads them the
 * same way it reads an English one - which is worth doing because it is the difference between
 * answering a finished question immediately and making it wait out the settle timer first.
 */
const FOREIGN_QUESTION_MARKS = /[？؟;]/g;

/**
 * Any letter, in any script.
 *
 * `normalize` reduces a turn to ASCII, which is right for an English lexicon and wrong as a test
 * for whether anything was said: a Japanese question reduces to nothing at all. This tells the
 * two apart.
 */
const ANY_LETTER = /\p{L}/u;

/**
 * A letter the backchannel lexicon cannot have read.
 *
 * `normalize` blanks every non-ASCII character, so the lexicon only ever matches against Latin
 * residue. Script rather than codepoint is the right test: an accented Latin letter is part of a
 * word the lexicon *does* read - blanking the umlaut in "Ähm" and matching "hm" is a correct
 * consumption - while a Han, Cyrillic, Greek, Arabic, Hebrew, Thai or Devanagari letter is
 * content it never saw.
 */
const NON_LATIN_LETTER = /(?!\p{Script=Latin})\p{L}/u;

/**
 * What a question or a request looks like when the ASR ended it with a full stop.
 *
 * By shape, not by word. Any "which", "where" or "should" anywhere used to be enough, and those are
 * in nearly every statement an interviewer makes. "It should take about forty minutes." went out as
 * a certain question, which tells the backend to skip its own check and cancels whatever request is
 * still waiting: an introduction was answered a sentence at a time, and "Sure, I know what it's
 * like." lost the answer to the question before it. Whatever these miss is "Uncertain": a short
 * wait, and the backend decides.
 */
const WH = '(?:what|why|how|when|where|who|which|whose|whom)';
const AUX = '(?:do|does|did|is|are|was|were|would|will|can|could|should|have|has|had)';

const OPENS_WITH_WH = new RegExp(`^${WH}\\b`);

// "Do it however you like." "Have the diagram ready." Only a question mark makes one a question.
const TO_DO_SO = '(?:do|have) (?:it|that|this|the|your|any)\\b';
const OPENS_WITH_DO = new RegExp(`^${TO_DO_SO}`);

// From the start of a sentence.
const SENTENCE_CUES = [
  // "How did that go", "What is a closure". Not "Which is why we moved", nor "What is important to us
  // is ownership".
  new RegExp(`^(?!which |what (?:\\S+ ){2,}(?:is|was)\\b)${WH} ${AUX}\\b`),
  /^(?:what|who|how|where)'s (?:your|the|a|an|that|it)\b/,
  // "Should you need a break" is an offer.
  new RegExp(
    `^(?!should you (?:need|have|want|wish|feel|get|prefer)\\b|${TO_DO_SO})${AUX} (?:you|your|we|they|he|she|it|that|this|the|there|any|anyone)\\b`
  ),
  /^(?:what|how) about\b/,
  /^why(?: \S+){1,3}$/,
  /^how (?:many|much)(?: \S+){0,3} (?:do|does|did|is|are|was|were|have|has|had)\b/,
  /^what (?:made|makes|brings|brought|interests|interested|motivates|motivated|attracted|drew) you\b/,
  /^what (?:happens|happened|went)\b/,
  /^why don't you\b/,
  /^any questions for (?:me|us)\b/,
];

const ASK =
  '(?:(?:tell|walk|talk|show|teach|run) (?:me|us)|take (?:me|us) through|walk through' +
  '|give (?:me|us)(?! (?:\\S+ ){0,3}?(?:minutes?|seconds?|secs?|moments?)\\b)|give an example' +
  '|talk (?:to (?:me|us) )?about|describe|explain|elaborate|expand on|help (?:me|us) understand' +
  '|share (?:a|an|one|some|your)|introduce yourself|define' +
  '|(?:design|implement|write|build|reverse) (?:a|an|the)' +
  "|compare|discuss|let's (?:talk|hear|discuss|start with your)(?!.* (?:later|after|first|at the end)\\b)" +
  '|go ahead and)';

const OPENS_WITH_ASK = new RegExp(`^${ASK}\\b`);

// What can stand before one: "If you could, explain it." Anything longer is more likely the start of
// a list, and "We'll meet the team, discuss the role, and finish early." asks for nothing.
const BEFORE_ASK =
  /^(?:(?!.*(?:'ll| will)\b)(?:if|when|for|in|on|at|with|given|suppose|imagine|assuming|after|before|since|as)\b.*|\S+(?: \S+)?)$/;

// From the start of any clause, whatever is before it.
const CLAUSE_CUES = [
  /^(?:tell|walk|talk|take) (?:me|us)\b/,
  /^you can (?:tell|walk|talk|take) (?:me|us) (?:about|through)\b/,
  // Not "What impressed us was your work".
  new RegExp(
    `^(?!which is |what (?:\\S+ ){1,4}?(?:is|was) your\\b)${WH} (?:\\S+ ){0,4}?${AUX} (?:you|your)\\b`
  ),
  new RegExp(`^(?!should |${TO_DO_SO})${AUX} (?:you|your)\\b`),
  /^(?:i|we)(?:'d| would) (?:like|love) to (?:hear|know|understand)\b/,
];

// Anywhere: "I'd like you to describe a conflict." Not "I like how you explain things", nor "The role
// requires you to explain ideas".
const REQUEST = new RegExp(
  `\\b(?:(?:like|love|want|ask|asking) (?:for )?you to|you (?:could|just|please)) (?:(?:just|briefly|please|quickly) )*${ASK}\\b` +
    `|\\b(?:start|begin) (?:off )?(?:by|with) telling (?:me|us)\\b`
);

// Politeness and connectives in front of any of them.
const LEAD_IN =
  /^(?:(?:please|just|maybe|perhaps|briefly|quickly|first|next|finally|and|so|but|then|now|well|also|okay|ok) )+/;

/** Whether a finished turn asks for something, with no question mark to say so. */
function asksSomething(raw: string): boolean {
  return raw.split(/(?<=[.!?])\s+/).some((sentence) => {
    const clauses = sentence
      .split(/[,:]/)
      .map((c) => stripLeadingBackchannel(normalize(c).split(' ')).join(' ').replace(LEAD_IN, ''))
      .filter(Boolean);
    const whole = clauses.join(' ');
    return (
      // "What made you leave? Take your time."
      (sentence.endsWith('?') && (OPENS_WITH_WH.test(whole) || OPENS_WITH_DO.test(whole))) ||
      SENTENCE_CUES.some((cue) => cue.test(whole)) ||
      clauses.some((c) => CLAUSE_CUES.some((cue) => cue.test(c))) ||
      clauses.some(
        (c, i) =>
          OPENS_WITH_ASK.test(c) && clauses.slice(0, i).every((before) => BEFORE_ASK.test(before))
      ) ||
      REQUEST.test(whole)
    );
  });
}

/**
 * The same acknowledgements in other languages, as whole words.
 *
 * Both speakers make them all through an interview, and read as speech each one did damage the
 * English ones did not: a candidate's "Ja." cut the interviewer's question in two, with an answer to
 * each half, and an interviewer's put another bubble on screen every few seconds of an answer. One
 * list for every language, since a turn made of nothing else asks for nothing in any of them. A word
 * that means something else in another offered language is left out: Polish "no" is "yes".
 */
const ACKNOWLEDGEMENTS = new Set(
  (
    'aha ah ahh eh ehm em euh äh ähm öh öhm hmhm mhm hm hmm mm ' +
    // German, Dutch, Scandinavian
    'ja jaja jap jo joa genau gut sehr klar alles richtig stimmt verstehe super danke vielen dank ' +
    'wirklich echt interessant spannend toll oder prima schön goed precies duidelijk prima bedankt jeg jep nå okej precis bra tack tak takk ' +
    'selvfølgelig ach so in ordnung heel ' +
    // French, Spanish, Portuguese, Italian, Romanian, Catalan
    "oui ouais d'accord vraiment intéressant génial excellent voilà bien très parfait merci beaucoup exactement bon " +
    'sí si verdad interesante genial excelente claro vale bueno muy perfecto exacto gracias muchas entiendo ' +
    'sim certo verdade interessante né tá tudo bem muito ótimo perfeito obrigado obrigada entendi isso exato ' +
    'sì vero davvero ottimo va bene certo capito perfetto esatto grazie molto da bine desigur perfect ' +
    // Polish, Czech, Slovak, Hungarian, Finnish, Turkish, Indonesian, Vietnamese
    'tak dobrze jasne rozumiem dziękuję dobra ano jasně dobře rozumím děkuji áno dobre igen értem ' +
    'joo juu niin kyllä kiitos evet tamam anladım peki teşekkürler iya ya baik oke vâng dạ ừ ' +
    // Russian, Ukrainian, Bulgarian, Greek
    'правда интересно здорово прекрасно всё все очень ладно да ага угу так хорошо понятно ясно конечно спасибо верно точно отлично понял поняла добре ' +
    'дякую зрозуміло добър ναι εντάξει ωραία ευχαριστώ μάλιστα ' +
    // Arabic, Persian, Hebrew, Hindi
    'نعم أجل طيب تمام حسنا شكرا بله خوب ممنون כן בסדר תודה נכון אוקיי हाँ हां जी अच्छा ठीक है धन्यवाद'
  ).split(' ')
);

// Written without spaces between words, so a run of them is one "word". No entry may be a run of
// others: the ASR can repeat itself, and an ambiguous list takes exponential time on that.
const UNSPACED_UNITS = (
  'はい|ええ|うん|そう|なん|です|ね|なるほど|そうですか|そうなんですか|本当ですか|へえ|へー|確かに|いい|素晴らしい|面白い|承知しました|わかりました|分かりました|ありがとう|ございます|オッケー|' +
  '네|예|응|음|아|그렇군요|그렇죠|맞아요|맞습니다|알겠습니다|좋습니다|좋아요|감사합니다|' +
  '对|對|嗯|哦|啊|好|好的|是的|是|是吗|是嗎|对吗|對嗎|好吗|好嗎|真的|真的吗|真的嗎|很好|不错|不錯|有意思|没错|沒錯|没问题|沒問題|明白|明白了|了解|谢谢|謝謝|' +
  'ใช่|ครับ|ค่ะ|คะ|อืม|โอเค|ขอบคุณ'
).split('|');
// Not opening on なん or です: 「そうなんです。」 agrees, and 「なんです？」 asks what it is.
const UNSPACED_ACKNOWLEDGEMENTS = new RegExp(`^(?!なん|です)(?:${UNSPACED_UNITS.join('|')})+$`);
const LEADING_UNSPACED = new RegExp(`^(?:${UNSPACED_UNITS.join('|')})*`);

// Whole, since the words alone make others: "¿Está de acuerdo?" asks whether they agree.
const SPANISH_PHRASES = /(?<!\p{L})(?:de acuerdo|está bien)(?!\p{L})/gu;
const SPANISH_PHRASE_BEGUN = /^[^\p{L}]*(?:de|está)[^\p{L}]*$/iu;

function isOnlyAcknowledgement(text: string): boolean {
  const words = text
    .normalize('NFC')
    .replace(/[\u064b-\u0652]/g, '') // Arabic vowel marks, written or not at will
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(SPANISH_PHRASES, 'vale')
    .match(/[\p{L}\p{M}']+|\p{N}+/gu);
  return (
    !!words &&
    words.every(
      (w) => ACKNOWLEDGEMENTS.has(w) || UNSPACED_ACKNOWLEDGEMENTS.test(w) || ONE_WORD.has(w)
    )
  );
}

/**
 * Phrases that carry no question and no content. Matched only from the *front* of the turn and
 * repeatedly, so "yeah, okay, got it" is consumed while "okay, so how does that scale?" keeps its
 * question. A turn is skipped when this consumes all of it.
 */
const BACKCHANNEL_PHRASES = [
  'that makes a lot of sense',
  'that makes total sense',
  'that makes perfect sense',
  'makes total sense',
  'makes perfect sense',
  'that makes sense',
  "that's great",
  "that's good",
  "that's fine",
  "that's right",
  "that's helpful",
  'great answer',
  'good answer',
  'take your time',
  'no rush',
  'no hurry',
  'go ahead',
  'go on',
  'carry on',
  'keep going',
  'please go ahead',
  'please go on',
  'please carry on',
  'please continue',
  'sorry go ahead',
  'sorry go on',
  'sorry carry on',
  "that's it",
  'all good',
  'good to know',
  'for sure',
  'totally',
  'certainly',
  'agreed',
  'i agree',
  'i hear you',
  'i like that',
  'i love that',
  'i love it',
  'love that',
  'love it',
  'i see what you mean',
  'i know what you mean',
  'got you',
  'i gotcha',
  'thanks for that',
  'thanks for sharing',
  'thanks for sharing that',
  'thanks for explaining that',
  'thank you for that',
  'thank you for sharing',
  'thank you for sharing that',
  'thank you for explaining that',
  'no worries at all',
  'really',
  'you know',
  'ooh',
  'fantastic',
  'brilliant',
  'amazing',
  'makes a lot of sense',
  'makes sense',
  'that sounds good',
  'that sounds great',
  'sounds good',
  'sounds great',
  'thank you so much',
  'thank you very much',
  'thanks a lot',
  'thank you',
  'thanks',
  'fair enough',
  'of course',
  'no worries',
  'no problem',
  'very good',
  'very nice',
  'very interesting',
  'really interesting',
  'all right',
  'alright',
  'got it',
  'gotcha',
  'i see',
  'i get it',
  'i understand',
  'understood',
  'noted',
  'uh huh',
  'mm hmm',
  'mhm',
  // Deepgram writes the same sound several ways, "Mhmm" most often; each missing spelling put a
  // card on screen for the interviewer's most common acknowledgement.
  'mhmm',
  'mmhm',
  'mmhmm',
  'hmm',
  'hmmm',
  'hm',
  'mm',
  'mmm',
  'um',
  'uh',
  'er',
  'ah',
  'oh',
  'okay',
  'ok',
  'yeah',
  'yep',
  'yup',
  'yes',
  'right',
  'sure',
  'exactly',
  'true',
  'correct',
  'great',
  'good',
  'nice',
  'cool',
  'perfect',
  'awesome',
  'excellent',
  'wonderful',
  'lovely',
  'interesting',
  'wow',
  'definitely',
  'absolutely',
  'indeed',
  'haha',
  'hehe',
  // Connectives an interviewer opens on. Harmless to strip from the front, and stripping them is
  // what lets "and yeah, okay" reduce to nothing.
  'so',
  'and',
  'but',
  'well',
  'now',
  'then',
  'also',
] as const;

// Said back at an answer: "That's a really good point.", "Sounds interesting.", "No, that's fine."
const REMARK_OPENING =
  "(?:(?:no )?(?:that's|that is|that was|it's|that sounds|sounds)(?: actually)?)";
const REMARK_DEGREE = '(?:really|very|pretty|quite|super|so)';
const REMARK_PRAISE =
  '(?:great|good|nice|cool|awesome|amazing|fantastic|excellent|perfect|wonderful|lovely|brilliant' +
  '|interesting|impressive|helpful|fair|fine|okay|ok|alright|right|correct|true)';
const REMARK_ABOUT =
  '(?:answer|point|example|question|explanation|one|stuff|job|enough|idea|way to put it)';
const REMARK = new RegExp(
  // With "a" it is whole only once it says a good what.
  `^(?:${REMARK_OPENING} an? (?:${REMARK_DEGREE} )*${REMARK_PRAISE} ${REMARK_ABOUT}` +
    `|(?:${REMARK_OPENING} )?(?:${REMARK_DEGREE} )*${REMARK_PRAISE}(?: ${REMARK_ABOUT})?)(?= |$)`
);
const REMARK_BEGUN = new RegExp(
  `^(?:(?:no )?that|${REMARK_OPENING}(?: an?(?= |$))?(?: ${REMARK_DEGREE})*(?: ${REMARK_PRAISE})?` +
    `|${REMARK_DEGREE}(?: ${REMARK_DEGREE})*)$`
);

// "Great. Example?" asks for one. Without its punctuation it reads as "great example".
const NAMED_ALONE = new RegExp(`[.,!?;:]\\s*(?:an? )?${REMARK_ABOUT}\\s*[.!?]*$`, 'i');

// "So that was a good idea?" Not "That was a good point, right?"
const PUT_TO_CANDIDATE = new RegExp(`\\bwas an? [^?]*${REMARK_ABOUT}\\?$`);

// "Interesting job?" may ask the candidate, or only a nod: the words are the same.
const PRAISE_IN_DOUBT = new RegExp(`(?:^| )${REMARK_PRAISE} ${REMARK_ABOUT}\\?$`);

// "And then?" asks for more. "Right?" and "Really?" ask for a nod.
const ASKS_FOR_MORE = /(?:^| )(?:so|and|but|then|now|also|well)\?/;

// Longest first, so "got it" is never consumed one word at a time by a shorter entry.
const BACKCHANNEL_WORDS: string[][] = BACKCHANNEL_PHRASES.map((phrase) => phrase.split(' ')).sort(
  (a, b) => b.length - a.length
);

// For an English one beside another language's: "OK, ja."
const ONE_WORD = new Set<string>(BACKCHANNEL_PHRASES.filter((phrase) => !phrase.includes(' ')));

/**
 * Lowercase, drop non-speech events and every punctuation mark except `?`.
 *
 * The question mark is kept because it is the single strongest completeness signal available: the
 * backend opens its Deepgram session with `punctuate` and `smart_format`, so a finished question
 * reliably arrives punctuated. (It said `format_turns` until the ASR moved off AssemblyAI - the
 * behaviour this relies on survived the migration, the parameter that produces it did not.)
 * Apostrophes are kept so "let's" and "i'd" still match the cue list.
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(NON_LEXICAL, ' ')
    .replace(/[‘’]/g, "'")
    .replace(FOREIGN_QUESTION_MARKS, '?')
    .replace(/[^a-z0-9'?\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingBackchannel(words: string[]): string[] {
  let index = 0;

  while (index < words.length) {
    const phrase = BACKCHANNEL_WORDS.find(
      (candidate) =>
        index + candidate.length <= words.length &&
        candidate.every((word, offset) => words[index + offset] === word)
    );
    const remark = REMARK.exec(words.slice(index).join(' '))?.[0].split(' ').length ?? 0;
    const length = Math.max(phrase?.length ?? 0, remark);
    if (!length) break;
    index += length;
  }

  return words.slice(index);
}

/**
 * Whether words still arriving may turn out to be nothing but backchannel: "That makes" is most
 * often "That makes sense." Shown at once they put up a bubble that the final took down again, and
 * moved the answer being read aloud each time. For the display only: speech held back by this
 * shows with its next word.
 */
export function mayBecomeBackchannel(partial: string): boolean {
  if (classifyInterviewerTurn(partial) === TurnVerdict.Skip) return true;
  if (/[?？؟]/.test(partial)) return false;
  if (SPANISH_PHRASE_BEGUN.test(partial)) return true;

  if (NON_LATIN_LETTER.test(partial)) {
    const words = partial.match(/[\p{L}\p{M}]+/gu) ?? [];
    const last = words.pop() ?? '';
    const rest = last.replace(LEADING_UNSPACED, '');
    return (
      words.every((word) => isOnlyAcknowledgement(word)) &&
      UNSPACED_UNITS.some((unit) => unit.startsWith(rest))
    );
  }

  const rest = stripLeadingBackchannel(normalize(partial).split(' ')).join(' ');
  return (
    REMARK_BEGUN.test(rest) || BACKCHANNEL_PHRASES.some((phrase) => phrase.startsWith(`${rest} `))
  );
}

/**
 * Classify one merged interviewer turn.
 *
 * @param rawText The interviewer's turn as it will be shown, punctuation intact.
 */
export function classifyInterviewerTurn(rawText: string): TurnVerdict {
  const raw = String(rawText ?? '').trim();
  if (!raw) return TurnVerdict.Skip;

  // Computed once for both script tests below. Non-speech markers go first in each: `[laugh]`
  // and `(inaudible)` are not speech in any language, and their letters must not read as content.
  const withoutNonSpeech = raw.replace(NON_LEXICAL, ' ');

  const normalized = normalize(raw);
  const unasked = normalized.replace(/\?/g, '').trim();
  if (ASKS_FOR_MORE.test(normalized)) return TurnVerdict.Answer;
  if (NAMED_ALONE.test(raw)) {
    return normalized.endsWith('?') ? TurnVerdict.Answer : TurnVerdict.Uncertain;
  }

  if (isOnlyAcknowledgement(withoutNonSpeech)) return TurnVerdict.Skip;

  if (!normalized) {
    // Empty means one of two very different things, and the lexicon cannot tell them apart on
    // its own. `[laugh]` and `(inaudible)` really were non-speech and are correctly dropped. A
    // Japanese, Chinese, Thai, Russian, Arabic, Korean, Greek, Hebrew or Hindi question also
    // reduces to nothing here, because `normalize` keeps only ASCII - and dropping *that* is a
    // question silently answered with nothing, mid-interview, which is the one failure this
    // classifier is built to never produce.
    //
    // So the test is whether any letters survived the non-speech markers. If they did, this is a
    // language the lexicon cannot read rather than an absence of speech, and it goes to
    // `Uncertain` - which defers to the backend gate, the one stage that can actually read it.
    return ANY_LETTER.test(withoutNonSpeech) ? TurnVerdict.Uncertain : TurnVerdict.Skip;
  }

  const core = stripLeadingBackchannel(normalized.split(' '));
  if (core.length === 0) {
    // Reaching here means the lexicon consumed every word it could see - but it can only see
    // Latin residue, and a turn is not required to be entirely in one script.
    //
    // "OK、では次の質問です。" normalizes to exactly "ok", because `normalize` blanks the
    // Japanese and leaves the loanword the interviewer opened with. The lexicon eats "ok", the
    // core comes back empty, and a real question is dropped outright: no request, no card, no
    // error. That is the same failure the empty-normalized branch above exists to prevent, and
    // it is not rare - a Japanese, Korean, Chinese, Russian or Greek interviewer opening on
    // "OK" or "Yes" is ordinary, and Deepgram transcribes those loanwords in Latin script.
    //
    // So Skip requires that there was nothing else there. Any letter from a script the lexicon
    // never read means it did not consume the turn, whatever it did to the Latin part of it.
    return NON_LATIN_LETTER.test(withoutNonSpeech) ? TurnVerdict.Uncertain : TurnVerdict.Skip;
  }

  const coreText = core.join(' ');

  // Nothing but a nod asked for. Answered, it replaced what the candidate was reading.
  if (
    unasked !== normalized &&
    !NON_LATIN_LETTER.test(withoutNonSpeech) &&
    !PUT_TO_CANDIDATE.test(normalized) &&
    stripLeadingBackchannel(unasked.split(' ').filter(Boolean)).length === 0
  ) {
    return PRAISE_IN_DOUBT.test(normalized) ? TurnVerdict.Uncertain : TurnVerdict.Skip;
  }

  if (coreText.endsWith('?')) return TurnVerdict.Answer;

  // A directive rather than a question ("Walk me through the migration."). Terminal punctuation is
  // required as well: without it the turn is most likely a fragment the speaker is still finishing,
  // and answering half a question is worse than waiting out the settle window.
  if (TERMINAL_PUNCTUATION.test(raw) && asksSomething(raw)) return TurnVerdict.Answer;

  return TurnVerdict.Uncertain;
}
