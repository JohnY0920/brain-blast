// Build: inline the SVG symbols and owl art into the page, then copy scripts and public files to dist/.
// No dependencies; runs on Node 18+.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';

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
html = html.replace(/<script src="(battle|dungeon|core|geo_data|banks|geo_zh|content_zh|music|piano|anime_more|games|science_more|arcade|canvas|online|sync|qr)\.js"><\/script>/g, (_, n) => `<script src="/${n}.js?v=${version}"></script>`);
writeFileSync(new URL('index.html', out), html);

for (const f of ['battle.js', 'dungeon.js', 'core.js', 'geo_data.js', 'banks.js', 'geo_zh.js', 'content_zh.js', 'music.js', 'piano.js', 'anime_more.js', 'games.js', 'science_more.js', 'arcade.js', 'canvas.js', 'online.js', 'sync.js', 'qr.js']) writeFileSync(new URL(f, out), src(f));
cpSync(new URL('./public/', import.meta.url), out, { recursive: true });
writeFileSync(new URL('sw.js', out), readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8').replace('__VERSION__', version));
console.log(`Built dist/ (version ${version})`);
