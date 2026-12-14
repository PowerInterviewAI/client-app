import { useCallback, useEffect, useState } from 'react';

import { useConfigStore } from '@/hooks/use-config-store';
import { canHearSystemAudio } from '@/lib/system-audio';
import { getElectron } from '@/lib/utils';

export type PermStatus = 'not-determined' | 'denied' | 'granted' | 'restricted' | 'unknown';

export interface PermissionsStatus {
  mic: PermStatus;
  screen: PermStatus;
  screenNeedsRelaunch: boolean;
}

const DEFAULT: PermissionsStatus = {
  mic: 'unknown',
  screen: 'unknown',
  screenNeedsRelaunch: false,
};

// Long enough to read and answer the macOS prompt the first capture raises.
const SYSTEM_AUDIO_PROMPT_MS = 15_000;

/**
 * The macOS permissions a live session needs. `systemAudio` is found out by listening rather than
 * asked for, so it is `not-determined` until `checkSystemAudio` runs, and `denied` only means that
 * nothing was heard. A session may start without it, but not before it was tried.
 */
export function usePermissions(active: boolean) {
  const [status, setStatus] = useState<PermissionsStatus>(DEFAULT);
  const [loading, setLoading] = useState(false);
  const [systemAudioCheck, setSystemAudioCheck] = useState<PermStatus>('not-determined');
  const systemAudioHeard = useConfigStore((state) => state.config?.systemAudioHeard === true);
  const updateConfig = useConfigStore((state) => state.updateConfig);

  const check = useCallback(async () => {
    const electron = getElectron();
    if (!electron) return;
    setLoading(true);
    try {
      const result = await electron.permissions.checkAll();
      setStatus(result as PermissionsStatus);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    check();
    // Re-poll when window regains focus so returning from System Settings auto-updates the UI
    window.addEventListener('focus', check);
    return () => window.removeEventListener('focus', check);
  }, [active, check]);

  const micOk = status.mic === 'granted';
  // macOS 14 (Sonoma): 'not-determined' for screen = dynamic picker handles it at capture time
  const screenOk =
    (status.screen === 'granted' || status.screen === 'not-determined') &&
    !status.screenNeedsRelaunch;
  const systemAudio: PermStatus = systemAudioHeard ? 'granted' : systemAudioCheck;
  const systemAudioTried = systemAudio === 'granted' || systemAudio === 'denied';

  const checkSystemAudio = async () => {
    // Tried before, so there is no prompt to wait for.
    const giveUpAfterMs = systemAudioCheck === 'denied' ? 0 : SYSTEM_AUDIO_PROMPT_MS;
    setSystemAudioCheck('unknown');
    let heard = false;
    try {
      // Checks the others again because the same capture can raise the Screen Recording prompt.
      // Before the answer is stored, which enables Start: the check disables it meanwhile, and a
      // press in between would be lost.
      heard = await canHearSystemAudio(giveUpAfterMs).finally(check);
      if (heard) await updateConfig({ systemAudioHeard: true });
    } catch (error) {
      console.error('Failed to check the system audio permission:', error);
    }
    setSystemAudioCheck(heard ? 'granted' : 'denied');
  };

  // Not the system audio on regaining focus: that plays a tone, so it waits for a click.
  const recheck = async () => {
    await check();
    if (systemAudio === 'denied' && screenOk) await checkSystemAudio();
  };

  return {
    status,
    systemAudio,
    loading,
    screenOk,
    canStart: micOk && screenOk && systemAudioTried,
    recheck,
    checkSystemAudio,
  };
}
