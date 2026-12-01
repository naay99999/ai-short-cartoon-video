// =====================================================================
//  PIXEL showcase — a 16-colour arcade at 180x320 (6 px per pixel): whole-pixel moves, dithered gradients,
//  a HUD whose score climbs as each fruit pops (+100), blinking life, no camera.
// =====================================================================
const ERA_BG = ['#5fb4e6'];
const ERA_RES = [[180, 320]];
const ERA_POST = [{ pal: PAL16, scan: 0.18, vignette: 0.35 }];
function pieceCam() { return null; }   // pixel art moves things, not the camera
const Q = PAL16, PS = 6;
const px = (v) => Math.round(v / PS);
const GY = px(SC.ground) - 3, TX = px(SC.seedX);
const beatN = () => Math.floor(TT / BEAT + 1e-6);
function pxCloud(x, y, c = Q.white, s = Q.grey, k = 1) {
  for (const [dx, dy, r] of [[0, 0, 5], [6, -3, 6], [13, 0, 5], [6, 2, 5]]) pcircle(x + dx * k, y + dy * k, r * k, c);
  prect(x - 5 * k, y + 4 * k, 24 * k, 2, s);
}
function pxTree() {
  const g = SC_grow(); if (g <= 0.001) return;
  const gg = clamp(g, 0, 1.15), top = Math.round(lerp(GY, px(SC.crownY) + 10, Math.min(gg, 1.05))), tw = Math.max(2, Math.round(10 * Math.min(gg, 1)));
  prect(TX - Math.floor(tw / 2), top, tw, GY - top + 1, Q.brown);
  prect(TX - Math.floor(tw / 2), top, 2, GY - top + 1, Q.orange);                  // lit left edge
  prect(TX + Math.ceil(tw / 2) - 2, top, 2, GY - top + 1, Q.ink);                   // dark right edge
  const cy = Math.round(lerp(GY - 10, px(SC.crownY), Math.min(gg, 1.05))), R = Math.round(px(SC.crownR) * gg);
  // the crown: three stepped circles, dithered dark at the bottom-right, a rim of light top-left
  [[0, 0, 1.0], [-Math.round(R * 0.5), Math.round(R * 0.25), 0.62], [Math.round(R * 0.5), Math.round(R * 0.2), 0.64], [0, -Math.round(R * 0.4), 0.6]].forEach(([dx, dy, s], i) => {
    const r = Math.max(1, Math.round(R * s)), x = TX + dx, y = cy + dy;
    pcircle(x, y, r + 1, Q.ink);
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
      const d = Math.hypot(u, v); if (d > r + 0.3) continue;
      const lit = Math.hypot(u + r * 0.35, v + r * 0.35) < r * 0.55, dark = (u + v) > r * 0.75;
      let c = Q.green;
      if (lit) c = bayer(x + u, y + v) < 0.7 ? Q.lime : Q.green;
      else if (dark) c = bayer(x + u, y + v) < 0.45 ? Q.ink : Q.green;
      pset(x + u, y + v, c);
    }
  });
  // leaves flicker on the beat (life)
  for (let k = 0; k < 6; k++) { const Rr = RNG('lf', k); if ((beatN() + k) % 2) pset(TX + Rr.i(-R, R), cy + Rr.i(-R, Math.round(R * 0.5)), Q.lime); }
  SC_FRUIT.forEach(([fx, fy], i) => {
    const t0 = CUE.fruit + i * 0.12; if (TT < t0) return;
    const x = TX + px(fx), y = cy + px(fy), a = TT - t0;
    pcircle(x, y, 3, Q.ink); pcircle(x, y, 2, i % 3 === 2 ? Q.yellow : Q.red); pset(x - 1, y - 1, Q.white); pset(x + 1, y - 4, Q.lime); pset(x, y - 3, Q.brown);
    if (a < 0.6) pixText('+100', x, y - 10 - Math.floor(a * 24), Q.white, { align: 'center', shadow: Q.ink });
    if (a < 0.25) for (let k = 0; k < 4; k++) sprite(SPR.twinkle, { a: Q.yellow, b: Q.white }, x - 1 + Math.round(Math.cos(k * TAU / 4 + 0.8) * (5 + a * 40)), y - 1 + Math.round(Math.sin(k * TAU / 4 + 0.8) * (5 + a * 40)));
  });
}
function sceneMain() {
  lowres(ERA_RES[0], () => {
    // sky: a dithered gradient, a sun with a dithered glow, clouds stepping left every other boil
    pgrad(0, 0, 180, GY, [Q.blue, Q.sky, Q.sky, Q.ice], { ease: (u) => u ** 0.9 });
    pglow(147, 67, 9, 18, Q.yellow, 0.6); pcircle(147, 67, 9, Q.orange); pcircle(147, 67, 8, Q.yellow); prect(143, 62, 2, 3, Q.white);
    [[20, 75], [100, 52], [175, 95]].forEach(([bx, y]) => pxCloud(mod(bx - Math.floor(TT * 6 + 1e-6), 230) - 30, y));
    // far hills (stepped), a castle-less little house, a blinking bird pair
    for (let x = 0; x < 180; x++) { const h1 = Math.round(26 + 8 * Math.sin(x * 0.05) + 5 * Math.sin(x * 0.13 + 1)); prect(x, GY - h1, 1, h1, Q.green); const h2 = Math.round(12 + 4 * Math.sin(x * 0.08 + 2)); prect(x, GY - h2, 1, h2, Q.lime); }
    prect(140, GY - 32, 14, 10, Q.pink); for (let i = 0; i < 8; i++) prect(139 + i, GY - 33 - i, 16 - 2 * i, 1, Q.red); prect(145, GY - 27, 3, 5, Q.brown);
    for (let k = 0; k < 2; k++) { const bx = mod(Math.floor(TT * 10) + 40 + k * 14, 200) - 10, by = 88 + k * 4, up = (B + k) % 2; pset(bx - 1, by - up, Q.ink); pset(bx, by, Q.ink); pset(bx + 1, by - up, Q.ink); }
    // the ground: grass with tufts on the beat, the soil cutaway with dithered layers, pebbles, a worm, roots
    prect(0, GY, 180, 3, Q.lime); prect(0, GY + 3, 180, 1, Q.green);
    for (let x = 3; x < 180; x += 9) prect(x + ((beatN() + x) % 2), GY - 1, 1, 1, Q.lime);
    prect(0, GY + 4, 180, 140, Q.brown);
    pdither(0, GY + 4, 180, 140, Q.brown, Q.ink, (u, v) => clamp((v - GY - 30) / 160) * 0.6);
    pdither(0, GY + 4, 180, 30, Q.brown, Q.orange, () => 0.12);
    [[25, 250, 4], [143, 237, 3], [70, 273, 5], [127, 283, 4]].forEach(([x, y, r]) => { pellipse(x, y, r, Math.max(1, r - 2), Q.grey); pset(x - 1, y - 1, Q.white); });
    { const wx = 50 + pingpongP(Math.floor(TT * 6), 14), wy = 260; for (let i = 0; i < 6; i++) pset(wx + i, wy + ((i + Math.floor(TT * 6)) % 2), Q.pink); pset(wx + 5, wy - 1, Q.ink); }
    if (TT >= CUE.land) { pellipse(TX, GY + 8, 2, 1, Q.ink); pset(TX, GY + 8, Q.orange); }
    const ro = SC_roots(); if (ro > 0.01) SC_ROOTS.forEach((_, i) => { const P = subPath(SC_rootPts(i), clamp(ro * 1.2 - i * 0.08)); for (let j = 1; j < P.length; j++) pline(px(P[j - 1][0]), px(P[j - 1][1]), px(P[j][0]), px(P[j][1]), Q.ink); });
    const m = SC_mound(); if (m > 0.01) { const r = Math.round(10 * Math.min(m, 1.1)); pellipse(TX, GY, r, Math.max(1, Math.round(r / 3)), Q.brown); prect(TX - r, GY, 2 * r + 1, 1, Q.brown); }
    // the rain cloud (grey, whole pixels), drops 1x3
    const c = SC_cloud();
    if (c > 0.01) { const cx = Math.round(lerp(200, TX - 6, c)), cy = px(SC.crownY - 110); pxCloud(cx - 8, cy, Q.slate, Q.ink, 2); prect(cx - 2, cy - 2, 2, 2, Q.white); prect(cx + 10, cy - 2, 2, 2, Q.white); prect(cx + 2, cy + 3, 6, 1, Q.ink); }
    SC_rain().forEach((d) => prect(px(d.x), px(d.y) - 2, 1, 3, Q.blue));
    // the sprout: 2-frame sprite, the leaves open on the beat
    const sp = SC_sprout(), g = SC_grow();
    if (sp > 0.01 && g < 0.12) { const h = Math.round(16 * clamp(sp, 0, 1.15)); prect(TX, GY - h, 1, h, Q.green); const lv = SC_leaves() > 0.5 ? 1 : 0; prect(TX - 3 - lv, GY - h - lv, 3, 2, Q.lime); prect(TX + 1, GY - h - lv, 3 + lv, 2, Q.lime); pset(TX - 3 - lv, GY - h - lv, Q.green); }
    pxTree();
    const sd = SC_seed(); if (sd) { prect(px(sd.x) - 1, px(sd.y) - 1, 2, 2, Q.brown); pset(px(sd.x), px(sd.y) - 1, Q.orange); }
    // the hero
    const h = SC_hero(), hop = Math.round((SC.ground - h.y) / PS), hx = px(h.x);
    prect(hx - 9 + Math.floor(hop / 8), GY, 19 - Math.floor(hop / 4), 1, Q.green);
    pixHero(hx, GY - 15, 14, { key: 'hero', hop, mood: h.mood === 'smile' ? 'smile' : h.mood, look: TT > CUE.tilt && TT < CUE.grow ? [1, 0] : TT >= CUE.grow ? [0, -1] : [1, -1] });
    if (TT >= CUE.sprout && TT < CUE.sprout + 0.6) pixBubble('!', hx + 8, GY - 34, {});
    if (TT < CUE.hop + 0.2) { prect(hx + 13, GY - 22, 2, 2, Q.brown); }
    // HUD: score, fruit counter
    const got = SC_FRUIT.filter((_, i) => TT >= CUE.fruit + i * 0.12).length, score = 100 * got;
    pixOverlay(() => {
      pixText('แต้ม ' + String(score).padStart(5, '0'), 12, 70, Q.white, { align: 'left', shadow: Q.ink });
      pcircle(15, 85, 3, Q.ink); pcircle(15, 85, 2, Q.red); pset(14, 84, Q.white);
      pixText('×' + String(got).padStart(2, '0'), 21, 82, Q.yellow, { shadow: Q.ink });
    });
    pixTag(STYLE_TH, { at: 0.15 });
    pixOverlay(() => {
      const s = W / 180;
      if (TT >= CUE.cap && TT < CUE.title) {
        const str = CAP_TH, sc = 1, tw = pixTextW(str, sc), pt = pixPadTop(str, sc), bw = tw + 6, bh = 13 + pt + pixPadBot(str, sc);
        const x0 = Math.round(CX / s - bw / 2), y0 = Math.round((H - SAFE.bottom - 60) / s - bh / 2);
        pixBox(x0, y0, bw, bh, { bg: Q.ink, edge: Q.white });
        pixText(str, x0 + 3, y0 + 3 + pt, Q.white, { count: Math.floor(ev(CUE.cap, 0.5) * pixLen(str) + 1e-6), cursor: true });
      }
      if (TT >= CUE.title) {
        const str = STYLE_TH, sc = TT < CUE.title + 0.08 ? 3 : 2, tw = pixTextW(str, sc), pt = pixPadTop(str, sc), bw = tw + 6 * sc, bh = 13 * sc + pt + pixPadBot(str, sc);
        const x0 = Math.round(CX / s - bw / 2), y0 = Math.round((H - SAFE.bottom - 70) / s - bh / 2);
        pixBox(x0, y0, bw, bh, { bg: Q.ink, edge: Q.yellow, shadow: Q.purple });
        pixText(str, x0 + 3 * sc, y0 + 3 * sc + pt, Q.yellow, { scale: sc });
      }
    });
  }, { fx: { pal: PAL16 } });
}
const pingpongP = (v, n) => { const m = mod(v, 2 * n); return m < n ? m : 2 * n - m; };
