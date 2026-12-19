/**
 * The microphone check (#185), run for real: the app's own dialog, hook and preload in Electron,
 * speaking a recording into Chromium's fake microphone, through a local backend's real
 * speech-to-text. Nothing about the check itself is stubbed; only the config store is held in
 * memory and the microphone is a file.
 *
 * Needs the backend running on localhost:8080 and a session token for an account on it:
 *
 *   pnpm electron:build-main
 *   pnpm exec vite -c test/manual/mic-check/vite.config.ts      (leave running)
 *   MIC_WAV=<file.wav> MIC_TOKEN=<token> [MIC_LANG=ja] [MIC_KIND=mock] [MIC_EXPECT=silence] \
 *     [MIC_SHOTS=<dir>] pnpm exec electron test/manual/mic-check/run.mjs
 *
 * The WAV loops for as long as the microphone is open. Windows only so far, run by hand, and
 * deliberately not in test/run.mjs.
 */
import { app, BrowserWindow, ipcMain, Menu, session } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const wav = process.env.MIC_WAV;
const token = process.env.MIC_TOKEN;
const kind = process.env.MIC_KIND === 'mock' ? 'mock' : 'live';
const language = process.env.MIC_LANG ?? 'en';
const expectSilence = process.env.MIC_EXPECT === 'silence';
const shots = process.env.MIC_SHOTS;
if (!wav || !token) {
  console.error('MIC_WAV and MIC_TOKEN are required');
  process.exit(2);
}

Menu.setApplicationMenu(null);
app.commandLine.appendSwitch('use-fake-device-for-media-stream');
app.commandLine.appendSwitch('use-fake-ui-for-media-stream');
app.commandLine.appendSwitch('use-file-for-fake-audio-capture', wav);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let config = { uiLanguage: 'en', language, audioInputDeviceName: '', sessionToken: token };
ipcMain.handle('config:get', () => config);
ipcMain.handle('config:update', (_event, updates) => (config = { ...config, ...updates }));
ipcMain.handle('transcription:set-session-token', (_event, value) =>
  session.defaultSession.cookies.set({
    url: 'http://localhost:8080',
    name: 'session_token',
    value,
    httpOnly: false,
    sameSite: 'lax',
  })
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failures = [];
const check = (label, ok) => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${label}`);
  if (!ok) failures.push(label);
};

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  let code = 1;
  try {
    const window = new BrowserWindow({
      width: 840,
      height: 600,
      show: true,
      backgroundColor: '#0b0b0f',
      webPreferences: {
        preload: path.join(root, 'electron-dist/preload.cjs'),
        contextIsolation: true,
        backgroundThrottling: false,
      },
    });
    const page = window.webContents;
    page.on('console-message', (event) => {
      const { level, message } = event;
      if (level === 'warning' || level === 'error' || /MicCheck|LiveTranscription/.test(message))
        console.log(`  [renderer ${level}] ${message}`);
    });
    await window.loadURL(`http://localhost:15998/?kind=${kind}`);

    const js = (code) => page.executeJavaScript(code, true);
    const read = () =>
      js(`(() => {
        const dialog = document.querySelector('[role=dialog]');
        if (!dialog) return null;
        const prompt = dialog.querySelector('[data-mic-check-sentence] [role=status]')?.innerText ?? '';
        const feedback = dialog.querySelector('[data-mic-check-feedback] [role=status]')?.innerText ?? '';
        const passedPanel = dialog.querySelector('[data-mic-check-passed]');
        return {
          status: passedPanel ? passedPanel.innerText.split('\\n')[0] : feedback || prompt,
          heard: dialog.querySelector('[data-heard]')?.innerText ?? '',
          checks: [...dialog.querySelectorAll('[data-mic-check-list] li')].map((li) => li.dataset.state).join(','),
          doubt: passedPanel?.dataset.languageDoubt === 'true',
          buttons: [...dialog.querySelectorAll('button')].map((b) => b.innerText + (b.disabled ? ' (off)' : '')).filter(Boolean),
          lit: [...dialog.querySelectorAll('[data-lit]')].map((s) => s.innerText).join(' '),
          passed: document.body.dataset.passed ?? null,
          cancelled: document.body.dataset.cancelled ?? null,
        };
      })()`);
    const shot = async (name) => {
      if (!shots) return;
      fs.mkdirSync(shots, { recursive: true });
      const image = await page.capturePage();
      fs.writeFileSync(path.join(shots, `${kind}-${language}-${name}.png`), image.toPNG());
    };

    const timeline = [];
    let last = '';
    const started = Date.now();
    const seen = new Set();
    let state = null;
    while (Date.now() - started < (expectSilence ? 26_000 : 15_000)) {
      state = await read();
      const line = state && `${state.status} | ${state.heard} | ${state.checks}`;
      if (line && line !== last) {
        timeline.push(`${((Date.now() - started) / 1000).toFixed(1)}s  ${line}`);
        last = line;
      }
      if (state) {
        for (const [key, test] of [
          ['listening', () => state.status.startsWith('Go ahead')],
          ['hint', () => state.status.startsWith('No sound')],
          // Words the sentence has light up in it; only others are shown as heard text.
          ['heard', () => Boolean(state.heard || state.lit)],
          ['passed-state', () => state.status.startsWith('We can hear you')],
          ['timed-out', () => state.status.startsWith('No words came through')],
        ]) {
          if (!seen.has(key) && test()) {
            seen.add(key);
            await shot(key);
            // Colours fade in over 200 ms: the settled state is the one a person reads.
            if (key === 'passed-state') {
              await sleep(500);
              await shot('passed-settled');
            }
          }
        }
      }
      if (state?.passed || (expectSilence && seen.has('timed-out'))) break;
      await sleep(100);
    }
    console.log(timeline.map((l) => `    ${l}`).join('\n'));

    if (expectSilence) {
      check('silence never passes', !state?.passed);
      check('says no sound is reaching the app', seen.has('hint'));
      check('stops listening and says so', seen.has('timed-out'));
      check(
        'offers Try again, and nothing that goes on unchecked',
        state.buttons.includes('Try again') && !state.buttons.some((b) => b.startsWith('Continue'))
      );
      await js(
        `[...document.querySelectorAll('[role=dialog] button')].find((b) => b.innerText === 'Cancel').click()`
      );
      await sleep(300);
      check('Cancel backs out', ((await read())?.cancelled ?? null) !== null);
    } else {
      check('the recording passes the check', Boolean(state?.passed));
      check(`it was heard: "${state?.heard}"`, seen.has('heard'));
      check(`the sentence lit up as it was heard: "${state?.lit}"`, (state?.lit ?? '').length > 0);
      check(
        `passed ${(Number(state?.passed) / 1000).toFixed(1)}s after the dialog opened`,
        Number(state?.passed) < 12_000
      );
      check('the microphone was stored for the interview', config.audioInputDeviceName !== '');
    }

    console.log(failures.length ? `\n${failures.length} failed.` : '\nAll checks passed.');
    code = failures.length ? 1 : 0;
  } catch (error) {
    console.error(error);
  }
  app.exit(code);
});
