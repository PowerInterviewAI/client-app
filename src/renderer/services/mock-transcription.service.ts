import { getElectron } from '@/lib/utils';
import { Language } from '@/types/language';
import type { MockHearing } from '@/types/mock-interview';

import {
  AudioWsStream,
  MOCK_STREAM_CHANNELS,
  openMicrophone,
  resolveMicDeviceId,
} from './live-transcription.service';

/** The candidate's microphone for a mock interview. Shared with the check that gates one. */
export async function openMockMicrophone(deviceName: string): Promise<MediaStream> {
  const deviceId = await resolveMicDeviceId(deviceName);
  return openMicrophone({
    audio: {
      ...(deviceId && { deviceId: { exact: deviceId } }),
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: false,
  });
}

/**
 * Microphone-only capture for a mock interview.
 *
 * A sibling to `LiveTranscriptionService`, not a mode flag added to it. `AudioWsStream` itself is
 * reused unmodified - its `switchSeq`/`setLanguage`/`setStream` race guards are pinned by
 * source-level tests, and a mode flag threaded through `start`/`stop`/`setLanguage` would be
 * exactly the kind of change that could leak a mock-mode bug into the live path.
 *
 * The one thing that matters here is what this service does **not** do: it never calls
 * `getDisplayMedia` or `enableLoopbackAudio`. Capturing loopback would feed the interviewer's own
 * TTS voice back in as "interviewer audio" - digitally, at full fidelity - which is the acoustic
 * feedback problem the transmit gate in `mock-tts.service.ts` exists to solve, reopened through a
 * second door. It also never calls `electron.transcription.*` - answers are ingested through
 * `electron.mockInterview.ingestAnswer`, so a mock session never touches `transcriptService`,
 * never writes `appState.transcripts`, and never fires a live suggestion for a practice answer.
 */
class MockTranscriptionService {
  private micStream: MediaStream | null = null;
  private channel: AudioWsStream | null = null;
  private audioInputDeviceName = '';
  private onMicTrack: ((track: MediaStreamTrack | null) => void) | undefined;
  private outOfCreditsListeners = new Set<() => void>();

  /** Subscribe to the running session being closed for credits. Returns the unsubscribe. */
  onOutOfCredits(listener: () => void): () => void {
    this.outOfCreditsListeners.add(listener);
    return () => this.outOfCreditsListeners.delete(listener);
  }

  /** Whether the session ended because a newer interview on this account replaced it. */
  wasReplaced(): boolean {
    return this.channel?.replaced === true;
  }

  async start(
    audioInputDeviceName: string,
    sessionToken: string,
    language: Language,
    /** Told of the track in use, now and whenever a lost microphone is replaced. */
    onMicTrack?: (track: MediaStreamTrack | null) => void
  ): Promise<void> {
    const electron = getElectron();
    if (!electron) throw new Error('Electron API not available');
    await electron.transcription.setSessionToken(sessionToken);

    this.audioInputDeviceName = audioInputDeviceName;
    this.onMicTrack = onMicTrack;
    this.micStream = await this.openMicrophone();

    const onTranscript = async (payload: { type: 'partial' | 'final'; text: string }) => {
      await electron.mockInterview.ingestAnswer(payload);
    };

    try {
      // A mock interview is billed by the minute on this socket, at the same rate as a live one.
      // `channels=1` is what makes that true: the default of two assumes the live session's pair
      // of sockets, and would bill this single one at half rate.
      this.channel = new AudioWsStream('ch_1', this.micStream, language, onTranscript, {
        channels: MOCK_STREAM_CHANNELS,
        kind: 'mock',
        clientSessionId: crypto.randomUUID(),
        onCaptureLost: () => this.reacquireMicrophone(),
        onOutOfCredits: () => this.outOfCreditsListeners.forEach((listener) => listener()),
      });
      await this.channel.start();
      this.onMicTrack?.(this.micStream?.getAudioTracks()[0] ?? null);
    } catch (error) {
      // The microphone is already open by this point, and a caller that never saw `start()`
      // return has no reason to think it needs stopping - `useMockInterview` only arms its own
      // teardown *after* this resolves. Left as it was, a failed start held the device with its
      // indicator light on for the life of the app, and every retry took another one.
      await this.stop();
      throw error;
    }
  }

  private openMicrophone(): Promise<MediaStream> {
    return openMockMicrophone(this.audioInputDeviceName);
  }

  /** Unplugged, or taken by another app. The channel retries this for as long as it is lost. */
  private async reacquireMicrophone(): Promise<void> {
    const channel = this.channel;
    if (!channel) return;
    const next = await this.openMicrophone();
    // Stopped while it was opening: nothing else would release it.
    if (this.channel !== channel) {
      next.getTracks().forEach((track) => track.stop());
      return;
    }
    this.onMicTrack?.(next.getAudioTracks()[0] ?? null);
    try {
      await channel.setStream(next);
    } catch (error) {
      next.getTracks().forEach((track) => track.stop());
      throw error;
    }
    this.micStream?.getTracks().forEach((track) => track.stop());
    this.micStream = next;
  }

  async stop(): Promise<void> {
    await this.channel?.stop();
    this.channel = null;

    this.micStream?.getTracks().forEach((track) => track.stop());
    this.micStream = null;
  }

  hearing(): MockHearing {
    if (this.channel === null) return 'ok';
    if (this.channel.stalled) return 'no-microphone';
    return this.channel.connected ? 'ok' : 'disconnected';
  }

  /** The live mic stream, for the transmit gate and the level meter to attach to. */
  getStream(): MediaStream | null {
    return this.micStream;
  }
}

export const mockTranscriptionService = new MockTranscriptionService();
