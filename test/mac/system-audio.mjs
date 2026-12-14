/**
 * The real system audio capture on macOS, against the real permission, with nothing replaced.
 *
 *   electron test/mac/system-audio.mjs allowed|refused
 *
 * Needs a Mac whose sound output is BlackHole, where what is played comes straight back in through
 * the microphone: the worst echo there is. The caller sets the permission first; see
 * `.github/workflows/macos.yml`.
 */
import { app, BrowserWindow, ipcMain } from 'electron';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createChecker } from '../helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const allowed = process.argv.at(-1) === 'allowed';
const SPEECH =
  'Thanks for joining today. To start, tell me about a product decision that changed the numbers. ' +
  'What did you measure, who did you work with, and what would you do differently if you had to do it again?';

// From a file: on a slow Mac `say` is silent for seconds before it speaks, and that was measured.
const voice = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'voice-')), 'voice.aiff');
execFileSync('say', ['-o', voice, SPEECH]);

const { initializeAudioLoopback } = await import(
  pathToFileURL(path.join(root, 'electron-dist/ipc/transcript.js')).href
);
initializeAudioLoopback();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
ipcMain.handle('config:get', () => ({ uiLanguage: 'en' }));
ipcMain.handle('permissions:check-all', () => ({ mic: 'granted', screen: 'granted' }));

const { check, failures } = createChecker(`mac-system-audio (${allowed ? 'allowed' : 'refused'})`);

/**
 * How loud the microphone is while another app speaks, in dB, once the canceller has settled.
 *
 * The middle quarter-second and not the average. These virtual Macs drop bits of what the microphone
 * hears, up to two a second, while the system's own copy arrives whole. The canceller has to find the
 * echo again after each one, and a few such moments outweigh all the rest in an average.
 */
async function echoLevel(js, echoCancellation) {
  const opened = await js(`(async () => {
    const all = await navigator.mediaDevices.enumerateDevices();
    const mic = all.find((d) => d.kind === 'audioinput' && /^BlackHole/.test(d.label));
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { deviceId: { exact: mic.deviceId }, echoCancellation: ${JSON.stringify(echoCancellation)} },
    });
    const [track] = stream.getAudioTracks();
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const parts = [];
    const openedAt = Date.now();
    const timer = setInterval(() => {
      const part = Math.floor((Date.now() - openedAt - 4000) / 250);
      if (part < 0) return;
      const at = (parts[part] ??= [0, 0]);
      analyser.getFloatTimeDomainData(samples);
      for (const s of samples) at[0] += s * s;
      at[1] += samples.length;
    }, 40);
    window.finish = () => {
      clearInterval(timer);
      const state = track.readyState;
      track.stop();
      const levels = parts.filter(Boolean).map(([sum, count]) => 10 * Math.log10(sum / count + 1e-10));
      levels.sort((a, b) => a - b);
      return { state, db: Math.round(levels[levels.length >> 1]) };
    };
    return track.getSettings().echoCancellation;
  })()`);
  await new Promise((resolve) => spawn('afplay', [voice]).on('exit', resolve));
  return { applied: opened, ...(await js('window.finish()')) };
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
    await window.loadFile(path.join(root, 'node_modules/.cache/mac-gate/gate.html'));
    const js = (source) => window.webContents.executeJavaScript(source, true);

    const startedAt = Date.now();
    // As long as the app itself goes on trying, the first time it asks.
    const heard = await js(
      `window.canHearSystemAudio(${allowed ? 15_000 : 0}).catch((e) => String(e))`
    );
    console.log(`  info heard=${heard} after ${Date.now() - startedAt} ms`);
    if (allowed) check('the app hears what the Mac plays', heard === true);
    else check('the app notices that it cannot hear', heard !== true);

    const before = await echoLevel(js, true);
    console.log('  info microphone, only this app cancelled:', JSON.stringify(before));
    // Up to three times, because on a bad stretch the dropped sound described above leaves the
    // canceller no time to settle. One that does not work fails them all: the echo stays as it was.
    let after;
    for (let attempt = 1; attempt <= (allowed ? 3 : 1); attempt++) {
      after = await echoLevel(js, 'all').catch((e) => ({ error: String(e) }));
      console.log(`  info microphone, whole system cancelled (${attempt}):`, JSON.stringify(after));
      if (before.db - after.db >= 15) break;
    }
    if (allowed) {
      check('another app is heard in the microphone without it', before.db > -50);
      check('macOS grants system-wide echo cancellation', after.applied === 'all');
      check('the microphone stays open', after.state === 'live');
      check('it takes most of the other app out', before.db - after.db >= 15);
    }

    console.log(failures.length ? `\n${failures.length} failed.` : '\nAll checks passed.');
    code = failures.length ? 1 : 0;
  } catch (error) {
    console.error(error);
  }
  app.exit(code);
});
