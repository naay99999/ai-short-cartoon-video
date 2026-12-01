// =====================================================================
//  SKETCHBOOK showcase — graphite and ink on a dotted page; terracotta only on the hero; highlighter on the sun.
//  Nothing pops: things are pencilled on, inked, then scribbled in colour, and the pencil follows the line.
// =====================================================================
const ERA_BG = [SK.paper];
const skCrown = (g) => { const T = SC_tree(Math.max(g, 0.001)), r = SC.crownR; return [[T.x, SC.crownY, r * 0.95], [T.x - 125, SC.crownY + 50, r * 0.58], [T.x + 130, SC.crownY + 40, r * 0.6], [T.x, SC.crownY - 100, r * 0.6]]; };
const skCloudPts = (cx, cy, r) => [...arcPts(cx - r, cy + 10, r * 0.75, Math.PI * 0.6, Math.PI * 1.95, 12), ...arcPts(cx, cy - 30, r, Math.PI * 1.05, Math.PI * 1.95, 14), ...arcPts(cx + r, cy + 10, r * 0.72, Math.PI * 1.05, Math.PI * 2.4, 12)];
function skTree() {
  const G = CUE.grow;
  if (TT < G) return null;
  const x = SC.seedX, pen = [];
  // 1) pencil construction (the whole tree, fast), 2) ink over it, 3) colour scribbles
  const trunk = [[x - 46, SC.ground], [x - 36, SC.crownY + 80], [x - 6, SC.crownY + 40], [x + 10, SC.crownY + 40], [x + 40, SC.crownY + 80], [x + 52, SC.ground]];
  const cons = ev(G, 0.35), inkK = ev(G + 0.3, 0.45), col = ev(G + 0.6, 0.6);
  gpencil(trunk, { key: 'trc', w: 2.4, a: 0.7, part: cons });
  skCrown().forEach(([cx, cy, r], i) => gpencil(loopPts(cx, cy, r, r * 0.86, 0.08, -2.2 + i), { key: 'crc' + i, w: 2.4, a: 0.65, part: ev(G + i * 0.05, 0.3) }));
  scribbleFill(trunk, SK.wood, { key: 'trf', part: col, gap: 10, w: 4, base: 0.3, ang: 1.4 });
  skCrown().forEach(([cx, cy, r], i) => {
    const P = loopPts(cx, cy, r, r * 0.86, 0.02, -2.2 + i, 48);
    scribbleFill(P, i ? '#8fc28a' : SK.green, { key: 'crf' + i, part: ev(G + 0.6 + i * 0.08, 0.5), gap: 14, w: 5, base: 0.3 });
    gline(P, { key: 'cri' + i, w: 5, part: ev(G + 0.3 + i * 0.06, 0.35), closed: true });
  });
  gline(trunk, { key: 'tri', w: 5, part: inkK });
  for (let i = 0; i < 4; i++) gline([[x - 20 + i * 12, SC.ground - 40 - i * 30], [x - 14 + i * 12, SC.ground - 160 - i * 40]], { w: 2, key: 'bark' + i, second: false, part: inkK, col: SK.graph });
  SC_FRUIT.forEach(([fx, fy], i) => {
    const k = ev(CUE.fruit + i * 0.12, 0.2); if (k <= 0) return;
    const P = loopPts(x + fx, SC.crownY + fy, 26, 26, 0.1, -2 + i, 20);
    scribbleFill(P, i % 3 === 2 ? SK.yellow : SK.red, { key: 'frf' + i, part: k, gap: 7, w: 4, base: 0.5 });
    gline(P, { key: 'fri' + i, w: 3.5, part: k, closed: true });
  });
  // the pencil follows whichever stroke is being drawn
  if (TT < G + 0.35) return writeEnd(closeP(loopPts(...skCrown()[0], 0.08, -2.2)), cons);
  if (TT < G + 0.75) return writeEnd(trunk, inkK);
  if (TT < G + 1.3) return [x - 120 + 240 * ((B * 0.37) % 1), SC.crownY - 60 + 160 * col];
  return null;
}
function sceneMain() {
  sketchPage({ grid: 'dots' });
  // the sun: the one highlighter thing
  const sunP = loopPts(880, 400, 70, 70, 0.1, -2, 36);
  scribbleFill(sunP, SK.hilite, { key: 'sunf', part: ev(0.1, 0.6), gap: 11, w: 4.5, base: 0.35 });
  gline(sunP, { key: 'sun', w: 4.5, part: ev(0.0, 0.4), closed: true });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r1 = 100 + 10 * ((B + i) % 2); gline([[880 + Math.cos(a) * 88, 400 + Math.sin(a) * 88], [880 + Math.cos(a) * r1, 400 + Math.sin(a) * r1]], { w: 3.5, key: 'ray' + i, second: false, part: ev(0.3, 0.3) }); }
  // margin life: birds, stars, a hill line, a little house with pencil smoke
  for (let i = 0; i < 3; i++) doodleBird(mod(140 + i * 110 + TT * 50, 1100), 560 + i * 26 + Math.sin(TT * 2 + i) * 8, 1.2, (B + i) % 2, 'bd' + i);
  [[120, 520, 0], [180, 700, 1]].forEach(([x, y, i]) => doodleStar(x, y, 20 + 6 * ((B + i) % 3 === 0), 'ms' + i, { w: 3 }));
  gpencil([[60, 1080], [260, 990], [470, 1050], [720, 960], [1000, 1030]], { key: 'hill', w: 2.6, a: 0.7 });
  ghatch(60, 1000, 1000, 1180, { ang: 0.9, gap: 16, w: 1.6, a: 0.25, key: 'hh' });
  gline(sketchBox(830, 1000, 90, 70, 0, 0.05), { key: 'house', w: 3.5 });
  gline([[818, 1004], [875, 950], [932, 1004]], { key: 'roof', w: 3.5 });
  for (let i = 0; i < 3; i++) { const u = mod(TT * 0.5 + i / 3, 1); gpencil(loopPts(905 + u * 30, 950 - u * 110, 10 + u * 12, 8 + u * 8, 0.1, i, 14), { key: 'smk' + i, w: 2, a: 0.6 * (1 - u) }); }
  // the ground line, grass ticks, the soil cutaway in hatching
  gline([[40, SC.ground - 20], [400, SC.ground - 26], [700, SC.ground - 16], [1040, SC.ground - 22]], { key: 'ground', w: 5 });
  for (let i = 0; i < 22; i++) { const R = RNG('gr', i), x = R.r(60, 1020); gpencil([[x, SC.ground - 22], [x + Math.sin(TT * 3 + i) * 4, SC.ground - 44 - R.r(0, 16)]], { key: 'gs' + i, w: 2, a: 0.7, passes: 1 }); }
  ghatch(40, SC.ground, 1040, 1800, { ang: 0.75, gap: 18, w: 1.6, a: 0.3, key: 'soilh' });
  ghatch(40, SC.ground + 200, 1040, 1800, { ang: -0.75, gap: 22, w: 1.4, a: 0.2, key: 'soilx' });
  [[150, 1500, 34], [860, 1420, 26], [420, 1640, 40], [760, 1700, 30]].forEach(([x, y, r], i) => { const P = loopPts(x, y, r, r * 0.7, 0.06, i, 18); gfill(P, SK.paper, { key: 'pbf' + i, off: 0 }); gline(P, { key: 'pb' + i, w: 3, closed: true }); });
  { const wx = 300 + Math.sin(TT * 1.3) * 40, wy = 1560; gline([[wx - 60, wy + Math.sin(TT * 5) * 8], [wx - 5, wy - 6], [wx + 50, wy - Math.sin(TT * 5) * 8]], { key: 'worm', w: 16, col: SK.pink, second: false }); }
  if (TT >= CUE.land) { const P = loopPts(SC.seedX, SC.ground + 46, 18, 12, 0.1, 0, 14); gfill(P, SK.wood, { key: 'sbf' }); gline(P, { key: 'sb', w: 3, closed: true }); }
  const ro = SC_roots(); if (ro > 0.01) SC_ROOTS.forEach((_, i) => gline(SC_rootPts(i), { key: 'rt' + i, w: 5 - i * 0.6, part: clamp(ro * 1.2 - i * 0.08) }));
  const m = SC_mound(); if (m > 0.01) gline(arcPts(SC.seedX, SC.ground - 20, 70 * m, Math.PI, TAU, 14, 0.4), { key: 'mound', w: 4 });
  // the rain cloud: graphite, with pencil rain
  const c = SC_cloud();
  if (c > 0.01) { const cx = lerp(1250, SC.seedX, c), cy = SC.crownY - 110, P = skCloudPts(cx, cy, 90); gfill(P, '#d9dde3', { key: 'cf' }); gline(P, { key: 'cl', w: 4.5, closed: true }); ghatch(cx - 160, cy, cx + 160, cy + 80, { ang: 0.8, gap: 12, w: 1.6, a: 0.35, key: 'ch' }); }
  SC_rain().forEach((d) => gline([[d.x, d.y - 26], [d.x - 4, d.y]], { key: 'dr' + d.i, w: 3.5, col: SK.blue, second: false }));
  // the sprout: drawn on, not popped
  const sp = SC_sprout(), lv = SC_leaves();
  if (sp > 0.01 && TT < CUE.grow + 0.3) {
    const x = SC.seedX, y = SC.ground - 22, hgt = 110 * clamp(sp, 0, 1.2);
    gline([[x, y], [x + 5, y - hgt * 0.5], [x, y - hgt]], { key: 'stem', w: 4.5 });
    [-1, 1].forEach((dir) => { const a = -Math.PI / 2 + dir * (0.4 + 0.9 * lv), L = 30 + 34 * lv, cx = x + Math.cos(a) * L * 0.55, cy = y - hgt + Math.sin(a) * L * 0.55; const P = loopPts(cx, cy, L * 0.6, 14 + 6 * lv, 0.06, a, 18).map(([px, py]) => { const dx = px - cx, dy = py - cy; return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; }); scribbleFill(P, SK.green, { key: 'lf' + dir, part: ev(CUE.leaves, 0.4), gap: 8, w: 3.5, base: 0.4 }); gline(P, { key: 'lv' + dir, w: 3.5, closed: true }); });
  }
  const tip = skTree();
  const sd = SC_seed(); if (sd) gline(loopPts(sd.x, sd.y, 15, 10, 0.1, sd.a, 12), { key: 'seed', w: 3.5, closed: true });
  // the hero
  const h = SC_hero(), cheer = TT >= CUE.cheer, r = 104;
  doodleHero(h.x, h.y - r * 1.42, r, { key: 'hero', legs: true, rot: h.lean, sx: h.squash, sy: 1 / h.squash, mood: h.mood === 'smile' ? 'calm' : h.mood === 'happy' ? 'happy' : 'wow', look: TT > CUE.tilt && TT < CUE.grow ? [0.9, 0.3] : [0.4, -0.2], arms: cheer ? [1.3, 1.3] : [-0.9, 0.9] });
  if (TT > CUE.tilt && TT < CUE.grow) handLetter('?', h.x + 90, h.y - 330 + 6 * Math.sin(B * 0.9), 90, { col: SK.graph, key: 'q', jit: 1.5 });
  if (cheer) sparkle(h.x + 110, h.y - 330, 46, ev(CUE.cheer, 0.4), 'hs');
  if (tip) pencilTool(tip[0], tip[1], -0.75 + 0.08 * Math.sin(B * 1.7), 1.1);
  const f = () => {
    const size = 64, w = letterW(STYLE_TH, size, 'marker'), x = 84, y = SAFE.top + 100;
    tapeStrip(x + w / 2, y - size * 0.3, w + 70, -0.03, 'tagtape', size * 1.15);
    const [x0, x1] = handLetter(STYLE_TH, x, y, size, { face: 'marker', align: 'left', reveal: ev(0.1, 0.4), key: 'tag', jit: 0.7 });
    underline(x0, x1, y + 20, { col: SK.red, w: 5, key: 'tagu', part: ev(0.5, 0.2) });
    if (SC_capFrac() > 0) { const r2 = handLetter(CAP_TH, CX, H - SAFE.bottom - 50, 84, { reveal: SC_capFrac(), key: 'cap' }); highlight(r2[0], r2[1], H - SAFE.bottom - 72, 44, ev(CUE.cap + 0.4, 0.3), { key: 'caph' }); }
    if (TT >= CUE.title) { const yy = H - SAFE.bottom - 50, r3 = handLetter(STYLE_TH, CX, yy, 110, { face: 'marker', reveal: ev(CUE.title, 0.4), key: 'ttl' }); underline(r3[0], r3[1], yy + 28, { col: SK.red, w: 7, key: 'ttlu', part: ev(CUE.title + 0.4, 0.25) }); }
  };
  if (DEFER) DEFER.push(f); else f();
}
