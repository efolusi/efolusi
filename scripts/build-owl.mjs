// Writes the two smaller owls the pages draw, from the brand file public/efolusi/logo-owl.png (668 px, kept as the
// download of the brand page): logo-owl-64.png for the 32 px owl of the header, the footer and the products tree,
// and logo-owl-480.webp for the 240 px owls (the close of every page, the brand hero). Run it after the brand file
// changes: node scripts/build-owl.mjs. Uses sharp, which next brings (as scripts/gen-product-icons.mjs does).
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
let sharp;
try {
  sharp = createRequire(`${root}package.json`)('sharp');
} catch {
  const dir = readdirSync(`${root}node_modules/.pnpm`).find((n) => n.startsWith('sharp@'));
  sharp = createRequire(`${root}node_modules/.pnpm/${dir}/node_modules/sharp/package.json`)('sharp');
}
const src = `${root}public/efolusi/logo-owl.png`;
await sharp(src).resize(64, 64).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(`${root}public/efolusi/logo-owl-64.png`);
await sharp(src).resize(480, 480).webp({ quality: 88, alphaQuality: 100 }).toFile(`${root}public/efolusi/logo-owl-480.webp`);
console.log('logo-owl-64.png, logo-owl-480.webp');
