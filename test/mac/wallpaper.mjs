/** Writes a calm dark desktop picture in the app's colours: `node wallpaper.mjs <file.bmp>`. */
import fs from 'node:fs';

const [width, height] = [2560, 1600];
const glows = [
  { x: 0.16, y: 0.1, size: 0.62, colour: [236, 140, 52], strength: 0.5 },
  { x: 0.88, y: 0.92, size: 0.75, colour: [98, 72, 196], strength: 0.62 },
  { x: 0.8, y: 0.05, size: 0.5, colour: [40, 92, 150], strength: 0.4 },
];
const file = Buffer.alloc(54 + width * height * 3);
file.write('BM', 0);
file.writeUInt32LE(file.length, 2);
file.writeUInt32LE(54, 10);
file.writeUInt32LE(40, 14);
file.writeInt32LE(width, 18);
file.writeInt32LE(-height, 22);
file.writeUInt16LE(1, 26);
file.writeUInt16LE(24, 28);
let at = 54;
for (let y = 0; y < height; y++)
  for (let x = 0; x < width; x++) {
    const colour = [24, 22, 34];
    for (const glow of glows) {
      const far = Math.hypot((x / width - glow.x) * 1.6, y / height - glow.y) / glow.size;
      const light = glow.strength * Math.exp(-2.2 * far * far);
      for (let i = 0; i < 3; i++) colour[i] += (glow.colour[i] - colour[i]) * light;
    }
    // A little noise, or the soft slopes show steps.
    const noise = Math.random() - 0.5;
    for (let i = 2; i >= 0; i--)
      file[at++] = Math.max(0, Math.min(255, Math.round(colour[i] + noise)));
  }
fs.writeFileSync(process.argv[2], file);
