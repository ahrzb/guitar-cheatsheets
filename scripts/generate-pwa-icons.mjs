/**
 * Rasterize app logo SVGs → PNGs for PWA manifest and apple-touch-icon.
 * - Light / default: logo-app-light.svg → pwa-{192,512}.png
 * - Dark (system dark homescreen): logo-app-dark.svg → pwa-{192,512}-dark.png
 * Manifest also lists pwa-icon.svg (prefers-color-scheme via embedded CSS).
 * Run: node scripts/generate-pwa-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const jobs = [
  { svg: 'logo-app-light.svg', suffix: '' },
  { svg: 'logo-app-dark.svg', suffix: '-dark' },
];

for (const { svg, suffix } of jobs) {
  const svgPath = path.join(root, 'public', svg);
  const buf = fs.readFileSync(svgPath);
  for (const size of [192, 512]) {
    const out = path.join(root, 'public', `pwa-${size}${suffix}.png`);
    await sharp(buf, { density: 300 }).resize(size, size, { fit: 'fill' }).png().toFile(out);
    console.log('wrote', path.relative(root, out));
  }
}
