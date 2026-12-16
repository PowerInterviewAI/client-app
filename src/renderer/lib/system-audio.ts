import { currentTranslation } from '@/i18n';
import { isMac } from '@/lib/consts';
import { getElectron } from '@/lib/utils';

/**
 * Whether the live microphone may use the system-wide echo canceller. It listens to system audio,
 * which Windows needs no permission for. On a Mac it needs System Audio Recording, which the
 * permission gate lets a start go on without, and without it the canceller can feed the
 * microphone silence without ending it. The microphone check and the session it guards decide
 * this the same way, or the check passes a microphone the interview will not hear.
 */
export function systemWideCancellerUsable(systemAudioHeard: boolean | undefined): boolean {
  return !isMac || systemAudioHeard === true;
}

const GET_DISPLAY_MEDIA_TIMEOUT_MS = 20_000;

/** What this computer is playing, the interviewer included: `getDisplayMedia`, video dropped. */
export async function openSystemAudio(): Promise<MediaStream> {
  const electron = getElectron();
  if (!electron) throw new Error('Electron API not available');

  let displayStream: MediaStream;
  try {
    await electron.transcription.enableLoopbackAudio();
    displayStream = await Promise.race([
      navigator.mediaDevices.getDisplayMedia({ audio: true, video: true }),
      new Promise<never>((_, reject) =>
        window.setTimeout(
          () => reject(new Error(currentTranslation().assistant.screenCaptureTimedOut)),
          GET_DISPLAY_MEDIA_TIMEOUT_MS
        )
      ),
    ]);
  } finally {
    await electron.transcription.disableLoopbackAudio().catch(() => {});
  }

  displayStream.getVideoTracks().forEach((track) => {
    track.stop();
    displayStream.removeTrack(track);
  });
  return displayStream;
}

const TONE_GAIN = 0.02;
const LISTEN_MS = 2_000;
const LISTEN_STEP_MS = 100;
const RETRY_MS = 1_000;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** Whether anything but digital silence arrives. A blocked capture ends, or stays at zero. */
async function carriesSound(ctx: AudioContext, stream: MediaStream): Promise<boolean> {
  const track = stream.getAudioTracks()[0];
  if (!track) return false;
  const analyser = ctx.createAnalyser();
  ctx.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  for (let waited = 0; waited < LISTEN_MS; waited += LISTEN_STEP_MS) {
    await wait(LISTEN_STEP_MS);
    if (track.readyState === 'ended') return false;
    analyser.getFloatTimeDomainData(samples);
    if (samples.some((sample) => sample !== 0)) return true;
  }
  return false;
}

/**
 * Whether this app can hear what the computer plays, found out by playing a quiet tone and
 * listening for it. macOS has no way to ask for the state of its System Audio Recording permission,
 * and reports nothing when it is missing; opening the capture is also what raises its prompt.
 *
 * Tries again until `giveUpAfterMs`, so that a prompt answered meanwhile counts. `false` is not
 * proof of a missing permission: the tone may have had nowhere to play.
 */
export async function canHearSystemAudio(giveUpAfterMs: number): Promise<boolean> {
  const giveUpAt = Date.now() + giveUpAfterMs;
  const ctx = new AudioContext();
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  gain.gain.value = TONE_GAIN;
  tone.connect(gain).connect(ctx.destination);
  tone.start();

  try {
    for (;;) {
      const stream = await openSystemAudio();
      try {
        if (await carriesSound(ctx, stream)) return true;
      } finally {
        stream.getTracks().forEach((track) => track.stop());
      }
      if (Date.now() >= giveUpAt) return false;
      await wait(RETRY_MS);
    }
  } finally {
    await ctx.close();
  }
}
