// Style showcase, 3D toon: "ปลูกเมล็ด -> ต้นไม้ใหญ่" — the same 9 s cue sheet as the 2D pieces (kit/showcase/_shared/head.html),
// at 30 fps. Seconds: hop 1.0 | land 1.75 | mound 2.0 | cloud 2.5 | rain 3.0-4.5 | sprout 4.0 | leaves 4.75 | tilt 5.0 |
// hush 6.0 | GROW 6.5 | fruit 7.0+ | cheer 7.0 | caption 7.0 | title 8.0
import { clamp, lerp, ramp, M, camFromKeys, idle, blinkAt, q } from './motion.js';
export const FPS = 30, TOTAL = 270;
const S = (s) => Math.round(s * FPS);
export const CUE = { hop: 1.0, land: 1.75, mound: 2.0, cloud: 2.5, rain0: 3.0, rain1: 4.5, sprout: 4.0, leaves: 4.75, tilt: 5.0, hush: 6.0, grow: 6.5, fruit: 7.0, cheer: 7.0, cap: 7.0, title: 8.0 };
export const STYLE_TH = 'การ์ตูนสามมิติ', CAP_TH = 'ค่อย ๆ โต';
export const SHOTS = [{ id: 'all', a: 0, b: TOTAL - 1, light: 'day' }];
export const shotAt = () => SHOTS[0];

// ---- stage (metres): the hero front-left, the pot / tree behind it to the right
export const HERO = [-1.3, 0, 1.3], TREE = [0.75, 0, -0.6];
const t = (f) => f / FPS;
const pop = (f, s, d = 0.35) => (t(f) < s ? 0 : M.back(clamp((t(f) - s) / d)));
const springT = (f, s, freq = 1.6, damp = 4.5) => (t(f) < s ? 0 : M.spring(t(f) - s, freq, damp));

// ---- lights
export const LIGHTS = {
  day: { az: 130, el: 42, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.2, sun: '#fff1dc', sunI: 2.5, fog: '#cfe0f2', fogNear: 40, fogFar: 420,
    skyTop: '#4a8ad8', skyHor: '#cfe4f6', sat: 1.12, vig: 0.2, shadowExt: 9 },
};
export const lightFor = (S_, f) => {
  const L = { ...LIGHTS.day }, rain = clamp(ramp(t(f), CUE.cloud, CUE.rain0)) * (1 - clamp(ramp(t(f), CUE.rain1, CUE.rain1 + 0.8)));
  if (rain > 0) { L.sunI = lerp(2.5, 1.4, rain); L.hemi = lerp(1.2, 1.05, rain); }
  return L;
};

// ---- camera: a medium on the hero, a slow push to the sprout while we wait, a whip back to the wide on the payoff
const K = [
  { f: 0, pos: [-0.75, 1.6, 7.8], look: [-0.55, 1.25, 0], fov: 42 },
  { f: S(2.6), pos: [-0.3, 1.7, 7.4], look: [-0.2, 1.35, 0], fov: 42 },
  { f: S(6.0), pos: [0.5, 1.15, 3.6], look: [0.6, 0.8, -0.6], fov: 38 },
  { f: S(6.45), pos: [0.55, 1.12, 3.45], look: [0.6, 0.8, -0.6], fov: 37.5 },
  { f: S(7.3), pos: [0.15, 2.4, 9.6], look: [0.15, 2.35, -0.3], fov: 40, ease: 'easeOut' },
  { f: TOTAL - 1, pos: [0.1, 2.45, 9.2], look: [0.15, 2.4, -0.3], fov: 39.5 },
];
export const camAt = (f) => camFromKeys(K, f, { creep: 0, kicks: [{ f: S(CUE.grow), a: 0.04 }, { f: S(CUE.cheer + 0.45), a: 0.02 }] });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f), push = clamp(ramp(t(f), CUE.rain0, CUE.hush)) * (1 - clamp(ramp(t(f), CUE.grow, CUE.grow + 0.5)));
  return { focus: dist(C.pos, push > 0.3 ? [TREE[0], 0.4, TREE[2]] : [HERO[0], 1.4, HERO[2]]), cinf: lerp(4, 11, push) };
};

// ---- world state: everything the 3D props need, pure functions of f
export const worldAt = (f) => {
  const s = t(f), W = {};
  // the seed: from the hero's hand to the pot, on a parabola
  if (s > CUE.hop + 0.2 && s < CUE.land) {
    const u = (s - CUE.hop - 0.2) / (CUE.land - CUE.hop - 0.2), a = [HERO[0] + 0.45, 1.5, HERO[2]], b = [TREE[0], 0.5, TREE[2]];
    W.seed = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 1.1 * 4 * u * (1 - u), lerp(a[2], b[2], u)];
  }
  W.mound = pop(f, CUE.mound);
  W.cloud = M.easeOut(clamp(ramp(s, CUE.cloud, CUE.cloud + 0.6))) * (1 - M.smooth(clamp(ramp(s, CUE.rain1 + 0.3, CUE.rain1 + 1.1))));
  W.sprout = s < CUE.sprout ? 0 : springT(f, CUE.sprout, 1.6, 4);
  W.leaves = s < CUE.leaves ? 0 : springT(f, CUE.leaves, 1.8, 4);
  W.grow = s < CUE.grow ? 0 : springT(f, CUE.grow, 1.1, 3.6);
  W.crown = [0, 1, 2, 3, 4].map((i) => (s < CUE.grow + 0.12 + i * 0.07 ? 0 : springT(f, CUE.grow + 0.12 + i * 0.07, 1.5, 4)));
  W.fruit = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => pop(f, CUE.fruit + i * 0.12, 0.3));
  W.t = s;
  return W;
};

// ---- actors (2D cards): the hero (a farmer in the Roman-era cast)
const hop = (s, s0, h) => { const u = (s - s0) / 0.45; return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };
export const actorsAt = (f, T) => {
  const s = t(f), id = idle(f, 4), out = [];
  const y = hop(s, CUE.hop, 0.22) + hop(s, CUE.cheer, 0.45) + hop(s, CUE.cheer + 0.55, 0.3);
  const cheer = s >= CUE.cheer, toss = s >= CUE.hop - 0.1 && s < CUE.hop + 0.35, wait = s >= CUE.tilt && s < CUE.grow;
  const expr = s >= CUE.grow ? (cheer ? 'laugh' : 'shock') : s >= CUE.sprout && s < CUE.sprout + 0.7 ? 'grin' : wait ? 'nervous' : 'neutral';
  const o = { seed: 4, expr, blink: blinkAt(f, 4), look: wait || s > CUE.land ? 0.6 : 0.2, facing: 0.35,
    L: cheer ? 'up' : 'hang', R: cheer ? 'up' : toss ? 'reach' : 'hip', lift: toss ? q(clamp((s - CUE.hop + 0.1) / 0.3), 1) : 0,
    tilt: q(id.tilt + (wait ? 4 : 0), 1), headTilt: q(id.headTilt + (wait ? 6 : 0), 1), bob: q(id.bob, 3) };
  out.push({ key: 'hero' + JSON.stringify(o), draw: (p) => T.romanFront(p, 'civA', o), x: HERO[0], y: HERO[1] + y, z: HERO[2], s: 0.92, ground: 0 });
  return out;
};
// ---- 2D effects: rain drops, a burst on the payoff
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const s = t(f), out = [];
  if (s > CUE.rain0 && s < CUE.rain1 + 0.4) for (let i = 0; i < 12; i++) {
    const ph = ((s - CUE.rain0) * 2.2 + i * 0.137) % 1, x = TREE[0] - 0.45 + ((i * 0.618) % 1) * 0.9, z = TREE[2] - 0.5 + ((i * 0.37) % 1) * 1.0;
    out.push(FX('drop', (p) => T.fxDrip(p), [x, 1.95 - ph * 1.4, z], 0.11));
  }
  if (s >= CUE.grow && s < CUE.grow + 0.6) { const k = q((s - CUE.grow) / 0.6, 2); out.push(FX('burst' + k, (p) => T.fxBurst(p, k, '#fff3b0', 12), [TREE[0], 0.6, TREE[2] + 0.4], 2.6)); }
  if (s >= CUE.cheer + 0.2 && s < CUE.cheer + 1.2) { const k = q((s - CUE.cheer - 0.2) / 1.0, 2); out.push(FX('stars' + k, (p) => T.fxStars(p, k), [HERO[0], 2.0, HERO[2] + 0.1], 0.9)); }
  return out;
};
