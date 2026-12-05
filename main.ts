// One Egg, One Legendary Breakfast — entry program.
// Writes the chosen breakfast photograph to /output/entry.png. The gate
// accepts a whole PNG or JPEG of at most 1 MiB and 1024x1024 pixels; the
// picture ships as entry.jpg (1024x1024 JPEG) and this program validates
// it against the gate (SOI/EOI markers, byte cap, frame dimensions)
// before writing, so a bad file fails loudly here instead of at the gate.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The photograph is the entry; this program is its gate-checked delivery.
const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.jpg');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const bytes = readFileSync(source);

if (bytes.length > 1_048_576) throw new Error('entry.jpg over the 1 MiB gate');
if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('entry.jpg missing JPEG SOI');
if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) throw new Error('entry.jpg missing JPEG EOI');
// Walk JPEG segments to the start-of-frame for dimensions.
let w = 0, h = 0;
for (let i = 2; i + 9 < bytes.length;) {
  if (bytes[i] !== 0xff) break;
  const marker = bytes[i + 1];
  const len = bytes.readUInt16BE(i + 2);
  if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
    h = bytes.readUInt16BE(i + 5);
    w = bytes.readUInt16BE(i + 7);
    break;
  }
  i += 2 + len;
}
if (w !== 1024 || h !== 1024) throw new Error(`entry.jpg is ${w}x${h}, gate wants 1024x1024`);

mkdirSync(outDir, { recursive: true });
copyFileSync(source, join(outDir, 'entry.png'));
console.log(`entry.png written: ${bytes.length} bytes, ${w}x${h}`);
