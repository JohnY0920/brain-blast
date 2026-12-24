/* Canvas engine for the portal games (no game rules here; the games live in the "portal games" block of app.html).
   cvMount(host, W, H) puts a canvas into host with a fixed logical size W x H, drawn at the device pixel ratio and scaled to
   the host's width by CSS. The view runs a requestAnimationFrame loop while alive() says so, and offers particles, floating
   text, screen shake, pointer input in logical coordinates, and drawing helpers (rounded boxes, fitted text, SVG symbols from
   the page such as buddies and monsters as images). */
'use strict';
const CV_FONT = "Fredoka,'Noto Sans SC','PingFang SC',system-ui,sans-serif";
function cvMount(host, W, H) {
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.className = 'cvgame';
  cv.style.width = '100%'; cv.style.aspectRatio = W + ' / ' + H; cv.style.display = 'block'; cv.style.touchAction = 'none';
  host.appendChild(cv);
  const ctx = cv.getContext('2d');
  const V = { cv, ctx, W, H, dpr, t: 0, parts: [], pops: [], shk: 0, shkT: 0, shkD: 1, flash: 0, flashC: '#fff', on: {}, raf: 0, ptr: null };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height } };
  cv.addEventListener('pointerdown', e => { const p = pt(e); V.ptr = p; try { cv.setPointerCapture(e.pointerId) } catch (x) {} if (V.on.down) V.on.down(p, e) });
  cv.addEventListener('pointermove', e => { const p = pt(e); if (V.on.move) V.on.move(p, e, !!V.ptr) });
  const up = e => { const p = pt(e); const was = V.ptr; V.ptr = null; if (was && V.on.up) V.on.up(p, e) };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  V.run = (update, draw, alive) => {
    let last = performance.now();
    const frame = now => {
      if (!alive() || !cv.isConnected) { V.raf = 0; return }
      V.raf = requestAnimationFrame(frame);
      let dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.visibilityState === 'hidden') return;
      V.t += dt; update(dt);
      cvStep(V, dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (V.shkT > 0) { const m = V.shk * (V.shkT / V.shkD); ctx.translate((Math.random() * 2 - 1) * m, (Math.random() * 2 - 1) * m) }
      draw(ctx, dt);
      cvDrawParts(V);
      ctx.restore();
      if (V.flash > 0) { ctx.globalAlpha = Math.min(1, V.flash) * 0.6; ctx.fillStyle = V.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1 }
    };
    V.raf = requestAnimationFrame(frame);
  };
  V.stop = () => { if (V.raf) cancelAnimationFrame(V.raf); V.raf = 0 };
  return V;
}
/* particles: o = {n, color (or array), speed, spread (radians), angle, life, size, grav, drag, shape: 'c' circle | 's' square | 'star' | 'streak'} */
function cvBurst(V, x, y, o = {}) {
  const n = o.n || 16, cols = Array.isArray(o.color) ? o.color : [o.color || '#ffd43b'];
  for (let i = 0; i < n; i++) {
    const a = (o.angle != null ? o.angle : 0) + (o.spread != null ? (Math.random() - 0.5) * o.spread : Math.random() * Math.PI * 2);
    const sp = (o.speed || 160) * (0.4 + Math.random() * 0.8), life = (o.life || 0.7) * (0.6 + Math.random() * 0.6);
    V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, size: (o.size || 4) * (0.6 + Math.random() * 0.8),
      color: cols[i % cols.length], grav: o.grav != null ? o.grav : 300, drag: o.drag != null ? o.drag : 1.5, shape: o.shape || 'c', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10 });
  }
  if (V.parts.length > 600) V.parts.splice(0, V.parts.length - 600);
}
function cvPop(V, text, x, y, o = {}) { V.pops.push({ text, x, y, t: 0, life: o.life || 0.9, color: o.color || '#fff', size: o.size || 26, vy: o.vy || -60 }) }
function cvShake(V, mag, dur) { V.shk = Math.max(V.shk * (V.shkT / V.shkD || 0), mag); V.shkT = V.shkD = dur || 0.3 }
function cvFlash(V, color, a) { V.flashC = color || '#fff'; V.flash = a || 0.5 }
function cvStep(V, dt) {
  if (V.shkT > 0) V.shkT = Math.max(0, V.shkT - dt);
  if (V.flash > 0) V.flash = Math.max(0, V.flash - dt * 2.5);
  for (const p of V.parts) { p.life -= dt; p.vy += p.grav * dt; const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt }
  V.parts = V.parts.filter(p => p.life > 0);
  for (const q of V.pops) { q.t += dt; q.y += q.vy * dt }
  V.pops = V.pops.filter(q => q.t < q.life);
}
function cvDrawParts(V) {
  const c = V.ctx;
  for (const p of V.parts) {
    const a = Math.max(0, p.life / p.max); c.globalAlpha = Math.min(1, a * 1.4); c.fillStyle = p.color;
    if (p.shape === 's') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); c.restore() }
    else if (p.shape === 'star') { cvStar(c, p.x, p.y, p.size * 1.6, p.size * 0.7, 5, p.rot); c.fill() }
    else if (p.shape === 'streak') { c.strokeStyle = p.color; c.lineWidth = p.size; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); c.stroke() }
    else { c.beginPath(); c.arc(p.x, p.y, p.size * (0.5 + 0.5 * a), 0, 7); c.fill() }
  }
  c.globalAlpha = 1;
  for (const q of V.pops) {
    const k = q.t / q.life, s = q.size * (k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, (k - 0.15)));
    c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; c.font = `700 ${s}px ${CV_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 5; c.strokeStyle = 'rgba(23,38,58,.85)'; c.strokeText(q.text, q.x, q.y); c.fillStyle = q.color; c.fillText(q.text, q.x, q.y);
  }
  c.globalAlpha = 1;
}
function cvRR(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
function cvStar(c, x, y, R, r, n, rot) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (rot || 0) - Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) } c.closePath() }
/* text fitted into a box (wraps words, or characters for Chinese/Japanese), centred at cx, cy */
function cvText(c, text, cx, cy, maxW, maxH, o = {}) {
  text = String(text == null ? '' : text); let size = o.size || 22; const min = o.min || 10, weight = o.weight || 700;
  const lines = s => { c.font = `${weight} ${s}px ${CV_FONT}`; const cjk = /[\u3000-\u9fff\uac00-\ud7af]/.test(text), parts = cjk ? [...text] : text.split(/(\s+)/), out = []; let cur = '';
    for (const p of parts) { const t = cur + p; if (c.measureText(t.trim()).width > maxW && cur.trim()) { out.push(cur.trim()); cur = p.trimStart() } else cur = t } if (cur.trim()) out.push(cur.trim()); return out };
  let L = lines(size);
  while (size > min && (L.length * size * 1.15 > maxH || L.some(l => c.measureText(l).width > maxW))) { size -= 1; L = lines(size) }
  c.textAlign = 'center'; c.textBaseline = 'middle'; const lh = size * 1.15, y0 = cy - (L.length - 1) * lh / 2;
  L.forEach((l, i) => { if (o.stroke) { c.lineWidth = o.strokeW || 4; c.strokeStyle = o.stroke; c.strokeText(l, cx, y0 + i * lh) } c.fillStyle = o.color || '#17263a'; c.fillText(l, cx, y0 + i * lh) });
  return size;
}
/* an SVG <symbol> of the page (buddy, monster) as an image for drawImage; null until it has loaded */
const CV_SPR = {};
function cvSprite(id) {
  if (CV_SPR[id]) return CV_SPR[id].ok ? CV_SPR[id].img : null;
  const sym = document.getElementById(id), rec = CV_SPR[id] = { ok: false, img: new Image() };
  if (!sym) return null;
  const vb = sym.getAttribute('viewBox') || '0 0 120 120';
  let defs = ''; document.querySelectorAll('svg defs linearGradient, svg defs radialGradient').forEach(g => { if (!sym.contains(g)) defs += g.outerHTML });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb}" width="240" height="240"><defs>${defs}</defs>${sym.innerHTML}</svg>`;
  rec.img.onload = () => { rec.ok = true }; rec.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return null;
}
const cvLerp = (a, b, t) => a + (b - a) * t, cvClamp = (v, a, b) => Math.max(a, Math.min(b, v)), cvEase = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
