// =====================================================================
//  MATH showcase — a manim stage: the ground is an axis, the seed flies on a dashed parabola, the tree is a
//  binary fractal and the formula n = 2^k counts its tips live (k blue, n yellow, everywhere). Roots mirror below.
// =====================================================================
const ERA_BG = [MC.bg];
const QK = MC.blue, QN = MC.yellow;
function pieceCam() { return null; }   // a manim stage holds still
const MT = { ang: 0.42, shrink: 0.72, len: 180, maxK: 7 };
// the depth k (continuous): 1 with the sprout, 1 -> 7 on the payoff
function mtK() {
  if (TT < CUE.sprout) return 0;
  if (TT < CUE.grow) return clamp((TT - CUE.sprout) / 0.5);
  return 1 + (MT.maxK - 1) * smoothM((TT - CUE.grow) / 1.1);
}
const mtScale = () => (TT < CUE.grow ? 0.32 * clamp(SC_sprout(), 0, 1.15) : lerp(0.32, 1, smoothM((TT - CUE.grow) / 0.6)));
// draw the fractal: segments of level d appear as k passes d; returns the tips drawn at the deepest full level
function mtBranch(x, y, a, len, d, k, dir, tips) {
  const p = clamp(k - d); if (p <= 0) return;
  const x2 = x + Math.cos(a) * len * dir, y2 = y + Math.sin(a) * len * dir;
  const c = dir > 0 ? (d < 2 ? MC.gold : MC.green) : MC.greyC;
  segLine(x, y, x2, y2, c, Math.max(2, 13 * MT.shrink ** d), smoothM(p), dir > 0 ? 1 : 0.55);
  if (p >= 1 && d + 1 < k) { mtBranch(x2, y2, a - MT.ang, len * MT.shrink, d + 1, k, dir, tips); mtBranch(x2, y2, a + MT.ang, len * MT.shrink, d + 1, k, dir, tips); }
  else if (p >= 1) tips.push([x2, y2]);
}
function sceneMain() {
  fillAll(MC.bg);
  const A = axes2({ at: [100, SC.ground], u: 100, x: [0, 8.6], y: [-3, 7], p: runS(0.0, 0.9), step: 1, tick: 8, labels: 0, al: 0.9 });
  numberPlane(A, { p: runS(0.2, 1.2), al: 0.55 });
  // the formula, top: n = 2^k, then the live values
  const k = mtK(), kf = Math.floor(k + 1e-6), n = 2 ** kf;
  writeTex([mv('n', QN), '=', mn('2', MC.white, { sup: 'k' })], CX, 470, 104, runS(0.3, 0.9));
  if (TT >= CUE.sprout) writeTex([mv('k', QK), '=', mn(String(kf), QK), { sp: 0.6 }, mv('n', QN), '=', mn(String(n), QN)], CX, 580, 64, runS(CUE.sprout, 0.6));
  // the seed: a yellow dot on a dashed parabola, from the hero's hand to x = 5.4
  const p0 = [SC.heroX + 60, SC.ground - 220], p1 = [SC.seedX, SC.ground];
  const arc = (u) => [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) - 260 * 4 * u * (1 - u)];
  const P = Array.from({ length: 41 }, (_, i) => arc(i / 40));
  const fl = clamp((TT - CUE.hop - 0.2) / (CUE.land - CUE.hop - 0.2));
  if (TT > CUE.hop + 0.2 && TT < CUE.rain0) showCreation(P, fl, { c: QN, w: 3, dash: [10, 10], al: 1 - smoothM((TT - CUE.mound) / 0.8) });
  if (TT > CUE.hop + 0.2 && TT < CUE.sprout) { const [sx, sy] = fl < 1 ? arc(fl) : p1; trackDot(sx, sy, QN, { r: 11 }); }
  if (TT >= CUE.land - 0.04 && TT < CUE.land + 0.5) flashAt(p1[0], p1[1], (TT - CUE.land) / 0.45, MC.yellowP, 40, 4);
  // rain: blue dots on vertical dashed guides
  const c = SC_cloud();
  if (c > 0.01) { const cx = lerp(1150, SC.seedX, c), cy = SC.crownY + 20; showCreation(ellipsePts(cx, cy, 160, 60, 0, 48), 1, { c: MC.blue, w: 3, closed: true, fill: 0.18, al: c }); writeTex([mv('r', MC.blue)], cx, cy + 18, 56, c); }
  SC_rain().forEach((d) => mDot(d.x, d.y, 6, MC.blue, 0.9));
  // the tree (and its mirror: the roots) — the fractal
  const s = mtScale(), tips = [];
  if (k > 0) {
    mtBranch(SC.seedX, SC.ground, -Math.PI / 2, MT.len * s, 0, k, 1, tips);
    mtBranch(SC.seedX, SC.ground, -Math.PI / 2, MT.len * s * 0.55, 0, Math.min(k, 6), -1, []);
    const tipAl = TT < CUE.grow ? 1 : smoothM((TT - CUE.fruit) / 0.4);
    if (TT < CUE.grow) tips.forEach(([x, y]) => mDot(x, y, 9, MC.green));
    else tips.forEach(([x, y], i) => { const on = clamp((TT - CUE.fruit - (i / Math.max(1, tips.length)) * 0.9) / 0.15); if (on > 0) mDot(x, y, 7 * on, QN); });
    if (TT >= CUE.fruit && TT < CUE.fruit + 1.5) tips.forEach(([x, y], i) => { if (i % 16 === 0) flashAt(x, y, (TT - CUE.fruit - (i / tips.length) * 0.9) / 0.4, MC.yellowP, 26, 3); });
    // brace + label for the count once full
    if (TT >= CUE.cheer + 0.3 && tips.length) { const xs = tips.map((t) => t[0]); const ty = Math.min(...tips.map((t) => t[1])) - 40; mBrace(Math.min(...xs), ty, Math.max(...xs), ty, { c: QN, p: runS(CUE.cheer + 0.3, 0.6), flip: true }); }
  }
  // the hero
  const h = SC_hero();
  const look = TT < CUE.hop + 0.2 ? [CX, 470] : TT < CUE.sprout ? [SC.seedX, SC.ground - 100] : TT < CUE.grow ? [SC.seedX, SC.ground - 60] : [SC.seedX, SC.crownY];
  piHero(h.x, h.y, 1.15, { key: 'pi', look, mood: h.mood === 'smile' ? 'calm' : h.mood, hop: 0 });
  // tags and captions (screen size)
  const f = () => {
    const p = runS(0.15, 0.7), w = textW(STYLE_TH, 52);
    writeText(STYLE_TH, 70, SAFE.top + 100, 52, p, { align: 'left', color: MC.grey }); segLine(70, SAFE.top + 122, 70 + w, SAFE.top + 122, MC.greyD, 2.5, smoothM(p * 1.3 - 0.3));
    if (TT >= CUE.cap && TT < CUE.title) mathCard(CAP_TH, CX, H - SAFE.bottom - 60, 60, runS(CUE.cap, 0.7));
    if (TT >= CUE.title) mathCard(STYLE_TH, CX, H - SAFE.bottom - 70, 96, runS(CUE.title, 0.6), { color: QN });
  };
  if (DEFER) DEFER.push(f); else f();
}
