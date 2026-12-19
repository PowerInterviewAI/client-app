import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useMicLevel } from '@/hooks/use-mic-level';
import { currentTranslation } from '@/i18n';
import { errorText } from '@/lib/error-text';
import {
  heardWords,
  matchesSentence,
  MIC_CHECK_MIN_WORDS,
  micCheckPassed,
  sentenceParts,
} from '@/lib/mic-check-match';
import { micCheckSentence } from '@/lib/mic-check-sentences';
import { getElectron } from '@/lib/utils';
import {
  AudioWsStream,
  CaptureGraphError,
  openLiveMicrophone,
  OutOfCreditsError,
  resolveMicDeviceId,
} from '@/services/live-transcription.service';
import { openMockMicrophone } from '@/services/mock-transcription.service';
import type { Language } from '@/types/language';

/** Which interview the check stands in front of, so it opens the microphone the way that one will. */
export type MicCheckKind = 'live' | 'mock';

export type MicCheckPhase = 'connecting' | 'listening' | 'passed' | 'timedOut' | 'failed';

/** How long one attempt listens before it stops and offers another. Keeps each check socket short. */
export const MIC_CHECK_LISTEN_MS = 20_000;
/**
 * How long "Getting ready" may last. The socket's own retries run for most of a minute against a
 * server that cannot be reached, which is right mid-interview and far too long for a check.
 */
export const MIC_CHECK_CONNECT_MS = 10_000;

/**
 * How long without a word before the dialog suggests what to fix, counted from when it starts
 * listening. A candidate reads the instructions first, then the sentence, and speech-to-text
 * answers a moment after they start: under seven seconds a hint lands on people who are about to
 * pass.
 */
export const MIC_CHECK_HINT_MS = 7_000;
/**
 * When starting without the check is offered whatever it shows, counted from the opening rather
 * than from listening, so a microphone that never finishes opening cannot hold it back. A slow
 * reader, a strong accent or the wrong interview language can keep a working microphone from
 * passing, and the full listening time is long to wait for a button.
 */
export const MIC_CHECK_SKIP_MS = 12_000;

/** The meter's own threshold for "hearing you", on the same amplified scale. */
const SOUND_LEVEL = 0.08 / 4;

interface UseMicCheckOptions {
  open: boolean;
  kind: MicCheckKind;
  deviceName: string;
  /**
   * Which device that name opens, and what restarts the check. Not the name itself: before the
   * microphone permission the names are made up ("Input Device 1"), the check opens the default,
   * and the real labels arrive once it has, so keyed on the name it restarted part-way through
   * the candidate's sentence.
   */
  deviceKey: string;
  language: Language;
  /**
   * Whether the app has been heard capturing system audio. The system-wide echo canceller listens
   * to it, and on a Mac without that permission it can feed the microphone silence without ending
   * it, which no check could pass. Without it the check goes without the canceller, as the
   * session does once its canceller has failed.
   */
  systemAudio: boolean;
}

/**
 * Run the speech-to-text check on one microphone in one language.
 *
 * Starts as the dialog opens, so the socket's connection time is spent while the candidate reads
 * the sentence. Opens the microphone exactly as the interview will (`openLiveMicrophone` with its
 * echo cancellation, or the mock's own constraints): a microphone that passes a gentler test can
 * still be silenced once the interview starts. Any change of device or language starts over.
 *
 * Passes on the first transcript that meets the rule, partials included, and releases the
 * microphone and the socket at once, before the interview opens its own.
 */
export function useMicCheck({
  open,
  kind,
  deviceName,
  deviceKey,
  language,
  systemAudio,
}: UseMicCheckOptions) {
  const latestName = useRef(deviceName);
  useLayoutEffect(() => {
    latestName.current = deviceName;
  });

  const [phase, setPhase] = useState<MicCheckPhase>('connecting');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [listeningSince, setListeningSince] = useState<number | null>(null);
  const [soundSeen, setSoundSeen] = useState(false);
  // The check itself could not run (server, balance, session): nothing is known about the mic.
  const [unverifiable, setUnverifiable] = useState(false);
  // Once offered, starting without the check stays offered for the rest of the opening, so the
  // button never disappears from under a candidate reaching for it.
  const [skipLatched, setSkipLatched] = useState(false);
  // Passed on plenty of speech that was not the sentence: the microphone works, but the words may
  // be coming through in another language, which a pass would carry into the whole interview.
  const [languageDoubt, setLanguageDoubt] = useState(false);
  const [hintDue, setHintDue] = useState(false);

  // A new opening starts from nothing, reset while rendering rather than in an effect: a `passed`
  // left over from the last opening must never reach a commit, or the dialog would carry a
  // reopened check straight into the interview unchecked. Not reset on closing, so the dialog
  // fades out on the result it ended on instead of flashing back to "Getting ready".
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPhase('connecting');
      setHeard('');
      setError(null);
      setListeningSince(null);
      setSoundSeen(false);
      setUnverifiable(false);
      setSkipLatched(false);
      setLanguageDoubt(false);
      // With the rest, not only by the effect after the first commit: a check closed while its
      // hint showed reopened with it still due, which opened the pickers before anything was tried.
      setHintDue(false);
    }
  }

  // Kept across attempts while the dialog is open: once the system-wide echo canceller has ended
  // the microphone, asking for it again ends it again. The interview starts with a fresh one.
  const canceller = useRef({ failed: false });
  // Reopens after a microphone ended on its own, so one that keeps ending cannot loop forever.
  const reopened = useRef(0);
  useEffect(() => {
    if (!open) return;
    canceller.current = { failed: !systemAudio };
    reopened.current = 0;
  }, [open, deviceKey, systemAudio]);

  const sentence = micCheckSentence(language);
  const parts = useMemo(
    () => (sentence ? sentenceParts(sentence, language) : null),
    [sentence, language]
  );

  useEffect(() => {
    if (!open) return;
    // Nothing to open: a result from the device that went away is not this one's.
    if (!deviceKey) {
      setPhase('connecting');
      setHeard('');
      setError(null);
      setListeningSince(null);
      return;
    }

    let cancelled = false;
    let channel: AudioWsStream | null = null;
    let starting: Promise<void> | null = null;
    let micStream: MediaStream | null = null;
    let finals = '';
    let timer: number | null = null;

    setPhase('connecting');
    setHeard('');
    setError(null);
    setListeningSince(null);
    setSoundSeen(false);
    setUnverifiable(false);
    setLanguageDoubt(false);

    const release = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
      const current = channel;
      channel = null;
      if (current) {
        void current.stop();
        // Stopped part-way through `start()`, which goes on to build a graph and arm its
        // watchdog regardless. Stopped again once it settles, so nothing is left running.
        starting?.then(
          () => current.stop(),
          () => {}
        );
      }
      micStream?.getTracks().forEach((track) => track.stop());
      micStream = null;
      setStream(null);
    };

    const onTranscript = async (payload: { type: 'partial' | 'final'; text: string }) => {
      if (cancelled) return;
      const text = payload.text.trim();
      if (!text) return;
      const shown = finals ? `${finals} ${text}` : text;
      if (payload.type === 'final') finals = shown;
      setHeard(shown);
      const words = heardWords(shown, language);
      if (micCheckPassed(parts, words)) {
        cancelled = true;
        release();
        setLanguageDoubt(parts !== null && !matchesSentence(parts, words));
        setPhase('passed');
      }
    };

    const run = async () => {
      const electron = getElectron();
      if (!electron) throw new Error('Electron API not available');
      // Read from main, as the interviews do: the renderer's copy can hold an older token.
      const config = await electron.config.get();
      await electron.transcription.setSessionToken(config?.sessionToken ?? '');
      if (cancelled) return;

      const opened =
        kind === 'live'
          ? await openLiveMicrophone(
              await resolveMicDeviceId(latestName.current),
              canceller.current
            )
          : await openMockMicrophone(latestName.current);
      if (cancelled) {
        opened.getTracks().forEach((track) => track.stop());
        return;
      }
      micStream = opened;
      setStream(opened);

      // Ended by its echo canceller, or unplugged: try again on whatever can be opened now.
      const ended = () => {
        if (cancelled || micStream !== opened) return;
        cancelled = true;
        release();
        if (reopened.current < 2) {
          reopened.current += 1;
          setAttempt((n) => n + 1);
        } else {
          setError(currentTranslation().assistant.microphoneUnavailable);
          setPhase('failed');
        }
      };
      // A track can arrive already ended (the canceller refusing at once), and then fires no
      // event: listening to it would sit out the whole check on a dead microphone.
      const track = opened.getAudioTracks()[0];
      if (!track || track.readyState === 'ended') {
        ended();
        return;
      }
      track.addEventListener('ended', ended);

      channel = new AudioWsStream('ch_1', opened, language, onTranscript, {
        channels: 1,
        kind: 'mic-check',
        clientSessionId: crypto.randomUUID(),
        // What is said while the socket opens is held and sent once it has: the candidate reads
        // the sentence as soon as it is on screen, not when the connection is ready.
        preroll: true,
        // Closed for the balance (4402) or by a newer session on the account (4409): it never
        // reconnects, so say why now, not "check the microphone" when the listening time runs out.
        onOutOfCredits: () => {
          if (cancelled) return;
          const replaced = channel?.replaced ?? false;
          cancelled = true;
          release();
          setError(new OutOfCreditsError(replaced).message);
          setUnverifiable(true);
          setPhase('failed');
        },
      });
      timer = window.setTimeout(() => {
        if (cancelled) return;
        cancelled = true;
        release();
        setError(currentTranslation().micCheck.unreachable);
        setUnverifiable(true);
        setPhase('failed');
      }, MIC_CHECK_CONNECT_MS);
      starting = channel.start();
      await starting;
      if (cancelled) return;
      window.clearTimeout(timer);

      setPhase('listening');
      setListeningSince(Date.now());
      timer = window.setTimeout(() => {
        if (cancelled) return;
        cancelled = true;
        release();
        setPhase('timedOut');
      }, MIC_CHECK_LISTEN_MS);
    };

    run().catch((err: unknown) => {
      if (cancelled) return;
      console.error('[MicCheck] could not run the check:', err);
      cancelled = true;
      // Past the microphone opening, what failed was the socket, not the microphone - unless it was
      // the capture graph, which `preroll` builds before the socket.
      const socketFailed = micStream !== null && !(err instanceof CaptureGraphError);
      release();
      setError(errorText(err, currentTranslation().micCheck.failed));
      if (socketFailed) setUnverifiable(true);
      setPhase('failed');
    });

    return () => {
      cancelled = true;
      release();
    };
  }, [open, kind, deviceKey, language, parts, attempt]);

  // Whether any sound has reached the app, which is what decides the hint: no sound means the
  // wrong or a muted device, sound without words means distance or the wrong language.
  const levelRef = useMicLevel(stream);
  useEffect(() => {
    if (!stream || soundSeen) return;
    const id = window.setInterval(() => {
      if (levelRef.current > SOUND_LEVEL) setSoundSeen(true);
    }, 200);
    return () => window.clearInterval(id);
  }, [stream, soundSeen, levelRef]);

  useEffect(() => {
    setHintDue(false);
    if (listeningSince === null || phase !== 'listening') return;
    const id = window.setTimeout(() => setHintDue(true), MIC_CHECK_HINT_MS);
    return () => window.clearTimeout(id);
  }, [listeningSince, phase]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => setSkipLatched(true), MIC_CHECK_SKIP_MS);
    return () => window.clearTimeout(id);
  }, [open]);

  // Not once words are on screen: "no words yet" beside them read as the check not working.
  const hintShown = hintDue && phase === 'listening' && heard === '';
  // Words that are not the sentence: the microphone works, the language is what to look at. Not
  // on the first word or two: a slow reader's "Hello" is a fifth of the sentence, and was told it
  // did not match while reading it correctly.
  const heardList = heardWords(heard, language);
  const wordsMatch = matchesSentence(parts, heardList);
  const mismatchShown =
    hintDue &&
    phase === 'listening' &&
    heardList.length >= MIC_CHECK_MIN_WORDS &&
    parts !== null &&
    !wordsMatch;
  const stopped = phase === 'failed' || phase === 'timedOut';
  if ((hintShown || mismatchShown || stopped) && !skipLatched) setSkipLatched(true);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    phase,
    stream,
    heard,
    error,
    sentence,
    parts,
    soundSeen,
    hintDue: hintShown,
    mismatchShown,
    wordsMatch,
    languageDoubt,
    unverifiable,
    skipOffered: skipLatched && phase !== 'passed',
    retry,
  };
}
