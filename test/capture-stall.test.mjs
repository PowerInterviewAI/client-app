/**
 * Capture that dies with the socket still open (#164). Source-level, for the same reason
 * `language-switch.test.mjs` is: renderer code with no runtime harness here, and what matters is
 * wiring a later tidy-up could undo with no symptom a type checker or a linter can see.
 *
 * The field failure: another app took the speakers in WASAPI exclusive mode, Chromium suspended
 * both capture contexts - they were clocked by the output device - and both channels sent
 * nothing for the rest of a 35-minute interview while the sockets stayed open and the backend's
 * keepalive hid it. Reproduced live against this file; the checks pin each part of the fix.
 */
import { codeOnly, createChecker, methodBody, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('capture-stall');

  const source = readSource(
    new URL('../src/renderer/services/live-transcription.service.ts', import.meta.url)
  );
  const code = codeOnly(source);

  // Decoupled from the output device: a `none` sink is clocked internally, so taking the
  // speakers no longer stops capture. With a fallback, because the option can throw.
  const ctxFactory = codeOnly(methodBody(source, 'function createCaptureContext('));
  check(
    'capture contexts render to no output device',
    /new AudioContext\(\{ sinkId: \{ type: 'none' \} \}/.test(ctxFactory)
  );
  check(
    'with a fallback where that is unsupported',
    /catch[\s\S]*new AudioContext\(\)/.test(ctxFactory)
  );
  check(
    'and nothing else builds a capture context directly',
    (code.match(/new AudioContext\(/g) ?? []).length === 2
  );

  // Frames are counted before the socket check: a reconnect must not read as dead capture, and a
  // dead capture must not hide behind a socket that happens to be closed.
  const graph = codeOnly(methodBody(source, 'private async buildGraph('));
  check(
    'every worklet frame is counted before the socket check',
    graph.indexOf('this.noteFrame(') > -1 &&
      graph.indexOf('this.noteFrame(') < graph.indexOf('this.ws?.readyState !== WebSocket.OPEN')
  );
  check(
    'a context the OS suspends is resumed',
    /onstatechange[\s\S]*state === 'suspended'[\s\S]*resume\(\)/.test(graph)
  );

  // The three ways capture died in the reproduction, each one detected.
  const watchdog = codeOnly(methodBody(source, 'private checkCapture('));
  check('an ended source track is detected', /readyState === 'ended'/.test(watchdog));
  check('stopped frames are detected', /CAPTURE_FRAME_STALL_MS/.test(watchdog));
  check('digital silence is detected', /CAPTURE_DIGITAL_SILENCE_MS/.test(watchdog));
  check('recovery is rate-limited', /CAPTURE_RECOVER_RETRY_MS/.test(watchdog));

  // A mic muted at the OS or hardware level is also exact zeros. Retrying it at a fixed few
  // seconds would re-open the device for as long as it stays muted.
  check(
    'retries back off exponentially to a cap',
    /CAPTURE_RECOVER_RETRY_MS \* 2 \*\* this\.recoverAttempts/.test(watchdog) &&
      /CAPTURE_RECOVER_RETRY_MAX_MS/.test(watchdog)
  );
  check(
    'and the backoff resets once capture is restored',
    /if \(!lost\) this\.recoverAttempts = 0/.test(watchdog)
  );

  // A refused re-acquire (device still held exclusively) opened nothing; backing it off only
  // delays recovery once the device is released. Reproduced: a 60s cap meant up to a minute of
  // lost audio after the grab ended.
  const recover = codeOnly(methodBody(source, 'private async recoverCapture('));
  check(
    'only an attempt that re-opened something grows the backoff',
    !/this\.recoverAttempts \+= 1/.test(watchdog) &&
      recover.indexOf('this.recoverAttempts += 1') >
        recover.indexOf('this.resetCaptureJudgement()') &&
      recover.indexOf('this.recoverAttempts += 1') < recover.indexOf('catch (error)')
  );

  // A frozen renderer delays the worklet's messages and this check alike.
  check(
    'stopped frames must persist across consecutive checks',
    /this\.stalledChecks >= CAPTURE_FRAME_STALL_CHECKS/.test(watchdog)
  );

  // Clearing on the absence of a failure made every attempt that fixed nothing read as restored
  // for the seconds it took to fail again - a flickering indicator.
  check(
    'a lost capture clears only on evidence from the current source',
    /this\.captureLost \? failing \|\| !\(framesSeen && signalSeen\) : failing/.test(watchdog) &&
      /this\.lastFrameAt > this\.judgeFrom/.test(watchdog)
  );

  // stop() during a rebuild: the graph being built must not write over the torn-down fields.
  check(
    'a graph torn down while its worklet loads does not install itself',
    /if \(this\.ctx !== ctx\)[\s\S]*?return;/.test(graph)
  );

  // Digital silence is a microphone signal only: loopback is all zeros whenever nothing plays,
  // and treating that as lost would re-acquire it every few seconds of every quiet interview.
  const service = methodBody(source, 'async start(\n    audioInputDeviceName');
  const serviceCode = codeOnly(service);
  check(
    'digital-silence detection is on for the microphone channel',
    /new AudioWsStream\('ch_1'[\s\S]*?detectDigitalSilence: true/.test(serviceCode)
  );
  const loopbackCtor = serviceCode.slice(
    serviceCode.indexOf("new AudioWsStream('ch_0'"),
    serviceCode.indexOf('});', serviceCode.indexOf("new AudioWsStream('ch_0'"))
  );
  check(
    'and not for loopback',
    loopbackCtor.length > 0 && !/detectDigitalSilence/.test(loopbackCtor)
  );

  // The mock interview disables the mic track while the question plays, which is exact zeros by
  // design; silence detection there would fight the gate.
  const mock = codeOnly(
    readSource(new URL('../src/renderer/services/mock-transcription.service.ts', import.meta.url))
  );
  check('the mock channel does not treat silence as lost', !/detectDigitalSilence/.test(mock));
  check(
    'a lost microphone is re-acquired through the device-switch path',
    /onCaptureLost: \(\) => this\.setAudioInputDevice\(this\.micDeviceName\)/.test(serviceCode)
  );
  check(
    'a lost loopback stream is re-acquired',
    /onCaptureLost: \(\) => this\.reacquireLoopback\(\)/.test(serviceCode)
  );

  // Acquire, swap, then release - the order the microphone path keeps, so a failed re-acquire
  // leaves the channel on what it had rather than on nothing.
  const reacquire = codeOnly(methodBody(source, 'private async reacquireLoopback('));
  check(
    'the new loopback stream is swapped in before the old one is stopped',
    reacquire.indexOf('setStream(nextStream)') > -1 &&
      reacquire.indexOf('setStream(nextStream)') < reacquire.indexOf('previous?.getTracks()')
  );

  // stop() must end the watchdog, or it keeps re-acquiring devices after the session is over.
  const stop = codeOnly(methodBody(source, 'async stop() {\n    this.active = false;'));
  check('stop() clears the watchdog', /clearInterval\(this\.captureTimer\)/.test(stop));

  // The stall is said out loud: the control bar polls it.
  const signal = codeOnly(
    readSource(
      new URL('../src/renderer/components/custom/control-panel/live-signal.tsx', import.meta.url)
    )
  );
  check('the control bar reports a stalled capture', /isCaptureStalled\(\)/.test(signal));

  return failures;
}
