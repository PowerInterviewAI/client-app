/**
 * A microphone with "virtual" in its name (VB-Cable, some mixers) is never picked by default, but
 * one the user chose is a real choice: the control bar's missing-device badge checks the chosen
 * name against every device and the live session opens it. The configuration page and the
 * first-run wizard used to check it against the filtered list instead, so they reported a
 * connected device as "not connected any more" over an empty picker. Source-level, like the other
 * renderer checks here.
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
      `${name}: the chosen device stays listed even when virtual`,
      /includes\('virtual'\)\s*\|\|\s*d\.name === deviceName/.test(src)
    );
    check(
      `${name}: the default is the first non-virtual device`,
      /\.find\(\s*\(d\) => !d\.name\.toLowerCase\(\)\.includes\('virtual'\)\s*\)\?\.name/.test(src)
    );
  }

  const notFound = field.slice(
    field.indexOf('const deviceNotFound'),
    field.indexOf(';', field.indexOf('const deviceNotFound'))
  );
  check(
    'microphone field: "not connected" is decided against every device',
    notFound.includes('!devices.some(')
  );
  check('microphone field: not against the filtered list', !notFound.includes('usableDevices'));

  return failures;
}
