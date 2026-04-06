/**
 * After `vite build`, emits ONE self-contained HTML file: all CSS + JS inlined.
 * No external script/link dependencies — safe to open via file:// (use HashRouter URLs).
 *
 * Uses string concat (not template literals) so `${...}` inside the bundle is not executed.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const indexPath = path.join(dist, 'index.html');

function readAsset(href) {
  const normalized = href.replace(/^\.\//, '').replace(/^\//, '');
  const abs = path.join(dist, normalized);
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing build asset: ${href} (resolved ${abs})`);
  }
  return fs.readFileSync(abs, 'utf8');
}

let html = fs.readFileSync(indexPath, 'utf8');

html = html.replace(/<link rel="icon"[^>]*>\s*/gi, '');
html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>\s*/gi, '');

for (;;) {
  const m = html.match(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/i);
  if (!m) break;
  const css = readAsset(m[1]);
  const inject = '<style>\n' + css + '\n</style>';
  html = html.slice(0, m.index) + inject + html.slice(m.index + m[0].length);
}

for (;;) {
  const m = html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/i);
  if (!m) break;
  let js = readAsset(m[1]);
  js = js.replace(/<\/script>/gi, '<\\/script>');
  const inject = '<script type="module">\n' + js + '\n</script>';
  html = html.slice(0, m.index) + inject + html.slice(m.index + m[0].length);
}

if (/\b(?:src|href)="\.?\/?assets\//i.test(html)) {
  throw new Error('standalone HTML still references /assets — check build + inliner');
}

const primary = path.join(root, 'guitar-cheatsheets.html');
fs.writeFileSync(primary, html, 'utf8');
fs.writeFileSync(path.join(dist, 'guitar-cheatsheets.html'), html, 'utf8');
console.log(`Self-contained (no external deps): ${primary}`);
console.log(`Copy in dist/: ${path.join(dist, 'guitar-cheatsheets.html')}`);
