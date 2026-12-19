/**
 * The macOS System Audio Recording permission. The system neither says whether an app has it nor
 * reports a refusal, so a live start without it looks fine and never hears the interviewer. These
 * are source-level checks on what asks for it; whether macOS raises its prompt needs a Mac.
 */
import { codeOnly, createChecker, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('system-audio-permission');

  const read = (path) => codeOnly(readSource(new URL(path, import.meta.url)));
  const flow = read('../src/renderer/components/custom/live-start-flow.tsx');
  const dialog = read('../src/renderer/components/custom/permission-gate-dialog.tsx');
  const hook = read('../src/renderer/hooks/use-permissions.ts');
  const live = read('../src/renderer/services/live-transcription.service.ts');
  const pkg = JSON.parse(readSource(new URL('../package.json', import.meta.url)));

  check(
    'the app says why it wants system audio',
    Boolean(pkg.build.mac.extendInfo.NSAudioCaptureUsageDescription)
  );
  check(
    'a start that never heard the system opens the gate',
    // Read before the first dialog so the step count is right, then acted on after the save prompt.
    flow.includes('return !micOk || !screenOk || !config?.systemAudioHeard;') &&
      /if \(needsPermissions\) \{\s*setStep\('permissions'\)/.test(flow)
  );
  check(
    'a failed check does not block the start',
    /systemAudioTried = systemAudio === 'granted' \|\| systemAudio === 'denied'/.test(hook) &&
      /canStart: micOk && screenOk && systemAudioTried/.test(hook)
  );
  check(
    'no capture before a fresh Screen Recording grant has applied',
    /onClick=\{checkSystemAudio\} disabled=\{!screenOk\}/.test(dialog) &&
      /systemAudio === 'denied' && screenOk\) await checkSystemAudio/.test(hook)
  );
  check('regaining focus does not play the tone', /addEventListener\('focus', check\)/.test(hook));
  check(
    'a refused capture is asked about again next time',
    /if \(isMac\) onRefused\([^;]*forgetSystemAudio\)/.test(live)
  );

  // Run for real: a refused track can arrive already ended, and then no event follows.
  const source = live.slice(live.indexOf('function onRefused'));
  const body = source
    .slice(0, source.indexOf('\n}') + 2)
    .replace(
      /track: MediaStreamTrack \| undefined, callback: \(\) => void\): void/,
      'track, callback)'
    );
  const onRefused = new Function('CAPTURE_REFUSED_WINDOW_MS', `${body}; return onRefused;`)(5000);
  const refusals = (readyState, endAfterMs) => {
    const track = new EventTarget();
    track.readyState = readyState;
    let calls = 0;
    onRefused(track, () => calls++);
    const now = Date.now;
    Date.now = () => now() + (endAfterMs ?? 0);
    if (endAfterMs !== undefined) track.dispatchEvent(new Event('ended'));
    Date.now = now;
    return calls;
  };
  check('a track that arrives ended was refused', refusals('ended') === 1);
  check('a track that ends at once was refused', refusals('live', 100) === 1);
  check('a track lost later was not', refusals('live', 60_000) === 0);

  return failures;
}
