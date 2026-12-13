/**
 * The deterministic half of the suggestion gate. It decides, before any request is built, whether
 * an interviewer turn is pure backchannel ("mhm", "yeah, got it") and can be dropped outright.
 *
 * Both directions matter, and they fail differently. A filler that slips through costs one wasted
 * request and a card that flashes and vanishes - annoying, visible, recoverable. A question
 * classified as filler produces *nothing at all*, mid-interview, with no error anywhere. That
 * asymmetry is why Skip is only returned when the lexicon consumes the whole turn, and why the
 * "never skipped" half of this file is the larger one.
 *
 * The third verdict is the turn-splitting case: an ASR final is an acoustic endpoint, so a
 * half-finished question must land on Uncertain and wait rather than be answered as it stands.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('interviewer-turn');

  const { classifyInterviewerTurn, TurnVerdict } = await loadMain('utils/interviewer-turn.js');

  const skips = (text) => classifyInterviewerTurn(text) === TurnVerdict.Skip;
  const answers = (text) => classifyInterviewerTurn(text) === TurnVerdict.Answer;
  const waits = (text) => classifyInterviewerTurn(text) === TurnVerdict.Uncertain;

  // Skipped: nothing here for the candidate to answer.
  check('single backchannel token', skips('Okay.'));
  check('acknowledgement phrase', skips('Got it.'));
  check('stacked backchannels', skips('Yeah, yeah, got it.'));
  check('praise plus thanks', skips('Great, thanks.'));
  check('hyphenated non-word', skips('Mm-hmm.'));
  check('the spelling the ASR uses most for it', skips('Mhmm. Okay.'));
  check(
    'other spellings of the same sound',
    skips('Mmhm.') && skips('Hmmm.') && skips('Mmm, okay.')
  );
  check('connective plus filler', skips('And yeah, okay.'));
  check('agreement', skips('Right, exactly.'));
  check('non-speech event only', skips('[laugh]'));
  check('non-speech with filler', skips('(inaudible) uh'));
  check('empty turn', skips(''));
  check('whitespace turn', skips('   '));
  check('closing acknowledgement', skips('Perfect, makes sense.'));

  // Answered immediately: a completed question or directive, so the settle wait is skipped and the
  // candidate loses no time.
  check('bare question', answers('Why?'));
  check('wh question', answers('How did you handle retries?'));
  check('question behind a backchannel', answers('Okay, so how does that scale?'));
  check('punctuated directive', answers('Tell me about your Kafka work.'));
  check('directive behind a connective', answers('So walk me through the migration.'));
  check('polite request', answers('Could you describe the architecture?'));
  check('a statement put to the candidate', answers('We would start in May. Okay?'));

  // The critical half: a real question must never be read as filler, however it opens.
  check('question opening on praise is not skipped', !skips('Nice, and how did you test it?'));
  check('question opening on thanks is not skipped', !skips('Thanks. What broke first?'));
  check('short unpunctuated question is not skipped', !skips('Why Kafka'));
  check('directive is not skipped', !skips('Walk me through it.'));
  check('statement with content is not skipped', !skips('Your role there.'));
  check('closing signal is not skipped', !skips('Thank you for your time today.'));
  check('one content word is not skipped', !skips('Kafka.'));

  // Asked without a question mark.
  for (const text of [
    'How did you handle that.',
    'In your own words, explain the CAP theorem.',
    "I'd like you to describe a conflict.",
    'Tell us about yourself.',
    'Suppose we have a million users, how would you shard it.',
    'How do you scale? Take your time.',
    'Design a rate limiter.',
    'Okay, what is your notice period.',
    'What made you leave? Take your time.',
    'Take me through your last project.',
    "I'd love to hear about your team.",
    'Why Kafka.',
    'Implement an LRU cache.',
    'That was a great explanation, tell me about the team.',
    'When you are ready, describe the design.',
    "Why don't you tell me about yourself.",
    'Maybe you can walk me through it.',
    'What happens when you type a URL in the browser.',
  ])
    check(`asks: ${text}`, answers(text));

  // A statement with a question word in it. Read as certain questions, these were answered without
  // the backend's own check and cancelled the request for the question before them.
  for (const text of [
    'It should take about forty five minutes.',
    'The team owns the routing engine, which decides which driver takes which parcel.',
    "I'll explain how the interview works.",
    "Sure, I know what it's like.",
    'Our platform does about a million requests a day.',
    "When you join, you'll be working with Sarah.",
    "That's what we do here.",
    'Let me share my screen.',
    'Which is why we moved to Kafka.',
    'Give me a moment.',
    'Give me two minutes.',
    'Thanks for telling me about that.',
    'Should you need a minute, just say so.',
    'The approach you describe makes sense.',
    "Let's discuss that later.",
    'What is important to us is ownership.',
    "Today we'll do introductions, talk about your background, and finish with a coding exercise.",
    "You'll meet with clients, design the solution, and build the prototype.",
    'Use any language you like, explain your thinking as you go.',
    'What impressed us was your work at Stripe.',
    'The role requires you to explain technical ideas to customers.',
  ])
    check(`may not ask: ${text}`, waits(text));

  for (const text of [
    'Do it however you like.',
    'Have it your way.',
    'Do your best.',
    'Have the diagram ready.',
  ])
    check(`tells, not asks: ${text}`, waits(text));
  for (const text of [
    'Do the tests pass? Take your time.',
    'Do you use Kafka.',
    'Have you led a team.',
  ])
    check(`still asks: ${text}`, classifyInterviewerTurn(text) === TurnVerdict.Answer);
  for (const text of ['なんです？', '¿Está de acuerdo?'])
    check(`a question made of nods: ${text}`, classifyInterviewerTurn(text) === TurnVerdict.Answer);
  for (const text of [
    'そうなんです。',
    'そうですね。',
    'はい、そうです。',
    'Está bien.',
    'Sí, de acuerdo.',
  ])
    check(`still only listening: ${text}`, skips(text));

  // Acknowledgements in the other languages the picker offers.
  for (const text of [
    'Ja, genau.',
    'Sí, claro.',
    'Oui, d’accord.',
    'はい。',
    '네, 네.',
    '嗯，好的。',
    'Да, понятно.',
    'نعم.',
    'OK, ja.',
  ])
    check(`only listening: ${text}`, skips(text));
  for (const text of ['Warum.', 'なぜですか。', '是不是', 'Ja, und Sie.', 'Sí, cuéntame.'])
    check(`more than listening: ${text}`, !skips(text));

  for (const text of [
    'شكرًا',
    'そうなんですね。',
    'De acuerdo.',
    'Take your time.',
    "That's great.",
  ])
    check(`also only listening: ${text}`, skips(text));
  // Said over the candidate's answer. Read as a question, each replaced the answer being read.
  for (const text of [
    'Right?',
    'Okay?',
    'Really?',
    'That was really interesting. Okay?',
    'That was a good point, right?',
    'そうなんですか？',
    "That's a really good point.",
    'Sounds interesting.',
    "Yeah, no, that's fine.",
    'Thanks for sharing that.',
  ])
    check(`asks for a nod at most: ${text}`, skips(text));
  for (const text of ['That is a good job?', 'Interesting job?', 'Right answer?'])
    check(`left to the backend: ${text}`, waits(text));
  for (const text of [
    'And then?',
    'And then? Okay.',
    'Great. Example?',
    'So that was a good idea?',
    'Okay, so?',
    'Really? How?',
    'なんですか？',
    'Good, why Kafka?',
  ])
    check(`asks for more: ${text}`, classifyInterviewerTurn(text) === TurnVerdict.Answer);
  for (const text of [
    "That's a great team.",
    "That's a good",
    'Interesting problem, we had it too.',
  ])
    check(`opens like a remark and is not one: ${text}`, !skips(text));

  const started = performance.now();
  classifyInterviewerTurn('そうですね'.repeat(60) + '何');
  check('an ASR stuck repeating itself costs no time', performance.now() - started < 50);

  // Fragments: an ASR final that lands mid-sentence has to wait for its continuation rather than
  // be answered as a whole question. Terminal punctuation is what separates the two.
  check('unterminated directive waits', waits('So tell me about'));
  check('unterminated clause waits', waits('And the part where you'));
  check('terminated statement with no cue waits', waits('Your role there.'));

  // Scripts the lexicon cannot read. `normalize` reduces a turn to ASCII, which is right for an
  // English backchannel list and catastrophic as a test for whether anything was said: every one
  // of these reduced to nothing, hit the "entirely non-speech" branch, and was dropped outright.
  // No request, no card, no error - a question silently answered with nothing, in about a third
  // of the languages the picker offers.
  check('japanese question is not skipped', !skips('あなたの経験について教えてください。'));
  check('chinese question is not skipped', !skips('请介绍一下你的项目'));
  check('thai question is not skipped', !skips('ช่วยเล่าเกี่ยวกับงานของคุณ'));
  check('russian question is not skipped', !skips('Расскажите о вашем опыте'));
  check('korean question is not skipped', !skips('경험에 대해 말씀해 주세요'));
  check('arabic question is not skipped', !skips('ما هي خبرتك'));
  check('hindi question is not skipped', !skips('अपने अनुभव के बारे में बताइए'));
  check('greek question is not skipped', !skips('Ποια είναι η εμπειρία σας;'));
  check('hebrew question is not skipped', !skips('ספר לי על הניסיון שלך'));

  // They go to the backend gate rather than being answered outright, because the lexicon has read
  // nothing and has no grounds to claim the turn is complete.
  check('unpunctuated japanese waits', waits('あなたの経験について教えてください'));
  check('unpunctuated russian waits', waits('Расскажите о вашем опыте'));

  // A question mark is a completeness signal in any script, and honouring the non-ASCII forms is
  // what saves those turns the settle-timer wait.
  check('fullwidth question mark answers', answers('あなたの経験は？'));
  check('chinese fullwidth question mark answers', answers('你的项目是什么？'));
  check('arabic question mark answers', answers('ما هي خبرتك؟'));

  // Mixed script, which is the same failure one layer further in. `normalize` blanks the
  // non-Latin half and leaves whatever loanword the interviewer opened with, so the lexicon eats
  // "OK", the core comes back empty and a real question is dropped - without ever reaching the
  // branch above, because the turn did not normalize to nothing. An interviewer opening on "OK"
  // or "Yes" is ordinary in every one of these languages, and Deepgram transcribes those in
  // Latin script.
  check('japanese question behind an OK is not skipped', !skips('OK、では次の質問です。'));
  check('japanese question behind a yes is not skipped', !skips('Yes、経験を教えてください。'));
  check('chinese question behind an OK is not skipped', !skips('OK，请介绍一下你的项目'));
  check('russian question behind an OK is not skipped', !skips('OK, расскажите о вашем опыте'));
  check('korean question behind an OK is not skipped', !skips('OK, 경험에 대해 말씀해 주세요'));
  check('greek question behind an OK is not skipped', !skips('OK, πείτε μου για την εμπειρία σας'));
  check('arabic question behind an OK is not skipped', !skips('OK، ما هي خبرتك'));
  check('hebrew question behind an OK is not skipped', !skips('OK, ספר לי על הניסיון שלך'));
  check('thai question behind an OK is not skipped', !skips('OK, ช่วยเล่าเกี่ยวกับงานของคุณ'));
  check('hindi question behind an OK is not skipped', !skips('OK, अपने अनुभव के बारे में बताइए'));

  // Non-speech markers are still not content, whatever script surrounds them.
  check('a marker beside non-latin text does not rescue a pure backchannel', skips('OK [laugh]'));

  // The other direction, and the reason the test is on script rather than on the codepoint being
  // non-ASCII. An accented Latin letter belongs to a word the lexicon does read: blanking the
  // umlaut in "Ähm" and matching "hm" is a correct consumption, and turning those into gate
  // calls would spend a request on every filler in seventeen Latin-script languages.
  check('german filler with an umlaut is still skipped', skips('Ähm.'));
  check('a latin-script backchannel run is still skipped', skips('Ähm, so, okay'));
  check('spanish accented text is unaffected', !skips('Sí, cuéntame sobre tu experiencia.'));
  check('turkish accented text is unaffected', !skips('Peki, çalışmanızı anlatır mısınız'));

  // The English half of that branch has to keep working: these really are non-speech.
  check('bare laugh marker still skipped', skips('[laugh]'));
  check('bare inaudible marker still skipped', skips('(inaudible)'));
  check('bare noise marker still skipped', skips('<noise>'));
  check('several markers still skipped', skips('[laugh] (inaudible)'));
  check('punctuation only still skipped', skips('...'));
  check('digits are not letters but are speech', !skips('2019'));

  return failures;
}
