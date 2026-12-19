/**
 * The whole app on a Mac, from home into a live interview and back, with real system audio, real
 * key presses and a stand-in backend. Covers what the app does differently on macOS.
 *
 *   NODE_ENV=development electron test/mac/app.mjs     (with `pnpm dev` on port 15173)
 *
 * Same machine as `system-audio.mjs`: permissions allowed, sound output BlackHole. Screenshots go to
 * `mac-shots/`.
 */
import { app, BrowserWindow, globalShortcut, Menu, systemPreferences } from 'electron';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createChecker } from '../helpers.mjs';
import { startBackend } from './backend.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shots = path.join(root, 'mac-shots');
fs.mkdirSync(shots, { recursive: true });

// Run with `--disable-features=SystemLoopbackAsAecReference` as well: shows that a quiet microphone is
// the canceller's doing and not a microphone that sends nothing.
const cancellerOff = process.argv.includes('canceller-off');

const QUESTION = 'Tell me about a product decision that changed the numbers.';
const ANSWER = 'Activation went from 31 to 52 percent in two quarters.';
const SPEECH = `Thanks for joining today. ${QUESTION} What did you measure, who did you work with, and what would you do differently if you had to do it all again?`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'power-interview-'));
app.setPath('userData', profile);
fs.writeFileSync(
  path.join(profile, 'config.json'),
  JSON.stringify({
    window: { bounds: { x: 60, y: 60, width: 1000, height: 640 } },
    runtime: { sessionToken: 'sample', uiLanguage: 'en', language: 'en', audioInputDeviceName: '' },
  })
);

const backend = await startBackend({ question: QUESTION, answer: ANSWER });
const { check, failures } = createChecker('mac-app');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(test, timeoutMs = 15_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await test()) return true;
    await sleep(150);
  }
  return false;
}

app.on('browser-window-created', (_event, window) => {
  window.webContents.openDevTools = () => {};
  window.webContents.on('console-message', (event) => {
    if (/LiveTranscription|AudioWsStream|Failed|rror/.test(event.message))
      console.log('  app ', event.message.slice(0, 200));
  });
});

await import(pathToFileURL(path.join(root, 'electron-dist/index.js')).href);
const load = (file) => import(pathToFileURL(path.join(root, 'electron-dist', file)).href);
const { appStateService } = await load('services/app-state.service.js');
const { configStore } = await load('store/config.store.js');
const running = () => appStateService.getState().runningState;

let win;
const js = (code) => win.webContents.executeJavaScript(code, true);
const seen = (text) => js(`document.body.innerText.includes(${JSON.stringify(text)})`);
const button = (text) =>
  `[...document.querySelectorAll('button,[role=button]')].filter((b) => b.getClientRects().length && ((b.getAttribute('aria-label') ?? '') + ' ' + b.innerText).includes(${JSON.stringify(text)})).at(-1)`;
const click = async (text) => {
  if (
    !(await until(() =>
      js(
        `(() => { const b = ${button(text)}; return !!b && !b.disabled && b.ariaDisabled !== 'true'; })()`
      )
    ))
  )
    throw new Error(`no button "${text}"; on screen: ${await js('document.body.innerText')}`);
  await js(`${button(text)}.click()`);
};
/** The open dialog's Start, once it can be pressed. */
async function clickStart() {
  const pressed = () =>
    js(`(() => { const start = [...document.querySelectorAll('[role=dialog] button')]
      .find((b) => b.innerText === 'Start');
      if (!start || start.disabled) return false;
      start.click();
      return true; })()`);
  if (!(await until(pressed))) throw new Error('Start cannot be pressed');
}
/** The screen as a person sees it, traffic lights included. */
async function shot(name) {
  if (cancellerOff) return; // the full run's pictures are the ones to keep
  await sleep(500);
  win.setContentProtection(false);
  await sleep(300);
  try {
    execFileSync('screencapture', ['-x', path.join(shots, `${name}.png`)], { timeout: 10_000 });
  } catch (error) {
    console.log('  info no screenshot:', error.message.split('\n')[0]);
  }
  win.setContentProtection(true);
}
/** A real key press, through the system, with Control and Option held unless told otherwise. */
function press(keyCode, modifiers = 'control down, option down') {
  try {
    execFileSync(
      'osascript',
      ['-e', `tell application "System Events" to key code ${keyCode} using {${modifiers}}`],
      { timeout: 10_000 }
    );
    return true;
  } catch (error) {
    console.log('  info key press refused:', error.message.split('\n')[0]);
    return false;
  }
}
const KEY = { k: 40, m: 46, f9: 101, q: 12 };

async function chrome() {
  const menu = Menu.getApplicationMenu();
  const edit = menu?.items.find((item) => item.label === 'Edit');
  const roles = edit?.submenu.items.map((item) => item.role) ?? [];
  check(
    'menu: copy, paste and select all work from the keyboard',
    ['copy', 'paste', 'selectall'].every((role) => roles.includes(role))
  );
  check(
    'title bar: macOS draws the window buttons, the app does not',
    !(await js(`!!${button('Minimize')}`)) && !(await js(`!!${button('Maximize')}`))
  );
  // The last of the three buttons ends about 60 px in.
  const left = await js(`Math.min(...[...document.querySelectorAll('button,img,svg,span,p')]
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width && r.height && r.bottom <= 37).map((r) => r.left))`);
  check(
    `title bar: nothing under the window buttons (first thing at ${Math.round(left)} px)`,
    left >= 60 && Number.isFinite(left)
  );
  check('home: shows ⌘K', await seen('⌘K'));
  const searching = () => js(`!!document.querySelector('[role=dialog] input')`);
  app.focus({ steal: true });
  win.focus();
  await sleep(500);
  press(KEY.k, 'command down');
  check('⌘K opens search', await until(searching, 5_000));
  await sleep(1_000);
  check('⌘K: search stays open', await searching());
  await shot('2-search');
  press(KEY.k, 'command down');
  check('⌘K again closes it', await until(async () => !(await searching()), 5_000));

  const base = 'Control+Alt';
  const wanted = [
    ...[
      'Q',
      'M',
      'N',
      'F7',
      '=',
      '-',
      '0',
      'J',
      'K',
      'L',
      'U',
      'I',
      'O',
      'F9',
      'F10',
      'F11',
      'F12',
    ],
    ...Array.from({ length: 9 }, (_, i) => String(i + 1)),
  ].map((key) => `${base}+${key}`);
  for (const arrow of ['Up', 'Down', 'Left', 'Right'])
    wanted.push(`Control+Alt+Shift+${arrow}`, `Control+Alt+Super+${arrow}`);
  const missing = wanted.filter((accelerator) => !globalShortcut.isRegistered(accelerator));
  check(
    `shortcuts: macOS gives the app all ${wanted.length} (missing: ${missing.join(', ') || 'none'})`,
    !missing.length
  );
}

/** Screen Recording refused, as far as the app can tell. */
async function refused() {
  const { getMediaAccessStatus } = systemPreferences;
  systemPreferences.getMediaAccessStatus = (type) => (type === 'screen' ? 'denied' : 'granted');
  await click('Start live assistant');
  await until(() => seen('Hiding is limited on macOS'));
  await click('It is up to date');
  await until(() => seen('Permissions Required'));
  await sleep(1_000);
  const gates = await js(`[...document.querySelectorAll('[role=dialog]')]
    .filter((d) => d.innerText.includes('Permissions Required')).length`);
  check(`screen recording refused: one permission window opens (${gates})`, gates === 1);
  check('screen recording refused: it says so', await seen('Open Settings'));
  await shot('3-screen-recording-refused');
  systemPreferences.getMediaAccessStatus = getMediaAccessStatus;
  await click('Cancel');
  check('screen recording refused: Cancel goes home', await until(() => seen('Search actions')));
}

async function interview() {
  await click('Start live assistant');
  // Said on the first dialog of the start, not on one of its own after it.
  check(
    'start: warns that a screen share may show the window',
    await until(() => seen('Hiding is limited on macOS'))
  );
  check('start: says the Dock shows the app icon', await seen('Your Dock shows the app icon'));
  await shot('4-capture-notice');
  await click('It is up to date');

  check(
    'start: asks for system audio the first time',
    await until(() => seen('Permissions Required'))
  );
  await shot('5-permissions');
  await click('Grant Access');
  check(
    'start: macOS lets the app hear the Mac',
    await until(() => configStore.getConfig().systemAudioHeard === true, 25_000)
  );
  await shot('6-permissions-granted');
  await clickStart();
  // Last before the interview: the microphone check, which opens it by itself once it hears you.
  check('start: the microphone check opens', await until(() => seen('Microphone check')));
  check('start: it hears the candidate', await until(() => seen('We can hear you'), 20_000));
  await shot('6b-mic-check');
  check('interview: runs', await until(() => running() === 'running', 40_000));
  check(
    'start: the check let go of its socket',
    backend.checks.every((s) => !s.open)
  );
  check(
    'interview: both channels are connected',
    await until(() => backend.sockets.filter((s) => s.open).length === 2)
  );

  // The middle one and not the average, and up to three times, for the reasons given in
  // `system-audio.mjs`.
  const middle = (parts) => [...parts].sort((a, b) => a - b)[parts.length >> 1] ?? -100;
  let levels, quiet, loud;
  // From a file: on a slow Mac `say` is silent for seconds before it speaks, and that was measured.
  const voice = path.join(profile, 'voice.aiff');
  execFileSync('say', ['-o', voice, SPEECH]);
  for (let attempt = 1; attempt <= (cancellerOff ? 1 : 3); attempt++) {
    // The canceller needs a moment of sound before it has the echo.
    const speaking = new Promise((resolve) => spawn('afplay', [voice]).on('exit', resolve));
    await sleep(4_000);
    backend.sockets.forEach((socket) => socket.reset());
    await speaking;
    levels = backend.sockets.map((socket) => middle(socket.levels()));
    for (const socket of backend.sockets) console.log('  info dB:', socket.levels().join(' '));
    [quiet, loud] = [...levels].sort((a, b) => a - b);
    console.log(
      `  info what the backend heard (${attempt}): microphone ${quiet} dB, interviewer ${loud} dB`
    );
    if (loud > -45 && loud - quiet >= 15) break;
  }
  check('interview: the interviewer reaches the backend', loud > -45);
  if (cancellerOff) return check('without the canceller, is in the microphone too', quiet > -45);
  check('interview: and is not in the microphone as well', loud - quiet >= 15);

  const interviewer = backend.sockets[levels.indexOf(loud)];
  interviewer.send({ type: 'final', content: QUESTION });
  check('interview: the question gets a suggestion', await until(() => seen('31 to 52 percent')));
  await shot('7-interview');
}

async function stealth() {
  const docked = () => app.dock.isVisible();
  check('stealth: the Dock icon is there before', docked());
  if (!press(KEY.m)) return check('stealth: the shortcut can be pressed', false);
  check('stealth: ⌃⌥M hides the Dock icon', await until(() => !docked(), 5_000));
  check('stealth: stays above other apps', win.isAlwaysOnTop());
  check('stealth: follows to every Space and over full screen', win.isVisibleOnAllWorkspaces());
  await shot('8-stealth');
  await sleep(1_500);
  press(KEY.m);
  check('stealth: ⌃⌥M brings the Dock icon back', await until(docked, 6_000));
  check(
    'stealth: and lets other windows on top again',
    await until(() => !win.isAlwaysOnTop(), 3_000)
  );

  const before = backend.images;
  press(KEY.f9);
  check('⌃⌥F9 captures the screen', await until(() => backend.images > before, 15_000));
}

app.whenReady().then(async () => {
  let code = 1;
  try {
    await until(() => (win = BrowserWindow.getAllWindows()[0]));
    if (win.webContents.isLoading())
      await new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
    // BlackHole is a virtual microphone, which the app rightly leaves alone. Named like the Mac's own
    // it gets what the Mac's own would; the sound is the same.
    const page = win.webContents.debugger;
    page.attach('1.3');
    await page.sendCommand('Page.enable');
    await page.sendCommand('Page.addScriptToEvaluateOnNewDocument', {
      source: `{ const list = MediaDevices.prototype.enumerateDevices;
        MediaDevices.prototype.enumerateDevices = async function () {
          return (await list.call(this)).filter((d) => d.kind !== 'audioinput' || d.label.startsWith('BlackHole'))
            .map((d) => ({ deviceId: d.deviceId, groupId: d.groupId, kind: d.kind,
              label: d.kind === 'audioinput' ? 'MacBook Pro Microphone' : d.label }));
        }; }`,
    });
    win.webContents.reload();
    if (!(await until(() => seen('Start live assistant').catch(() => false), 60_000)))
      throw new Error(`no home screen: ${await js('document.body.innerText')}`);
    await shot('1-home');

    await chrome();
    if (!cancellerOff) await refused();
    await interview();
    if (!cancellerOff) {
      await stealth();

      if (press(KEY.q)) {
        check('⌃⌥Q stops the interview', await until(() => running() === 'idle', 20_000));
        check(
          'and hangs up both channels',
          await until(() => backend.sockets.every((s) => !s.open))
        );
      }
    }
    await shot('9-after');
    console.log(failures.length ? `\n${failures.length} failed.` : '\nAll checks passed.');
    code = failures.length ? 1 : 0;
  } catch (error) {
    console.error('  FAIL', error);
    if (win) await shot('failed').catch(() => {});
  }
  app.exit(code);
});
