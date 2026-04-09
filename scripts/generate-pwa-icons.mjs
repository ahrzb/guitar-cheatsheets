/**
 * Rasterize public/favicon.svg → pwa-192.png and pwa-512.png (PWA manifest).
 * Run: node scripts/generate-pwa-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const svgPath = path.join(root, 'public', 'favicon.svg');

const svg = fs.readFileSync(svgPath);

for (const size of [192, 512]) {
  const out = path.join(root, 'public', `pwa-${size}.png`);
  await sharp(svg, { density: 300 }).resize(size, size, { fit: 'fill' }).png().toFile(out);
  console.log('wrote', path.relative(root, out));
}
