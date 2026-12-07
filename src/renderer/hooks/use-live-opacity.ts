import { useCallback } from 'react';
import { toast } from 'sonner';

import { currentTranslation } from '@/i18n';
import { LIVE_OPACITY_DEFAULT } from '@/lib/opacity';

import { useConfigStore } from './use-config-store';

/**
 * The window opacity while a live interview runs, plus a persisting setter. The control bar and
 * the configuration page both read it here, so the two can never show different values; main
 * applies the change to the window as the config write lands.
 */
export function useLiveOpacity() {
  const { config } = useConfigStore();

  const setOpacity = useCallback((value: number) => {
    const { updateConfig } = useConfigStore.getState();
    updateConfig({ liveOpacity: value }).catch((e) => {
      console.error('Failed to save live opacity', e);
      toast.error(currentTranslation().settingsToasts.saveLiveOpacityFailed);
    });
  }, []);

  return {
    opacity: config?.liveOpacity ?? LIVE_OPACITY_DEFAULT,
    ready: config !== undefined,
    setOpacity,
  };
}
