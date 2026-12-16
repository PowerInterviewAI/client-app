import { useCallback, useEffect, useState } from 'react';

export interface MediaDevicesResult<T> {
  devices: T[];
  /**
   * False until the first `enumerateDevices()` call has settled.
   *
   * An empty list means two different things - "not asked yet" and "this machine has none" -
   * and callers that cannot tell them apart report the second one during the first few frames
   * after mount. Every consumer that renders a warning or blocks an action needs the difference.
   */
  ready: boolean;
  /**
   * Reads the list again. Labels are empty until microphone permission is granted, and granting
   * it raises no `devicechange`, so whoever just opened a microphone asks for them.
   */
  refresh: () => void;
}

export function useMediaDevices<T>(
  kind: MediaDeviceKind,
  transform: (devices: MediaDeviceInfo[]) => T[]
): MediaDevicesResult<T> {
  const [result, setResult] = useState<{ devices: T[]; ready: boolean }>({
    devices: [],
    ready: false,
  });
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;

    async function fetch() {
      let devices: T[] = [];
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        devices = transform(all.filter((d) => d.kind === kind));
      } catch {
        // enumerateDevices is not available in all environments. Still marked ready: the answer
        // is "none available", and leaving it pending forever hides that from every caller.
      }
      if (cancelled) return;
      setResult({ devices, ready: true });
    }

    fetch();
    navigator.mediaDevices.addEventListener('devicechange', fetch);
    return () => {
      cancelled = true;
      navigator.mediaDevices.removeEventListener('devicechange', fetch);
    };
  }, [kind, generation]); // eslint-disable-line react-hooks/exhaustive-deps

  return { ...result, refresh };
}
