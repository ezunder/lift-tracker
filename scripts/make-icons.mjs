// Builds the app icons in public/icons. Run with: node scripts/make-icons.mjs
//   scripts/icon.svg      Android and the browser tab. Kept inside the middle 80% circle, because
//                         Android launchers may crop icons to a circle or another shape ("maskable").
//   scripts/icon-ios.svg  iPhone. A full square with a larger dumbbell: iOS only rounds the corners.
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
const icons = [
  ['icon.svg', 'icon-192.png', 192],
  ['icon.svg', 'icon-512.png', 512],
  ['icon-ios.svg', 'apple-touch-icon.png', 180],
];
for (const [source, name, size] of icons) {
  const png = new Resvg(read(source), { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(new URL(`../public/icons/${name}`, import.meta.url), png);
}
writeFileSync(new URL('../public/favicon.svg', import.meta.url), read('icon.svg'));
console.log('Icons written.');
