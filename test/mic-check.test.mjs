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
const FLOW = new URL('../src/renderer/components/custom/live-start-flow.tsx', import.meta.url);
const HOME = new URL('../src/renderer/pages/home/index.tsx', import.meta.url);
const MAIN_PAGE = new URL('../src/renderer/pages/main/index.tsx', import.meta.url);
const HOOK = new URL('../src/renderer/hooks/use-mic-check.ts', import.meta.url);
const DEVICES = new URL('../src/renderer/lib/audio-devices.ts', import.meta.url);
const DIALOG = new URL('../src/renderer/components/custom/mic-check-dialog.tsx', import.meta.url);
const LIVE = new URL('../src/renderer/services/live-transcription.service.ts', import.meta.url);

async function loadModule(userDataDir, url, name) {
  const { outputText } = ts.transpileModule(fs.readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: `${name}.ts`,
  });
  const out = path.join(fs.mkdtempSync(path.join(userDataDir, 'mic-check-')), `${name}.mjs`);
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
  const { sentenceParts, heardWords, micCheckPassed, matchedParts } = await loadModule(
    userDataDir,
    MATCH,
    'match'
  );

  const passes = (sentence, heard, lang) =>
    micCheckPassed(sentence ? sentenceParts(sentence, lang) : null, heardWords(heard, lang));

  const en = 'Hello, can you hear me?';
  check('the sentence read in full passes', passes(en, 'Hello, can you hear me?', 'en'));
  check('ASR punctuation and case do not matter', passes(en, 'hello can you hear me', 'en'));
  check('the first few words are enough', passes(en, 'Hello, can you', 'en'));
  check('a misheard word still passes', passes(en, 'Yellow, can you hear', 'en'));
  check('a cough heard as a word does not pass', !passes(en, 'Hm.', 'en'));
  check('two words do not pass', !passes(en, 'Hello can', 'en'));
  check('three unrelated words do not pass', !passes(en, 'Okay, thank you', 'en'));
  check(
    'plenty of other speech passes: the microphone works',
    passes(en, 'Sorry, I was saying something else entirely just now', 'en')
  );

  const ja = 'もしもし、聞こえますか？';
  check('Japanese read in full passes', passes(ja, 'もしもし。聞こえますか。', 'ja'));
  const zh = '你好，能听到我说话吗？';
  check('Chinese read in full passes', passes(zh, '你好，能听到我说话吗', 'zh'));
  check('Chinese, partly heard, passes', passes(zh, '你好能听到', 'zh'));
  check('one Chinese word does not pass', !passes(zh, '你好', 'zh'));
  const ru = 'Здравствуйте, вы меня слышите?';
  check('Russian read in full passes', passes(ru, 'здравствуйте вы меня слышите', 'ru'));
  check(
    'accents dropped by the ASR still match',
    passes('Ẹ n lẹ, ṣe ẹ n gbọ mi?', 'E n le se e n gbo mi', 'yo')
  );
  check(
    'a three-word sentence passes read in full',
    passes('Hola, ¿me oyes?', 'Hola, me oyes', 'es')
  );
  {
    const cy = 'Helo, gallwn ni ddechrau’r cyfweliad nawr.';
    const heard = matchedParts(
      sentenceParts(cy, 'cy'),
      heardWords("Helo, gallwn ni ddechrau'r cyfweliad nawr.", 'cy')
    );
    check("a typeset ’ matches the ASR's plain '", heard.size === 6);
  }
  {
    const hy = 'Բարև ձեզ, լսո՞ւմ եք ինձ։';
    const heard = matchedParts(sentenceParts(hy, 'hy'), heardWords('Բարև ձեզ լսում եք ինձ', 'hy'));
    check('an Armenian question mark inside a word still matches', heard.size === 5);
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

  const { matchesSentence } = await loadModule(userDataDir, MATCH, 'match-language');
  const enParts = sentenceParts(en, 'en');
  check(
    'the sentence heard counts as the right language',
    matchesSentence(enParts, heardWords('Hello, can you hear me', 'en'))
  );
  check(
    'plenty of other speech passes, but not as the right language',
    passes(en, 'Ola que tal como estas hoy amigo', 'en') &&
      !matchesSentence(enParts, heardWords('Ola que tal como estas hoy amigo', 'en'))
  );
  check('no sentence: the language is never doubted', !matchesSentence(null, ['a', 'b', 'c']));

  const parts = sentenceParts(en, 'en');
  const lit = matchedParts(parts, heardWords('hello can', 'en'));
  check(
    'heard words light up, punctuation never does',
    [...lit].map((i) => parts[i].text).join(' ') === 'Hello can'
  );

  // Sentences: each a second or two aloud, and at least four words. Live, a three-word sentence
  // failed whenever the speech model dropped or misspelled one of them. Counted in words where words are spaced, and in
  // characters where they are not.
  const sentences = sentencesByMember();
  check('every sentence is read off the source', sentences.length >= 75);
  const unspaced = /[぀-ヿ㐀-鿿฀-๿]/;
  for (const { member, text } of sentences) {
    const words = text.split(/\s+/).length;
    const ok = unspaced.test(text) ? [...text].length <= 24 : words >= 4 && words <= 8;
    if (!ok) check(`${member}: sentence fits a few seconds`, false);
    if (text.includes('—')) check(`${member}: no em-dash`, false);
  }
  check('every sentence fits a few seconds', true);

  // The gate in front of the live start, on the home screen: opened last, and `/main` only on a
  // pass, so a microphone that cannot be heard is found before the interview screen opens.
  const flow = codeOnly(readSource(FLOW));
  const askThenCheck = flow.slice(
    flow.indexOf('const askThenCheck'),
    flow.indexOf('const cancel = ')
  );
  check(
    'live: the check opens at the end of the start sequence',
    /setStep\('micCheck'\);\s*\};\s*$/.test(askThenCheck)
  );
  check(
    'live: each dialog says its step, counted before the first opens',
    /setNeedsPermissions\(missing\);\s*setStep\('context'\);/.test(flow) &&
      flow.includes('const total = needsPermissions ? 3 : 2;') &&
      flow.includes('steps={{ current: 1, total }}') &&
      flow.includes('steps={{ current: total, total }}')
  );
  check(
    'live: the permission gate hands over to the check',
    /<PermissionGateDialog[\s\S]*?onProceed=\{\(\) => setStep\('micCheck'\)\}/.test(flow)
  );
  check(
    'live: the interview screen opens only from the check passing',
    (flow.match(/navigate\('\/main'/g) ?? []).length === 1 &&
      /<MicCheckDialog[\s\S]*?kind="live"[\s\S]*?onPassed=\{\(\) => \{[\s\S]*?navigate\('\/main', \{ state: \{ autoStartLive: true \} \}\)/.test(
        flow
      )
  );
  check(
    'live: a start pressed before the account is read waits for it rather than failing',
    /if \(loaded\) proceed\(\);\s*else setWaitingForAccount\(true\);/.test(flow) &&
      /window\.setTimeout\(done, ACCOUNT_WAIT_MS\)/.test(flow)
  );
  const home = codeOnly(readSource(HOME));
  check(
    'live: the home card and the command palette both run the flow',
    (home.match(/liveStart\.begin\(\)/g) ?? []).length === 2 &&
      !home.includes("navigate('/main', { state: { autoStartLive")
  );
  const panel = codeOnly(readSource(CONTROL_PANEL));
  check(
    'live: the interview screen asks nothing more, it starts',
    !panel.includes('MicCheckDialog') &&
      !panel.includes('PermissionGateDialog') &&
      /autoStartLiveRequested\.current = false;\s*setAutoStartPending\(false\);\s*void doStart\(\)/.test(
        panel
      )
  );
  check(
    'live: the flow stays busy through the save prompt, so a second start is refused',
    /setStep\('working'\);\s*try \{\s*await askThenCheck\(\);/.test(flow) &&
      /if \(waitingForAccount \|\| step !== null\) return;/.test(flow)
  );
  check(
    'live: "Starting" follows the arrival, not an empty history, so a kept interview is not shown',
    /useState\(\s*\(\) => \(location\.state[^)]*\)\?\.autoStartLive === true\s*\)/.test(
      codeOnly(readSource(MAIN_PAGE))
    ) && /RunningState\.Idle && arrivedToStart/.test(codeOnly(readSource(MAIN_PAGE)))
  );
  check(
    'a live start and a mock start never run side by side, nor two mock starts',
    /!mockSessionActive && !mockStartOpen\) liveStart\.begin\(\)/.test(home) &&
      /if \(liveSessionActive \|\| liveStart\.busy \|\| mockStartOpen \|\| mockSessionActive\) return;/.test(
        home
      )
  );
  check(
    'the mock card waits for a live start under way',
    /const handleStartMock = \(\) => \{\s*if \(liveStart\.busy\) return;/.test(home) &&
      home.includes('onClick={handleStartMock}')
  );
  // The request to start lives in the control panel, so /main must not unmount it to refresh a
  // config it already has: that dropped the request and left "Starting your interview" for good.
  check(
    'live: refreshing the config does not unmount the control panel',
    /if \(\(configLoading && !config\) \|\| !appState\)/.test(codeOnly(readSource(MAIN_PAGE)))
  );
  // "Starting your interview" is on screen until the session runs, so a start that never becomes
  // ready gives up and goes home rather than leaving it there.
  check(
    'live: a start that never becomes ready goes home',
    /window\.setTimeout\([\s\S]*?toast\.error\(t\.controlPanel\.startFailed\);\s*setReturnHomePending\(true\);[\s\S]*?AUTO_START_WAIT_MS\)/.test(
      panel
    )
  );

  // And in front of the mock one, also on the home screen.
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
  // The candidate reads as soon as the sentence is up: what is said while the socket opens is
  // held and sent, and only the check holds it, never an interview.
  const liveService = codeOnly(readSource(LIVE));
  check(
    'the check holds what is said while connecting, and only the check',
    hook.includes('preroll: true,') &&
      /if \(this\.preroll\) \{[\s\S]*?await this\.buildGraphForStart\(\);[\s\S]*?await this\.connectWithRetry\(\);[\s\S]*?this\.flushPreroll\(\);/.test(
        liveService
      ) &&
      /while \(this\.prerollBytes > PREROLL_MAX_BYTES/.test(liveService) &&
      (liveService.match(/preroll: true/g) ?? []).length === 0
  );
  // Real labels arriving for the device already open must not restart a check mid-sentence.
  check(
    'the check restarts on a different device, not on its label arriving',
    /\}, \[open, kind, deviceKey, language, parts, attempt\]\);/.test(hook)
  );
  // A socket closed for the balance or by a newer session says so, rather than blaming the mic.
  check(
    'a refused check socket says why at once',
    /onOutOfCredits: \(\) => \{[\s\S]*?setError\(new OutOfCreditsError\(replaced\)\.message\);\s*setUnverifiable\(true\);\s*setPhase\('failed'\);/.test(
      hook
    )
  );
  // The session decides the canceller as the check did, or the check passes what it will not hear.
  check(
    'the live session opens the microphone as the check did',
    readSource(new URL('../src/renderer/hooks/use-assistant-service.ts', import.meta.url)).includes(
      'systemWideCancellerUsable(config?.systemAudioHeard)'
    ) && readSource(LIVE).includes('this.canceller = { failed: !systemWideCanceller };')
  );
  // The pass is shown as its own panel over the form, long enough to read, then the interview opens.
  check(
    'a pass covers the form with a success panel before going on',
    readSource(DIALOG).includes('data-mic-check-passed') &&
      /const PASSED_PAUSE_MS = 1600;/.test(readSource(DIALOG)) &&
      readSource(DIALOG).includes('inert={passed}')
  );
  // Skippable, but never silently past a microphone that has not been heard.
  check(
    'a skip with nothing heard warns first and stores no device',
    /if \(warnOnSkip && !skipWarned\) \{\s*setSkipWarned\(true\);\s*return;\s*\}\s*proceeded\.current = true;\s*setSkipWarned\(false\);\s*latest\.current\.onPassed\(\);/.test(
      readSource(DIALOG)
    ) && readSource(DIALOG).includes('data-mic-check-skip-warning')
  );
  // Once passed nothing is left to change, and the released microphone must not read "Silent".
  check(
    'a pass holds both pickers and hides the meter',
    readSource(DIALOG).includes('disabled={passed} />') &&
      readSource(DIALOG).includes("cn(passed && 'invisible')")
  );
  check(
    'the no-words hint never shows beside words already heard',
    hook.includes("const hintShown = hintDue && phase === 'listening' && heard === '';") &&
      hook.includes('hintDue: hintShown,')
  );
  // The sentence is the task: it comes first, and the pickers fold into one line until needed.
  const dialogSource = codeOnly(readSource(DIALOG));
  check(
    'the sentence comes before the checklist, the feedback and the pickers',
    dialogSource.indexOf('data-mic-check-sentence') < dialogSource.indexOf('<CheckList mic=') &&
      dialogSource.indexOf('<CheckList mic=') < dialogSource.indexOf('<Feedback') &&
      dialogSource.indexOf('<Feedback') < dialogSource.indexOf('data-mic-check-settings')
  );
  check(
    'the pickers open by themselves once the check is in trouble, not for a server problem',
    /\(hintDue \|\| mismatchShown \|\| \(stopped && !unverifiable\) \|\| noDevices\)/.test(
      dialogSource
    )
  );
  check(
    'the language line warns only on words that are not the sentence',
    /: wordsMatch\s*\?\s*'done'\s*:\s*mismatchShown\s*\?\s*'warn'\s*:\s*'pending';/.test(
      dialogSource
    )
  );
  // Nothing said before the socket is open is heard, so the sentence waits with the prompt.
  check(
    'the sentence is dimmed and the prompt says to wait while connecting',
    dialogSource.includes(
      "const waitingForMic = phase === 'connecting' && !stream && !noDevices;"
    ) &&
      dialogSource.includes("waitingForMic && 'opacity-40'") &&
      dialogSource.includes('text: t.micCheck.getReady,')
  );
  // A pass on speech that was not the sentence asks about the language instead of starting.
  check(
    'a pass in doubt about the language waits longer and shows what was heard',
    hook.includes('setLanguageDoubt(parts !== null && !matchesSentence(parts, words));') &&
      dialogSource.includes(
        'window.setTimeout(proceed, languageDoubt ? DOUBT_PAUSE_MS : PASSED_PAUSE_MS)'
      ) &&
      dialogSource.includes('onClick={changeLanguage}')
  );
  check(
    'heard text is shown only when it is not the sentence, not mid-read, and outside the live region',
    /\(parts === null \|\| \(offScript && \(hintDue \|\| mismatchShown \|\| stopped\)\)\)/.test(
      dialogSource
    ) && /<p role="status" className=\{status \? status\.tone : 'sr-only'\}>/.test(dialogSource)
  );
  const meter = readSource(
    new URL('../src/renderer/components/custom/settings/mic-level-meter.tsx', import.meta.url)
  );
  check(
    'the meter writes its live region only on a change, and its text is off in the check',
    meter.includes('hintRef.current.textContent !== hint') &&
      dialogSource.includes('<MicLevelMeter stream={stream} showHint={false} />')
  );
  check(
    'Try again takes focus, and a heard word is not shown by colour alone',
    dialogSource.includes('<Button autoFocus onClick={retry}') &&
      dialogSource.includes('underline decoration-primary/50')
  );

  // Real people read the instructions, then the sentence: a hint or a skip sooner lands on
  // people about to pass, and a skip that comes and goes moves under the pointer.
  check(
    'the hint waits 7 s and the skip 12 s from opening, and the skip stays once offered',
    hook.includes('export const MIC_CHECK_HINT_MS = 7_000;') &&
      hook.includes('export const MIC_CHECK_SKIP_MS = 12_000;') &&
      hook.includes(
        'if ((hintShown || mismatchShown || stopped) && !skipLatched) setSkipLatched(true);'
      ) &&
      /if \(!open\) return;\s*const id = window\.setTimeout\(\(\) => setSkipLatched\(true\), MIC_CHECK_SKIP_MS\);/.test(
        hook
      )
  );
  check(
    'a check that could not run is not blamed on the microphone',
    /setError\(currentTranslation\(\)\.micCheck\.unreachable\);\s*setUnverifiable\(true\);/.test(
      hook
    ) && readSource(DIALOG).includes("const warnOnSkip = heard === '' && !unverifiable;")
  );
  check(
    'the skip warning takes the footer, with Back',
    /confirming \? \(\s*<div\s*role="alert"\s*data-mic-check-skip-warning/.test(
      readSource(DIALOG)
    ) && readSource(DIALOG).includes('onClick={() => setSkipWarned(false)}')
  );
  // A Mac without system audio: the system-wide canceller can feed silence, which no check passes.
  check(
    'without system audio the check goes without the system-wide canceller',
    hook.includes('canceller.current = { failed: !systemAudio };') &&
      readSource(DIALOG).includes(
        'systemAudio: systemWideCancellerUsable(config?.systemAudioHeard)'
      )
  );
  // Reset as it reopens, during render, so a stale pass never reaches a commit; not on closing,
  // which faded the dialog out on "Getting ready" with Continue live again.
  check(
    'a reopened check forgets its result before it is drawn',
    /if \(open !== wasOpen\) \{\s*setWasOpen\(open\);\s*if \(open\) \{\s*setPhase\('connecting'\);/.test(
      hook
    ) && /if \(!open\) return;\s*if \(!deviceKey\) \{\s*setPhase\('connecting'\);/.test(hook)
  );
  // The socket's own retries run for most of a minute against a server that cannot be reached.
  check(
    'the check gives up connecting after MIC_CHECK_CONNECT_MS',
    /setError\(currentTranslation\(\)\.micCheck\.unreachable\);\s*setUnverifiable\(true\);\s*setPhase\('failed'\);\s*\}, MIC_CHECK_CONNECT_MS\);\s*starting = channel\.start\(\)/.test(
      hook
    )
  );
  check(
    'the skip warning is dropped once words arrive or the check passes, and on reopening',
    dialogSource.includes(
      "if (skipWarned && (!warnOnSkip || phase === 'passed')) setSkipWarned(false);"
    ) && /setFixesOpen\(null\);\s*setSkipWarned\(false\);/.test(dialogSource)
  );
  check(
    'held audio drains before live frames go straight out, so none is dropped behind the burst',
    /this\.ws\.send\(buffer\);\s*if \(this\.ws\.bufferedAmount > MAX_WS_BUFFERED_BYTES\) this\.prerollQueue = \[\];/.test(
      liveService
    ) &&
      /this\.ws\.bufferedAmount <= MAX_WS_BUFFERED_BYTES\s*\)\s*\{\s*this\.flushPreroll\(\);/.test(
        liveService
      )
  );
  check(
    'a capture graph that fails is the microphone, not the server',
    /catch \(error\) \{\s*throw new CaptureGraphError\(error\);/.test(liveService) &&
      hook.includes('micStream !== null && !(err instanceof CaptureGraphError)')
  );
  check(
    'a toast closed through its Change microphone action stays closed for that silence',
    /onClick: \(\) => \{\s*dismissed\.current = true;\s*useMicUnheard\.getState\(\)\.setAudioDialogOpen\(true\);/.test(
      readSource(new URL('../src/renderer/hooks/use-mic-unheard.ts', import.meta.url))
    )
  );
  check(
    'a reopened check starts with no hint due, so its pickers and skip wait for this opening',
    /setSkipLatched\(false\);[\s\S]{0,400}?setHintDue\(false\);\s*\}/.test(hook)
  );
  check(
    'the check releases the microphone and socket on a pass',
    /micCheckPassed\([\s\S]*?release\(\);[\s\S]*?setPhase\('passed'\)/.test(hook)
  );
  check('mic-check is a socket kind', /SessionKind = [^;]*'mic-check'/.test(readSource(LIVE)));

  // In the interview: a microphone that turns nothing into words is questioned, a listener is not.
  const UNHEARD = new URL('../src/renderer/lib/mic-unheard.ts', import.meta.url);
  const {
    micUnheard,
    MIC_UNHEARD_WARN_MS: WARN,
    MIC_UNHEARD_FIRST_MS: FIRST,
    MIC_UNHEARD_INTERVIEWER_QUIET_MS: QUIET,
    MIC_UNHEARD_THINK_MS: THINK,
  } = await loadModule(userDataDir, UNHEARD, 'mic-unheard');
  const start = 1_000_000;
  const at = (ms) => start + ms;
  const hearing = (self, first, last, judged = 0) => ({
    judgedFrom: at(judged),
    lastSelfAt: self === null ? null : at(self),
    firstOtherAt: first === null ? null : at(first),
    lastOtherAt: last === null ? null : at(last),
  });
  check(
    'never questioned before the interviewer has spoken',
    !micUnheard(hearing(null, null, null), at(WARN * 5))
  );
  check(
    'never heard: questioned 30 s after the interviewer first spoke, once they pause',
    micUnheard(hearing(null, 1000, 5000), at(1000 + FIRST)) &&
      !micUnheard(hearing(null, 1000, 5000), at(1000 + FIRST - 1))
  );
  check(
    'never heard: not while the interviewer is still talking',
    !micUnheard(hearing(null, 1000, 40_000), at(40_000 + QUIET - 1)) &&
      micUnheard(hearing(null, 1000, 40_000), at(40_000 + QUIET))
  );
  check(
    'heard once: a 60 s silence to think is not questioned, 90 s is',
    !micUnheard(hearing(10_000, 0, 12_000), at(10_000 + 60_000)) &&
      micUnheard(hearing(10_000, 0, 12_000), at(10_000 + WARN))
  );
  check(
    'heard once: a long question still leaves time to think before it is questioned',
    !micUnheard(hearing(0, 5_000, 85_000), at(WARN + 1_000)) &&
      !micUnheard(hearing(0, 5_000, 85_000), at(85_000 + THINK - 1)) &&
      micUnheard(hearing(0, 5_000, 85_000), at(85_000 + THINK))
  );
  check(
    'not when the candidate spoke after the interviewer',
    !micUnheard(hearing(20_000, 10_000, 10_000), at(WARN * 2))
  );
  check(
    'a new microphone gets a window of its own',
    !micUnheard(hearing(0, 0, WARN + 1000, WARN), at(WARN + 60_000)) &&
      micUnheard(hearing(0, 0, WARN + 1000, WARN), at(WARN + WARN))
  );
  const liveSource = readSource(LIVE);
  check(
    'the service records who was heard and resets on a device change, not on a recovery',
    /if \(payload\.channel === 'ch_1'\) this\.hearing\.lastSelfAt = now;/.test(liveSource) &&
      /previous\?\.getTracks\(\)\.forEach\(\(track\) => track\.stop\(\)\);\s*\/\/[^\n]*\n\s*if \(changed\) this\.hearing\.judgedFrom = Date\.now\(\);/.test(
        liveSource
      )
  );
  check(
    'a change is measured against the device in use, moved only by a swap that succeeded',
    liveSource.includes('const changed = deviceName !== this.micLiveDevice;') &&
      /this\.micStream = nextStream;\s*this\.micLiveDevice = deviceName;/.test(liveSource)
  );
  const watch = readSource(new URL('../src/renderer/hooks/use-mic-unheard.ts', import.meta.url));
  check(
    'a toast the candidate closed is not raised again for the same silence',
    /if \(dismissed\.current\) return;/.test(watch) &&
      /onDismiss: \(\) => \{\s*if \(useMicUnheard\.getState\(\)\.unheard\) dismissed\.current = true;/.test(
        watch
      )
  );
  check(
    'the watch runs from the control panel, whose hooks run in stealth too',
    readSource(CONTROL_PANEL).includes('useMicUnheardWatch();')
  );

  // The default microphone is the system's, not the first in the list, matched by its label.
  const { filterAudioDevices, defaultMicrophoneName, aliasReplacement, nextMicCheckKey } =
    await loadModule(userDataDir, DEVICES, 'audio-devices');
  const device = (deviceId, label, groupId) => ({ deviceId, label, groupId, kind: 'audioinput' });
  const defaultOf = (list) => defaultMicrophoneName(filterAudioDevices(list, 'Input'));
  const realtek = 'codec-1';

  const unlabelled = filterAudioDevices(
    [device('a', '', 'g'), device('b', 'Headset (Jabra)', 'h')],
    'Input'
  );
  check(
    'a made-up name is marked as not the label',
    unlabelled[0].name === 'Input Device 1' && !unlabelled[0].labelled && unlabelled[1].labelled
  );
  // An alias stored by an older build becomes the device it stood for.
  const german = [
    device('default', 'Standard - Mikrofon (Realtek Audio)', realtek),
    device('communications', 'Kommunikation - Headset (Jabra)', 'g2'),
    device('a', 'Mikrofon (Realtek Audio)', realtek),
    device('b', 'Headset (Jabra)', 'g2'),
  ];
  check(
    'a stored localised default alias becomes the real device',
    aliasReplacement('Standard - Mikrofon (Realtek Audio)', german) === 'Mikrofon (Realtek Audio)'
  );
  check(
    'a stored communications alias becomes the real device',
    aliasReplacement('Kommunikation - Headset (Jabra)', german) === 'Headset (Jabra)'
  );

  // What a running check is keyed on: a made-up name giving way to the default's real label is
  // the device already open; any other change is another microphone.
  {
    const made = { key: 'Input Device 1', labelled: false };
    const realDefault = { name: 'Mic (Realtek)', isSystemDefault: true, labelled: true };
    const headset = { name: 'Headset', isSystemDefault: false, labelled: true };
    check(
      "labels arriving for the default keep the check's key",
      nextMicCheckKey(made, 'Mic (Realtek)', realDefault).key === 'Input Device 1'
    );
    check(
      'labels arriving for a stored, other device restart it',
      nextMicCheckKey(made, 'Headset', headset).key === 'Headset'
    );
    check(
      'the default moving to a headset just plugged in restarts it',
      nextMicCheckKey({ key: 'Mic (Realtek)', labelled: true }, 'Headset', {
        ...headset,
        isSystemDefault: true,
      }).key === 'Headset'
    );
    check(
      'a list still loading never keeps an empty key',
      nextMicCheckKey({ key: '', labelled: false }, 'Input Device 1', {
        name: 'Input Device 1',
        isSystemDefault: true,
        labelled: false,
      }).key === 'Input Device 1'
    );
  }
  check('a real device is left alone', aliasReplacement('Headset (Jabra)', german) === null);
  check('nothing stored is left alone', aliasReplacement('', german) === null);
  check(
    'an alias whose device cannot be told becomes the system default',
    aliasReplacement('Standard - ???', [device('default', 'Standard - ???', 'x')]) === ''
  );
  check(
    'one codec: the default is the input the alias names, not the first of its group',
    defaultOf([
      device('default', 'Default - Microphone (Realtek Audio)', realtek),
      device('a', 'Stereo Mix (Realtek Audio)', realtek),
      device('b', 'Microphone (Realtek Audio)', realtek),
    ]) === 'Microphone (Realtek Audio)'
  );
  check(
    "a label ending in another device's label does not take its place",
    defaultOf([
      device('default', 'Default - Headset Microphone (Jabra)', 'g2'),
      device('a', 'Microphone (Jabra)', 'g1'),
      device('b', 'Headset Microphone (Jabra)', 'g2'),
    ]) === 'Headset Microphone (Jabra)'
  );
  check(
    'two devices with one label: the group breaks the tie',
    filterAudioDevices(
      [
        device('default', 'Default - USB Mic', 'g2'),
        device('a', 'USB Mic', 'g1'),
        device('b', 'USB Mic', 'g2'),
      ],
      'Input'
    ).findIndex((d) => d.isSystemDefault) === 1
  );
  check(
    'a label that matches nothing falls back to a group of one',
    defaultOf([
      device('default', 'Par défaut', 'g2'),
      device('a', 'Line In', 'g1'),
      device('b', 'Headset', 'g2'),
    ]) === 'Headset'
  );
  check(
    'a shared group with no label match marks nothing, and the first usable one is taken',
    defaultOf([
      device('default', 'Par défaut', realtek),
      device('a', 'Line In', realtek),
      device('b', 'Microphone', realtek),
    ]) === 'Line In'
  );
  check(
    'a virtual default is passed over for a real microphone',
    defaultOf([
      device('default', 'Default - CABLE Output (VB-Audio Virtual Cable)', 'v'),
      device('a', 'CABLE Output (VB-Audio Virtual Cable)', 'v'),
      device('b', 'Microphone (USB)', 'u'),
    ]) === 'Microphone (USB)'
  );
  check(
    'only virtual inputs: one is still picked, so the check has something to open',
    defaultOf([device('a', 'CABLE Output (VB-Audio Virtual Cable)', 'v')]) ===
      'CABLE Output (VB-Audio Virtual Cable)'
  );
  check('no inputs: nothing', defaultOf([]) === undefined);

  // The dialog's review fixes.
  check(
    'a microphone that arrives already ended is reopened, not listened to',
    /track\.readyState === 'ended'\) \{\s*ended\(\);\s*return;/.test(hook)
  );
  const dialog = codeOnly(readSource(DIALOG));
  check(
    'the migration is mounted once, in MainFrame',
    readSource(
      new URL('../src/renderer/components/custom/main-frame.tsx', import.meta.url)
    ).includes('useAliasMicrophoneMigration();')
  );
  check(
    'a made-up device name is never stored',
    /!devices\.some\(\(d\) => d\.name === deviceName && d\.labelled\)/.test(dialog)
  );
  check(
    'an unlabelled microphone cannot be picked, and the labels are read again once one is open',
    dialog.includes('disabled={!device.labelled}') &&
      /if \(stream && unlabelled\) refresh\(\);/.test(dialog)
  );
  // Stored only once it has been heard: on opening, a Cancel left the user's own choice replaced.
  const proceedBody = dialog.slice(
    dialog.indexOf('const proceed = ()'),
    dialog.indexOf('const cancel = ()')
  );
  check(
    'the tested microphone is stored on a pass, once, and never on opening',
    /if \(proceeded\.current\) return;\s*proceeded\.current = true;/.test(proceedBody) &&
      /void store\(heardOn\)/.test(proceedBody) &&
      !/useEffect\(\(\) => \{[^}]*setDevice\(/.test(dialog) &&
      (dialog.match(/setDevice\(/g) ?? []).length === 1 &&
      dialog.includes('onValueChange={(name) => void setDevice(name)}')
  );
  check(
    'no microphone at all is said, not a spinner',
    /phase=\{noDevices \? 'failed' : phase\}/.test(dialog)
  );

  return failures;
}
