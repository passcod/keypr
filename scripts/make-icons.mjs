// Renders icons/keys.svg to the PNG sizes the manifest and the iOS home screen name. Run with `npm run icons`.
// spec: INST#icons
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {Resvg} from '@resvg/resvg-js';

const SOURCE = 'icons/keys.svg';
const OUT = 'public/icons';
const SIZES = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
];

const svg = readFileSync(SOURCE);
mkdirSync(OUT, {recursive: true});
for (const [name, size] of SIZES) {
  const png = new Resvg(svg, {fitTo: {mode: 'width', value: size}}).render().asPng();
  writeFileSync(`${OUT}/${name}`, png);
  console.log(`wrote ${OUT}/${name} (${size} px)`);
}
