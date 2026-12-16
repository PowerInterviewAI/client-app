import { type AudioDevice } from '@/types/audio-device';

import { type MediaDevicesResult, useMediaDevices } from './use-media-devices';

function isAlias(device: MediaDeviceInfo): boolean {
  const label = device.label.toLowerCase();
  return (
    device.deviceId === 'default' ||
    device.deviceId === 'communications' ||
    label.includes('default') ||
    label.includes('communications')
  );
}

/**
 * Chromium lists the OS default as an extra entry with the id `default`, sharing its `groupId` and
 * its label (after a "Default - " prefix) with the real device. The group is matched first, since
 * two devices of one model can share a label.
 */
function systemDefaultOf(devices: MediaDeviceInfo[]): MediaDeviceInfo | undefined {
  const alias = devices.find((d) => d.deviceId === 'default');
  if (!alias) return undefined;
  const real = devices.filter((d) => !isAlias(d));
  return (
    real.find((d) => alias.groupId !== '' && d.groupId === alias.groupId) ??
    real.find((d) => d.label !== '' && alias.label.endsWith(d.label))
  );
}

function filterAudioDevices(devices: MediaDeviceInfo[], deviceType: string): AudioDevice[] {
  const systemDefault = systemDefaultOf(devices);
  return devices
    .filter((d) => !isAlias(d))
    .map((d, index) => ({
      name: d.label || `${deviceType} Device ${index + 1}`,
      index,
      isSystemDefault: d === systemDefault,
    }));
}

export function useAudioInputDevices(): MediaDevicesResult<AudioDevice> {
  return useMediaDevices('audioinput', (devices) => filterAudioDevices(devices, 'Input'));
}

/**
 * The microphone to store when none has been chosen: the system default, which is what the call
 * app is listening to. It used to be the first device in the list, which on many machines is a
 * silent input (an empty jack, a streaming app's virtual mic) while the candidate talks into a
 * headset. Virtual devices are never picked by default, only by the user.
 */
export function defaultMicrophoneName(devices: AudioDevice[]): string | undefined {
  const usable = devices.filter((d) => !d.name.toLowerCase().includes('virtual'));
  return (usable.find((d) => d.isSystemDefault) ?? usable[0])?.name;
}
