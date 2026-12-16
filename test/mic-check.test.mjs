/**
 * The microphone gate in front of every interview (#185).
 *
 * A report with 52 minutes of the interviewer and not one word from the candidate is what this
 * exists for: the app had stored a silent input while the call used the headset. Three things are
 * pinned here. The pass rule, run on the transpiled helper, which must never fail a working
 * microphone on an accent and never pass on a cough. The example sentences, which must stay short
 * enough to say in a few seconds. And the gate's place in both start paths, read off disk, since
 * an interview that starts before the check passes is the failure itself.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

import { codeOnly, createChecker, readSource } from './helpers.mjs';

const MATCH = fileURLToPath(new URL('../src/renderer/lib/mic-check-match.ts', import.meta.url));
const SENTENCES = new URL('../src/renderer/lib/mic-check-sentences.ts', import.meta.url);
const CONTROL_PANEL = new URL(
  '../src/renderer/components/custom/control-panel/index.tsx',
  import.meta.url
);
const HOME = new URL('../src/renderer/pages/home/index.tsx', import.meta.url);
const HOOK = new URL('../src/renderer/hooks/use-mic-check.ts', import.meta.url);
const DEVICES = new URL('../src/renderer/hooks/use-audio-devices.ts', import.meta.url);
const LIVE = new URL('../src/renderer/services/live-transcription.service.ts', import.meta.url);

async function loadMatcher(userDataDir) {
  const { outputText } = ts.transpileModule(fs.readFileSync(MATCH, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: 'mic-check-match.ts',
  });
  const out = path.join(fs.mkdtempSync(path.join(userDataDir, 'mic-check-')), 'match.mjs');
  fs.writeFileSync(out, outputText, 'utf8');
  return import(pathToFileURL(out).href);
}

/** `[Language.X]: '...'` entries, read off the source so the test needs no enum. */
function sentencesByMember() {
  const source = readSource(SENTENCES);
  const entries = [...source.matchAll(/\[Language\.(\w+)\]: '([^']+)'/g)];
  return entries.map(([, member, text]) => ({ member, text }));
}

export async function run(userDataDir) {
  const { check, failures } = createChecker('mic-check');
  const { sentenceParts, heardWords, micCheckPassed, matchedParts } =
    await loadMatcher(userDataDir);

  const passes = (sentence, heard, lang) =>
    micCheckPassed(sentence ? sentenceParts(sentence, lang) : null, heardWords(heard, lang));

  const en = 'Hello, we can start the interview now.';
  check(
    'the sentence read in full passes',
    passes(en, 'Hello, we can start the interview now.', 'en')
  );
  check(
    'ASR punctuation and case do not matter',
    passes(en, 'hello we can start the interview now', 'en')
  );
  check('the first few words are enough', passes(en, 'Hello, we can start', 'en'));
  check(
    'a misheard word or two still passes',
    passes(en, 'Yellow, we can stop the interview', 'en')
  );
  check('a cough heard as a word does not pass', !passes(en, 'Hm.', 'en'));
  check('two words do not pass', !passes(en, 'Hello we', 'en'));
  check('three unrelated words do not pass', !passes(en, 'Okay, thank you', 'en'));
  check(
    'plenty of other speech passes: the microphone works',
    passes(en, 'Sorry, I was saying something else entirely just now', 'en')
  );

  const ja = 'こんにちは、面接の準備ができました。';
  check('Japanese read in full passes', passes(ja, 'こんにちは。面接の準備ができました。', 'ja'));
  const zh = '你好，我们现在可以开始面试了。';
  check('Chinese read in full passes', passes(zh, '你好，我们现在可以开始面试了', 'zh'));
  check('Chinese, partly heard, passes', passes(zh, '你好我们现在可以', 'zh'));
  check('one Chinese word does not pass', !passes(zh, '你好', 'zh'));
  const ru = 'Здравствуйте, мы можем начать собеседование прямо сейчас.';
  check(
    'Russian read in full passes',
    passes(ru, 'здравствуйте мы можем начать собеседование', 'ru')
  );
  check(
    'accents dropped by the ASR still match',
    passes('Ẹ n lẹ, a le bẹrẹ ifọrọwanilẹnuwo naa bayi.', 'E n le a le bere ifọrọwanilẹnuwo', 'yo')
  );
  {
    const cy = 'Helo, gallwn ni ddechrau’r cyfweliad nawr.';
    const heard = matchedParts(
      sentenceParts(cy, 'cy'),
      heardWords("Helo, gallwn ni ddechrau'r cyfweliad nawr.", 'cy')
    );
    check("a typeset ’ matches the ASR's plain '", heard.size === 6);
  }
  check('no sentence: three words pass', passes(null, 'one two three', 'kab'));
  check('no sentence: one word does not', !passes(null, 'hello', 'kab'));
  check(
    'an unknown locale tag does not throw',
    passes(
      'Silav, em niha dikarin dest bi hevpeyvînê bikin.',
      'silav em niha dikarin',
      'zz-invalid-!'
    )
  );

  const parts = sentenceParts(en, 'en');
  const lit = matchedParts(parts, heardWords('hello we', 'en'));
  check(
    'heard words light up, punctuation never does',
    [...lit].map((i) => parts[i].text).join(' ') === 'Hello we'
  );

  // Sentences: each two or three seconds aloud. Counted in words where words are spaced, and in
  // characters where they are not.
  const sentences = sentencesByMember();
  check('every sentence is read off the source', sentences.length >= 75);
  const unspaced = /[぀-ヿ㐀-鿿฀-๿]/;
  for (const { member, text } of sentences) {
    const words = text.split(/\s+/).length;
    const ok = unspaced.test(text) ? [...text].length <= 40 : words >= 4 && words <= 12;
    if (!ok) check(`${member}: sentence fits a few seconds`, false);
    if (text.includes('—')) check(`${member}: no em-dash`, false);
  }
  check('every sentence fits a few seconds', true);

  // The gate in front of the live start: opened last, and the start only on a pass.
  const panel = codeOnly(readSource(CONTROL_PANEL));
  const afterNotice = panel.slice(
    panel.indexOf('const startAfterNotice'),
    panel.indexOf('const handleStartClick')
  );
  check(
    'live: the check opens at the end of the start sequence',
    afterNotice.includes('setMicCheckOpen(true)')
  );
  check(
    'live: nothing in the start sequence starts the assistant',
    !afterNotice.includes('doStart(')
  );
  check(
    'live: the permission gate hands over to the check',
    /onProceed=\{\(\) => setMicCheckOpen\(true\)\}/.test(panel)
  );
  check(
    'live: the assistant starts only from the check passing',
    (panel.match(/doStart\(\)/g) ?? []).length === 1 &&
      /<MicCheckDialog[\s\S]*?kind="live"[\s\S]*?onPassed=\{\(\) => \{[\s\S]*?doStart\(\)/.test(
        panel
      )
  );

  // And in front of the mock one, on the home screen.
  const home = codeOnly(readSource(HOME));
  const startHandler = home.slice(
    home.indexOf('const handleMockInterviewStart'),
    home.indexOf('return (', home.indexOf('const handleMockInterviewStart'))
  );
  check(
    'mock: the setup hands over to the check',
    startHandler.includes('setMockSetupToCheck(setup)')
  );
  check(
    'mock: the setup does not start the session itself',
    !startHandler.includes("navigate('/mock-interview'")
  );
  check(
    'mock: the session starts only from the check passing',
    /<MicCheckDialog[\s\S]*?kind="mock"[\s\S]*?onPassed=[\s\S]*?navigate\('\/mock-interview'/.test(
      home
    )
  );

  // The check opens the microphone the way the interview will, or it can pass a microphone the
  // interview's echo canceller then silences.
  const hook = codeOnly(readSource(HOOK));
  check('the live check opens the live microphone', hook.includes('openLiveMicrophone('));
  check('the mock check opens the mock microphone', hook.includes('openMockMicrophone('));
  check("the check's socket is the unbilled kind", hook.includes("kind: 'mic-check'"));
  check(
    'the check releases the microphone and socket on a pass',
    /micCheckPassed\([\s\S]*?release\(\);[\s\S]*?setPhase\('passed'\)/.test(hook)
  );
  check('mic-check is a socket kind', /SessionKind = [^;]*'mic-check'/.test(readSource(LIVE)));

  // The default microphone is the system's, not the first in the list.
  const devices = codeOnly(readSource(DEVICES));
  check(
    'the default microphone prefers the system default',
    /usable\.find\(\(d\) => d\.isSystemDefault\) \?\? usable\[0\]/.test(devices)
  );

  return failures;
}
