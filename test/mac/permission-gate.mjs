/**
 * The macOS permission gate, run for real in Electron: the app's own dialog, hook, preload and
 * permission handlers, with only the operating system's answers replaced. Clicks through every
 * state a Mac can be in, which nobody can do on demand by hand.
 *
 *   pnpm test:mac-gate
 *
 * On another system it says it is a Mac, which is enough to work on the logic. What macOS itself
 * does with the real permission is in `system-audio.mjs`.
 */
import { app, BrowserWindow, ipcMain, Menu, shell, systemPreferences } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createChecker } from '../helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (process.platform !== 'darwin') {
  // First, or Electron builds its default menu the Mac way, which fails with an error window.
  Menu.setApplicationMenu(null);
  Object.defineProperty(process, 'platform', { value: 'darwin' });
}

// --- What macOS would say -------------------------------------------------------------------
const mac = { microphone: 'granted', screen: 'not-determined' };
const opened = [];
let relaunched = 0;
systemPreferences.getMediaAccessStatus = (type) => mac[type];
systemPreferences.askForMediaAccess = async (type) => {
  mac[type] = 'granted';
  return true;
};
shell.openExternal = async (url) => void opened.push(url);

// --- The app's own main process code --------------------------------------------------------
const main = (file) => import(pathToFileURL(path.join(root, 'electron-dist', file)).href);
const { initializeAudioLoopback } = await main('ipc/transcript.js');
const { registerPermissionHandlers } = await main('ipc/permissions.js');
initializeAudioLoopback();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
registerPermissionHandlers();

let config = {};
ipcMain.handle('config:get', () => config);
ipcMain.handle('config:update', (_event, updates) => (config = { ...config, ...updates }));

const { check, failures } = createChecker('mac-permission-gate');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// --- The page --------------------------------------------------------------------------------
let page;
const js = (code) => page.executeJavaScript(code, true);
const T = {
  grant: 'Grant Access',
  settings: 'Open Settings',
  restart: 'Restart App',
  again: 'Check Again',
  start: 'Start',
};
const rowOf = (label) =>
  `[...document.querySelectorAll('[role=dialog] div.flex.items-start')].find((e) => e.innerText.startsWith('${label}'))`;
const row = (label) =>
  js(`(() => { const e = ${rowOf(label)}; return e && {
    text: e.innerText,
    buttons: Object.fromEntries([...e.querySelectorAll('button')].map((b) => [b.innerText, !b.disabled])),
  }; })()`);
const button = (name) =>
  `[...document.querySelectorAll('[role=dialog] button')].filter((b) => b.innerText === '${name}')`;
const enabled = (name) => js(`${button(name)}.at(-1)?.disabled === false`);
const click = (name, label) =>
  js(
    label
      ? `[...${rowOf(label)}.querySelectorAll('button')].find((b) => b.innerText === '${name}').click()`
      : `${button(name)}.at(-1).click()`
  );
async function until(test, timeoutMs = 10_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await test()) return true;
    await sleep(100);
  }
  return false;
}

/** Stands in for the system's capture: `sound`, or `ended` the way a refusal arrives. */
const capture = (kind) =>
  js(`navigator.mediaDevices.getDisplayMedia = async () => {
    const ctx = new AudioContext();
    const out = ctx.createMediaStreamDestination();
    const tone = ctx.createOscillator();
    tone.connect(out);
    tone.start();
    if ('${kind}' === 'ended') out.stream.getAudioTracks()[0].stop();
    return out.stream;
  }; 0`);

async function open(window, { microphone = 'granted', screen = 'not-determined', heard = false }) {
  Object.assign(mac, { microphone, screen });
  config = { uiLanguage: 'en', systemAudioHeard: heard };
  opened.length = 0;
  await window.loadFile(path.join(root, 'node_modules/.cache/mac-gate/gate.html'));
  page = window.webContents;
  await until(
    async () => (await row('System Audio')) && !(await row('Microphone')).text.includes('Checking')
  );
}

const isMicrophonePane = (url) => url.endsWith('Privacy_Microphone');
const isScreenPane = (url) => url.endsWith('Privacy_ScreenCapture');

async function states(window) {
  await open(window, { microphone: 'not-determined' });
  check('first run: Start waits', !(await enabled(T.start)));
  await click(T.grant, 'Microphone');
  check(
    'first run: the microphone is asked for and turns granted',
    await until(async () => (await row('Microphone')).text.includes('Access granted'))
  );
  check('first run: Start still waits for system audio', !(await enabled(T.start)));
  await capture('sound');
  await js(`{ const start = ${button(T.start)}.at(-1);
    window.startTurned = [];
    new MutationObserver(() => window.startTurned.push(start.disabled ? 'off' : 'on'))
      .observe(start, { attributes: true, attributeFilter: ['disabled'] }); }`);
  await click(T.grant, 'System Audio');
  check(
    'first run: the tone is heard and system audio turns granted',
    await until(async () => (await row('System Audio')).text.includes('Access granted'))
  );
  check('first run: that is remembered', config.systemAudioHeard === true);
  check('first run: Start opens up', await until(() => enabled(T.start)));
  await sleep(500);
  // A press in between would be lost.
  const turned = await js(`window.startTurned.join(' ')`);
  check(`first run: Start stays open once it is (${turned})`, turned === 'on');
  await click(T.start);
  check(
    'first run: Start starts the session',
    await until(() => js(`document.body.dataset.started === 'true'`), 2_000)
  );

  await open(window, { heard: true });
  check('next run: system audio is not asked for again', await enabled(T.start));

  await open(window, { microphone: 'denied' });
  await click(T.settings, 'Microphone');
  check('microphone refused: Start is blocked', !(await enabled(T.start)));
  check(
    'microphone refused: opens its settings page',
    await until(() => opened.some(isMicrophonePane), 2_000)
  );
  mac.microphone = 'granted';
  await js(`window.dispatchEvent(new Event('focus'))`);
  check(
    'microphone refused: allowed in Settings, noticed on coming back',
    await until(async () => (await row('Microphone')).text.includes('Access granted'))
  );

  await open(window, { screen: 'denied', heard: true });
  await click(T.settings, 'Screen Recording');
  check('screen refused: Start is blocked', !(await enabled(T.start)));
  check(
    'screen refused: opens its settings page',
    await until(() => opened.some(isScreenPane), 2_000)
  );

  // The process launched without the grant, so macOS applies it only after a restart.
  await open(window, { screen: 'granted' });
  const waiting = await row('System Audio');
  check('screen allowed while running: Start waits for a restart', !(await enabled(T.start)));
  check('screen allowed while running: no capture before it', waiting.buttons[T.grant] === false);
  app.relaunch = () => relaunched++;
  const { exit } = app;
  app.exit = () => {};
  await click(T.restart, 'Screen Recording');
  check(
    'screen allowed while running: Restart App restarts',
    await until(() => relaunched === 1, 2_000)
  );
  app.exit = exit;

  await open(window, {});
  await capture('ended');
  await click(T.grant, 'System Audio');
  check(
    'system audio refused: says it is listening',
    (await row('System Audio')).text.includes('Listening')
  );
  check(
    'system audio refused: told after the prompt had its time',
    await until(async () => (await row('System Audio')).text.includes('was not heard'), 30_000)
  );
  check('system audio refused: nothing is remembered', config.systemAudioHeard === false);
  check('system audio refused: Start is still possible', await until(() => enabled(T.start)));
  await click(T.settings, 'System Audio');
  check(
    'system audio refused: opens the page macOS lists it on',
    await until(() => opened.some(isScreenPane), 2_000)
  );
  await capture('sound');
  await click(T.again);
  check(
    'system audio refused: Check Again finds it allowed',
    await until(async () => (await row('System Audio')).text.includes('Access granted'))
  );
}

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  let code = 1;
  try {
    const window = new BrowserWindow({
      show: false,
      webPreferences: {
        preload: path.join(root, 'electron-dist/preload.cjs'),
        contextIsolation: true,
        backgroundThrottling: false,
      },
    });
    await states(window);

    console.log(failures.length ? `\n${failures.length} failed.` : '\nAll checks passed.');
    code = failures.length ? 1 : 0;
  } catch (error) {
    console.error(error);
  }
  app.exit(code);
});
