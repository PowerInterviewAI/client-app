/**
 * Capture that dies with the socket still open (#164). Source-level, for the same reason
 * `language-switch.test.mjs` is: renderer code with no runtime harness here, and what matters is
 * wiring a later tidy-up could undo with no symptom a type checker or a linter can see.
 *
 * The field failure: another app took the speakers in WASAPI exclusive mode, Chromium suspended
 * both capture contexts - they were clocked by the output device - and both channels sent
 * nothing for the rest of a 35-minute interview while the sockets stayed open and the backend's
 * keepalive hid it. Reproduced live against this file; the checks pin each part of the fix.
 *
 * The first fix moved capture onto a `none` sink for good. Measured live, that clock
 * intermittently renders at ~65% of real time on Windows - a third of the audio dropped, all
 * session, unreported - so capture stays on the speakers and only falls back while they are taken.
 */
import { codeOnly, createChecker, methodBody, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('capture-stall');

  const source = readSource(
    new URL('../src/renderer/services/live-transcription.service.ts', import.meta.url)
  );
  const code = codeOnly(source);

  // Two clocks, the software one only on request, with a fallback because the option can throw.
  const ctxFactory = codeOnly(methodBody(source, 'function createCaptureContext('));
  check(
    'the software clock is a `none` sink, built only when asked for',
    /if \(clock === 'software'\)[\s\S]*new AudioContext\(\{ sinkId: \{ type: 'none' \} \}/.test(
      ctxFactory
    )
  );
  check(
    'and everything else is clocked by the speakers',
    /return new AudioContext\(\);\s*\}$/.test(ctxFactory.trimEnd())
  );
  const probe = codeOnly(methodBody(source, 'async function speakersRender('));
  check(
    'nothing but the factory and the speaker probe builds a context',
    (code.match(/new AudioContext\(/g) ?? []).length === 3 && /new AudioContext\(\)/.test(probe)
  );
  // A context on held speakers can report `running` with a clock that does not move.
  check(
    'the speaker probe measures the clock, not the state alone',
    /probe\.currentTime - startedAt/.test(probe) && /finally[\s\S]*probe\.close\(\)/.test(probe)
  );

  const startBody = codeOnly(methodBody(source, 'async start() {'));
  check(
    'a session starts on the speaker clock',
    startBody.indexOf("this.clock = 'speakers'") > -1 &&
      startBody.indexOf("this.clock = 'speakers'") < startBody.indexOf('this.buildGraphForStart()')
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
    'a frame still queued from a replaced graph is ignored',
    graph.indexOf('if (this.ctx !== ctx) return;') > -1 &&
      graph.indexOf('if (this.ctx !== ctx) return;') < graph.indexOf('this.noteFrame(') &&
      /convertTo16kPcm\(float32, ctx\.sampleRate\)/.test(graph)
  );
  // Resuming a context on held speakers flaps it running/suspended hundreds of times a second,
  // and a check landing on a running instant read the dead graph as healthy.
  check(
    'a context leaving `running` is recorded for the watchdog, never resumed',
    /onstatechange[\s\S]*this\.ctxInterrupted = true/.test(graph) && !/resume\(\)/.test(graph)
  );

  // The three ways capture died in the reproduction, each one detected.
  const watchdog = codeOnly(methodBody(source, 'private checkCapture('));
  check('an ended source track is detected', /readyState === 'ended'/.test(watchdog));
  check('stopped frames are detected', /CAPTURE_FRAME_STALL_MS/.test(watchdog));
  check('digital silence is detected', /CAPTURE_DIGITAL_SILENCE_MS/.test(watchdog));
  check('recovery is rate-limited', /CAPTURE_RECOVER_RETRY_MS/.test(watchdog));
  check(
    'a context that left `running` counts as not rendering',
    /const ctxDown = this\.ctxInterrupted \|\|/.test(watchdog) &&
      /framesMissing \|\| ctxDown/.test(watchdog)
  );

  // The software clock is the fallback, never the resting state.
  const recoverBody = codeOnly(methodBody(source, 'private async recoverCapture('));
  check(
    'a speaker-clocked graph that stopped rendering is rebuilt on the software clock',
    /if \(this\.clock === 'speakers'\) \{\s*this\.clock = 'software';/.test(recoverBody) &&
      recoverBody.indexOf("this.clock = 'software'") < recoverBody.indexOf('this.buildGraph()')
  );
  check(
    'while on the software clock, the speakers are re-checked',
    /this\.clock === 'software' && now - this\.lastSpeakerCheckAt >= SPEAKER_RETURN_CHECK_MS/.test(
      watchdog
    ) && /this\.returnToSpeakers\(\)/.test(watchdog)
  );
  const returnBody = codeOnly(methodBody(source, 'private async returnToSpeakers('));
  check(
    'and capture moves back only once they render',
    returnBody.indexOf('await speakersRender()') > -1 &&
      returnBody.indexOf('await speakersRender()') <
        returnBody.indexOf("this.clock = 'speakers'") &&
      returnBody.indexOf("this.clock = 'speakers'") < returnBody.indexOf('this.buildGraph()')
  );
  // A mic left muted keeps the channel lost; it must not also pin it to the degraded clock.
  check(
    'the return check is not gated on capture being healthy',
    watchdog.indexOf('this.returnToSpeakers()') > watchdog.indexOf('if (lost) {') &&
      !/if \(!lost \|\| this\.recovering\) return;/.test(watchdog)
  );

  // A mic muted at the OS or hardware level is also exact zeros. Retrying it at a fixed few
  // seconds would re-open the device for as long as it stays muted.
  check(
    'retries back off exponentially to a cap',
    /CAPTURE_RECOVER_RETRY_MS \* 2 \*\* this\.recoverAttempts/.test(watchdog) &&
      /CAPTURE_RECOVER_RETRY_MAX_MS/.test(watchdog)
  );
  check(
    'and the backoff resets once capture is restored',
    /if \(!lost\) \{\s*this\.recoverAttempts = 0;\s*this\.lastRefusal = null;/.test(watchdog)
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

  // A refused attempt is retried after a second, not the full wait: measured live, the first
  // attempt was refused in the second the device was released and the source then stayed silent
  // for the rest of a 5s wait.
  check(
    'a refused attempt is retried quickly',
    /this\.lastRefusal !== null\s*\?\s*CAPTURE_RECOVER_REFUSED_RETRY_MS/.test(watchdog) &&
      /this\.lastRefusal = reason/.test(recover)
  );
  check(
    'and a device that stays held logs each distinct refusal once',
    /if \(reason !== this\.lastRefusal\)/.test(recover)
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
  check('the control bar reports a stalled capture', /getInputState\(input\)/.test(signal));
  // Per input, never merged: a session that hears only the interviewer looked healthy as a whole.
  check(
    'the control bar shows the microphone and the call audio separately',
    /readInput\('mic'\)/.test(signal) &&
      /readInput\('system'\)/.test(signal) &&
      /getLoopbackStream\(\)/.test(signal)
  );
  // Lost audio outranks a reconnect, within an input and across the two: it may need the
  // candidate to act, and the calm amber reconnect says it does not.
  const health = codeOnly(methodBody(signal, 'function healthOf('));
  check(
    'an input with lost audio reads as lost even while its socket is down',
    health.indexOf('state.stalled') > -1 &&
      health.indexOf('state.stalled') < health.indexOf('state.connected')
  );
  check(
    'the indicator is only amber when no input has lost audio',
    /const reconnecting =\s*!lost &&/.test(signal)
  );
  const inputState = codeOnly(methodBody(source, 'getInputState(input: LiveInput)'));
  check(
    'each input reads its own channel',
    /this\.micChannel/.test(inputState) && /this\.loopbackChannel/.test(inputState)
  );

  return failures;
}
