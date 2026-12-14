/** Whether the Dock is on the screen: `node dock-shown.mjs`, exit 0 when it is. Waits for it. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const file = path.join(os.tmpdir(), 'dock.bmp');
/** Bright dots in the lower middle of the screen, where the Dock's icons are. */
function bright() {
  execFileSync('screencapture', ['-x', '-t', 'bmp', file]);
  const bmp = fs.readFileSync(file);
  const width = bmp.readInt32LE(18);
  const height = bmp.readInt32LE(22);
  const bytes = bmp.readUInt16LE(28) / 8;
  const row = Math.ceil((width * bytes) / 4) * 4;
  let count = 0;
  for (let up = 10; up < 75; up++)
    for (let x = Math.round(width * 0.44); x < width * 0.56; x++) {
      const line = height > 0 ? up : -height - 1 - up;
      const at = bmp.readUInt32LE(10) + line * row + x * bytes;
      if (Math.max(bmp[at], bmp[at + 1], bmp[at + 2]) > 170) count++;
    }
  return count;
}

let count = 0;
for (let i = 0; i < 12 && count < 300; i++) {
  await new Promise((resolve) => setTimeout(resolve, 3_000));
  count = bright();
}
console.log('  dock', count);
process.exit(count < 300 ? 1 : 0);
