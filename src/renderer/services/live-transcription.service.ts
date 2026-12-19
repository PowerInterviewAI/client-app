import { useConfigStore } from '@/hooks/use-config-store';
import { currentTranslation } from '@/i18n';
import { isMac } from '@/lib/consts';
import type { MicHearing } from '@/lib/mic-unheard';
import { openSystemAudio } from '@/lib/system-audio';
import { getElectron } from '@/lib/utils';
import { DEFAULT_LANGUAGE, Language } from '@/types/language';

import { BACKEND_URL } from '../../main/domain';

const SAMPLE_RATE = 16000;
const MAX_WS_BUFFERED_BYTES = SAMPLE_RATE * 0.3;
const WS_OPEN_TIMEOUT_MS = 5000;
const WS_RETRY_MAX_ATTEMPTS = 5;
const WS_RETRY_BASE_DELAY_MS = 1000;
const WS_RETRY_MAX_DELAY_MS = 8000;

// Capture health, checked once a second per channel while a session runs. See `checkCapture`.
const CAPTURE_CHECK_INTERVAL_MS = 1000;
// No worklet frames for this long means the AudioContext stopped rendering.
const CAPTURE_FRAME_STALL_MS = 3000;
// A live microphone never delivers exact zeros: its noise floor alone is nonzero. Sustained
// digital silence is what Windows hands a shared-mode stream whose device another app has taken
// in exclusive mode. Mic only - loopback is legitimately all zeros while nothing plays.
const CAPTURE_DIGITAL_SILENCE_MS = 5000;
// First wait between recovery attempts, doubled per failed attempt up to the cap. A microphone
// that is muted at the OS or hardware level also delivers exact zeros, and re-opening it every
// few seconds for as long as it stays muted would be churn for nothing.
const CAPTURE_RECOVER_RETRY_MS = 5000;
const CAPTURE_RECOVER_RETRY_MAX_MS = 60000;
// Consecutive checks frames must be missing for. A frozen renderer delays the worklet's messages
// and this check alike, and the check can run first once it thaws; one missed check is not a
// dead context.
const CAPTURE_FRAME_STALL_CHECKS = 2;
// After an attempt the OS refused - the device is still held exclusively. Refused attempts open
// nothing and keep the old stream, so retrying quickly is cheap, and it is what brings the source
// back within a second or two of the other app letting go rather than up to the full retry wait.
const CAPTURE_RECOVER_REFUSED_RETRY_MS = 1000;
// While capture is on the software clock: how often to check whether the speakers render again,
// and how long each check watches a probe context's clock for.
const SPEAKER_RETURN_CHECK_MS = 3000;
const SPEAKER_PROBE_MS = 1000;
const BACKEND_BASE_URL = import.meta.env.DEV ? 'http://localhost' : BACKEND_URL;
const STREAMING_URL = `${BACKEND_BASE_URL.replace('http', 'ws')}/api/asr/streaming`;

/**
 * How many of these sockets a live session holds open: loopback (`ch_0`) and microphone
 * (`ch_1`).
 *
 * The backend divides the interview's per-minute price by this, so it is what makes the price a
 * price for the interview rather than for the socket. It used to assume the number rather than be
 * told it - a flat half per socket - which is correct for exactly this session and wrong for the
 * mock one, which opens a single socket and was therefore billed at half rate.
 */
export const LIVE_STREAM_CHANNELS = 2;

/** A mock interview captures the microphone only - see `mock-transcription.service.ts`. */
export const MOCK_STREAM_CHANNELS = 1;

/**
 * The close code the backend ends a socket with when the balance is exhausted, on the handshake
 * or mid-session. Mirrors `WS_CLOSE_INSUFFICIENT_CREDITS` in the backend's `app/cfg/asr.py`.
 *
 * Never reconnected on: a reconnect is refused the same way, and the backoff loop would retry a
 * socket that cannot open until the user stopped the session by hand.
 */
export const WS_CLOSE_INSUFFICIENT_CREDITS = 4402;

/**
 * The close code for an interview replaced by a newer one on the same account. Mirrors
 * `WS_CLOSE_SESSION_REPLACED` in the backend. Ends the session the way running out of credits
 * does, and for the same reason: a reconnect is refused.
 */
export const WS_CLOSE_SESSION_REPLACED = 4409;

/**
 * Which kind of interview a socket belongs to. The backend uses it for the ledger, and does not
 * bill `mic-check`, the few seconds the microphone check before an interview listens for.
 */
export type SessionKind = 'live' | 'mock' | 'mic-check';

/**
 * Thrown when a socket is refused because the balance is exhausted. Its message is what a failed
 * start shows, so it says the session could not start; a running session that runs out is
 * reported through `onOutOfCredits` instead, with its own toast.
 */
export class OutOfCreditsError extends Error {
  constructor(replaced = false) {
    const { tooLow, replaced: replacedMessage } = currentTranslation().creditGate;
    super(replaced ? replacedMessage : tooLow);
    this.name = 'OutOfCreditsError';
  }
}

/**
 * The capture graph could not be built: the microphone opened, but its audio cannot be processed.
 * Told apart from a socket failure because a caller reads "the microphone opened, then it failed" as
 * the server's fault, and with `preroll` the graph is built before the socket.
 */
export class CaptureGraphError extends Error {
  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause));
    this.name = 'CaptureGraphError';
  }
}

/** The browser's own reasons ("Requested device not found") are English and say nothing to do. */
export async function openMicrophone(constraints: MediaStreamConstraints): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    console.error('[LiveTranscription] microphone could not be opened:', error);
    throw new Error(currentTranslation().assistant.microphoneUnavailable, { cause: error });
  }
}

/** Calls back for a track that arrives ended or ends at once. Not for our own `track.stop()`. */
function onRefused(track: MediaStreamTrack | undefined, callback: () => void): void {
  if (!track) return;
  if (track.readyState === 'ended') {
    callback();
    return;
  }
  const openedAt = Date.now();
  track.addEventListener('ended', () => {
    if (Date.now() - openedAt <= CAPTURE_REFUSED_WINDOW_MS) callback();
  });
}

// Virtual cables and mixers. Another app plays the candidate's voice into them.
const VIRTUAL_MICROPHONE =
  /virtual|voicemeeter|vb-audio|vb-cable|blackhole|soundflower|loopback audio/i;

// A track that ends this soon after opening was refused, not unplugged: the microphone's by its
// echo canceller, the system audio's by macOS.
const CAPTURE_REFUSED_WINDOW_MS = 5_000;

async function isVirtualMicrophone(deviceId: string | null): Promise<boolean> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const device = devices.find(
    (d) => d.kind === 'audioinput' && d.deviceId === (deviceId ?? 'default')
  );
  return VIRTUAL_MICROPHONE.test(device?.label ?? '');
}

/**
 * The candidate's microphone for a live interview, with the call cancelled out of it where the
 * system can.
 *
 * By default Chromium cancels only what this app plays, and the interviewer is played by another
 * one, so on speakers their words came back as the candidate's. `all` cancels everything the system
 * plays. Chromium has it on Windows 11 and macOS 14.2, and falls back to the default by itself on
 * Windows 10. On macOS it listens through the same System Audio Recording permission as the
 * interviewer's channel.
 *
 * Not asked for on a virtual microphone. What the candidate says reaches one by being played into
 * it, so it is part of what the system plays, and all of it was cancelled.
 *
 * Chromium ends the microphone when the canceller cannot listen to the system, and that can come
 * after the microphone was handed over. Reopened the same way it would end again, so
 * `canceller.failed` is set and the rest of the session goes without.
 */
export async function openLiveMicrophone(
  deviceId: string | null,
  canceller: { failed: boolean }
): Promise<MediaStream> {
  const device = deviceId ? { deviceId: { exact: deviceId } } : null;
  if (!canceller.failed && !(await isVirtualMicrophone(deviceId))) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        // The DOM types still have this as a boolean only.
        audio: { ...device, echoCancellation: 'all' as unknown as boolean },
        video: false,
      });
      const track = stream.getAudioTracks()[0];
      const applied: unknown = track?.getSettings().echoCancellation;
      console.info(`[LiveTranscription] microphone echoCancellation=${applied}`);
      if (applied === 'all') {
        onRefused(track, () => {
          console.warn('[LiveTranscription] microphone ended by its echo canceller');
          canceller.failed = true;
        });
      }
      return stream;
    } catch (error) {
      // A microphone with echo is better than none.
      console.warn('[LiveTranscription] no system-wide echo cancellation:', error);
    }
  }
  return openMicrophone({ audio: device ?? true, video: false });
}

/** Has the next start ask for the System Audio Recording permission again. */
function forgetSystemAudio(): void {
  const { config, updateConfig } = useConfigStore.getState();
  if (!config?.systemAudioHeard) return;
  updateConfig({ systemAudioHeard: false }).catch((error) => {
    console.error('[LiveTranscription] could not forget the system audio check:', error);
  });
}

export interface AudioWsStreamOptions {
  /**
   * How many sockets the session this stream belongs to holds open, so the backend can charge
   * the interview once rather than once per socket. Defaults to the live session's two.
   */
  channels?: number;
  /** Defaults to live. */
  kind?: SessionKind;
  /**
   * One id for every socket of one interview - both live channels, and every reconnect or
   * language switch - so the backend's ledger can group them.
   */
  clientSessionId?: string;
  /**
   * Called once when the backend closes a running socket because the balance is exhausted. Not
   * called for a socket refused while `start()` is still running: `start()` throws instead.
   */
  onOutOfCredits?: () => void;
  /**
   * Re-acquire this channel's source after its track ended or went digitally silent, and hand it
   * back through `setStream`. Without one, a lost source can only be reported, not recovered.
   */
  onCaptureLost?: () => Promise<void>;
  /** Treat sustained exact-zero audio as a lost source. For the microphone only. */
  detectDigitalSilence?: boolean;
  /**
   * Capture from before the socket is open, and send what was said meanwhile once it is. For the
   * microphone check only, where the candidate reads the sentence the moment it is on screen and
   * the connection can take a second or more: without it the first words were never heard. Not
   * for an interview, whose start is not waiting on anyone speaking.
   */
  preroll?: boolean;
}

/** At most this much audio held for `preroll`, the newest kept: 8 s of 16 kHz 16-bit mono. */
const PREROLL_MAX_BYTES = 16_000 * 2 * 8;

/**
 * What drives a capture graph's rendering. The graph has to end at `destination` for the worklet
 * to be pulled at all, so something has to clock it, and neither option is safe on its own.
 *
 * `speakers` is the default output device. It runs at true real time, but when another app takes
 * the speakers in WASAPI exclusive mode Chromium suspends every context clocked by them - both
 * channels at once, for good (#164).
 *
 * `software` is a `none` sink, clocked by a timer. It survives an exclusive grab, but measured on
 * Windows it intermittently renders at ~65% of real time (10 ms ticks landing on the default
 * 15.6 ms timer granularity) - a third of the audio dropped and the rest distorted, for as long as
 * it lasts, with nothing to report it.
 *
 * So capture runs on the speakers, falls back to the software clock only while the speakers
 * cannot render, and returns as soon as they can. See `AudioWsStream.checkCapture`.
 */
type CaptureClock = 'speakers' | 'software';

function createCaptureContext(clock: CaptureClock): AudioContext {
  if (clock === 'software') {
    try {
      return new AudioContext({ sinkId: { type: 'none' } } as AudioContextOptions);
    } catch {
      // No `none` sink in this runtime; the watchdog keeps retrying the speakers.
    }
  }
  return new AudioContext();
}

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Whether the default output device renders at real time right now, judged by a throwaway context
 * with nothing connected to it. A context on speakers held exclusively stays suspended, or reports
 * `running` with a clock that does not move, so the clock is what is measured.
 */
async function speakersRender(): Promise<boolean> {
  const probe = new AudioContext();
  try {
    await Promise.race([probe.resume(), delay(SPEAKER_PROBE_MS)]);
    const startedAt = probe.currentTime;
    await delay(SPEAKER_PROBE_MS);
    const advanced = probe.currentTime - startedAt;
    return probe.state === 'running' && advanced >= (SPEAKER_PROBE_MS / 1000) * 0.9;
  } catch {
    return false;
  } finally {
    void probe.close().catch(() => {});
  }
}

/**
 * The streaming URL for one channel.
 *
 * English is sent as no parameter at all rather than as `language=en`. The backend treats an
 * absent language as English, so an English session stays byte-identical to what shipped before
 * the picker existed - which is what the request looks like from every client released before it.
 *
 * `channels` does not get the same treatment, and the difference is worth naming: an absent
 * language means English on every deployment, whereas an absent `channels` means *two*, which is
 * a mock session's bill halved. It is sent whenever it is not the default for that reason - a
 * backend that predates the parameter ignores an unknown query parameter and bills exactly what
 * it billed before, so sending it costs nothing against an older deployment and is the whole fix
 * against a current one.
 *
 * `kind` and `client_session_id` are for the backend's ledger; an older backend ignores both.
 * `kind` is not sent for live, since its absence means live.
 */
function buildStreamingUrl(
  language: Language,
  channels: number,
  kind: SessionKind,
  clientSessionId: string | undefined
): string {
  const params = new URLSearchParams();
  if (language !== DEFAULT_LANGUAGE) params.set('language', language);
  if (channels !== LIVE_STREAM_CHANNELS) params.set('channels', String(channels));
  if (kind !== 'live') params.set('kind', kind);
  if (clientSessionId) params.set('client_session_id', clientSessionId);
  const query = params.toString();
  return query ? `${STREAMING_URL}?${query}` : STREAMING_URL;
}

// Inline AudioWorklet processor (runs off the main thread)
const AUDIO_WORKLET_CODE = `
class AudioSenderWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
  }

  process(inputs, outputs) {
    // inputs[0][0] = Float32Array from the microphone / loopback (single channel)
    const input = inputs[0]?.[0];
    if (input && input.length > 0) {
      // Must copy the data - the original buffer is reused by the audio thread
      this.port.postMessage(new Float32Array(input));
    }

    // Zero the output buffer so nothing leaks to the speakers
    // (we still connect to a GainNode with gain = 0 for safety)
    const output = outputs[0]?.[0];
    if (output) {
      output.fill(0);
    }

    return true;
  }
}

registerProcessor('audio-sender-worklet', AudioSenderWorklet);
`;

export type Channel = 'ch_0' | 'ch_1';

/** A live session's two voice inputs: the candidate's microphone and the call's system audio. */
export type LiveInput = 'mic' | 'system';

export interface LiveInputState {
  /** The input's transcription socket is open. */
  connected: boolean;
  /** The input's audio source is lost and being recovered. */
  stalled: boolean;
}

/**
 * Resolve a stored device name to its current `deviceId`, or the system default if unset/unknown.
 *
 * Lifted out of `LiveTranscriptionService` (additive - the method itself is unchanged) so
 * `mock-transcription.service.ts` can resolve the same stored preference without depending on the
 * live service or duplicating this lookup.
 */
export async function resolveMicDeviceId(deviceName: string): Promise<string | null> {
  if (!deviceName) return null;
  const devices = await navigator.mediaDevices.enumerateDevices();
  const match = devices.find(
    (device) => device.kind === 'audioinput' && device.label === deviceName
  );
  return match?.deviceId ?? null;
}

export class AudioWsStream {
  private ws: WebSocket | null = null;
  private ctx: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private monitorGain: GainNode | null = null;
  private active = false;
  private stopping = false;
  private reconnectTimer: number | null = null;

  // Set while setLanguage() is tearing the socket down and bringing it back. The close it
  // causes is not a disconnect, so the ordinary reconnect must not also fire: two connects in
  // flight leave one socket orphaned and still relaying audio into a dead session.
  private switching = false;

  // Bumped per language switch, so a connect loop can tell it has been superseded while it was
  // awaiting - the same guard `micSwitchSeq` gives the device path, and needed here for the same
  // reason. `connectWebSocket` assigns `this.ws` synchronously, so an older loop that wakes from
  // its backoff after a newer one has already opened its socket overwrites the field with its
  // own. The newer socket is then unreferenced: nothing closes it on stop(), and the backend
  // session behind it stays open for the life of the app.
  private switchSeq = 0;

  // Set once the backend has closed this channel for credits. Nothing reconnects after that: the
  // balance is what is missing, and every retry would be refused the same way.
  private outOfCredits = false;

  // Which of the two closes set `outOfCredits`: a newer interview took over, rather than the
  // balance running out.
  private replacedByNewer = false;

  private readonly channels: number;
  private readonly kind: SessionKind;
  private readonly clientSessionId: string | undefined;
  private readonly onOutOfCredits: (() => void) | undefined;
  private readonly onCaptureLost: (() => Promise<void>) | undefined;
  private readonly detectDigitalSilence: boolean;
  private readonly preroll: boolean;
  // Audio captured before the socket opened, while `preroll` is on and the start is under way.
  private prerollQueue: ArrayBuffer[] | null = null;
  private prerollBytes = 0;

  // Capture health. The socket staying open says nothing about whether audio is reaching it: the
  // backend keeps an audio-less stream alive indefinitely, so a dead source used to look exactly
  // like a quiet interview for the rest of the session (#164).
  private captureTimer: number | null = null;
  private lastFrameAt = 0;
  // Last frame carrying a nonzero sample. Only maintained when `detectDigitalSilence` is on.
  private lastSignalAt = 0;
  private zeroSince: number | null = null;
  // When the current source or graph started being judged. Evidence older than this belongs to
  // the source that was just replaced, so it can neither condemn nor clear the new one.
  private judgeFrom = 0;
  private stalledChecks = 0;
  // The context left `running` since the last check, however briefly.
  private ctxInterrupted = false;
  private recovering = false;
  private lastRecoverAt = 0;
  private recoverAttempts = 0;
  // Reason the last attempt was refused, or null if it opened something. Also keeps one log line
  // per distinct refusal instead of one a second while a device stays held.
  private lastRefusal: string | null = null;
  private captureLost = false;
  private clock: CaptureClock = 'speakers';
  private lastSpeakerCheckAt = 0;

  constructor(
    private readonly channel: Channel,
    private stream: MediaStream,
    private language: Language,
    private readonly onTranscript: (payload: {
      channel: Channel;
      type: 'partial' | 'final';
      text: string;
    }) => Promise<void>,
    options: AudioWsStreamOptions = {}
  ) {
    this.channels = options.channels ?? LIVE_STREAM_CHANNELS;
    this.kind = options.kind ?? 'live';
    this.clientSessionId = options.clientSessionId;
    this.onOutOfCredits = options.onOutOfCredits;
    this.onCaptureLost = options.onCaptureLost;
    this.detectDigitalSilence = options.detectDigitalSilence ?? false;
    this.preroll = options.preroll ?? false;
  }

  /** Whether this channel's audio source is currently lost. Polled by the control bar. */
  get stalled(): boolean {
    return this.active && this.captureLost;
  }

  get replaced(): boolean {
    return this.replacedByNewer;
  }

  /** Whether this channel's socket is open right now. Read-only: polled by the control bar. */
  get connected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  async start() {
    this.stopping = false;
    this.outOfCredits = false;
    this.replacedByNewer = false;
    this.clock = 'speakers';
    if (this.preroll) {
      this.prerollQueue = [];
      this.prerollBytes = 0;
      await this.buildGraphForStart();
      try {
        await this.connectWithRetry();
      } catch (error) {
        this.prerollQueue = null;
        await this.teardownGraph();
        throw error;
      }
      this.flushPreroll();
    } else {
      await this.connectWithRetry();
      await this.buildGraphForStart();
    }

    // Refused for credits while the graph above was being built: the socket opened (the backend
    // accepts before it checks) and was closed straight after. Thrown rather than reported
    // through `onOutOfCredits`, because the caller is still inside its start sequence and that is
    // where a start that cannot happen belongs.
    if (this.outOfCredits) throw new OutOfCreditsError(this.replacedByNewer);

    this.active = true;
    this.captureLost = false;
    this.recoverAttempts = 0;
    this.lastRefusal = null;
    this.resetCaptureJudgement();
    this.captureTimer = window.setInterval(() => this.checkCapture(), CAPTURE_CHECK_INTERVAL_MS);
  }

  private async buildGraphForStart(): Promise<void> {
    try {
      await this.buildGraph();
    } catch (error) {
      throw new CaptureGraphError(error);
    }
  }

  /**
   * Send what `preroll` held, oldest first. Frames keep queueing behind it until the socket has
   * sent the burst: the live path drops anything over `MAX_WS_BUFFERED_BYTES`, a third of a second,
   * so going straight back to it dropped every word said while seconds of held audio went up - on
   * a slow uplink, the middle of the sentence being read.
   */
  private flushPreroll(): void {
    const queued = this.prerollQueue ?? [];
    this.prerollQueue = null;
    this.prerollBytes = 0;
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    for (const buffer of queued) this.ws.send(buffer);
    if (this.ws.bufferedAmount > MAX_WS_BUFFERED_BYTES) this.prerollQueue = [];
  }

  /** Start judging capture afresh: a new source, a rebuilt graph, or a new session. */
  private resetCaptureJudgement(): void {
    this.judgeFrom = Date.now();
    this.zeroSince = null;
    this.stalledChecks = 0;
    this.ctxInterrupted = false;
  }

  /**
   * Build the capture graph on `this.stream`: context, source, worklet, a muted gain to the
   * context's destination. Shared by `start()` and by the watchdog's rebuild.
   */
  private async buildGraph(): Promise<void> {
    const ctx = createCaptureContext(this.clock);
    this.ctx = ctx;
    this.source = ctx.createMediaStreamSource(this.stream);

    // 1. Load the AudioWorklet (required once per AudioContext)
    const workletBlob = new Blob([AUDIO_WORKLET_CODE], { type: 'application/javascript' });
    const workletUrl = URL.createObjectURL(workletBlob);
    try {
      await ctx.audioWorklet.addModule(workletUrl);
    } finally {
      URL.revokeObjectURL(workletUrl); // clean up immediately
    }

    // Torn down while the module loaded - stop(), or a recovery that replaced this graph. The
    // fields now belong to whoever did that, so this graph must not write to them.
    if (this.ctx !== ctx) {
      if (ctx.state !== 'closed') await ctx.close().catch(() => {});
      return;
    }

    // 2. Create the worklet node (replaces ScriptProcessorNode)
    const workletNode = new AudioWorkletNode(ctx, 'audio-sender-worklet', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
    });
    this.workletNode = workletNode;

    this.monitorGain = ctx.createGain();
    this.monitorGain.gain.value = 0;

    // Receive raw Float32 audio buffers from the worklet (off-main-thread)
    workletNode.port.onmessage = (event) => {
      // Still queued from a graph since replaced: neither evidence for the new one nor audio at
      // its sample rate.
      if (this.ctx !== ctx) return;
      const float32 = event.data as Float32Array;
      // Counted before the socket check: a reconnect is not a capture failure.
      this.noteFrame(float32);

      if (this.prerollQueue) {
        const pcm = this.convertTo16kPcm(float32, ctx.sampleRate).buffer as ArrayBuffer;
        this.prerollQueue.push(pcm);
        this.prerollBytes += pcm.byteLength;
        while (this.prerollBytes > PREROLL_MAX_BYTES && this.prerollQueue.length > 1) {
          this.prerollBytes -= this.prerollQueue.shift()!.byteLength;
        }
        // Behind a flushed burst: sent in order once the socket has caught up.
        if (
          this.active &&
          this.ws?.readyState === WebSocket.OPEN &&
          this.ws.bufferedAmount <= MAX_WS_BUFFERED_BYTES
        ) {
          this.flushPreroll();
        }
        return;
      }
      if (!this.active || this.ws?.readyState !== WebSocket.OPEN) return;
      if ((this.ws?.bufferedAmount ?? 0) > MAX_WS_BUFFERED_BYTES) {
        console.log(`[AudioWsStream] ws buffer full of ${this.channel} channel, dropping data`);
        return;
      }

      const pcm16 = this.convertTo16kPcm(float32, ctx.sampleRate);
      this.ws?.send(pcm16.buffer as ArrayBuffer);
    };

    // Recorded, not resumed. On speakers another app holds, every resume() flips the context to
    // running and straight back - hundreds of times a second, measured - and a check landing on
    // one of the running instants read the dead graph as healthy. The watchdog rebuilds instead.
    ctx.onstatechange = () => {
      if (this.active && this.ctx === ctx && ctx.state !== 'running') this.ctxInterrupted = true;
    };

    // Wire up the audio graph exactly like the old ScriptProcessor version. `start()` may have
    // been handed a new stream by `setStream` while the worklet module loaded; `this.source` is
    // whichever source is current.
    this.source.connect(workletNode);
    workletNode.connect(this.monitorGain);
    this.monitorGain.connect(ctx.destination);
  }

  private async teardownGraph(): Promise<void> {
    this.workletNode?.disconnect();
    this.source?.disconnect();
    this.monitorGain?.disconnect();

    this.workletNode = null;
    this.source = null;
    this.monitorGain = null;

    const ctx = this.ctx;
    this.ctx = null;
    if (ctx && ctx.state !== 'closed') {
      await ctx.close().catch(() => {});
    }
  }

  private noteFrame(frame: Float32Array): void {
    const now = Date.now();
    this.lastFrameAt = now;
    if (!this.detectDigitalSilence) return;
    let silent = true;
    for (let i = 0; i < frame.length; i++) {
      if (frame[i] !== 0) {
        silent = false;
        break;
      }
    }
    if (!silent) {
      this.lastSignalAt = now;
      this.zeroSince = null;
    } else if (this.zeroSince === null) {
      this.zeroSince = now;
    }
  }

  /**
   * Whether audio is still reaching this channel, and recovery when it is not.
   *
   * Three ways capture dies with the socket still open, all reproduced on Windows (#164):
   * the context stops rendering (frames stop), the source track ends, or the track keeps
   * delivering frames that are exact digital silence. The first is fixed in place by rebuilding
   * the graph on the same stream; the other two need a new source, which only the owner can get.
   */
  private checkCapture(): void {
    if (!this.active || this.stopping) return;
    const now = Date.now();

    // No audio track at all counts as ended: there is nothing this channel can transcribe.
    const trackEnded = this.stream.getAudioTracks().every((track) => track.readyState === 'ended');

    // A context the OS suspended says so straight away, seconds before its missing frames would.
    const framesMissing = now - Math.max(this.lastFrameAt, this.judgeFrom) > CAPTURE_FRAME_STALL_MS;
    const ctxDown = this.ctxInterrupted || (this.ctx !== null && this.ctx.state !== 'running');
    this.ctxInterrupted = false;
    this.stalledChecks = framesMissing || ctxDown ? this.stalledChecks + 1 : 0;
    const notRendering = this.stalledChecks >= CAPTURE_FRAME_STALL_CHECKS;

    const digitallySilent =
      this.detectDigitalSilence &&
      this.zeroSince !== null &&
      now - Math.max(this.zeroSince, this.judgeFrom) > CAPTURE_DIGITAL_SILENCE_MS;

    const failing = trackEnded || notRendering || digitallySilent;

    // Once lost, cleared only on evidence from the current source - frames, and real signal where
    // that is being checked. Clearing on the mere absence of a failure would read every recovery
    // attempt that fixed nothing as restored for the seconds it takes to fail again.
    const framesSeen = this.lastFrameAt > this.judgeFrom;
    const signalSeen = !this.detectDigitalSilence || this.lastSignalAt > this.judgeFrom;
    const lost = this.captureLost ? failing || !(framesSeen && signalSeen) : failing;

    if (lost !== this.captureLost) {
      console.warn(
        `[AudioWsStream] ${this.channel} capture ${lost ? 'LOST' : 'restored'}` +
          (lost
            ? ` (trackEnded=${trackEnded} notRendering=${notRendering} silent=${digitallySilent})`
            : '')
      );
      this.captureLost = lost;
      if (!lost) {
        this.recoverAttempts = 0;
        this.lastRefusal = null;
      }
    }
    if (this.recovering) return;

    if (lost) {
      const wait =
        this.lastRefusal !== null
          ? CAPTURE_RECOVER_REFUSED_RETRY_MS
          : Math.min(
              CAPTURE_RECOVER_RETRY_MS * 2 ** this.recoverAttempts,
              CAPTURE_RECOVER_RETRY_MAX_MS
            );
      if (now - this.lastRecoverAt >= wait) {
        // A new source for an ended track or for frames that carry no signal; a rebuilt graph
        // alone for a context that stopped rendering.
        const needsNewSource = trackEnded || digitallySilent || (framesSeen && !signalSeen);
        this.recovering = true;
        this.lastRecoverAt = now;
        void this.recoverCapture(needsNewSource).finally(() => {
          this.recovering = false;
        });
        return;
      }
    }

    // Checked whether or not capture is lost: a microphone left muted keeps the channel lost for
    // as long as it stays muted, and must not keep it on the degraded clock for that long too.
    if (this.clock === 'software' && now - this.lastSpeakerCheckAt >= SPEAKER_RETURN_CHECK_MS) {
      this.lastSpeakerCheckAt = now;
      this.recovering = true;
      void this.returnToSpeakers().finally(() => {
        this.recovering = false;
      });
    }
  }

  /** Move capture back onto the speaker clock once the speakers render again. */
  private async returnToSpeakers(): Promise<void> {
    try {
      if (!(await speakersRender())) return;
      if (!this.active || this.stopping || this.clock !== 'software') return;
      this.clock = 'speakers';
      await this.teardownGraph();
      if (!this.active || this.stopping) return;
      await this.buildGraph();
      this.resetCaptureJudgement();
      console.info(`[AudioWsStream] ${this.channel} capture back on the speaker clock`);
    } catch (error) {
      // Built nothing: the stall check sees no context rendering and rebuilds on the software
      // clock again.
      this.clock = 'software';
      console.error(`[AudioWsStream] ${this.channel} return to the speaker clock failed:`, error);
    }
  }

  private async recoverCapture(needsNewSource: boolean): Promise<void> {
    try {
      if (needsNewSource && this.onCaptureLost) {
        // The owner acquires a new source and hands it back through `setStream`.
        await this.onCaptureLost();
      }
      if (!this.active || this.stopping) return;
      // A context that is not rendering is rebuilt whatever happened to the source: resuming a
      // context the OS suspended does not reliably bring it back.
      if (needsNewSource ? this.ctx?.state !== 'running' : true) {
        // On the speaker clock that means the speakers were taken, and a new graph on them would
        // stop the same way. `checkCapture` moves it back once they render again.
        if (this.clock === 'speakers') {
          this.clock = 'software';
          this.lastSpeakerCheckAt = Date.now();
          console.warn(
            `[AudioWsStream] ${this.channel} speakers not rendering, capturing on the software clock`
          );
        }
        await this.teardownGraph();
        if (!this.active || this.stopping) return;
        await this.buildGraph();
      }
      this.resetCaptureJudgement();
      // Backed off only once something was actually re-opened. An attempt that throws - the
      // device is still held exclusively, `getUserMedia` refuses it - opened nothing, and is
      // retried after CAPTURE_RECOVER_REFUSED_RETRY_MS instead.
      this.recoverAttempts += 1;
      this.lastRefusal = null;
      console.info(`[AudioWsStream] ${this.channel} capture recovery attempted`);
    } catch (error) {
      const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (reason !== this.lastRefusal) {
        console.error(`[AudioWsStream] ${this.channel} capture recovery failed: ${reason}`);
      }
      this.lastRefusal = reason;
    }
  }

  async stop() {
    this.active = false;
    this.stopping = true;
    this.prerollQueue = null;
    this.prerollBytes = 0;
    this.captureLost = false;
    if (this.captureTimer !== null) {
      window.clearInterval(this.captureTimer);
      this.captureTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    await this.teardownGraph();

    if (this.ws && this.ws.readyState < WebSocket.CLOSING) {
      this.ws.close();
    }
    this.ws = null;
  }

  /**
   * Point this channel at a different audio source, without reconnecting.
   *
   * Unlike the language, the input device is not a connection parameter - it is only what feeds
   * the worklet - so the socket, the provider session and any utterance in flight all survive.
   * That is why this costs no gap in the transcript where `setLanguage` costs a second or two,
   * and why it is safe to leave the control live during a call.
   *
   * The caller owns stopping the old stream, and must do it *after* this resolves: the tracks
   * are still feeding the graph until the source below is replaced.
   */
  async setStream(stream: MediaStream): Promise<void> {
    this.stream = stream;
    // Judged from here on its own evidence; see `checkCapture`.
    this.resetCaptureJudgement();

    // No context yet: start() has not reached one, or stop() tore it down. The field above is
    // enough, because start() builds its source from it.
    if (!this.ctx) return;

    // Deliberately **not** also gated on `workletNode`. start() creates `source` from
    // `this.stream` and only assigns `workletNode` after `await addModule()`, so there is a real
    // window where a context and a source exist and the node does not. Returning early there
    // would leave `source` bound to the stream the caller is about to stop, and start() would
    // then wire that dead source into the graph - a channel that relays silence for the rest of
    // the session, with the socket up and nothing to show it went wrong.
    this.source?.disconnect();

    // Built on the existing AudioContext on purpose. Its sampleRate is fixed at construction and
    // `convertTo16kPcm` reads it, so making a new context here would silently resample against
    // the wrong rate; `createMediaStreamSource` handles a device that runs at another rate.
    this.source = this.ctx.createMediaStreamSource(stream);

    // Only if the node is already there. If it is not, start() has not reached its own
    // `source.connect(workletNode)` yet, and that line reads `this.source` - which is now this one.
    if (this.workletNode) this.source.connect(this.workletNode);
  }

  /**
   * Re-open this channel's socket on a different language.
   *
   * The language is a connection parameter, so there is no way to change it in place: the socket
   * has to go and come back. That costs a gap of a second or two in this channel's transcription
   * and orphans whatever utterance was mid-flight, which is why the caller is expected to be a
   * deliberate user action rather than anything automatic.
   */
  async setLanguage(language: Language): Promise<void> {
    if (language === this.language) return;
    this.language = language;

    // Keyed on the socket rather than on `active`, which start() only sets *after* its first
    // connect returns. In that window a socket already exists on the old language and would
    // never be reconnected, leaving the channel transcribing in a language nobody selected.
    // No socket means start() has not run or stop() has cleared it, and start() reads the field.
    if (this.stopping || !this.ws) return;

    // Claimed before anything is torn down, so an earlier switch or a woken reconnect that is
    // still inside `connectWithRetry` sees it has been superseded and stops rather than racing
    // this one for `this.ws`.
    const seq = ++this.switchSeq;

    this.switching = true;
    try {
      // Cancel a pending backoff reconnect first, or it wakes up later and opens a second socket.
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (this.ws && this.ws.readyState < WebSocket.CLOSING) {
        this.ws.close();
      }
      // Reported here rather than left to onclose. `new WebSocket` below assigns `this.ws`
      // synchronously, so by the time the old socket's close event fires it is no longer the
      // current one and that handler correctly ignores it - which would swallow this too, and
      // leave the orphaned partial gating live suggestions for the rest of the session.
      this.reportDisconnected();
      await this.connectWithRetry();
    } catch (error) {
      // Stopped while the new socket was coming up. That is the assistant shutting down, not a
      // failed switch, and reporting it would toast an error over a deliberate action.
      if (this.stopping) return;

      // Superseded by a later switch, which now owns the channel: it has its own connect in
      // flight and its own backoff to fall back on. Scheduling a reconnect here would open a
      // second socket beside that one, and throwing would warn the user about a language they
      // have already moved off.
      if (seq !== this.switchSeq) return;

      // Hand the channel back to the ordinary backoff loop before reporting. Five failed
      // attempts is a provider or network problem, not a permanent one, and without this the
      // channel stays silent until the assistant is stopped and started - a worse outcome than
      // the language change the user asked for simply taking longer to land.
      this.scheduleReconnect();
      throw error;
    } finally {
      // Only the switch that still owns the channel clears the flag. An older one clearing it
      // would re-arm the ordinary reconnect underneath the newer switch's own close.
      if (seq === this.switchSeq) this.switching = false;
    }
  }

  /**
   * Tell main this channel's session ended mid-utterance.
   *
   * A reconnect - dropped or deliberate - starts a fresh backend session, so any in-flight
   * utterance never gets its final, and the orphaned partial gates live suggestions.
   */
  private reportDisconnected(): void {
    getElectron()
      ?.transcription.channelDisconnected(this.channel)
      .catch((error) => console.error('Failed to report channel disconnect:', error));
  }

  private async connectWithRetry(): Promise<void> {
    // Captured at entry, not read per attempt: this loop belongs to whichever switch, start or
    // reconnect began it, and a bump means a newer switch has taken the channel over.
    const seq = this.switchSeq;

    let lastError: unknown;
    for (let attempt = 0; attempt < WS_RETRY_MAX_ATTEMPTS; attempt++) {
      if (this.stopping) {
        throw new Error(`WebSocket connection stopped for ${this.channel}`);
      }
      if (this.outOfCredits) throw new OutOfCreditsError(this.replacedByNewer);
      // Checked before the socket is built rather than only after. The next line assigns
      // `this.ws`, so a superseded loop waking from its backoff would otherwise overwrite the
      // socket the newer switch has already opened and leave that one unreferenced.
      if (seq !== this.switchSeq) {
        throw new Error(`WebSocket connect superseded for ${this.channel}`);
      }
      try {
        await this.connectWebSocket(seq);
        return;
      } catch (error) {
        // Not retried: the balance is what is missing, and a retry is refused the same way.
        // Reported here so a reconnect refused before it opened ends the session like one
        // closed mid-stream; during `start()` nothing is notified and the throw is the report.
        if (error instanceof OutOfCreditsError) {
          this.handleOutOfCredits();
          throw error;
        }
        lastError = error;
        const delayMs = Math.min(
          WS_RETRY_BASE_DELAY_MS * Math.pow(2, attempt),
          WS_RETRY_MAX_DELAY_MS
        );
        console.warn(
          `[LiveTranscription] WebSocket connect failed for ${this.channel} (attempt ${attempt + 1}/${WS_RETRY_MAX_ATTEMPTS}), retrying in ${delayMs}ms`,
          error
        );
        await this.sleep(delayMs);
      }
    }

    // Shown as it is, by the start that failed. What went wrong each time is in the log above.
    throw new Error(currentTranslation().assistant.cannotReachServer, { cause: lastError });
  }

  private connectWebSocket(seq: number): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      // Rebuilt per attempt rather than captured once, so a reconnect cannot outlive the
      // language the session opened with.
      const ws = new WebSocket(
        buildStreamingUrl(this.language, this.channels, this.kind, this.clientSessionId)
      );
      this.ws = ws;
      let settled = false;

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          ws.close();
        } catch {
          // noop
        }
        reject(new Error(`WebSocket open timed out for ${this.channel}`));
      }, WS_OPEN_TIMEOUT_MS);

      ws.onopen = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        // Superseded while this socket was still opening - up to WS_OPEN_TIMEOUT_MS of window,
        // which is long enough to cover a second pick from the menu. The newer switch's socket
        // is the one in `this.ws`; keeping this one bound would leave two open on the same
        // session, only one of which stop() can ever close.
        if (seq !== this.switchSeq) {
          try {
            ws.close();
          } catch {
            // noop
          }
          reject(new Error(`WebSocket connect superseded for ${this.channel}`));
          return;
        }
        this.bindWebSocketHandlers(ws);
        console.info(`[AudioWsStream] ${this.channel} socket open, language=${this.language}`);
        resolve();
      };

      ws.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        reject(new Error(`Failed to open websocket for ${this.channel}`));
      };

      // Before open, a close only matters if it says why. The backend accepts and then closes a
      // socket it refuses for credits, so the open normally arrives first and the handler bound
      // in `bindWebSocketHandlers` sees the code; this covers a close that beats it.
      ws.onclose = (event) => {
        const replaced = event.code === WS_CLOSE_SESSION_REPLACED;
        if (settled || (event.code !== WS_CLOSE_INSUFFICIENT_CREDITS && !replaced)) return;
        settled = true;
        window.clearTimeout(timeoutId);
        this.replacedByNewer = replaced;
        reject(new OutOfCreditsError(replaced));
      };
    });
  }

  private bindWebSocketHandlers(ws: WebSocket): void {
    ws.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      try {
        const result = JSON.parse(event.data);
        const type = result?.type;
        const text = String(result?.content ?? '').trim();
        if ((type === 'partial' || type === 'final') && text) {
          this.onTranscript({
            channel: this.channel,
            type,
            text,
          }).catch((error) => console.error('Failed to ingest transcript:', error));
        }
      } catch (error) {
        console.error('Failed to parse transcript event:', error);
      }
    };

    ws.onclose = (event) => {
      console.info(
        `[AudioWsStream] ${this.channel} socket closed, code=${event.code}` +
          (this.stopping ? ' (stopping)' : this.ws !== ws ? ' (replaced)' : '')
      );
      if (this.stopping) return;
      // A close from a socket that is no longer the current one is not a disconnect; it is the
      // tail of a replacement that already happened. Reconnecting on it would clobber the live
      // socket with a second one.
      if (this.ws !== ws) return;

      // Checked ahead of `active`, which `start()` only sets once the audio graph is built - a
      // socket refused for credits closes inside that window, and `start()` reads this flag to
      // throw. If this close is lost on the network it arrives as a 1006 instead, the reconnect
      // below is refused with this code, and the session ends here one round trip later.
      if (
        event.code === WS_CLOSE_INSUFFICIENT_CREDITS ||
        event.code === WS_CLOSE_SESSION_REPLACED
      ) {
        this.replacedByNewer = event.code === WS_CLOSE_SESSION_REPLACED;
        this.handleOutOfCredits();
        return;
      }

      if (!this.active) return;

      this.reportDisconnected();

      // setLanguage owns both the report and the reconnect for the close it caused itself, and
      // reconnects immediately rather than after the backoff delay this would wait out.
      if (this.switching) return;

      this.scheduleReconnect();
    };
  }

  private handleOutOfCredits(): void {
    if (this.outOfCredits) return;
    this.outOfCredits = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.active) this.onOutOfCredits?.();
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null || this.stopping || this.outOfCredits) return;
    const seq = this.switchSeq;
    this.reconnectTimer = window.setTimeout(async () => {
      this.reconnectTimer = null;
      if (this.stopping || !this.active) return;
      // A switch started after this was scheduled, and owns the channel now. setLanguage only
      // clears a timer that is still pending, so one that had already fired reaches here on its
      // own and would reconnect on the language the user has just moved off.
      if (seq !== this.switchSeq) return;
      try {
        await this.connectWithRetry();
        console.info(`[LiveTranscription] Reconnected websocket for ${this.channel}`);
      } catch (error) {
        // Superseded mid-connect - by a switch that began while this loop was awaiting. Retrying
        // would put a second socket beside the one that switch is opening, so the channel is
        // left to it; its own catch hands the channel back to this loop if it fails.
        if (seq !== this.switchSeq) return;
        console.error(`[LiveTranscription] Reconnect failed for ${this.channel}:`, error);
        this.scheduleReconnect();
      }
    }, WS_RETRY_BASE_DELAY_MS);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  private convertTo16kPcm(input: Float32Array, inputRate: number): Int16Array {
    if (inputRate === SAMPLE_RATE) return this.floatTo16BitPcm(input);
    const ratio = inputRate / SAMPLE_RATE;
    const outputLength = Math.max(1, Math.floor(input.length / ratio));
    const output = new Float32Array(outputLength);
    for (let i = 0; i < outputLength; i++) {
      output[i] = input[Math.min(input.length - 1, Math.floor(i * ratio))];
    }
    return this.floatTo16BitPcm(output);
  }

  private floatTo16BitPcm(input: Float32Array): Int16Array {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return output;
  }
}

class LiveTranscriptionService {
  private micStream: MediaStream | null = null;
  private loopbackStream: MediaStream | null = null;
  private channels: AudioWsStream[] = [];

  // Held separately from `channels` because the microphone is the only one a device change can
  // move: ch_0 is loopback, captured from the call rather than from a device the user picks.
  private micChannel: AudioWsStream | null = null;
  private loopbackChannel: AudioWsStream | null = null;
  // The device the microphone was opened on, for re-acquiring it after it is lost.
  private micDeviceName = '';
  // The device actually feeding ch_1: moved only by a swap that succeeded. A failed switch has
  // already moved `micDeviceName`, and measuring a change against that made a retry of the same
  // device read as no change, so the new microphone was never given a window of its own.
  private micLiveDevice = '';

  // Bumped per device change, so a swap can tell it has been superseded while it was awaiting.
  // Two changes in flight resolve in completion order, not request order, so without this the
  // slower one lands last and the session ends up on a device the user already moved off.
  private micSwitchSeq = 0;
  /** This session's system-wide echo canceller. See `openLiveMicrophone`. */
  private canceller = { failed: false };

  // Both channels close for credits within an interval of each other, and the session must end
  // once, with one prompt and one toast - so the event is per session, not per channel.
  private outOfCreditsListeners = new Set<() => void>();
  private outOfCreditsReported = false;

  // Whether `start()` has finished bringing both channels up. A channel refused for credits while
  // the other is still starting reports nothing: `start()` rejects, and the caller's start path
  // tears the session down. Reporting it as well would run a stop alongside that teardown.
  private running = false;

  // When words were last recognised on each channel, for `micUnheard`.
  private hearing: MicHearing = {
    judgedFrom: 0,
    lastSelfAt: null,
    firstOtherAt: null,
    lastOtherAt: null,
  };

  /** Subscribe to the running session being closed for credits. Returns the unsubscribe. */
  onOutOfCredits(listener: () => void): () => void {
    this.outOfCreditsListeners.add(listener);
    return () => this.outOfCreditsListeners.delete(listener);
  }

  /** The microphone stream currently feeding ch_1, or null when stopped. Read-only. */
  getMicStream(): MediaStream | null {
    return this.micStream;
  }

  /** The system-audio stream currently feeding ch_0, or null when stopped. Read-only. */
  getLoopbackStream(): MediaStream | null {
    return this.loopbackStream;
  }

  /**
   * One input's health, for the control bar: `mic` is ch_1 (the candidate), `system` is ch_0
   * (the interviewer, from the call's audio). Reported per input rather than merged, because a
   * session that hears only one side looks healthy as a whole - the interviewer's questions keep
   * arriving while every word the candidate says is lost, and nothing on screen says so.
   *
   * `connected` is false while stopped, and briefly during a language switch or a reconnect.
   * `stalled` is true while the channel has lost its audio source and is recovering it.
   */
  getInputState(input: LiveInput): LiveInputState {
    const channel = input === 'mic' ? this.micChannel : this.loopbackChannel;
    return {
      connected: this.running && channel !== null && channel.connected,
      stalled: this.running && channel !== null && channel.stalled,
    };
  }

  /** When each side was last heard, or null when stopped. Read-only. */
  getHearing(): MicHearing | null {
    return this.running ? { ...this.hearing } : null;
  }

  /** Whether the session ended because a newer interview on this account replaced it. */
  wasReplaced(): boolean {
    return this.channels.some((channel) => channel.replaced);
  }

  private reportOutOfCredits(): void {
    if (!this.running || this.outOfCreditsReported) return;
    this.outOfCreditsReported = true;
    this.outOfCreditsListeners.forEach((listener) => listener());
  }

  async start(
    audioInputDeviceName: string,
    sessionToken: string,
    language: Language = DEFAULT_LANGUAGE,
    /** `systemWideCancellerUsable`, decided as the microphone check decided it. */
    systemWideCanceller = true
  ): Promise<void> {
    const electron = getElectron();
    if (!electron) throw new Error('Electron API not available');
    await electron.transcription.setSessionToken(sessionToken);

    this.micDeviceName = audioInputDeviceName;
    this.micLiveDevice = audioInputDeviceName;
    const micDeviceId = await resolveMicDeviceId(audioInputDeviceName);
    this.canceller = { failed: !systemWideCanceller };
    this.micStream = await openLiveMicrophone(micDeviceId, this.canceller);
    // The device actually opened, which is what a report of "nothing from the candidate" needs.
    console.info(
      `[LiveTranscription] start: microphone "${this.micStream.getAudioTracks()[0]?.label ?? '?'}"` +
        ` (setting "${audioInputDeviceName || 'default'}"), language=${language}`
    );

    this.loopbackStream = await openSystemAudio();
    if (isMac) onRefused(this.loopbackStream.getAudioTracks()[0], forgetSystemAudio);

    const onTranscript = async (payload: {
      channel: Channel;
      type: 'partial' | 'final';
      text: string;
    }) => {
      if (payload.text.trim()) {
        const now = Date.now();
        if (payload.channel === 'ch_1') this.hearing.lastSelfAt = now;
        else {
          this.hearing.firstOtherAt ??= now;
          this.hearing.lastOtherAt = now;
        }
      }
      await electron.transcription.ingest(payload);
    };

    this.outOfCreditsReported = false;
    this.running = false;
    const options = {
      kind: 'live' as const,
      clientSessionId: crypto.randomUUID(),
      onOutOfCredits: () => this.reportOutOfCredits(),
    };
    const micChannel = new AudioWsStream('ch_1', this.micStream, language, onTranscript, {
      ...options,
      detectDigitalSilence: true,
      onCaptureLost: () => this.setAudioInputDevice(this.micDeviceName),
    });
    const loopbackChannel = new AudioWsStream('ch_0', this.loopbackStream, language, onTranscript, {
      ...options,
      onCaptureLost: () => this.reacquireLoopback(),
    });
    this.loopbackChannel = loopbackChannel;
    this.micChannel = micChannel;
    this.channels = [micChannel, loopbackChannel];
    this.hearing = {
      judgedFrom: Date.now(),
      lastSelfAt: null,
      firstOtherAt: null,
      lastOtherAt: null,
    };
    await Promise.all(this.channels.map((channel) => channel.start()));
    this.running = true;
  }

  /**
   * Switch both channels to a new language mid-session.
   *
   * A no-op when nothing is running: the channels array is empty until start(), and start()
   * takes the language it is called with. Suggestions need no equivalent - every request reads
   * the config store when it is built, so the next one already follows the new setting.
   */
  async setLanguage(language: Language): Promise<void> {
    // allSettled, not all: `all` rejects on the first failure and leaves the other channel's
    // rejection unhandled, which surfaces as an unhandledrejection rather than as this throw.
    const results = await Promise.allSettled(
      this.channels.map((channel) => channel.setLanguage(language))
    );

    const failed = results.find((result) => result.status === 'rejected');
    if (failed) throw failed.reason;
  }

  /**
   * Replace a loopback stream whose track ended - which is what Windows does to it when another
   * app takes the output device in exclusive mode (#164). Acquire first, swap, then release, the
   * same order the microphone path keeps.
   */
  private async reacquireLoopback(): Promise<void> {
    const channel = this.loopbackChannel;
    if (!channel) return;

    const nextStream = await openSystemAudio();
    if (this.loopbackChannel !== channel) {
      nextStream.getTracks().forEach((track) => track.stop());
      return;
    }

    const previous = this.loopbackStream;
    try {
      await channel.setStream(nextStream);
    } catch (error) {
      nextStream.getTracks().forEach((track) => track.stop());
      throw error;
    }
    this.loopbackStream = nextStream;
    previous?.getTracks().forEach((track) => track.stop());
  }

  /**
   * Switch the microphone mid-session.
   *
   * A no-op when nothing is running: `micChannel` is null until start(), and start() resolves
   * the device from the config store itself, so a change made while stopped is already applied
   * by the time anything reads it.
   *
   * The new stream is acquired *before* anything is torn down, and the old one is stopped only
   * once the swap has succeeded. A device that is unplugged, in use, or refused by permissions
   * therefore leaves the session running on the microphone it already had, which is the whole
   * reason this is not a stop-and-start. Only ch_1 moves; ch_0 is loopback audio from the call.
   *
   * Also what the capture watchdog calls to re-acquire a lost microphone, on the same device.
   */
  async setAudioInputDevice(deviceName: string): Promise<void> {
    const channel = this.micChannel;
    if (!channel) return;
    // A recovery re-acquires the same device. Only a real change earns a fresh unheard window: a
    // muted microphone is recovered every minute or so, and that must not keep resetting it.
    const changed = deviceName !== this.micLiveDevice;
    // Remembered so a lost microphone is re-acquired on the device the user picked.
    this.micDeviceName = deviceName;

    const seq = ++this.micSwitchSeq;

    const deviceId = await resolveMicDeviceId(deviceName);
    const nextStream = await openLiveMicrophone(deviceId, this.canceller);

    // Stopped, or superseded by a later change, while getUserMedia was resolving. Releasing the
    // stream here matters in both cases: nothing else holds a reference to it, so the device
    // would stay open with its indicator light on for the life of the app.
    if (this.micChannel !== channel || seq !== this.micSwitchSeq) {
      nextStream.getTracks().forEach((track) => track.stop());
      return;
    }

    const previous = this.micStream;
    try {
      await channel.setStream(nextStream);
    } catch (error) {
      nextStream.getTracks().forEach((track) => track.stop());
      throw error;
    }

    this.micStream = nextStream;
    this.micLiveDevice = deviceName;
    previous?.getTracks().forEach((track) => track.stop());
    // A new microphone gets a full window of its own before it is questioned.
    if (changed) this.hearing.judgedFrom = Date.now();
  }

  async stop(): Promise<void> {
    this.running = false;
    await Promise.all(this.channels.map((channel) => channel.stop()));
    this.channels = [];
    this.micChannel = null;
    this.loopbackChannel = null;

    this.micStream?.getTracks().forEach((track) => track.stop());
    this.loopbackStream?.getTracks().forEach((track) => track.stop());
    this.micStream = null;
    this.loopbackStream = null;
  }
}

export const liveTranscriptionService = new LiveTranscriptionService();
