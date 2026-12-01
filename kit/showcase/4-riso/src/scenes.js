// =====================================================================
//  RISO showcase — three inks (teal, fluorescent pink, yellow), halftone screens, overprints, misregistration.
//  The sky is a coarse field layer; the world prints at one pitch; the payoff floods the yellow plate.
// =====================================================================
const ERA_BG = ['#f2ece3'];
const rsBlob = (cx, cy, r, key, n = 9) => hand(ellipsePts(cx, cy, r, r * 0.86, 0, 48).map(([x, y], j) => { const a = Math.atan2(y - cy, x - cx), b = 1 + 0.06 * Math.sin(a * n); return [cx + (x - cx) * b, cy + (y - cy) * b]; }), key, 1.4, 8);
function rsTree() {
  const g = SC_grow(); if (g <= 0.001) return;
  const T = SC_tree(g);
  fill(hand([[T.x - T.w / 2 - 16, T.base + 6], [T.x - T.w / 2, T.top + 40], [T.x, T.top], [T.x + T.w / 2, T.top + 40], [T.x + T.w / 2 + 20, T.base + 6]], 'trunk', 1.2, 10), MIX.rust);
  line([[T.x, T.top + 110 * g], [T.x - 70 * g, T.top + 20 * g], [T.x - 130 * g, T.top - 20 * g]], MIX.rust, { w: 18 * g, taper: 0.6, key: 'br1', knock: true });
  line([[T.x, T.top + 90 * g], [T.x + 80 * g, T.top], [T.x + 140 * g, T.top - 40 * g]], MIX.rust, { w: 16 * g, taper: 0.6, key: 'br2', knock: true });
  const L = [[0, 0, 1.0, MIX.green], [-125, 50, 0.6, { teal: 0.75, yellow: 1 }], [130, 40, 0.62, { teal: 0.55, yellow: 0.9 }], [0, -100, 0.62, { teal: 0.45, yellow: 1 }]];
  L.forEach(([dx, dy, s, tones], i) => {
    const k = TT < CUE.grow + i * 0.07 ? 0 : springMove(CUE.grow + i * 0.07, 0, 1, SPRING.playful); if (k <= 0.01) return;
    const rr = SC.crownR * s * k * Math.min(1, g + 0.2), cx = T.x + dx * g, cy = T.cy + dy * g;
    fill(rsBlob(cx, cy, rr, 'cr' + i), tones);
    if (i === 0) specks(cx - rr * 0.6, cy, cx + rr * 0.6, cy + rr * 0.6, 40, 'crs');
  });
  SC_FRUIT.forEach(([fx, fy], i) => {
    const k = SC_fruit(i); if (k <= 0.01) return;
    const x = T.x + fx, y = T.cy + fy;
    fill(circ(x, y, 30 * k), i % 3 === 2 ? MIX.yellow : MIX.coral);
    rim(x, y, 30 * k, 'frr' + i, { tones: MIX.pink, w: 5 });
    line(arcPts(x, y, 18 * k, Math.PI * 1.1, Math.PI * 1.45, 6), {}, { w: 5, taper: 0.4, knock: true, key: 'frh' + i });
  });
}
function rsSprout() {
  const s = SC_sprout(), g = SC_grow(); if (s <= 0.01 || g > 0.12) return;
  const x = SC.seedX, y = SC.ground - 20, hgt = 110 * s, lv = SC_leaves();
  line([[x, y], [x + 5, y - hgt * 0.5], [x, y - hgt]], MIX.green, { w: 10, key: 'stem', knock: true });
  for (const dir of [-1, 1]) { const a = -Math.PI / 2 + dir * (0.4 + 0.9 * lv), L = 30 + 34 * lv; fill(ell(x + Math.cos(a) * L * 0.55, y - hgt + Math.sin(a) * L * 0.55, L * 0.6, 15 + 6 * lv, a), MIX.green); }
}
function sceneMain() {
  const gy = SC_grow() > 0 ? clamp(SC_grow()) : 0;
  beginSheet();
  // ---- the far field: a coarse sky; the yellow plate floods up on the payoff
  printed(PITCH.field, { full: true }, () => {
    fill(rect(-80, -80, W + 160, H + 160), {
      teal: lin(0, 0, 0, 1200, [[0, 0.5], [1, 0.08]]),
      pink: lin(0, 300, 0, 1200, [[0, 0.02], [1, 0.25 + 0.15 * gy]]),
      yellow: lin(0, 200, 0, 1200, [[0, 0.1 + 0.3 * gy], [1, 0.6 + 0.3 * gy]]),
    });
    fill(circ(880, 400, 340), { yellow: rad(880, 400, 80, 340, [[0, 0.85], [1, 0]]) }, { over: true });
  });
  // ---- the world
  printed(PITCH.world, { shapes: true }, () => {
    fill(circ(880, 400, 80), MIX.orange); rim(880, 400, 80, 'sunrim', { tones: MIX.coral, w: 8 });
    line(arcPts(880, 400, 56, Math.PI * 1.1, Math.PI * 1.45, 8), {}, { w: 9, taper: 0.35, knock: true, key: 'sunhl' });
    // birds (life)
    for (let i = 0; i < 3; i++) { const x = mod(TT * 120 + i * 260, 1300) - 110, y = 560 + i * 50 + Math.sin(TT * 3 + i) * 10, up = (B + i) % 2 ? 14 : -6; line([[x - 24, y - up], [x, y + 3], [x + 24, y - up]], MIX.blue, { w: 6, taper: 0.3, amt: 0.6, key: 'bird' + i, knock: true }); }
    // hills: back (lilac), front (green), a striped field
    fill(hand([[-80, 1040], [220, 930], [480, 1000], [780, 900], [1160, 980], [1160, 1300], [-80, 1300]], 'h1', 2, 14), MIX.lilac);
    fill(hand([[-80, 1150], [300, 1080], [700, 1140], [1160, 1070], [1160, 1300], [-80, 1300]], 'h2', 2, 14), { teal: 0.7, yellow: 0.85 });
    for (let i = 0; i < 6; i++) line([[-80, 1140 + i * 16 - i * 4], [1160, 1080 + i * 18]], { teal: 0.9, yellow: 1 }, { w: 4, amt: 1, key: 'fr' + i, knock: true });
    // a water tower (life: its flag flaps)
    fill(rect(842, 960, 10, 120), MIX.dark); fill(rect(900, 960, 10, 120), MIX.dark);
    fill(rrect(820, 900, 110, 70, 10), MIX.teal);
    const fl = (B % 2) * 8; fill(poly([[875, 900], [875, 850], [915, 860 + fl], [875, 870]]), MIX.pink);
    // the soil cutaway: rust tints with specks, pebbles, roots
    fill(rect(-80, SC.ground - 20, W + 160, H), { teal: 0.25, pink: 0.55, yellow: 0.8 });
    fill(rect(-80, SC.ground + 200, W + 160, H), { teal: 0.4, pink: 0.65, yellow: 0.8 });
    specks(0, SC.ground, W, H, 120, 'soil');
    fill(rect(-80, SC.ground - 40, W + 160, 26), MIX.green);
    [[150, 1500, 34], [860, 1420, 26], [420, 1640, 40], [760, 1700, 30]].forEach(([x, y, r], i) => { fill(ell(x, y, r, r * 0.7), MIX.sky); line(arcPts(x, y, r * 0.55, Math.PI * 1.1, Math.PI * 1.5, 6), {}, { w: 5, knock: true, key: 'pbh' + i }); });
    { const wx = 300 + Math.sin(TT * 1.3) * 40, wy = 1560; line([[wx - 60, wy + Math.sin(TT * 5) * 8], [wx - 5, wy - 6], [wx + 50, wy - Math.sin(TT * 5) * 8]], MIX.pink, { w: 24, amt: 1, key: 'worm', knock: true }); fill(circ(wx + 44, wy - 10, 4), MIX.dark); }
    if (TT >= CUE.land) fill(ell(SC.seedX, SC.ground + 46, 18, 12, 0.3), MIX.dark);
    const ro = SC_roots(); if (ro > 0.01) SC_ROOTS.forEach((_, i) => line(subPath(SC_rootPts(i), clamp(ro * 1.2 - i * 0.08)), MIX.dark, { w: 10 - i, taper: 0.5, key: 'rt' + i, knock: true }));
    const m = SC_mound(); if (m > 0.01) fill(ell(SC.seedX, SC.ground - 22, 70 * m, 26 * m), MIX.rust);
    // the rain cloud and drops
    const c = SC_cloud();
    if (c > 0.01) { const cx = lerp(1250, SC.seedX, c), cy = SC.crownY - 110; [[-90, 10, 80], [0, -30, 100], [95, 12, 76]].forEach(([dx, dy, r], i) => fill(circ(cx + dx, cy + dy, r), { teal: 0.75, pink: 0.35, yellow: 0.15 })); specks(cx - 150, cy - 80, cx + 150, cy + 60, 30, 'cloud'); }
    SC_rain().forEach((d) => fill(hand([[d.x, d.y - 28], [d.x + 11, d.y], [d.x, d.y + 10], [d.x - 11, d.y]], 'dr' + d.i, 0.6, 6), MIX.teal));
    rsSprout();
    rsTree();
    const sd = SC_seed(); if (sd) fill(ell(sd.x, sd.y, 15, 10, sd.a), MIX.dark);
    // the hero
    const h = SC_hero(), cheer = TT >= CUE.cheer;
    risoHero(h.x, SC.ground - 112 * 1.32, 112, { key: 'hero', mood: h.mood === 'smile' ? 'smile' : h.mood, hop: SC.ground - h.y, arms: cheer ? [Math.PI * 0.85, Math.PI * 0.85] : TT < CUE.hop + 0.3 ? [0.35, Math.PI * 0.6] : [0.35, 0.35], look: TT > CUE.tilt && TT < CUE.grow ? [1, 0.6] : [0, 0] });
    if (TT < CUE.hop + 0.2) fill(ell(h.x + 112, h.y - 112 * 1.32 - 60, 15, 10, 0.4), MIX.dark);
  });
  endSheet();
  defer(() => {
    printTag(STYLE_TH, 70 + (typeW(STYLE_TH, 58) + 52) / 2, SAFE.top + 90, 58, { s: popS(0.15) });
    if (SC_capFrac() > 0) printCard(CAP_TH, CX, H - SAFE.bottom - 60, 56, { frac: SC_capFrac() });
    if (SC_title() > 0) printTag(STYLE_TH, CX, H - SAFE.bottom - 70, 92, { s: SC_title(), tones: MIX.pink });
  });
}
