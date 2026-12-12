// usage (from a video folder): node $R/kit/tools/safezone.mjs [step] (YMAX=1140: also keep cards above a subtitle band) -> every camera-pinned card (hud() with meta) whose drawn box leaves the TikTok+Reels safe zone (x 120-840, y 252-1280 at 1080x1920; x to 960 above y 360),
// + faces: a card covering > FACE (default 0.2) of an actor's head on screen (head = top 38 % of the actor card's drawn box, projected through the camera)
// FACEDUMP=<file.json>: also write every on-screen face rect per sampled frame (subtitle face check)
// + overlap: two cards on screen at once whose boxes intersect (> 8 px), + overflow: a fillText whose glyphs reach outside every box (roundRect) drawn on its card
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
import { fontInitScript } from './kitfonts.mjs';
const step = +(process.argv[2] || 3), root = path.resolve('web');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.addInitScript({ content: fontInitScript() });
await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
const story = process.env.STORY || (fs.existsSync('web/storyWarp.js') ? 'storyWarp.js' : 'story.js');   // a re-voiced short runs through its warp
const res = await pg.evaluate(async ([step, ymax, story]) => {
  const S = await import('./' + story), T = await import('./toon.js'), cache = {}, out = [], over = [], spill = {};
  const tx = (g, x, y) => { const m = g.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
  const aabb = (g, x0, y0, x1, y1) => { const P = [tx(g, x0, y0), tx(g, x1, y0), tx(g, x0, y1), tx(g, x1, y1)]; return [Math.min(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[0])), Math.max(...P.map(q => q[1]))]; };
  const spot = (key, g) => { const rects = [], texts = [], rr = g.roundRect.bind(g), ft = g.fillText.bind(g);
    g.roundRect = (x, y, w, h, r) => { rects.push(aabb(g, Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h))); return rr(x, y, w, h, r); };
    g.fillText = (t, x, y, mw) => { const m = g.measureText(t); texts.push([t, aabb(g, x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent)]); return ft(t, x, y, mw); };
    return () => { for (const [t, b] of texts) { const inBox = rects.some(r => b[0] >= r[0] - 2 && b[2] <= r[2] + 2 && b[1] >= r[1] - 2 && b[3] <= r[3] + 2);
      if (rects.length && !inBox) { const r = rects.reduce((a, q) => (Math.min(b[2], q[2]) - Math.max(b[0], q[0])) > (Math.min(b[2], a[2]) - Math.max(b[0], a[0])) ? q : a);
        spill[key + '|' + t] = [Math.round(Math.max(r[0] - b[0], b[2] - r[2], 0)), Math.round(Math.max(r[1] - b[1], b[3] - r[3], 0))]; } } }; };
  const bbox = (key, draw) => { if (cache[key]) return cache[key]; const c = document.createElement('canvas'); c.width = 600; c.height = 1000; const g = c.getContext('2d');
    const done = spot(key, g);
    try { draw(new T.Pen(g)); } catch (e) { try { draw({ g }); } catch (e2) { return (cache[key] = null); } }
    done();
    const d = g.getImageData(0, 0, 600, 1000).data; let x0 = 600, y0 = 1000, x1 = -1, y1 = -1;
    for (let y = 0; y < 1000; y += 2) for (let x = 0; x < 600; x += 2) if (d[(y * 600 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (cache[key] = x1 < 0 ? null : [x0, y0, x1, y1]); };
  const heads = {}, faces = [], dump = [];
  const headBox = (key, draw) => { if (key in heads) return heads[key]; const c = document.createElement('canvas'); c.width = 600; c.height = 1000; const g = c.getContext('2d');
    try { draw(new T.Pen(g)); } catch (e) { return (heads[key] = null); }
    const d = g.getImageData(0, 0, 600, 1000).data, op = (x, y) => d[(y * 600 + x) * 4 + 3] > 40; let y0 = -1, y1 = -1;
    for (let y = 0; y < 1000 && y0 < 0; y += 2) for (let x = 0; x < 600; x += 3) if (op(x, y)) { y0 = y; break; }
    for (let y = 998; y > 0 && y1 < 0; y -= 2) for (let x = 0; x < 600; x += 3) if (op(x, y)) { y1 = y; break; }
    if (y0 < 0) return (heads[key] = null); const yh = y0 + 0.38 * (y1 - y0); let x0 = 600, x1 = -1;
    for (let y = y0; y < yh; y += 2) for (let x = 0; x < 600; x += 2) if (op(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    return (heads[key] = [x0, y0, x1, yh]); };
  const project = (C, Q) => { const fw = [0, 1, 2].map((i) => C.look[i] - C.pos[i]), l = Math.hypot(...fw), F = fw.map((v) => v / l);
    const R = [-F[2], 0, F[0]], rl = Math.hypot(...R), Rn = R.map((v) => v / rl), U = [Rn[1] * F[2] - Rn[2] * F[1], Rn[2] * F[0] - Rn[0] * F[2], Rn[0] * F[1] - Rn[1] * F[0]];
    const v = [0, 1, 2].map((i) => Q[i] - C.pos[i]), z = v[0] * F[0] + v[1] * F[1] + v[2] * F[2]; if (z < 0.1) return null;
    const th = Math.tan(C.fov * Math.PI / 360); return [540 + (v[0] * Rn[0] + v[1] * Rn[1] + v[2] * Rn[2]) / (z * th * 0.5625) * 540, 960 - (v[0] * U[0] + v[1] * U[1] + v[2] * U[2]) / (z * th) * 960]; };
  const faceRect = (C, a) => { const hb = headBox(a.key + JSON.stringify(a.o || '').length, a.draw); if (!hb) return null; const s = a.s || 1, k = 1.17 * s / 520;
    const ang = Math.atan2(C.pos[0] - a.x, C.pos[2] - a.z) + (a.yaw || 0), rx = [Math.cos(ang), 0, -Math.sin(ang)], fl = a.flip ? -1 : 1;
    const P = [[hb[0], hb[1]], [hb[2], hb[1]], [hb[0], hb[3]], [hb[2], hb[3]]].map(([u, v]) => project(C, [a.x + rx[0] * (u - 300) * k * fl, a.y + 1.069 * s + (500 - v) * k, a.z + rx[2] * (u - 300) * k * fl]));
    if (P.some((q) => !q)) return null; return [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))]; };
  const FACE = +(window.__FACE || 0.2);
  for (let f = 0; f < S.TOTAL; f += step) {
    const A = S.actorsAt(f, T), C0 = S.camAt(f);
    const onScreen = [];
    for (const a of A) { if (!a.meta) continue; const bb = bbox(a.key, a.draw); if (!bb) continue;
      const { dx, dy, w } = a.meta, k = w * 1080 / 520, cx = 540 + dx * 540, cy = 960 - dy * 960;
      const r = [cx + (bb[0] - 300) * k, cy + (bb[1] - 500) * k, cx + (bb[2] - 300) * k, cy + (bb[3] - 500) * k].map(Math.round);
      if (a.key === 'corners') continue; onScreen.push([a.key, r]); const xr = r[3] <= 360 ? 960 : 840, bad = r[0] < 120 || r[2] > xr || r[1] < 252 || r[3] > ymax;
      if (bad) out.push([f, S.shotAt(f).id, a.key.slice(0, 40), ...r]); }
    for (let i = 0; i < onScreen.length; i++) for (let j = i + 1; j < onScreen.length; j++) { const [ka, a] = onScreen[i], [kb, b] = onScreen[j];
      const ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      if (ox > 8 && oy > 8) over.push([f, S.shotAt(f).id, ka.slice(0, 24) + ' x ' + kb.slice(0, 24), ox, oy]); }
    for (const a of A) { if (a.meta || !a.draw || a.s == null || a.key === 'bigcase' || /^case/.test(a.key)) continue; const fr = faceRect(C0, a); if (!fr) continue;
      const fa = Math.max(1, (Math.min(fr[2], 1080) - Math.max(fr[0], 0)) * (Math.min(fr[3], 1920) - Math.max(fr[1], 0))); if (fa < 2000 || fr[2] < 0 || fr[0] > 1080 || fr[3] < 0 || fr[1] > 1920) continue; dump.push([f, a.key.slice(0, 12), ...fr.map(Math.round)]);
      for (const [kc, r] of onScreen) { if (/^(corners|lb|rb)/.test(kc)) continue; const ox = Math.min(r[2], fr[2], 1080) - Math.max(r[0], fr[0], 0), oy = Math.min(r[3], fr[3], 1920) - Math.max(r[1], fr[1], 0);
        if (ox > 0 && oy > 0 && ox * oy / fa > FACE) faces.push([f, S.shotAt(f).id, kc.slice(0, 26) + ' on ' + a.key.slice(0, 12), Math.round(100 * ox * oy / fa), fr.map(Math.round)]); } } }
  return [out, over, spill, faces, dump]; }, [step, +(process.env.YMAX || 1280), story]);
await b.close(); srv.close();
const [zone, over, spill, faces, dump] = res;
if (process.env.FACEDUMP) fs.writeFileSync(process.env.FACEDUMP, JSON.stringify(dump));   // FACEDUMP=file.json: every on-screen face rect [f, who, x0, y0, x1, y1] (for the subtitle face check)
const seen = new Map(); for (const [f, id, key, ...r] of zone) { const k = id + '|' + key; if (!seen.has(k)) seen.set(k, [f, r]); }
for (const [k, [f, r]] of seen) console.log(String(f).padStart(5), k.padEnd(52), r.join(' '));
console.log('violations:', seen.size);
const ov = new Map(); for (const [f, id, pair, ox, oy] of over) { const k = id + '|' + pair.replace(/\d+/g, '#'); const o = ov.get(k); if (!o) ov.set(k, [f, f, ox, oy]); else { o[1] = f; o[2] = Math.max(o[2], ox); o[3] = Math.max(o[3], oy); } }
for (const [k, [f0, f1, ox, oy]] of ov) console.log(`${f0}-${f1}`.padStart(11), k.padEnd(60), `overlap ${ox}x${oy}px`);
console.log('overlaps:', ov.size);
const sp = new Map(); for (const [k, v] of Object.entries(spill)) { const kk = k.replace(/\d+/g, '#'); if (!sp.has(kk)) sp.set(kk, v); }
for (const [k, [ox, oy]] of sp) console.log('  ', k.slice(0, 70).padEnd(72), `spills ${ox}px x, ${oy}px y (card px)`);
console.log('overflows:', sp.size);
const fc = new Map(); for (const [f, id, pair, pct, fr] of faces) { const k = id + '|' + pair.replace(/\d+/g, '#'); const o = fc.get(k); if (!o) fc.set(k, [f, f, pct, fr]); else { o[1] = f; if (pct > o[2]) { o[2] = pct; o[3] = fr; } } }
for (const [k, [f0, f1, pct, fr]] of fc) console.log(`${f0}-${f1}`.padStart(11), k.padEnd(60), `covers ${pct}% of the face`, fr.join(' '));
console.log('faces:', fc.size);
