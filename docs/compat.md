# Old browsers (iPads on iOS 12–13)

Some families use old iPads that cannot update past iOS 12 or 13. Their Safari stops at the first script that uses newer
syntax (`?.`, `??`, class fields, `||=`), and the page stays blank. So:

- `build.mjs` lowers every shipped script (dist `*.js`, inline `<script>` and `<style>` in every page) with esbuild,
  target `safari12, chrome61, firefox60`. esbuild is a dev dependency; the build fails on CI or Vercel without it.
- `src/compat.js` loads first and adds missing built-ins: `String.prototype.matchAll`, `Object.fromEntries`,
  `globalThis`, `Array.prototype.flat/flatMap`, `Promise.allSettled`, `ResizeObserver` (falls back to window resize),
  and pointer events made from touch events (map drag, battle tips, portal games).
- If a script still fails, compat.js shows a yellow box with the error and the browser instead of a blank page.
- `node tests/check_compat.mjs` (in `tests/ci.sh`, after the build) re-prints every built script with and without newer
  syntax allowed and fails on any difference; it also rejects regex lookbehind (Safari 16.4+, esbuild cannot lower it).

Not covered: CSS that old Safari ignores (flex `gap`, `clamp()`, `dvh`) only changes spacing. Web Share, clipboard and
Realtime online battles need iOS 13+ or newer and are skipped where missing.
