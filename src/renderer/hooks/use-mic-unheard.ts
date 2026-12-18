import { useEffect } from 'react';
import { toast } from 'sonner';
import { create } from 'zustand';

import { useAppState } from '@/hooks/use-app-state';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';
import { micUnheard } from '@/lib/mic-unheard';
import { liveTranscriptionService } from '@/services/live-transcription.service';
import { RunningState } from '@/types/app-state';

const POLL_MS = 2000;
const TOAST_ID = 'mic-unheard';

interface MicUnheardState {
  /** The running session has not recognised the candidate for a while. See `micUnheard`. */
  unheard: boolean;
  /** The control bar's audio dialog, opened from the warning as well as from its button. */
  audioDialogOpen: boolean;
  setAudioDialogOpen: (open: boolean) => void;
}

export const useMicUnheard = create<MicUnheardState>((set) => ({
  unheard: false,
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
 * Mounted once, in the control panel, whose hooks run in stealth as well.
 */
export function useMicUnheardWatch() {
  const t = useT();
  const isStealth = useIsStealthMode();
  const { runningState } = useAppState();
  const running = runningState === RunningState.Running;
  const unheard = useMicUnheard((s) => s.unheard);

  useEffect(() => {
    if (!running) {
      useMicUnheard.setState({ unheard: false });
      return;
    }
    const poll = () => {
      const hearing = liveTranscriptionService.getHearing();
      // A lost capture has its own warning on the signal pill, and its own recovery.
      const next =
        hearing !== null &&
        !liveTranscriptionService.getInputState('mic').stalled &&
        micUnheard(hearing, Date.now());
      if (next !== useMicUnheard.getState().unheard) useMicUnheard.setState({ unheard: next });
    };
    poll();
    const id = window.setInterval(poll, POLL_MS);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!unheard) {
      toast.dismiss(TOAST_ID);
      return;
    }
    toast.warning(t.micUnheard.title, {
      id: TOAST_ID,
      duration: Infinity,
      description: isStealth
        ? t.micUnheard.stealthHint(HOTKEYS[Hotkey.ToggleStealth].combo)
        : t.micUnheard.hint,
      action: isStealth
        ? undefined
        : {
            label: t.micUnheard.change,
            onClick: () => useMicUnheard.getState().setAudioDialogOpen(true),
          },
    });
  }, [unheard, isStealth, t]);
}
