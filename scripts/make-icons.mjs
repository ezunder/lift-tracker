// Builds the app icons in public/icons from scripts/icon.svg. Run with: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const svg = readFileSync(new URL('./icon.svg', import.meta.url), 'utf8');
// The full-bleed square works for "maskable" icons (Android crops it to a circle or squircle)
// and for Apple's touch icon (iOS rounds the corners itself).
const sizes = { 'icon-192.png': 192, 'icon-512.png': 512, 'apple-touch-icon.png': 180 };
for (const [name, size] of Object.entries(sizes)) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(new URL(`../public/icons/${name}`, import.meta.url), png);
}
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg);
console.log('Icons written.');
