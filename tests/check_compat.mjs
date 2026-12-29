// Old iPads (iOS 12-13 Safari): every script the site ships must already be in syntax those browsers run.
// Each script is printed twice by esbuild, once allowing everything and once forbidding newer syntax; any difference
// means build.mjs left something an old iPad cannot parse. Run after node build.mjs: node tests/check_compat.mjs
import * as esbuild from 'esbuild';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const NEW = ['optional-chain', 'nullish-coalescing', 'class-field', 'class-static-field', 'logical-assignment', 'class-private-field', 'class-private-method', 'top-level-await', 'bigint']; // all newer than Safari 12
const okSet = Object.fromEntries(NEW.map((k) => [k, true])), oldSet = Object.fromEntries(NEW.map((k) => [k, false]));
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0, n = 0;
for (const p of walk('dist')) {
  const t = readFileSync(p, 'utf8');
  const codes = p.endsWith('.js') && !p.endsWith('sw.js') ? [t] : p.endsWith('.html') ? [...t.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]) : [];
  for (const c of codes) {
    n++;
    const a = esbuild.transformSync(c, { loader: 'js', supported: okSet }).code, b = esbuild.transformSync(c, { loader: 'js', supported: oldSet }).code;
    if (a !== b) { bad++; const i = [...a].findIndex((ch, k) => ch !== b[k]); console.log('needs lowering:', p, JSON.stringify(a.slice(Math.max(0, i - 40), i + 40))); }
  }
  if (/\(\?<[=!]/.test(codes.join('\n'))) { bad++; console.log('regex lookbehind (Safari 16.4+):', p); }
}
console.log(`check_compat: ${n} scripts`, bad ? `${bad} problems` : 'all run on iOS 12+ Safari');
process.exit(bad ? 1 : 0);
