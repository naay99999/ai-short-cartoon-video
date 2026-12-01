FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };

// ---------------- Roman-era cast (our own designs), built on the Pen / blob / face helpers above ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
  // ---- 1965 sugar story cast ----
  baron: { tunic: "#4a3560", skin: "#f5c9a0", tophat: true, moustache: "#2b211c", stout: true, tie: "#c8a03a", vest: "#efe0b8", coatLen: 0.22 },
  sciA: { tunic: "#f4f2ec", skin: "#f5c9a0", hair: "#3b2a20", glasses: true, tie: "#3f6a8f", coatLen: 0.62 },
  sciB: { tunic: "#f4f2ec", skin: "#ecd0b6", glasses: true, tie: "#8f3f3f", coatLen: 0.62, stout: true, tufts: "#8a8a86" },
  sciC: { tunic: "#f4f2ec", skin: "#c99067", hair: "#9a9a96", glasses: true, tie: "#4f7a3a", coatLen: 0.62, moustache: "#9a9a96" },
  doctor: { tunic: "#f4f2ec", skin: "#f5c9a0", hair: "#5a3b2a", mirror: true, tie: "#2f4f7a", coatLen: 0.62 },
  manA: { tunic: "#5f7fa8", skin: "#f5c9a0", hair: "#5a3b2a", tie: "#2b2430" },
  manB: { tunic: "#8a6a3b", skin: "#c99067", hair: "#1e1714", stout: true, tie: "#b8282b" },
  ladyA: { tunic: "#e0b04a", skin: SKIN, hair: "#8a3b22", dress: "#d0607a" },
  ladyB: { tunic: "#7aa6a0", skin: "#ecd0b6", hair: "#2b211c", dress: "#4f8a9a" },
  worker: { tunic: "#3f6a6f", skin: "#f5c9a0", cap: "#e8e4dc", apron: "#f4f2ec" },
  researcher: { tunic: "#6a8f5a", skin: "#f5c9a0", hair: "#2b211c", glasses: true, dress: "#4a5f7a" },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0, sit = false } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = sit ? 0.62 : 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  // ---- legs ----
  const dress = !!O.dress;
  if (sit) for (const side of [-1, 1]) { // seated: thighs toward the camera (short), shins down
    const hx = cx + side * 16 * u, kx = cx + side * 30 * u, ky = hipY + 0.16 * HH, fx = cx + side * 34 * u, fy = sole - 4 * u;
    p.stroke(curve([hx, hipY], [(hx + kx) / 2, (hipY + ky) / 2 + 2 * u], [kx, ky]), 6.4 * u, legCol); p.stroke([[kx, ky], [fx, fy]], 5.8 * u, legCol);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK); p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, "#2b2430");
  }
  for (const side of sit ? [] : [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const sandal = O.helmet ? LEATHER : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
    if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "sip": return { pts: [s, [X(14), s[1] + 0.3 * HH], [cx + side * (0.2 * H.a), hc + 0.55 * H.b]], front: true };
      case "hold": return { pts: [s, [X(10), s[1] + 0.32 * HH], [X(16), s[1] + 0.3 * HH]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const cl = O.coatLen ?? 0.3;
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + (1.0 + cl * 0.3) * T.a, torsoBot + cl * HH], [tcx - (1.0 + cl * 0.3) * T.a, torsoBot + cl * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.coatLen > 0.4) p.stroke([[tcx, torsoBot - 0.15 * HH], [tcx, torsoBot + cl * HH]], 1.6 * u);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#e2c27a", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
      if (O.tie) { // shirt V, tie, lapels (suits and lab coats)
        const vb = chin + 0.42 * HH;
        p.poly([[tcx - 0.34 * T.a, chin - 0.02 * HH], [tcx + 0.34 * T.a, chin - 0.02 * HH], [tcx, vb]], O.vest || "#fbfaf6", 1.6 * u);
        p.poly([[tcx - 5 * u, chin + 0.03 * HH], [tcx + 5 * u, chin + 0.03 * HH], [tcx + 6.5 * u, vb - 0.06 * HH], [tcx, vb + 0.02 * HH], [tcx - 6.5 * u, vb - 0.06 * HH]], O.tie, 1.6 * u);
        for (const sd of [-1, 1]) p.poly([[tcx + sd * 0.36 * T.a, chin - 0.02 * HH], [tcx + sd * 0.06 * T.a, vb + 0.02 * HH], [tcx + sd * 0.5 * T.a, chin + 0.22 * HH]], mul(O.tunic, [0.86, 0.86, 0.9]), 1.6 * u);
        if (O.coatLen > 0.4) for (const sd of [-1, 1]) p.poly(rrect(tcx + sd * 0.55 * T.a - 9 * u, torsoBot - 0.36 * HH, tcx + sd * 0.55 * T.a + 9 * u, torsoBot - 0.26 * HH, 2 * u), mul(O.tunic, [0.9, 0.9, 0.94]), 1.4 * u);
        else for (let i = 0; i < 2; i++) p.dot(tcx + 0.12 * T.a, vb + (0.08 + i * 0.12) * HH, 2.2 * u, "#e8c45a");
      }
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.tophat) hatOn(p, { hat: "tophat", jacket: "#b8282b" }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.tufts) { for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.12 * H.b, 0.2 * H.a, 0.28 * H.b, O.tufts, 3 * u); p.stroke(ellPts(cx - 0.3 * H.a, hc - 0.7 * H.b, 0.2 * H.a, 0.1 * H.b, 200, 320, 0, 10), 4 * u, "#ffffff55"); }
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.glasses) { const fx = cx + 7 * u * facing; for (const s of [-1, 1]) p.ell(fx + s * 13 * u, hc, 10.5 * u, 9 * u, "#ffffff30", 2.6 * u); p.arc(fx, hc - 1 * u, 3 * u, 2 * u, 200, 340, 2.2 * u); }
  if (O.mirror) { p.band([[cx - H.a * 1.0, hc - 0.5 * H.b], [cx + H.a * 1.0, hc - 0.5 * H.b]], "#3a3a42", 4 * u, 1.2 * u); p.ell(cx - 6 * u, hc - 0.52 * H.b, 15 * u, 15 * u, "#dfe6ee", 3 * u); p.ell(cx - 6 * u, hc - 0.52 * H.b, 4 * u, 4 * u, "#3a3a42", 0); }
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  p.rot = null;
  if (opts.cup) { const [hx, hy] = arms[1].pts[2]; p.poly(rrect(hx - 14 * u, hy - 22 * u, hx + 14 * u, hy + 4 * u, 5 * u), "#f4f2ec", 2.4 * u); p.stroke([[hx - 14 * u, hy - 22 * u], [hx + 14 * u, hy - 22 * u]], 2 * u, "#c8a03a");
    p.ell(hx, hy + 6 * u, 22 * u, 4 * u, "#f4f2ec", 2.2 * u); p.arc(hx + 16 * u, hy - 10 * u, 6 * u, 7 * u, 270, 450, 2.4 * u); }
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Kanit, sans-serif"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const faceY = (key, seed = 3, sit = false) => { const O = OUTFITS[key], H = headBlob(seed, 118, 0), HH = 2 * H.b; return (975 - (sit ? 0.62 : 1.38) * HH - (O.stout ? 1.12 : 1.08) * HH - H.b) ; };
export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };

// ---------------- props + special characters for the sugar story ----------------
const BUTTER = "#f6d860", WRAP = "#f4f2ec";
/** butter block character: yellow brick body with a paper wrapper, face, stick arms/legs. opts: expr, blink, look, placard, L, R, bob, tilt */
export const butterFront = (p, opts = {}) => {
  const { expr = "nervous", blink = 0, look = 0, placard = null, L = "hang", R = "hang", bob = 0, tilt = 0, sad = false } = opts;
  const u = 2.36, light = rad(-120), thick = thickAngle(light), ow = 5 * u, cx = 300, sole = 975;
  const top = 520 - bob * 300, bot = 840 - bob * 300, w = 120;
  const legCol = mix(BUTTER, INK, 0.6);
  for (const s of [-1, 1]) { p.stroke([[cx + s * 40, bot - 10], [cx + s * 46, sole - 8]], 5.8 * u, legCol); footStroke(p, [cx + s * 44, sole - 6], [cx + s * 66, sole - 4], 7.5 * u, "#5a3b2a"); }
  p.rot = tilt ? [rad(tilt), cx, bot] : null;
  const body = rrect(cx - w, top, cx + w, bot, 26);
  const armY = top + 150, armCol = mix(BUTTER, INK, 0.55);
  const arm = (s, pose) => pose === "up" ? [[cx + s * w, armY], [cx + s * (w + 40), armY - 90], [cx + s * (w + 30), armY - 190]]
    : pose === "hold" ? [[cx + s * w, armY], [cx + s * (w + 30), armY + 50], [cx + s * 50, armY + 90]]
    : pose === "cheek" ? [[cx + s * w, armY], [cx + s * (w + 40), armY - 40], [cx + s * (w - 10), top + 110]]
    : [[cx + s * w, armY], [cx + s * (w + 22), armY + 80], [cx + s * (w + 18), armY + 170]];
  for (const [s, pose] of [[-1, L], [1, R]]) if (pose !== "hold") { const a = arm(s, pose); p.stroke(curve(a[0], a[1], a[2]), 5.2 * u, armCol); p.dot(a[2][0], a[2][1], 5.5 * u); }
  p.gradFill(body, BUTTER, mul(BUTTER, [0.78, 0.7, 0.62]), light, 0.25);
  p.clip(body, () => {
    p.poly([[cx - w - 4, bot - 120], [cx + w + 4, bot - 140], [cx + w + 4, bot + 4], [cx - w - 4, bot + 4]], WRAP, 2 * u);
    p.band([[cx - w - 4, bot - 70], [cx + w + 4, bot - 84]], "#3f6aa8", 26, 2 * u);
    for (let i = 0; i < 4; i++) p.stroke([[cx - w + 20 + i * 60, bot - 118 - i * 5], [cx - w + 40 + i * 60, bot - 100 - i * 5]], 1.6 * u, "#c9c4bb");
    p.ell(cx - 50, top + 40, 40, 14, "#fff2b0", 0);
  });
  p.inkRing(body, ow, thick);
  for (const [s, pose] of [[-1, L], [1, R]]) if (pose === "hold") { const a = arm(s, pose); p.stroke(curve(a[0], a[1], a[2]), 5.2 * u, armCol); }
  faceFront(p, cx, top + 110, 100 * u, expr, 0, look, lidOf(blink), false, BUTTER, null, false);
  if (sad) p.ell(cx + 70, top + 70, 3 * u, 5 * u, "#9fd4ff", 2 * u);
  p.rot = null;
  if (placard) { // mugshot board held at the chest
    const by = top + 230, bp = rrect(cx - 150, by, cx + 150, by + 120, 6);
    p.poly(bp, "#1f1f26", 3 * u); p.poly(rrect(cx - 138, by + 12, cx + 138, by + 108, 4), null, 1.2 * u);
    const g = p.g; g.save(); g.fillStyle = "#f4f2ec"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "700 46px Kanit, sans-serif"; g.fillText(placard[0], cx, by + 40); g.font = "700 30px Kanit, sans-serif"; g.fillText(placard[1], cx, by + 86); g.restore();
    for (const s of [-1, 1]) p.dot(cx + s * 50, by + 112, 5.5 * u);
  }
};
/** cartoon heart; k = crack 0..1 */
export const heartCard = (p, k = 0) => {
  const u = 2.36, cx = 300, cy = 560, pts = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 2, x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push([cx + x * 11, cy - y * 11]); }
  const light = rad(-120);
  p.gradFill(pts, "#e2404a", "#8f1f2c", light, 0.2); p.inkRing(pts, 5 * u, thickAngle(light));
  p.ell(cx - 80, cy - 70, 34, 18, "#ff8a8a", 0, 0, 360, -30);
  if (k > 0) { const z = [[cx + 10, cy - 120], [cx - 20, cy - 60], [cx + 25, cy - 10], [cx - 15, cy + 50], [cx + 10, cy + 110]]; const n = Math.max(2, Math.ceil(k * z.length)); p.stroke(z.slice(0, n), 5 * u); }
};
/** money bag with $ */
export const bagCard = (p) => {
  const u = 2.36, light = rad(-120), cx = 300;
  const b = blobPts(cx, 760, { a: 170, b: 190, nTop: 2.2, nBot: 2.4, egg: 0.3, asym: 0, rot: 0, noise: 0.01, seed: 4 });
  p.gradFill(b, "#c9a46a", "#8a6a3b", light, 0.25); p.inkRing(b, 5 * u, thickAngle(light));
  p.poly([[cx - 60, 560], [cx + 60, 560], [cx + 90, 470], [cx - 90, 470]], "#c9a46a", 4 * u); p.band([[cx - 66, 566], [cx + 66, 566]], "#7a4a2a", 18, 2 * u);
  const g = p.g; g.save(); g.font = "900 230px Kanit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "#241726"; g.strokeText("$", cx, 790); g.fillStyle = "#3f7a3a"; g.fillText("$", cx, 790); g.restore();
};
/** price tag "$6,500" on a string */
export const tagCard = (p, text) => {
  const u = 2.36; p.stroke([[300, 380], [300, 480]], 2 * u);
  const t = [[200, 480], [400, 480], [440, 560], [400, 640], [200, 640]]; p.poly(t, "#f4ecd0", 3.5 * u); p.ell(222, 560, 9, 9, "#241726", 0);
  const g = p.g; g.save(); g.font = "800 70px Kanit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#241726"; g.fillText(text, 318, 562); g.restore();
};
/** eraser */
export const eraserCard = (p) => { const u = 2.36; p.poly(rrect(160, 470, 440, 600, 18), "#f08aa0", 4 * u); p.poly(rrect(300, 470, 440, 600, 18), "#3f6aa8", 4 * u); p.stroke([[170, 505], [290, 505]], 2 * u, "#ffffff88"); };
/** a letter / sheet of paper */
export const letterCard = (p, seed = 1) => { const u = 2.36; p.poly([[190, 380], [410, 370], [420, 660], [200, 670]], "#efe4c4", 3 * u); for (let i = 0; i < 6; i++) p.stroke([[220, 420 + i * 38], [380 - (i === 5 ? 80 : (seed * 13 + i * 29) % 40), 416 + i * 38]], 1.8 * u, "#6a5a4a"); };
/** sugar cube */
export const cubeCard = (p) => { const u = 2.36; p.poly([[220, 520], [380, 520], [380, 680], [220, 680]], "#fbfaf6", 4 * u); p.poly([[220, 520], [270, 470], [430, 470], [380, 520]], "#ffffff", 4 * u); p.poly([[380, 520], [430, 470], [430, 630], [380, 680]], "#d9dce6", 4 * u); for (let i = 0; i < 8; i++) p.dot(235 + (i * 37) % 130, 540 + (i * 53) % 120, 4, "#e4e6ee"); };
/** sound rings from a talking journal ("argues"); t 0..1 loop */
export const fxVoice = (p, t, word) => {
  const g = p.g; g.save();
  for (let i = 0; i < 3; i++) { const k = (t + i / 3) % 1; g.globalAlpha = 1 - k; p.arc(160, 500, 60 + k * 220, 90 + k * 260, 300, 420, 7 + 6 * (1 - k)); }
  g.globalAlpha = Math.min(1, t * 3) * (t < 0.85 ? 1 : (1 - t) / 0.15); g.font = "800 90px Kanit, sans-serif"; g.textAlign = "center"; g.lineWidth = 16; g.lineJoin = "round";
  g.strokeStyle = "#241726"; g.strokeText(word, 400, 300 - t * 80); g.fillStyle = "#ffe36a"; g.fillText(word, 400, 300 - t * 80); g.restore();
};
/** falling sugar grains column (t phase) */
export const fxGrains = (p, t) => { for (let i = 0; i < 70; i++) { const y = ((i * 37 + t * 900) % 900) + 60, x = 300 + Math.sin(i * 7.1) * (20 + y * 0.04); p.ell(x, y, 7, 7, "#ffffff", 2.2); } };
/** an empty lab coat draped on a chair back (no one inside) */
export const coatCard = (p, seed = 0) => {
  const u = 2.36, light = rad(-120), thick = thickAngle(light), ow = 5 * u, cx = 300, C = "#f4f2ec", D = mul(C, SH_CLOTH);
  const body = [[cx - 95, 540], [cx - 40, 505], [cx + 40, 505], [cx + 95, 540], [cx + 112, 900], [cx - 112, 900]];
  for (const s of [-1, 1]) { const sl = [[cx + s * 92, 545], [cx + s * 128, 600], [cx + s * 132, 820], [cx + s * 104, 826], [cx + s * 98, 640]]; p.gradFill(sl, C, D, light, 0.3); p.inkRing(sl, ow * 0.8, thick); }
  p.gradFill(body, C, D, light, 0.3);
  p.clip(body, () => {
    p.poly([[cx - 40, 505], [cx + 40, 505], [cx, 640]], "#3a3442", 0); // empty collar: dark inside
    for (const s of [-1, 1]) p.poly([[cx + s * 40, 505], [cx + s * 6, 650], [cx + s * 70, 580]], mul(C, [0.9, 0.9, 0.94]), 1.6 * u);
    p.stroke([[cx, 650], [cx, 900]], 1.6 * u);
    for (const s of [-1, 1]) p.poly(rrect(cx + s * 60 - 22, 720, cx + s * 60 + 22, 750, 4), mul(C, [0.9, 0.9, 0.94]), 1.4 * u);
    p.stroke([[cx - 52, 712], [cx - 44, 680]], 2.2 * u, ["#3f6a8f", "#8f3f3f", "#4f7a3a"][seed % 3]); // a pen left in the pocket
  });
  p.inkRing(body, ow, thick);
};
