/**
 * Measures, rather than checks, whether sound goes missing on the way. A steady tone is recorded from
 * the microphone and from the system's copy of it; each jump in its phase is a gap. The canceller has
 * to find the echo again after every one.
 *
 *   electron test/mac/sound-gaps.mjs
 */
import { app, BrowserWindow, ipcMain } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { initializeAudioLoopback } = await import(
  pathToFileURL(path.join(root, 'electron-dist/ipc/transcript.js')).href
);
initializeAudioLoopback();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
ipcMain.handle('config:get', () => ({ uiLanguage: 'en' }));
ipcMain.handle('permissions:check-all', () => ({ mic: 'granted', screen: 'granted' }));

const HZ = 1000;
const SECONDS = 12;
/** A quiet tone as a file, played by another program the way a call would be. */
function toneFile() {
  const rate = 48_000;
  const data = Buffer.alloc(rate * SECONDS * 2);
  for (let i = 0; i < rate * SECONDS; i++)
    data.writeInt16LE(Math.round(6000 * Math.sin((2 * Math.PI * HZ * i) / rate)), i * 2);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  const file = path.join(os.tmpdir(), 'tone.wav');
  fs.writeFileSync(file, Buffer.concat([head, data]));
  return file;
}
const play = (file) => new Promise((resolve) => spawn('afplay', [file]).on('exit', resolve));
const MIC = `(async (echoCancellation) => {
  const all = await navigator.mediaDevices.enumerateDevices();
  const mic = all.find((d) => d.kind === 'audioinput' && /^BlackHole/.test(d.label));
  return navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: mic.deviceId },
    echoCancellation, noiseSuppression: false, autoGainControl: false } });
})`;

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  try {
    const window = new BrowserWindow({
      show: false,
      webPreferences: {
        preload: path.join(root, 'electron-dist/preload.cjs'),
        backgroundThrottling: false,
      },
    });
    await window.loadFile(path.join(root, 'node_modules/.cache/mac-gate/gate.html'));
    const js = (source) => window.webContents.executeJavaScript(source, true);

    await js(`(async () => {
      await window.electronAPI.transcription.enableLoopbackAudio();
      const system = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
      const mic = await ${MIC}(false);
      const ctx = new AudioContext();
      const merge = ctx.createChannelMerger(2);
      ctx.createMediaStreamSource(mic).connect(merge, 0, 0);
      ctx.createMediaStreamSource(new MediaStream(system.getAudioTracks())).connect(merge, 0, 1);
      const tap = ctx.createScriptProcessor(4096, 2, 1);
      const got = [[], []];
      tap.onaudioprocess = (e) => [0, 1].forEach((c) => got[c].push(...e.inputBuffer.getChannelData(c)));
      merge.connect(tap); tap.connect(ctx.destination);
      window.gaps = async () => {
        tap.disconnect();
        [...system.getTracks(), ...mic.getTracks()].forEach((t) => t.stop());
        const rate = ctx.sampleRate;
        const block = Math.round(rate / 100);
        const found = got.map((x) => {
          let last = null, blocks = 0, jumps = [];
          for (let b = 0; (b + 1) * block <= x.length; b++) {
            let re = 0, im = 0;
            for (let i = b * block; i < (b + 1) * block; i++) {
              re += x[i] * Math.cos((2 * Math.PI * ${HZ} * i) / rate);
              im += x[i] * Math.sin((2 * Math.PI * ${HZ} * i) / rate);
            }
            if (Math.hypot(re, im) / block < 0.005) { last = null; continue; }
            blocks++;
            const phase = Math.atan2(im, re);
            if (last !== null) {
              const step = Math.abs(Math.atan2(Math.sin(phase - last), Math.cos(phase - last)));
              if (step > 0.2) jumps.push((b / 100).toFixed(1));
            }
            last = phase;
          }
          return { seconds: blocks / 100, jumps: jumps.length, at: jumps.slice(0, 30).join(' ') };
        });
        await ctx.close();
        return { microphone: found[0], system: found[1] };
      };
    })()`);
    await play(toneFile());
    console.log('  info gaps:', JSON.stringify(await js('window.gaps()')));
    console.log(
      '  info load:',
      os
        .loadavg()
        .map((n) => n.toFixed(1))
        .join(' '),
      'on',
      os.cpus().length,
      'cores'
    );
  } catch (error) {
    console.error(error);
  }
  app.exit(0);
});
