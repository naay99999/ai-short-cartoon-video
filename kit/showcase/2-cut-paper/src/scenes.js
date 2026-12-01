// =====================================================================
//  CUT PAPER showcase — torn cutouts with drop shadows, crayon, patterns; the tree opens like a pop-up book.
// =====================================================================
const ERA_BG = ['#a9d3e6'];
function cpHero() {
  const h = SC_hero(), r = 118;
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.lean); ctx.scale(h.squash, 1 / h.squash);
  spark(0, -r * 1.05, r, { rays: 8, mood: h.mood, key: 'hero' });
  ctx.restore();
  // the seed in its hand before the toss
  if (TT < CUE.hop + 0.2) cut(ellipsePts(h.x + 90, h.y - 190, 16, 11, 0.4, 14), PAL.woodD, { key: 'seedH', sb: 4 });
}
function cpTree() {
  const g = SC_grow(); if (g <= 0.001) return;
  const T = SC_tree(g);
  cut([[T.x - T.w / 2 - 14, T.base + 10], [T.x - T.w / 2, T.top + 40], [T.x - T.w * 0.15, T.top], [T.x + T.w * 0.2, T.top], [T.x + T.w / 2, T.top + 40], [T.x + T.w / 2 + 18, T.base + 10]], PAL.woodD, { key: 'trunk', pat: pat.grainWood('rgba(70,35,10,0.25)'), crayon: '#7a4520', crAl: 0.3 });
  cut(capsulePts(T.x, T.top + 120 * g, T.x - 120 * g, T.top - 10 * g, 24 * g), PAL.woodD, { key: 'br1', sb: 6 });
  cut(capsulePts(T.x, T.top + 90 * g, T.x + 130 * g, T.top - 30 * g, 22 * g), PAL.woodD, { key: 'br2', sb: 6 });
  // the crown: layered paper blobs that pop up back to front, like a pop-up book
  const L = [[0, 0, 1.0, PAL.greenD], [-120, 40, 0.62, PAL.green], [125, 30, 0.66, PAL.green], [0, -90, 0.7, '#6cb36a'], [-50, 70, 0.5, '#7cc276'], [80, -20, 0.45, '#7cc276']];
  L.forEach(([dx, dy, s, c], i) => {
    const k = TT < CUE.grow + i * 0.07 ? 0 : springMove(CUE.grow + i * 0.07, 0, 1, SPRING.playful); if (k <= 0.01) return;
    const rr = SC.crownR * s * k * Math.min(1, g + 0.2);
    cut(ellipsePts(T.x + dx * g, T.cy + dy * g, rr, rr * 0.86, 0, 34), c, { key: 'crown' + i, crayon: 'rgba(30,80,30,0.5)', crAl: 0.25, crPer: 40, pat: i === 0 ? pat.dots('rgba(255,255,255,0.10)', 5, 40) : null });
  });
  SC_FRUIT.forEach(([fx, fy], i) => {
    const k = SC_fruit(i); if (k <= 0.01) return;
    const x = T.x + fx, y = T.cy + fy;
    cut(ellipsePts(x, y, 30 * k, 30 * k, 0, 22), i % 3 === 2 ? PAL.yellow : '#e0483e', { key: 'fr' + i, sb: 6, crayon: '#a92a24', crAl: 0.25 });
    cut(ellipsePts(x + 8 * k, y - 34 * k, 12 * k, 6 * k, -0.5, 12), PAL.greenD, { key: 'frl' + i, shadow: false });
    dot(x - 9 * k, y - 9 * k, 6 * k, 'rgba(255,255,255,0.7)');
  });
}
function cpSprout() {
  const s = SC_sprout(), g = SC_grow(); if (s <= 0.01 || g > 0.12) return;
  const x = SC.seedX, y = SC.ground - 26, hgt = 110 * s, lv = SC_leaves();
  ink([[x, y], [x + 4, y - hgt * 0.5], [x, y - hgt]], { w: 8, color: PAL.greenD, key: 'stem' });
  const leaf = (dir) => { const a = -Math.PI / 2 + dir * (0.4 + 0.9 * lv), L = 30 + 34 * lv, cx = x + Math.cos(a) * L * 0.55, cy = y - hgt + Math.sin(a) * L * 0.55;
    cut(rot(ellipsePts(cx, cy, L * 0.6, 16 + 6 * lv, 0, 16), cx, cy, a), PAL.green, { key: 'leaf' + dir, sb: 5 }); };
  leaf(-1); leaf(1);
}
function sceneMain() {
  // sky with paper stripes, a crayon sun, clouds drifting
  cut(rect(-60, -60, W + 120, H + 120, 0), '#a9d3e6', { key: 'sky', shadow: false, tear: 0, shade: false, pat: pat.stripes('rgba(255,255,255,0.16)', 26, 70) });
  cut(ellipsePts(880, 400, 70, 70, 0, 36), PAL.yellow, { key: 'sun', crayon: '#e6b23a' });
  [[180, 440, 80], [560, 330, 64], [980, 560, 56]].forEach(([x, y, r], i) => cut(ellipsePts(x + Math.sin(TT * 0.6 + i) * 18 + TT * 6, y, r * 1.5, r * 0.55, 0, 22), '#ffffff', { key: 'cl' + i, sb: 6 }));
  // torn hills, back to front
  cut([[-60, 1050], [200, 930], [480, 1010], [760, 900], [1140, 990], [1140, 1400], [-60, 1400]], '#8cc48a', { key: 'hill1', pat: pat.stripes('rgba(255,255,255,0.10)', 4, 22, 0.4) });
  cut([[-60, 1170], [300, 1090], [700, 1150], [1140, 1080], [1140, 1400], [-60, 1400]], PAL.green, { key: 'hill2' });
  // a little house far away, smoke puffs
  cut(rect(820, 980, 90, 70, 2), PAL.pinkL, { key: 'house', sb: 5 });
  cut([[808, 985], [865, 935], [922, 985]], PAL.orangeD, { key: 'roof', sb: 5 });
  for (let i = 0; i < 3; i++) { const u = mod(TT * 0.5 + i / 3, 1); cut(ellipsePts(895 + u * 30, 930 - u * 120, 12 + u * 14, 10 + u * 10, 0, 14), 'rgba(255,255,255,' + (0.9 - u * 0.8).toFixed(2) + ')', { key: 'smk' + i, shadow: false, grain: false }); }
  // the soil and the grass lip
  cut([[-60, SC.ground - 20], [300, SC.ground - 30], [700, SC.ground - 14], [1140, SC.ground - 28], [1140, H + 60], [-60, H + 60]], '#9a6a42', { key: 'soil', pat: pat.dots('rgba(60,30,10,0.18)', 5, 34), sy: -5 });
  cut([[-60, SC.ground - 34], [1140, SC.ground - 40], [1140, SC.ground + 4], [-60, SC.ground + 10]], PAL.greenD, { key: 'lip', sy: 4 });
  // the cutaway: pebbles, a worm, the buried seed, roots
  [[150, 1500, 34], [860, 1420, 26], [420, 1640, 40], [760, 1700, 30], [250, 1780, 22]].forEach(([x, y, r], i) => cut(ellipsePts(x, y, r, r * 0.7, 0, 16), ['#c9b8a0', '#a8977e', '#d8cbb4'][i % 3], { key: 'pb' + i, sb: 5 }));
  { const wx = 300 + Math.sin(TT * 1.3) * 40, wy = 1560; cut(capsulePts(wx - 60, wy + Math.sin(TT * 5) * 8, wx + 50, wy - Math.sin(TT * 5) * 8, 26), PAL.pink, { key: 'worm', pat: pat.stripes('rgba(180,80,100,0.3)', 3, 14) }); dot(wx + 46, wy - 6, 3.5); }
  if (TT >= CUE.land) cut(ellipsePts(SC.seedX, SC.ground + 46, 18 * (1 - 0.3 * clamp(SC_grow())), 12, 0.3, 14), PAL.woodD, { key: 'seedB', sb: 4 });
  const ro = SC_roots(); if (ro > 0.01) SC_ROOTS.forEach((_, i) => ink(subPath(SC_rootPts(i), clamp(ro * 1.2 - i * 0.08)), { w: 9 - i, color: '#5b3a22', key: 'rt' + i }));
  // flowers that sway (background life)
  [[110, 0], [470, 1], [880, 2]].forEach(([x, i]) => {
    const sw = Math.sin(TT * 2.4 + i) * 6;
    ink([[x, SC.ground - 30], [x + sw, SC.ground - 100]], { w: 5, color: PAL.greenD, key: 'fs' + i });
    for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; cut(ellipsePts(x + sw + Math.cos(a) * 16, SC.ground - 100 + Math.sin(a) * 16, 13, 9, a, 12), [PAL.pink, PAL.purple, '#ffffff'][i], { key: 'pt' + i + p, sb: 3 }); }
    dot(x + sw, SC.ground - 100, 8, PAL.yellow);
  });
  // the mound, the rain cloud, the drops
  const m = SC_mound(); if (m > 0.01) cut(ellipsePts(SC.seedX, SC.ground - 22, 70 * m, 26 * m, 0, 24, Math.PI, TAU).concat([[SC.seedX + 70 * m, SC.ground - 18], [SC.seedX - 70 * m, SC.ground - 18]]), '#7d5232', { key: 'mound', pat: pat.dots('rgba(40,20,5,0.2)', 4, 18) });
  const c = SC_cloud();
  if (c > 0.01) {
    const cx = lerp(1250, SC.seedX, c), cy = SC.crownY - 110;
    [[-90, 10, 80], [0, -30, 100], [95, 12, 76]].forEach(([dx, dy, r], i) => cut(ellipsePts(cx + dx, cy + dy, r, r * 0.8, 0, 24), '#8fa3bf', { key: 'rc' + i, crayon: '#6d80a0', crAl: 0.3 }));
    face(cx, cy + 10, 1.2, TT > CUE.rain0 ? 'focus' : 'smile');
  }
  SC_rain().forEach((d) => cut([[d.x, d.y - 26], [d.x + 11, d.y], [d.x, d.y + 10], [d.x - 11, d.y]], '#5aa6dc', { key: 'dr' + d.i, sb: 3, grain: false }));
  cpSprout();
  cpTree();
  const sd = SC_seed(); if (sd) cut(rot(ellipsePts(sd.x, sd.y, 16, 11, 0, 14), sd.x, sd.y, sd.a), PAL.woodD, { key: 'seed', sb: 4 });
  cpHero();
  // tags: the style's name (top), the caption, then the name again, big
  const f = () => {
    tag(STYLE_TH, 70 + (handW(STYLE_TH, 64) + 58) / 2, SAFE.top + 90, 64, { rot: -0.04, s: popS(0.15) });
    if (SC_capFrac() > 0) tag(CAP_TH, CX, H - SAFE.bottom - 60, 60, { rot: 0.015, tape: false, frac: SC_capFrac() });
    if (SC_title() > 0) tag(STYLE_TH, CX, H - SAFE.bottom - 70, 104, { rot: -0.02, s: SC_title(), fill: PAL.yellow });
  };
  if (DEFER) DEFER.push(f); else f();
}
