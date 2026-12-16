/** What the microphone lists are made of, kept free of React so it can be tested on its own. */
import { type AudioDevice } from '@/types/audio-device';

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
 * Chromium lists the OS default as an extra entry with the id `default`, labelled "Default - "
 * (localised) followed by the real device's label. The label decides: on Windows `groupId` is the
 * audio controller, so every input on one codec ("Microphone", "Line In", "Stereo Mix") shares it.
 * The group only breaks a tie between devices of one model with the same label, or stands in for
 * a label that does not match, when it names a single device.
 */
function systemDefaultOf(devices: MediaDeviceInfo[]): MediaDeviceInfo | undefined {
  const alias = devices.find((d) => d.deviceId === 'default');
  if (!alias) return undefined;
  const real = devices.filter((d) => !isAlias(d));
  const sameGroup = (d: MediaDeviceInfo) => alias.groupId !== '' && d.groupId === alias.groupId;

  const byLabel = real.filter(
    (d) => d.label !== '' && (alias.label === d.label || alias.label.endsWith(` - ${d.label}`))
  );
  if (byLabel.length > 0) return byLabel.find(sameGroup) ?? byLabel[0];

  const byGroup = real.filter(sameGroup);
  return byGroup.length === 1 ? byGroup[0] : undefined;
}

export function filterAudioDevices(devices: MediaDeviceInfo[], deviceType: string): AudioDevice[] {
  const systemDefault = systemDefaultOf(devices);
  return devices
    .filter((d) => !isAlias(d))
    .map((d, index) => ({
      name: d.label || `${deviceType} Device ${index + 1}`,
      index,
      isSystemDefault: d === systemDefault,
      labelled: d.label !== '',
    }));
}

/**
 * What to store in place of a stored name that is an alias entry's label, or null when it is not
 * one. Builds before aliases were dropped by id listed Chromium's localised "Standard - Mikrofon"
 * as a device of its own, so it could be picked and stored; it is no longer in the list, which
 * read as a missing microphone. It becomes the real device it stood for, or the system default
 * (empty) when that cannot be told.
 */
export function aliasReplacement(stored: string, devices: MediaDeviceInfo[]): string | null {
  if (!stored) return null;
  const alias = devices.find(
    (d) => (d.deviceId === 'default' || d.deviceId === 'communications') && d.label === stored
  );
  if (!alias) return null;
  if (devices.some((d) => !isAlias(d) && d.label === stored)) return null;
  const real = devices.find(
    (d) => !isAlias(d) && d.label !== '' && alias.label.endsWith(` - ${d.label}`)
  );
  return (
    real?.label ?? (alias.deviceId === 'default' ? (systemDefaultOf(devices)?.label ?? '') : '')
  );
}

/**
 * The microphone to store when none has been chosen: the system default, which is what the call
 * app is listening to. It used to be the first device in the list, which on many machines is a
 * silent input (an empty jack, a streaming app's virtual mic) while the candidate talks into a
 * headset. A virtual device is picked only when there is nothing else.
 */
/** What a microphone check is keyed on, and whether that name was a real label. */
export interface MicCheckKey {
  key: string;
  labelled: boolean;
}

/**
 * The key for a check whose microphone name has just changed to `device` (`name`). The name,
 * except when a made-up one ("Input Device 1", before the microphone permission) gives way to the
 * system default's real label: the check opened the default under the made-up name, so that is
 * the device already listening, and restarting would cut the candidate off mid-sentence. Any
 * other change is another microphone, the default moving to a headset just plugged in included.
 */
export function nextMicCheckKey(
  previous: MicCheckKey,
  name: string,
  device: AudioDevice | undefined
): MicCheckKey {
  const keep = previous.key !== '' && !previous.labelled && device?.isSystemDefault === true;
  return { key: keep ? previous.key : name, labelled: device?.labelled ?? false };
}

export function defaultMicrophoneName(devices: AudioDevice[]): string | undefined {
  const usable = devices.filter((d) => !d.name.toLowerCase().includes('virtual'));
  const pick = (list: AudioDevice[]) => list.find((d) => d.isSystemDefault) ?? list[0];
  // A machine whose only inputs are virtual (a VM, a streaming setup) still gets one: with none
  // stored the microphone check would have nothing to open and nothing to say about it.
  return (pick(usable) ?? pick(devices))?.name;
}
