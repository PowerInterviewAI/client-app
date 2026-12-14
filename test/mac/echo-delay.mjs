/**
 * Measures, rather than checks, the echo canceller: how late the system's copy of the sound is
 * against the microphone, and what is left of the echo each second.
 *
 *   electron test/mac/echo-delay.mjs [added delay in ms]
 *
 * Chromium holds the microphone back so that the copy arrives first. A copy later than that cannot
 * be cancelled.
 */
import { app, BrowserWindow, ipcMain } from 'electron';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const delay = Number(process.argv.at(-1)) || 0;
if (delay)
  app.commandLine.appendSwitch(
    'enable-features',
    `SystemLoopbackAsAecReference:added_delay_ms/${delay}`
  );
const { initializeAudioLoopback } = await import(
  pathToFileURL(path.join(root, 'electron-dist/ipc/transcript.js')).href
);
initializeAudioLoopback();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
ipcMain.handle('config:get', () => ({ uiLanguage: 'en' }));
ipcMain.handle('permissions:check-all', () => ({ mic: 'granted', screen: 'granted' }));

const SPEECH =
  'Thanks for joining today. To start, tell me about a product decision that changed the numbers. ' +
  'What did you measure, who did you work with, and what would you do differently if you had to do it again?';
const say = () => new Promise((resolve) => spawn('say', [SPEECH]).on('exit', resolve));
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
      window.lag = async () => {
        tap.disconnect();
        [...system.getTracks(), ...mic.getTracks()].forEach((t) => t.stop());
        const step = Math.round(ctx.sampleRate / 200);
        const [m, s] = got.map((x) => {
          const out = [];
          for (let i = 0; i + step < x.length; i += step) {
            let v = 0; for (let j = 0; j < step; j++) v += Math.abs(x[i + j]);
            out.push(v / step);
          }
          const mean = out.reduce((a, b) => a + b, 0) / out.length;
          return out.map((v) => v - mean);
        });
        let best = { r: -1 };
        for (let k = -160; k <= 160; k++) {
          let ms = 0, mm = 0, ss = 0;
          for (let i = 200; i < Math.min(m.length, s.length) - 200; i++) {
            ms += m[i] * s[i + k]; mm += m[i] ** 2; ss += s[i + k] ** 2;
          }
          const r = ms / Math.sqrt(mm * ss + 1e-12);
          if (r > best.r) best = { r: +r.toFixed(2), ms: k * 5 };
        }
        await ctx.close();
        return best;
      };
    })()`);
    await say();
    const lag = await js('window.lag()');
    console.log(`  info the system's copy is ${lag.ms} ms behind the microphone (match ${lag.r})`);

    for (let run = 1; run <= 3; run++) {
      const applied = await js(`(async () => {
        const stream = await ${MIC}('all');
        const [track] = stream.getAudioTracks();
        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        ctx.createMediaStreamSource(stream).connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        const seconds = [];
        const openedAt = Date.now();
        const timer = setInterval(() => {
          const second = Math.floor((Date.now() - openedAt) / 1000);
          const at = (seconds[second] ??= [0, 0]);
          analyser.getFloatTimeDomainData(samples);
          for (const v of samples) at[0] += v * v;
          at[1] += samples.length;
        }, 40);
        window.finish = () => { clearInterval(timer); track.stop(); void ctx.close();
          return Array.from(seconds, (at) => at ? Math.round(10 * Math.log10(at[0] / at[1] + 1e-10)) : null); };
        return track.getSettings().echoCancellation;
      })()`);
      await say();
      console.log(
        `  info delay ${delay || 170} run ${run} (${applied}): ${(await js('window.finish()')).join(' ')} dB`
      );
    }
  } catch (error) {
    console.error(error);
  }
  app.exit(0);
});
