// Builds a Lift Tracker picture pack from image files on a computer.
// Open the resulting file in the app: Settings > Victory pictures > Open a pack.
//
//   node scripts/make-picture-pack.mjs --out pack.json \
//     --victory path/to/victory-folder \
//     --photo "Bench Press=path/to/bench.png" --photo "Squat=path/to/squat.jpg"
//
// Keep the pack and the pictures out of this repository if they're not yours to share.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

const args = process.argv.slice(2);
const victoryDirs = [];
const photos = [];
let out = null;
for (let i = 0; i < args.length; i++) {
  const [flag, value] = [args[i], args[i + 1]];
  if (flag === '--victory') victoryDirs.push(value);
  else if (flag === '--photo') {
    const eq = value.indexOf('=');
    if (eq < 1) throw new Error(`--photo needs "Exercise name=path", got: ${value}`);
    photos.push({ exercise: value.slice(0, eq).trim(), path: value.slice(eq + 1).trim() });
  } else if (flag === '--out') out = value;
  else throw new Error(`Unknown option: ${flag}`);
  i++;
}
if (!out) throw new Error('Give --out <file.json>');

function picture(path) {
  const type = TYPES[extname(path).toLowerCase()];
  if (!type) throw new Error(`Not a supported image: ${path}`);
  return { type, data: readFileSync(path).toString('base64') };
}

const victory = [];
for (const dir of victoryDirs) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isFile() && TYPES[extname(name).toLowerCase()]) victory.push(picture(path));
  }
}
const exercisePhotos = photos.map((p) => ({ exercise: p.exercise, ...picture(p.path) }));

writeFileSync(out, JSON.stringify({ app: 'lift-tracker', kind: 'pictures', version: 1, victory, exercisePhotos }));
const mb = (statSync(out).size / 1048576).toFixed(1);
console.log(`Wrote ${out}: ${victory.length} victory pictures, ${exercisePhotos.length} exercise photos, ${mb} MB.`);
