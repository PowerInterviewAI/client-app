/**
 * A microphone with "virtual" in its name (VB-Cable, some mixers) is picked by default only when
 * there is nothing else, but it is listed. Hidden unless already chosen, it could never be chosen.
 *
 * One the user chose is a real choice: the control bar's missing-device badge checks the chosen
 * name against every device and the live session opens it. The configuration page and the
 * first-run wizard used to check it against the filtered list instead, so they reported a
 * connected device as "not connected any more" over an empty picker. Source-level, like the other
 * renderer checks here.
 *
 * The live session also has to leave system-wide echo cancellation off for one: the candidate's
 * voice is played into it, so it counts as system audio, and not one word of it was left.
 */
import { codeOnly, createChecker, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('virtual-microphone');

  const field = codeOnly(
    readSource(
      new URL('../src/renderer/components/custom/settings/microphone-field.tsx', import.meta.url)
    )
  );
  const group = codeOnly(
    readSource(
      new URL('../src/renderer/components/custom/control-panel/audio-group.tsx', import.meta.url)
    )
  );

  for (const [name, src] of [
    ['microphone field', field],
    ['control bar', group],
  ]) {
    check(
      `${name}: every device is listed, virtual ones too`,
      /\{(?:devices|audioInputDevices)\.map\(/.test(src) && !/evices\.filter\(/.test(src)
    );
    check(
      `${name}: the default comes from defaultMicrophoneName`,
      /defaultMicrophoneName\(/.test(src)
    );
  }

  // The default is the system's, and a virtual device only as the last resort (#185).
  const devices = codeOnly(
    readSource(new URL('../src/renderer/lib/audio-devices.ts', import.meta.url))
  );
  check(
    'the default is a virtual device only when there is nothing else',
    /devices\.filter\(\(d\) => !d\.name\.toLowerCase\(\)\.includes\('virtual'\)\)/.test(devices)
  );

  const notFound = field.slice(
    field.indexOf('const deviceNotFound'),
    field.indexOf(';', field.indexOf('const deviceNotFound'))
  );
  check(
    'microphone field: "not connected" is decided against every device',
    notFound.includes('!devices.some(')
  );

  const live = codeOnly(
    readSource(new URL('../src/renderer/services/live-transcription.service.ts', import.meta.url))
  );
  const pattern = live.match(/VIRTUAL_MICROPHONE =\s*\/(.+)\/i;/)?.[1];
  const isVirtual = (name) => pattern !== undefined && new RegExp(pattern, 'i').test(name);
  check(
    'live session: cables and mixers are known as virtual',
    isVirtual('CABLE Output (VB-Audio Virtual Cable)') &&
      isVirtual('Voicemeeter Out B1 (VB-Audio Voicemeeter VAIO)') &&
      ['BlackHole 2ch', 'VB-Cable', 'Soundflower (2ch)', 'Loopback Audio'].every(isVirtual)
  );
  check(
    'live session: a real microphone is not',
    !isVirtual('Microphone Array (Realtek(R) Audio)') &&
      !isVirtual('Headset (WH-1000XM4)') &&
      !isVirtual('MacBook Pro Microphone')
  );
  check(
    'live session: system-wide echo cancellation is left off for a virtual one',
    /if \(!canceller\.failed && !\(await isVirtualMicrophone\(deviceId\)\)\) \{\s*try \{[\s\S]*?echoCancellation: 'all'/.test(
      live
    )
  );
  check(
    'live session: macOS is not left out of echo cancellation',
    !/\bisMac\b/.test(
      live.slice(
        live.indexOf('async function openLiveMicrophone'),
        live.indexOf("echoCancellation: 'all'")
      )
    )
  );
  check(
    'live session: a canceller that ends the microphone is not asked for again',
    /onRefused\(track, \(\) => \{[\s\S]*?canceller\.failed = true/.test(live) &&
      live.includes('openLiveMicrophone(deviceId, this.canceller)')
  );

  return failures;
}
