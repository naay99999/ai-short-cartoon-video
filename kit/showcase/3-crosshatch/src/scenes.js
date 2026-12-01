// =====================================================================
//  CROSSHATCH showcase — boiling ink on warm paper; every shape shaded with hatch / cross / pencil by a light
//  from the top-left. The tree is inked on (write-on outlines), then hatched.
// =====================================================================
const ERA_BG = [C.paper];
const xhLight = (cx, cy, r) => (px, py) => clamp(((px - cx) + (py - cy)) / (r * 2) + 0.45);   // darker toward bottom-right
function xhHero() {
  const h = SC_hero(), r = 92;
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.lean); ctx.scale(h.squash, 1 / h.squash);
  dotHero(0, -r * 1.05, r, { key: 'hero', mood: h.mood === 'smile' ? undefined : h.mood, shadow: false });
  ctx.restore();
  paint(ellipsePts(h.x, SC.ground + 6, 90 - (SC.ground - h.y) * 0.25, 16, 0, 22), { fill: false, line: false, key: 'hsh', tex: [{ k: 'cross', gap: 4, al: 0.5 }] });
  if (TT < CUE.hop + 0.2) paint(ellipsePts(h.x + 80, h.y - 170, 15, 10, 0.4, 14), { fill: C.woodD, key: 'seedH', w: 2.5 });
}
function xhTree() {
  const g = SC_grow(); if (g <= 0.001) return;
  const T = SC_tree(g), wr = ev(CUE.grow, 0.6);
  const trunk = [[T.x - T.w / 2 - 16, T.base + 6], [T.x - T.w / 2, T.top + 40], [T.x - T.w * 0.15, T.top], [T.x + T.w * 0.2, T.top], [T.x + T.w / 2, T.top + 40], [T.x + T.w / 2 + 20, T.base + 6]];
  paint(trunk, { fill: C.woodL, key: 'trunk', w: 4, tex: [{ k: 'hatch', a: 1.5, gap: 6, al: 0.55, dens: (px) => clamp((px - T.x + 10) / T.w + 0.3) }, { k: 'pencil', c: C.woodD, al: 0.4, per: 60, a: -1.5 }] });
  ink([[T.x, T.top + 120 * g], [T.x - 70 * g, T.top + 20 * g], [T.x - 130 * g, T.top - 20 * g]], { w: 9, key: 'br1', frac: wr });
  ink([[T.x, T.top + 90 * g], [T.x + 80 * g, T.top], [T.x + 140 * g, T.top - 40 * g]], { w: 8, key: 'br2', frac: wr });
  // the crown: scalloped blobs, inked on, then crosshatched in the shadow
  const L = [[0, 0, 1.0], [-125, 50, 0.6], [130, 40, 0.62], [0, -100, 0.62]];
  L.forEach(([dx, dy, s], i) => {
    const k = TT < CUE.grow + i * 0.07 ? 0 : springMove(CUE.grow + i * 0.07, 0, 1, SPRING.playful); if (k <= 0.01) return;
    const rr = SC.crownR * s * k * Math.min(1, g + 0.2), cx = T.x + dx * g, cy = T.cy + dy * g;
    const P = ellipsePts(cx, cy, rr, rr * 0.86, 0, 60).map(([x, y], j) => { const a = Math.atan2(y - cy, x - cx), b = 1 + 0.07 * Math.abs(Math.sin(j * Math.PI / 6)); return [cx + (x - cx) * b, cy + (y - cy) * b]; });
    paint(P, { fill: i ? C.greenL : C.green, key: 'cr' + i, w: 4, tex: [{ k: 'cross', gap: 6, al: 0.45, dens: xhLight(T.x, T.cy, SC.crownR) }, { k: 'pencil', c: '#3e7a3c', al: 0.45, per: 80 }] });
  });
  SC_FRUIT.forEach(([fx, fy], i) => {
    const k = SC_fruit(i); if (k <= 0.01) return;
    const x = T.x + fx, y = T.cy + fy;
    paint(ellipsePts(x, y, 28 * k, 28 * k, 0, 22), { fill: i % 3 === 2 ? C.yellow : C.red, key: 'fr' + i, w: 3, tex: [{ k: 'hatch', a: 0.8, gap: 4, al: 0.5, dens: (px, py) => clamp((px - x + py - y) / 28) }] });
    ink([[x, y - 26 * k], [x + 6, y - 40 * k]], { w: 3, key: 'frs' + i });
  });
}
function xhSprout() {
  const s = SC_sprout(), g = SC_grow(); if (s <= 0.01 || g > 0.12) return;
  const x = SC.seedX, y = SC.ground - 20, hgt = 110 * s, lv = SC_leaves();
  ink([[x, y], [x + 5, y - hgt * 0.5], [x, y - hgt]], { w: 6, key: 'stem' });
  [-1, 1].forEach((dir) => { const a = -Math.PI / 2 + dir * (0.4 + 0.9 * lv), L = 30 + 34 * lv, cx = x + Math.cos(a) * L * 0.55, cy = y - hgt + Math.sin(a) * L * 0.55;
    const P = ellipsePts(0, 0, L * 0.6, 15 + 6 * lv, 0, 20).map(([px, py]) => [cx + px * Math.cos(a) - py * Math.sin(a), cy + px * Math.sin(a) + py * Math.cos(a)]);
    paint(P, { fill: C.greenL, key: 'leaf' + dir, w: 3, tex: [{ k: 'hatch', a: 0.6, gap: 5, al: 0.5 }] }); });
}
function sceneMain() {
  // paper sky with blue pencil, a hatched sun, inked clouds
  paint(box(-60, -60, W + 120, H + 120), { raw: true, line: false, fill: C.paper, key: 'sky', tex: [{ k: 'pencil', c: C.skyL, al: 0.5, per: 260, len: 26, dens: (x, y) => clamp(1.2 - y / 1100) }] });
  paint(ellipsePts(880, 400, 72, 72, 0, 36), { fill: C.yellowL, key: 'sun', w: 3.5, tex: [{ k: 'hatch', a: 0.8, gap: 6, al: 0.4, dens: xhLight(880, 400, 72) }] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + TT * 0.2; ink([[880 + Math.cos(a) * 92, 400 + Math.sin(a) * 92], [880 + Math.cos(a) * 118, 400 + Math.sin(a) * 118]], { w: 3, key: 'ray' + i }); }
  [[170, 440, 74], [520, 320, 58]].forEach(([x, y, r], i) => { const cx = x + TT * 7 + Math.sin(TT * 0.6 + i) * 12; paint([...arcPts(cx - r * 0.7, y, r * 0.55, Math.PI, TAU, 10), ...arcPts(cx + r * 0.1, y - r * 0.15, r * 0.7, Math.PI, TAU, 12), ...arcPts(cx + r * 0.9, y, r * 0.5, Math.PI, TAU, 10)], { fill: '#fbf7ee', key: 'cl' + i, w: 3, tex: [{ k: 'hatch', a: 0.1, gap: 7, al: 0.25, dens: (px, py) => clamp((py - y + 20) / 30) }] }); });
  // birds (background life)
  for (let i = 0; i < 3; i++) { const bx = mod(140 + i * 90 + TT * 60, 1200) - 60, by = 560 + i * 30 + Math.sin(TT * 3 + i) * 8, f = Math.sin(TT * 14 + i) * 10; ink([[bx - 18, by - f], [bx, by], [bx + 18, by - f]], { w: 3, key: 'bd' + i }); }
  // hills, hatched by distance
  paint([[-60, 1040], [220, 930], [480, 1000], [780, 900], [1140, 980], [1140, 1300], [-60, 1300]], { fill: C.greenL, key: 'hill1', w: 3, tex: [{ k: 'hatch', a: 0.9, gap: 9, al: 0.3 }] });
  paint([[-60, 1150], [300, 1080], [700, 1140], [1140, 1070], [1140, 1300], [-60, 1300]], { fill: '#8fbf7f', key: 'hill2', w: 3.5, tex: [{ k: 'hatch', a: 0.8, gap: 6, al: 0.4 }, { k: 'pencil', c: C.green, al: 0.4, per: 90 }] });
  // a windmill (background life)
  ink([[850, 1050], [870, 930], [890, 1050]], { w: 4, key: 'wm' });
  for (let i = 0; i < 4; i++) { const a = TT * 2 + i * TAU / 4; ink([[870, 930], [870 + Math.cos(a) * 60, 930 + Math.sin(a) * 60]], { w: 5, key: 'wb' + i }); }
  // the soil cutaway: stipple + hatch, pebbles, roots
  paint([[-60, SC.ground - 18], [400, SC.ground - 26], [1140, SC.ground - 16], [1140, H + 60], [-60, H + 60]], { fill: '#d9b98c', key: 'soil', w: 4, tex: [{ k: 'hatch', a: 0.75, gap: 7, al: 0.35, dens: (x, y) => clamp((y - SC.ground) / 500 + 0.2) }, { k: 'stipple', c: C.ink, n: 900, s: 2, al: 0.5 }] });
  ink([[-60, SC.ground - 22], [1140, SC.ground - 22]], { w: 5, key: 'gl', double: true });
  for (let i = 0; i < 26; i++) { const R = RNG('gr', i), x = R.r(0, 1080), sw = Math.sin(TT * 3 + i) * 5; ink([[x, SC.ground - 22], [x + sw, SC.ground - 52 - R.r(0, 20)]], { w: 2.5, key: 'gs' + i }); }
  [[150, 1500, 34], [860, 1420, 26], [420, 1640, 40], [760, 1700, 30]].forEach(([x, y, r], i) => paint(ellipsePts(x, y, r, r * 0.7, 0, 16), { fill: C.cream, key: 'pb' + i, w: 3, tex: [{ k: 'cross', gap: 4, al: 0.5, dens: xhLight(x, y, r) }] }));
  if (TT >= CUE.land) paint(ellipsePts(SC.seedX, SC.ground + 46, 18, 12, 0.3, 14), { fill: C.woodD, key: 'seedB', w: 2.5 });
  const ro = SC_roots(); if (ro > 0.01) SC_ROOTS.forEach((_, i) => ink(subPath(SC_rootPts(i), clamp(ro * 1.2 - i * 0.08)), { w: 7 - i, key: 'rt' + i, double: true }));
  const m = SC_mound(); if (m > 0.01) paint([...ellipsePts(SC.seedX, SC.ground - 22, 70 * m, 26 * m, 0, 24, Math.PI, TAU), [SC.seedX + 70 * m, SC.ground - 20], [SC.seedX - 70 * m, SC.ground - 20]], { fill: C.woodD, key: 'mound', w: 3, tex: [{ k: 'cross', gap: 5, al: 0.5 }] });
  // the rain cloud: cross-hatched heavy, drops as ink ticks
  const c = SC_cloud();
  if (c > 0.01) {
    const cx = lerp(1250, SC.seedX, c), cy = SC.crownY - 110, r = 90;
    const P = [...arcPts(cx - r, cy + 10, r * 0.75, Math.PI * 0.6, Math.PI * 1.95, 12), ...arcPts(cx, cy - 30, r, Math.PI * 1.05, Math.PI * 1.95, 14), ...arcPts(cx + r, cy + 10, r * 0.72, Math.PI * 1.05, Math.PI * 2.4, 12)];
    paint(P, { fill: '#b9c3d6', key: 'rc', w: 4, tex: [{ k: 'cross', gap: 5, al: 0.5, dens: (px, py) => clamp((py - cy + 40) / 90) }] });
  }
  SC_rain().forEach((d) => ink([[d.x, d.y - 26], [d.x - 4, d.y]], { w: 4, color: C.skyD, key: 'dr' + d.i }));
  xhSprout();
  xhTree();
  const sd = SC_seed(); if (sd) paint(ellipsePts(sd.x, sd.y, 15, 10, sd.a, 14), { fill: C.woodD, key: 'seed', w: 2.5 });
  xhHero();
  const f = () => {
    inkCard(STYLE_TH, 70 + (handW(STYLE_TH, 64) + 58) / 2, SAFE.top + 90, 64, { rot: -0.04, s: popS(0.15) });
    if (SC_capFrac() > 0) inkCard(CAP_TH, CX, H - SAFE.bottom - 60, 60, { rot: 0.015, frac: SC_capFrac() });
    if (SC_title() > 0) inkCard(STYLE_TH, CX, H - SAFE.bottom - 70, 104, { rot: -0.02, s: SC_title() });
  };
  if (DEFER) DEFER.push(f); else f();
}
