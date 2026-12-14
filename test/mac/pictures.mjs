/**
 * Takes the website's pictures of the app on a Mac: the whole desktop, and the app's window on its
 * own. The real app with sample content, on a GitHub Mac that `mac-pictures.yml` has set up.
 *
 *   NODE_ENV=development electron test/mac/pictures.mjs     (with `pnpm dev` on port 15173)
 */
import { app, BrowserWindow, screen, systemPreferences } from 'electron';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { startBackend } from './backend.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shots = path.join(root, 'mac-pictures');
fs.mkdirSync(shots, { recursive: true });
const zoom = Number(process.env.ZOOM) || 1;

const Q1 = 'To start, tell me about a product decision that changed the numbers.';
const Q2 = 'And how do you decide when the data is incomplete?';
const A1 =
  '**Activation: 31% to 52% in two quarters**\n\n- **Problem:** most new teams never finished setup\n- **Your call:** rebuild the *first-run flow*, one step at a time\n- **Team:** two engineers, one designer\n- **Link:** Northwind wants *experiments*, so end on how you tested it\n';
const A2 =
  '**Small test, clear deadline**\n\n- Say **what would change your mind**\n- **Pilot first:** three stores before sixty at Lumen\n- Set a *date to decide*, then commit\n';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'power-interview-'));
app.setName('Power Interview AI');
app.setPath('userData', profile);
fs.writeFileSync(
  path.join(profile, 'config.json'),
  JSON.stringify({
    window: {
      bounds: { x: 60, y: 60, width: 1000, height: 640 },
      zoomFactor: zoom,
      stealthOpacity: 0.8,
    },
    runtime: {
      sessionToken: 'sample',
      uiLanguage: 'en',
      language: 'en',
      audioInputDeviceName: '',
      hintOnlyMode: true,
      liveOpacity: 1,
    },
  })
);

const backend = await startBackend({
  answers: [
    [Q1, A1],
    [Q2, A2],
  ],
});
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(what, test, timeoutMs = 30_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await test()) return;
    await sleep(150);
  }
  throw new Error(`never: ${what}`);
}

app.on('browser-window-created', (_event, window) => {
  window.webContents.openDevTools = () => {};
});
await import(pathToFileURL(path.join(root, 'electron-dist/index.js')).href);
const { appStateService } = await import(
  pathToFileURL(path.join(root, 'electron-dist/services/app-state.service.js')).href
);

let win;
const js = (code) => win.webContents.executeJavaScript(code, true);
const seen = (text) => js(`document.body.innerText.includes(${JSON.stringify(text)})`);
/** Presses the last visible button whose name starts with `text`, once it can be pressed. */
const click = (text) =>
  until(`a button "${text}"`, () =>
    js(`(() => {
      const b = [...document.querySelectorAll('button,[role=button]')].filter((e) => e.getClientRects().length &&
        ((e.innerText.trim() || e.getAttribute('aria-label')) ?? '').startsWith(${JSON.stringify(text)})).at(-1);
      if (!b || b.disabled || b.ariaDisabled === 'true') return false;
      b.click();
      return true;
    })()`)
  );
const system = (...lines) =>
  execFileSync(
    'osascript',
    lines.flatMap((line) => ['-e', line]),
    { timeout: 20_000 }
  )
    .toString()
    .trim();
const events = (line) => system(`tell application "System Events" to ${line}`);

/** The whole desktop, or only the app's window with its rounded corners on nothing. */
async function shoot(name, only) {
  // Nothing looks selected, and no focus ring is left from a press.
  await js('document.activeElement?.blur()');
  await sleep(900);
  win.setContentProtection(false);
  await sleep(500);
  const id = win.getMediaSourceId().split(':')[1];
  execFileSync('screencapture', [
    '-x',
    ...(only ? ['-o', `-l${id}`] : []),
    path.join(shots, `${name}.png`),
  ]);
  win.setContentProtection(true);
  console.log('  took', name);
}

/** The Dock of these Macs shows an app that was opened only once the Mac goes from light to dark. */
async function refreshDock() {
  for (const dark of [false, true]) {
    events(`tell appearance preferences to set dark mode to ${dark}`);
    await sleep(3_000);
  }
}

/** Notes in a Chrome window of their own, in the app's sample story. Gives back the process. */
async function notes(x, y, width, height) {
  const chrome = spawn(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    [
      `--app=${pathToFileURL(path.join(root, 'test/mac/notes.html')).href}`,
      `--user-data-dir=${fs.mkdtempSync(path.join(profile, 'chrome-'))}`,
      `--window-position=${x},${y}`,
      `--window-size=${width},${height}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--use-mock-keychain',
    ],
    { stdio: 'ignore' }
  );
  await sleep(12_000);
  await refreshDock();
  return chrome;
}

async function take() {
  const { workArea: area, scaleFactor, size } = screen.getPrimaryDisplay();
  console.log('  display', JSON.stringify({ size, area, scaleFactor, zoom }));
  const place = (width, height, x, y) => {
    const w = Math.round(Math.min(width * zoom, area.width - 40));
    const h = Math.round(Math.min(height * zoom, area.height - 30));
    win.setBounds({
      x: Math.round(x ?? area.x + (area.width - w) / 2),
      y: Math.round(y ?? area.y + (area.height - h) / 2),
      width: w,
      height: h,
    });
    return { w, h };
  };

  place(975, 638);
  app.setActivationPolicy('regular');
  await app.dock.show();
  app.dock.setIcon(path.join(root, 'build/icon.png'));
  // Long enough for the Dock to take up the app.
  await sleep(30_000);
  await refreshDock();
  app.focus({ steal: true });
  win.focus();
  await shoot('desktop-home');
  await shoot('window-home', true);

  // Screen Recording refused, as far as the app can tell.
  const { getMediaAccessStatus } = systemPreferences;
  systemPreferences.getMediaAccessStatus = (type) => (type === 'screen' ? 'denied' : 'granted');
  const start = async () => {
    await click('Start live assistant');
    await click('It is up to date');
    await until('the capture notice', () => seen('Hiding is limited on macOS'));
  };
  await start();
  await shoot('window-capture-notice', true);
  await click('Start');
  await until('the permissions', () => seen('Permissions Required'));
  await shoot('window-permissions-refused', true);
  systemPreferences.getMediaAccessStatus = getMediaAccessStatus;
  await click('Cancel');
  await until('home', () => seen('Search actions'));

  await start();
  await click('Start');
  await until('the permissions', () => seen('Permissions Required'));
  await shoot('desktop-permissions');
  await shoot('window-permissions', true);
  await click('Grant Access');
  await until(
    'system audio',
    async () => !(await seen('Grant Access')) && !(await seen('Listening'))
  );
  await shoot('window-permissions-granted', true);
  await click('Start');
  await until('the interview', () => appStateService.getState().runningState === 'running', 60_000);

  // The interviewer speaks throughout, so the meter moves; the louder channel is theirs.
  // From a file, because `say` can be silent for many seconds before it speaks.
  const voice = path.join(profile, 'voice.aiff');
  execFileSync('say', ['-o', voice, `${Q1} ${Q2}`]);
  const speaking = spawn('sh', ['-c', `while :; do afplay '${voice}'; done`], { detached: true });
  try {
    // The first seconds do not count: the microphone still hears the speakers then.
    await until(
      'the interviewer heard',
      () => backend.sockets.some((socket) => socket.levels().some((level) => level > -45)),
      90_000
    );
    await sleep(6_000);
    for (const socket of backend.sockets) socket.reset();
    await sleep(8_000);
    const loudness = (socket) => socket.levels().sort((a, b) => a - b)[socket.levels().length >> 1];
    console.log('  loudness', backend.sockets.map(loudness).join(', '));
    const interviewer = backend.sockets
      .filter((socket) => socket.open)
      .sort((a, b) => loudness(b) - loudness(a))[0];
    const asked = async (question, inAnswer) => {
      interviewer.send({ type: 'final', content: question });
      await until(`the answer to "${question}"`, () => seen(inAnswer));
    };
    await asked(`Thanks for joining, Emma. ${Q1}`, 'Activation: 31% to 52%');
    await sleep(6_000);
    await asked(`Nice. ${Q2}`, 'Small test, clear deadline');
    await sleep(1_500);
    await shoot('window-interview', true);

    // Beside the notes: they take the left third, the app the rest.
    const gap = 24;
    const notesWidth = Math.round(area.width * 0.31);
    const height = Math.round(area.height - 2 * gap);
    let chrome = await notes(area.x + gap, area.y + gap, notesWidth, height);
    win.setBounds({
      x: area.x + notesWidth + 2 * gap,
      y: area.y + gap,
      width: area.width - notesWidth - 3 * gap,
      height,
    });
    await until('the app in front', () => {
      app.focus({ steal: true });
      win.focus();
      return win.isFocused();
    });
    await shoot('desktop-interview');

    // Stealth floats over what one is working in.
    chrome.kill();
    await sleep(2_000);
    events('key code 46 using {control down, option down}');
    await until('stealth', () => !app.dock.isVisible());
    chrome = await notes(area.x + gap, area.y + gap, area.width - 2 * gap, height);
    await shoot('desktop-stealth');
    await shoot('window-stealth', true);
    chrome.kill();
  } finally {
    process.kill(-speaking.pid);
  }
}

app.whenReady().then(async () => {
  let code = 1;
  try {
    await until('a window', () => (win = BrowserWindow.getAllWindows()[0]));
    if (win.webContents.isLoading())
      await new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
    // The cable that stands in for the microphone gets the name of a real one.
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
    await until('home', () => seen('Start live assistant').catch(() => false), 60_000);
    await sleep(1_500);
    await take();
    code = 0;
  } catch (error) {
    console.error(error);
    win?.setContentProtection(false);
    await sleep(500);
    execFileSync('screencapture', ['-x', path.join(shots, 'failed.png')]);
  }
  app.exit(code);
});
