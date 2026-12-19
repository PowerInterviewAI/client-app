import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { create } from 'zustand';

import { useAppState } from '@/hooks/use-app-state';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useMicLevel } from '@/hooks/use-mic-level';
import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';
import { heardFrom, micUnheard } from '@/lib/mic-unheard';
import { liveTranscriptionService } from '@/services/live-transcription.service';
import { RunningState } from '@/types/app-state';

const POLL_MS = 2000;
const LEVEL_SAMPLE_MS = 200;
// The mic check's threshold for sound, on the raw level: speech, not the noise floor, which the
// session's noise suppression takes down further still.
const SOUND_LEVEL = 0.02;
const TOAST_ID = 'mic-unheard';
// In stealth the window takes no clicks, so a toast that waits to be closed could never be: it
// would sit over the answers on a screen share. The status panel's pill carries it from there.
const STEALTH_TOAST_MS = 15_000;

/** No sound at all (a muted or wrong device), or sound that never became words. */
export type MicUnheard = 'noSound' | 'noWords' | null;

interface MicUnheardState {
  /** The running session has not recognised the candidate for a while. See `micUnheard`. */
  unheard: MicUnheard;
  /** The control bar's audio dialog, opened from the warning as well as from its button. */
  audioDialogOpen: boolean;
  setAudioDialogOpen: (open: boolean) => void;
}

export const useMicUnheard = create<MicUnheardState>((set) => ({
  unheard: null,
  audioDialogOpen: false,
  setAudioDialogOpen: (audioDialogOpen) => set({ audioDialogOpen }),
}));

/**
 * Watch a running live session for a microphone that hears nothing, and say so.
 *
 * The check before the interview can be skipped, and a microphone that passed it can still be
 * muted, unplugged into another default, or swapped by the call app. A whole interview with the
 * interviewer's words and none of the candidate's is the failure, so the warning comes while it
 * can still be fixed: a toast once per silence, which offers the microphone picker, and a mark on
 * the signal pill and the microphone button that stays until a word is heard or the device
 * changes. In stealth the window takes no clicks and the picker is not drawn, so the toast names
 * the hotkey that leaves it instead.
 *
 * When to warn is decided on words (`micUnheard`); the level only says which of two things is
 * wrong, since it cannot tell the candidate from a room.
 *
 * Mounted once, in the control panel, whose hooks run in stealth as well.
 */
export function useMicUnheardWatch() {
  const t = useT();
  const isStealth = useIsStealthMode();
  const { runningState } = useAppState();
  const running = runningState === RunningState.Running;
  const unheard = useMicUnheard((s) => s.unheard);

  // The stream is swapped by a device change or a recovery, so it is polled with the rest.
  const [stream, setStream] = useState<MediaStream | null>(null);
  const levelRef = useMicLevel(stream);
  const lastSoundAt = useRef(0);

  useEffect(() => {
    if (!stream) return;
    const id = window.setInterval(() => {
      if (levelRef.current > SOUND_LEVEL) lastSoundAt.current = Date.now();
    }, LEVEL_SAMPLE_MS);
    return () => window.clearInterval(id);
  }, [stream, levelRef]);

  useEffect(() => {
    if (!running) {
      setStream(null);
      lastSoundAt.current = 0;
      useMicUnheard.setState({ unheard: null });
      return;
    }
    const poll = () => {
      const next = liveTranscriptionService.getMicStream();
      setStream((prev) => (prev === next ? prev : next));
      const hearing = liveTranscriptionService.getHearing();
      // Not held back while the capture is lost: a muted microphone reads as lost and is
      // recovered every minute or so, and excluding those moments raised and withdrew the toast
      // with each cycle. The signal pill already ranks a lost capture above this.
      const silent = hearing !== null && micUnheard(hearing, Date.now());
      const state: MicUnheard =
        silent && hearing
          ? lastSoundAt.current > heardFrom(hearing)
            ? 'noWords'
            : 'noSound'
          : null;
      if (state !== useMicUnheard.getState().unheard) useMicUnheard.setState({ unheard: state });
    };
    poll();
    const id = window.setInterval(poll, POLL_MS);
    return () => window.clearInterval(id);
  }, [running]);

  // Closed by the candidate: not raised again for the same silence, whatever else changes.
  const dismissed = useRef(false);
  useEffect(() => {
    if (!unheard) {
      dismissed.current = false;
      toast.dismiss(TOAST_ID);
      return;
    }
    if (dismissed.current) return;
    const hint = unheard === 'noSound' ? t.micUnheard.hintNoSound : t.micUnheard.hintNoWords;
    toast.warning(t.micUnheard.title, {
      id: TOAST_ID,
      duration: isStealth ? STEALTH_TOAST_MS : Infinity,
      closeButton: !isStealth,
      description: isStealth
        ? `${hint} ${t.micUnheard.stealthHint(HOTKEYS[Hotkey.ToggleStealth].combo)}`
        : hint,
      action: isStealth
        ? undefined
        : {
            label: t.micUnheard.change,
            // Sonner closes the toast on an action without calling `onDismiss`, so it is marked
            // here, or the next change of message raised it again over the audio dialog.
            onClick: () => {
              dismissed.current = true;
              useMicUnheard.getState().setAudioDialogOpen(true);
            },
          },
      onDismiss: () => {
        if (useMicUnheard.getState().unheard) dismissed.current = true;
      },
      // Seen once is enough: leaving stealth must not raise it again for the same silence.
      onAutoClose: () => {
        dismissed.current = true;
      },
    });
  }, [unheard, isStealth, t]);
}
