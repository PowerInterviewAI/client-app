import { useEffect } from 'react';

import { useConfigStore } from '@/hooks/use-config-store';
import { aliasReplacement } from '@/lib/audio-devices';

let done = false;

/**
 * Once per run, once the config has loaded: a stored microphone that is an alias entry's label is
 * replaced by the device it stood for (`aliasReplacement`). Mounted once, in `MainFrame`.
 */
export function useAliasMicrophoneMigration(): void {
  const { config, updateConfig } = useConfigStore();
  const stored = config?.audioInputDeviceName;

  useEffect(() => {
    if (done || stored === undefined) return;
    done = true;
    if (!stored || !navigator.mediaDevices?.enumerateDevices) return;
    void navigator.mediaDevices
      .enumerateDevices()
      .then((all) => {
        const next = aliasReplacement(
          stored,
          all.filter((d) => d.kind === 'audioinput')
        );
        if (next !== null) return updateConfig({ audioInputDeviceName: next });
      })
      .catch((error: unknown) => console.error('Could not migrate the stored microphone:', error));
  }, [stored, updateConfig]);
}
