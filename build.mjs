// Build: inline the SVG symbols and owl art into the page, then copy scripts and public files to dist/.
// Then lower newer JS/CSS syntax for old Safari (iOS 12-13 iPads) with esbuild (docs/compat.md). Runs on Node 18+.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const src = (f) => readFileSync(new URL(`./src/${f}`, import.meta.url), 'utf8');
const out = new URL('./dist/', import.meta.url);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

let html = src('app.html');
for (const [marker, file] of [['<!--SYMBOLS-->', 'symbols.part'], ['/*OWL*/', 'owl.part']]) {
  if (!html.includes(marker)) throw new Error(`Missing marker ${marker} in src/app.html`);
  html = html.replace(marker, () => src(file));
}
// Cache-busting version for the service worker and scripts.
const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) || Date.now().toString(36);
html = html.replace(/<script src="(compat|battle|dungeon|core|geo_data|banks|geo_zh|content_zh|music|piano|anime_more|games|science_more|arcade|canvas|online|sync|qr)\.js"><\/script>/g, (_, n) => `<script src="/${n}.js?v=${version}"></script>`);
writeFileSync(new URL('index.html', out), html);

for (const f of ['compat.js', 'battle.js', 'dungeon.js', 'core.js', 'geo_data.js', 'banks.js', 'geo_zh.js', 'content_zh.js', 'music.js', 'piano.js', 'anime_more.js', 'games.js', 'science_more.js', 'arcade.js', 'canvas.js', 'online.js', 'sync.js', 'qr.js']) writeFileSync(new URL(f, out), src(f));
cpSync(new URL('./public/', import.meta.url), out, { recursive: true });
writeFileSync(new URL('sw.js', out), readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8').replace('__VERSION__', version));

// Lower syntax for old browsers. Required on CI and Vercel (a deploy must never ship unlowered code); optional locally.
export const TARGET = ['safari12', 'chrome61', 'firefox60'];
let esbuild = null;
try { esbuild = await import('esbuild'); } catch (e) {
  if (process.env.CI || process.env.VERCEL) throw new Error('esbuild is missing: run npm install (needed to support old iPads)');
  console.warn('esbuild not installed: skipping the old-browser pass (npm install to enable it)');
}
if (esbuild) {
  const low = (code, loader) => esbuild.transformSync(code, { loader, target: TARGET, charset: 'utf8', legalComments: 'none' }).code;
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  let nJs = 0, nHtml = 0;
  for (const p of walk(fileURLToPath(out))) {
    if (p.endsWith('.js') && !p.endsWith('sw.js')) { writeFileSync(p, low(readFileSync(p, 'utf8'), 'js')); nJs++; }
    else if (p.endsWith('.html')) {
      const h = readFileSync(p, 'utf8')
        .replace(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")([^>]*)>([\s\S]*?)<\/script>/g, (_, a, c) => `<script${a}>${low(c, 'js').replace(/<\/script/gi, '<\\/script')}</script>`)
        .replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (_, a, c) => `<style${a}>${low(c, 'css')}</style>`);
      writeFileSync(p, h); nHtml++;
    }
  }
  console.log(`Lowered ${nJs} scripts and ${nHtml} pages for old browsers`);
}
console.log(`Built dist/ (version ${version})`);
