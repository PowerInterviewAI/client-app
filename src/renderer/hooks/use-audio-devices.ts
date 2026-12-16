import { filterAudioDevices } from '@/lib/audio-devices';
import { type AudioDevice } from '@/types/audio-device';

import { type MediaDevicesResult, useMediaDevices } from './use-media-devices';

export { defaultMicrophoneName } from '@/lib/audio-devices';

export function useAudioInputDevices(): MediaDevicesResult<AudioDevice> {
  return useMediaDevices('audioinput', (devices) => filterAudioDevices(devices, 'Input'));
}
