// =====================================================================
//  ISOMETRIC showcase — product line art: constant hairlines, white faces, rounded slabs, one dark accent.
//  A plinth drops in, a pot, the cube hero tosses the seed (the accent), and the tree assembles as stacked
//  plates that drop in on springs. Also built with ISO_DARK for the dark-ground variant (9-isometric-dark).
// =====================================================================
const ERA_BG = [PAL.paper];
function pieceCam(era, t) {   // isometric: still, or a slow push of a few percent
  const z = 1 + 0.04 * EZ.io(seg(t, CUE.rain0, CUE.hush)) * (1 - EZ.io(seg(t, CUE.grow, CUE.grow + 0.6)));
  return z === 1 ? null : camOf({ z, p: [560, 1000], to: [560, 1000] });
}
const IV = { ox: 520, oy: 1170, u: 1 };
const PLT = { x: -260, y: -200, w: 500, d: 400 }, PZ = 18 + 6 + 16 + 6 + 20;
const TP = [110, -90];                 // the pot / tree position on the plinth
const HB = [-170, 120];                // the hero
const POT = { r: 58, h: 64 };
function isoScene() {
  setIso(IV);
  const dz = (i) => (1 - spring(TT, 0.05 + i * 0.08, { k: 160, damp: 0.6 })) * 220;
  isoPlates(PLT.x, PLT.y, 0, PLT.w, PLT.d, [{ h: 18, r: 48, dz: dz(0) }, { h: 16, gap: 6, inset: 12, r: 40, dz: dz(1) - dz(0) }, { h: 20, gap: 6, inset: 24, r: 34, dz: dz(2) - dz(1) }]);
  // background life on the plinth: a lamp post that toggles, a little bench of tiles
  isoCyl(-220, -160, PZ, 8, 150); lamp(faceOf([-220 - 14, -160 + 14, PZ + 170], [1, 0, 0], [0, 0, -1]), 14, 6, 12, blinkOn(TT, 1.0));
  isoGrid(3, 2, (i, j) => isoBox(130 + i * 34, 90 + j * 34, PZ, 28, 28, 6 + ((i + j + Math.floor(TT * 2)) % 3 === 0 ? 4 : 0), { r: 5, seg: 3, creaseC: PAL.inner }));
  // the pot drops in
  const pz = PZ + (1 - spring(TT, 0.35, { k: 150, damp: 0.6 })) * 260;
  if (TT > 0.35) { isoCyl(TP[0], TP[1], pz, POT.r, POT.h); isoCyl(TP[0], TP[1], pz + POT.h, POT.r + 8, 10); faceEll(faceOf([TP[0], TP[1], pz + POT.h + 10], [1, 0, 0], [0, 1, 0]), 0, 0, POT.r - 2, POT.r - 2, { fill: PAL.face, stroke: PAL.inner }); }
  const top = PZ + POT.h + 10;
  // soil mound: a low dome of rings
  const m = SC_mound(); if (m > 0.01) for (let k = 0; k < 3; k++) faceEll(faceOf([TP[0], TP[1], top + k * 4 * m], [1, 0, 0], [0, 1, 0]), 0, 0, (34 - k * 10) * m, (34 - k * 10) * m, { fill: PAL.face, stroke: PAL.inner });
  if (TT >= CUE.land && TT < CUE.sprout) { const p = isoP([TP[0], TP[1], top + 14]); ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, TAU); ctx.fillStyle = PAL.accent; ctx.fill(); }
  // the tree: a trunk that rises, crown plates that drop in on springs (back to front, bottom up)
  const g = SC_grow(), sp = SC_sprout();
  if (g > 0.001) {
    const th = 300 * Math.min(1.08, g);
    isoCyl(TP[0], TP[1], top, 16, th, { r: 16 });
    const L = [[300, 52, 0], [230, 46, 1], [150, 40, 2], [80, 32, 3]];
    let z = top + th - 30;
    L.forEach(([wsz, h, i]) => {
      const s = TT < CUE.grow + 0.1 + i * 0.1 ? 0 : spring(TT, CUE.grow + 0.1 + i * 0.1, { k: 140, damp: 0.55 }); if (s <= 0.01) { z += h + 10; return; }
      const zz = z + (1 - s) * 240;
      isoBox(TP[0] - wsz / 2, TP[1] - wsz / 2, zz, wsz, wsz, h, { r: wsz * 0.32 });
      // fruit on the two faces we see, as hairline spheres
      SC_FRUIT.slice(i * 2, i * 2 + 2).forEach((_, j) => {
        const fi = i * 2 + j, k = SC_fruit(fi); if (k <= 0.01) return;
        const a = [0.2, 1.3][j], p = isoP([TP[0] + Math.cos(a) * wsz * 0.5, TP[1] + Math.sin(a) * wsz * 0.5, zz + h * 0.5]);
        ctx.beginPath(); ctx.arc(p[0], p[1], 15 * k, 0, TAU); ctx.fillStyle = fi === 7 ? PAL.accent : PAL.face; ctx.fill(); hair(PAL.edge); ctx.stroke();
        ctx.beginPath(); ctx.arc(p[0] - 4 * k, p[1] - 4 * k, 5 * k, Math.PI, Math.PI * 1.5); hair(PAL.inner); ctx.stroke();
      });
      z += h + 10;
    });
  } else if (sp > 0.01) {
    // the sprout: a stem and two lens leaves standing in the x-z plane
    const hgt = 70 * sp, lv = SC_leaves();
    line3([[TP[0], TP[1], top], [TP[0], TP[1], top + hgt]], PAL.edge);
    for (const dir of [-1, 1]) {
      const a = dir * (0.5 + 0.7 * lv), L = 26 + 26 * lv, n = 14, P = [];
      for (let k = 0; k <= n; k++) { const q = k / n; P.push([q, Math.sin(q * Math.PI) * 0.25]); }
      for (let k = n; k >= 0; k--) { const q = k / n; P.push([q, -Math.sin(q * Math.PI) * 0.15]); }
      polyPath(P.map(([q, w]) => isoP([TP[0] + dir * q * L * Math.cos(0.5) - w * L * 0.3, TP[1] - dir * q * L * 0.2, top + hgt + q * L * Math.sin(Math.abs(a)) * 0.6 + w * L])), true);
      ctx.fillStyle = PAL.face; ctx.fill(); hair(PAL.edge); ctx.stroke();
    }
  }
  // the rain cloud: a rounded slab that slides in, hairline rain beneath
  const c = SC_cloud();
  if (c > 0.01) {
    const cx = TP[0] + (1 - c) * 400, cy = TP[1] - (1 - c) * 400, cz = 470;
    isoBox(cx - 110, cy - 70, cz, 220, 140, 40, { r: 60 });
    isoBox(cx - 60, cy - 50, cz + 40, 120, 100, 26, { r: 46 });
    if (TT > CUE.rain0 && TT < CUE.rain1 + 0.3) for (let i = 0; i < 10; i++) {
      const R = RNG('ir', i), x = cx - 80 + R.f() * 160, y = cy - 50 + R.f() * 100, ph = mod(TT * 1.8 + R.f(), 1), z0 = cz - ph * (cz - top);
      line3([[x, y, z0], [x, y, z0 - 26]], PAL.edge);
    }
  }
  // the seed in flight: the accent dot on a 3D parabola
  const sd = SC_seed();
  if (sd) { const u = seg(TT, CUE.hop + 0.2, CUE.land), p = isoP([lerp(HB[0], TP[0], u), lerp(HB[1], TP[1], u), lerp(PZ + 150, top + 14, u) + 220 * 4 * u * (1 - u)]); ctx.beginPath(); ctx.arc(p[0], p[1], 8, 0, TAU); ctx.fillStyle = PAL.accent; ctx.fill(); }
  // the hero: the cube bot hops (toss, cheer x2) and looks at the pot
  cubeBot(HB[0], HB[1], PZ, 120, { key: 'bot', hop: [CUE.hop, CUE.cheer, CUE.cheer + 0.55], look: TT > CUE.tilt ? 1 : 0.4 });
}
function sceneMain() {
  fillAll(PAL.paper);
  isoScene();
  const f = () => {
    isoTagNow('01', STYLE_TH);
    const cap = (str, a, sz, col) => {
      if (a <= 0.001) return;
      const y = H - SAFE.bottom - 60;
      ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = `400 ${sz}px ${SANS}`; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(str, CX, y + (1 - a) * 18);
      polyPath([[CX - 22, y - sz * 1.25], [CX + 22, y - sz * 1.25]], false); hair(PAL.edge); ctx.stroke(); ctx.restore();
    };
    if (TT >= CUE.cap && TT < CUE.title) cap(CAP_TH, spring(TT, CUE.cap, { k: 120, damp: 0.8 }), 54, PAL.text);
    if (TT >= CUE.title) cap(STYLE_TH, spring(TT, CUE.title, { k: 120, damp: 0.8 }), 84, PAL.accent);
  };
  if (DEFER) DEFER.push(f); else f();
}
