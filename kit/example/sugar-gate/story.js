// Shot plan for "ไขมันโดนใส่ร้าย" (sugar-gate) — timed to voice.mp3 (52.43 s, 1573 f @30, Paxa khanomkrok).
// Phrases (frames): 0-52 ไขมันที่คุณกลัวมาทั้งชีวิต | 65-119 โดนคนขายน้ำตาลใส่ร้าย | 129-168 ปีหนึ่งเก้าหกห้า | 181-229 หมออเมริกาเริ่มชี้ว่า |
// 240-287 น้ำตาลทำให้หัวใจวาย | 299-360 คนขายน้ำตาลจะออกมาเถียงเอง | 370-404 ก็ไม่มีใครเชื่อ | 417-473 งั้นก็จ้างคนที่ทุกคนเชื่อสิ |
// 487-531 นักวิทยาศาสตร์สามคน | 541-601 ค่าจ้างหกพันห้าร้อยดอลลาร์ | 606-636 โจทย์มีข้อเดียว | 646-687 หาผู้ร้ายตัวใหม่ให้หน่อย |
// 698-733 ปีหนึ่งเก้าหกเจ็ด | 744-782 วารสารแพทย์ประกาศ | 794-835 ตัวการคือไขมัน | 845-887 ส่วนชื่อคนจ่ายเงิน | 894-919 ไม่มีสักบรรทัด |
// 935-977 โลกเลยกลัวไขมัน | 986-1032 โรงงานแห่ทำของโลว์แฟต | 1048-1080 พอไขมันหาย | 1086-1113 รสก็หาย | 1118-1156 เลยเติมน้ำตาลแทน |
// 1166-1206 ห้าสิบปีต่อมา | 1217-1262 มีคนไปเจอจดหมายเก่า | 1273-1301 ความลับแตก | 1315-1349 แต่ทั้งสามคน | 1355-1392 เสียชีวิตไปหมดแล้ว |
// 1406-1476 คนขายน้ำตาลไม่ต้องเถียงเองสักคำ | 1486-1528 เพราะมีคนเถียงแทนให้ | 1531-1568 ตั้งห้าสิบปี
import { M as E, camFromKeys, idle, blinkAt, walk, q, clamp, lerp, lerp3, ramp } from './motion.js';
export const FPS = 30, TOTAL = 1573, DECK = 0;
export const SHOTS = [
  { id: 'hook', a: 0, b: 126, light: 'night' },
  { id: 'y65', a: 127, b: 236, light: 'day' },
  { id: 'heart', a: 237, b: 296, light: 'day' },
  { id: 'argue', a: 297, b: 414, light: 'day' },
  { id: 'hire', a: 415, b: 538, light: 'office' },
  { id: 'pay', a: 539, b: 643, light: 'office' },
  { id: 'villain', a: 644, b: 695, light: 'night' },
  { id: 'journal', a: 696, b: 842, light: 'office' },
  { id: 'noname', a: 843, b: 932, light: 'office' },
  { id: 'fear', a: 933, b: 983, light: 'day' },
  { id: 'lowfat', a: 984, b: 1045, light: 'day' },
  { id: 'sugar', a: 1046, b: 1164, light: 'day' },
  { id: 'letters', a: 1165, b: 1312, light: 'night' },
  { id: 'gone', a: 1313, b: 1403, light: 'golden' },
  { id: 'twist', a: 1404, b: 1572, light: 'golden' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
export const smooth = E.smooth;

// ---------- lights ----------
export const LIGHTS = {
  day: { az: 70, el: 48, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 60, fogFar: 700,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, vig: 0.2, shadowExt: 14 },
  office: { az: 62, el: 52, sky: '#fff0dc', ground: '#6a5040', hemi: 1.35, sun: '#fff0d8', sunI: 1.7, fog: '#e8d8c0', fogNear: 80, fogFar: 400,
    skyTop: '#c8b8a0', skyHor: '#e8d8c0', sat: 1.06, gain: '#fff6ea', vig: 0.24, shadowExt: 7 },
  night: { az: 85, el: 62, sky: '#6a78b8', ground: '#202034', hemi: 0.7, sun: '#d8e0ff', sunI: 1.9, fog: '#1a1e30', fogNear: 40, fogFar: 200,
    skyTop: '#0e1426', skyHor: '#26304a', sat: 1.0, gain: '#d4dcff', vig: 0.42, shadowExt: 6 },
  golden: { az: 48, el: 14, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.6, fog: '#f0b88c', fogNear: 60, fogFar: 400,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sat: 1.12, gain: '#fff2e2', vig: 0.3, shadowExt: 7 },
};
export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'hook' && f >= 66) { L.sunI = 1.2; L.hemi = 0.5; } // baron stands in the dark
  if (S.id === 'twist' && f >= 1486) { const k = E.smooth(ramp(f, 1486, 1500)); L.sunI = lerp(2.6, 2.0, k); L.vig = lerp(0.3, 0.45, k); }
  return L;
};
const TINT = { day: '#ffffff', office: '#fff4e6', night: '#b4bce4', golden: '#ffe2c8' };

// ---------- cameras ----------
const OX = 100, LX = 200, FXX = 300, AX = 400;
const CAMS = {
  hook: [
    { f: 0, pos: [LX + 0.1, 0.92, 1.05], look: [LX, 0.74, -1.0], fov: 34 },
    { f: 58, pos: [LX + 0.05, 0.9, 0.8], look: [LX, 0.74, -1.0], fov: 32 },
    { f: 70, pos: [LX + 1.4, 1.45, 0.75], look: [LX + 2.9, 1.42, -1.5], fov: 30, ease: 'easeOut' },
    { f: 126, pos: [LX + 1.55, 1.46, 0.45], look: [LX + 2.9, 1.44, -1.5], fov: 28 },
  ],
  y65: [
    { f: 127, pos: [-3.9, 7.6, 3.0], look: [-3.9, 10.3, -9], fov: 40 },
    { f: 160, pos: [-4.1, 7.2, 2.9], look: [-3.9, 10.1, -9], fov: 39 },
    { f: 200, pos: [-6.4, 1.6, 1.6], look: [-8.1, 1.3, -3.6], fov: 40, path: [[-5.2, 4.6, 2.6]] },
    { f: 236, pos: [-6.6, 1.55, 1.2], look: [-8.1, 1.28, -3.6], fov: 37 },
  ],
  heart: [
    { f: 237, pos: [-7.95, 1.3, -1.45], look: [-8.1, 1.0, -3.0], fov: 38 },
    { f: 296, pos: [-7.97, 1.26, -1.7], look: [-8.1, 1.0, -3.0], fov: 35 },
  ],
  argue: [
    { f: 297, pos: [4.0, 1.55, 4.6], look: [4.0, 1.5, -3.0], fov: 42 },
    { f: 360, pos: [4.1, 1.6, 4.0], look: [4.0, 1.5, -3.0], fov: 41 },
    { f: 384, pos: [5.2, 1.7, 3.0], look: [4.0, 1.45, -3.0], fov: 42 },
    { f: 414, pos: [5.25, 1.7, 2.7], look: [4.0, 1.45, -3.0], fov: 40 },
  ],
  hire: [
    { f: 415, pos: [OX, 1.52, 0.5], look: [OX, 1.4, -2.4], fov: 34 },
    { f: 472, pos: [OX, 1.52, 0.2], look: [OX, 1.4, -2.4], fov: 33 },
    { f: 492, pos: [OX + 0.35, 1.7, 4.0], look: [OX + 0.35, 1.15, -1.4], fov: 50 },
    { f: 538, pos: [OX + 0.35, 1.68, 3.7], look: [OX + 0.35, 1.15, -1.4], fov: 49 },
  ],
  pay: [
    { f: 539, pos: [OX + 0.15, 1.3, -0.15], look: [OX - 0.1, 0.98, -1.3], fov: 38 },
    { f: 596, pos: [OX + 0.12, 1.28, -0.3], look: [OX - 0.05, 0.98, -1.3], fov: 36 },
    { f: 614, pos: [OX + 0.1, 1.5, 0.3], look: [OX, 1.45, -2.4], fov: 36 },
    { f: 643, pos: [OX + 0.1, 1.5, 0.05], look: [OX, 1.45, -2.4], fov: 34 },
  ],
  villain: [
    { f: 644, pos: [LX, 1.15, 2.8], look: [LX, 0.72, -1.0], fov: 42 },
    { f: 695, pos: [LX, 0.95, 1.2], look: [LX, 0.74, -1.0], fov: 34, ease: 'easeOut' },
  ],
  journal: [
    { f: 696, pos: [OX + 0.35, 2.1, -0.7], look: [OX + 0.35, 0.87, -1.4], fov: 38 },
    { f: 842, pos: [OX + 0.35, 1.95, -0.78], look: [OX + 0.35, 0.87, -1.4], fov: 36 },
  ],
  noname: [
    { f: 843, pos: [OX - 0.35, 1.62, -0.6], look: [OX - 0.35, 0.865, -1.25], fov: 36 },
    { f: 932, pos: [OX - 0.35, 1.55, -0.66], look: [OX - 0.35, 0.865, -1.25], fov: 34 },
  ],
  fear: [
    { f: 933, pos: [-1.0, 1.3, 1.9], look: [-1.0, 0.95, -2.8], fov: 42 },
    { f: 983, pos: [-1.0, 1.28, 1.6], look: [-1.0, 0.95, -2.8], fov: 41 },
  ],
  lowfat: [
    { f: 984, pos: [FXX - 4.2, 1.5, 1.8], look: [FXX - 1.6, 1.0, -1], fov: 40 },
    { f: 1045, pos: [FXX - 1.4, 1.5, 1.9], look: [FXX + 1.0, 1.0, -1], fov: 40 },
  ],
  sugar: [
    { f: 1046, pos: [FXX - 0.4, 1.62, 1.3], look: [FXX - 0.4, 1.3, -2.0], fov: 38 },
    { f: 1108, pos: [FXX - 0.4, 1.6, 1.1], look: [FXX - 0.4, 1.3, -2.0], fov: 37 },
    { f: 1126, pos: [FXX + 0.7, 2.1, 3.8], look: [FXX + 1.2, 1.85, -1], fov: 44 },
    { f: 1164, pos: [FXX + 0.72, 2.1, 3.5], look: [FXX + 1.2, 1.8, -1], fov: 43 },
  ],
  letters: [
    { f: 1165, pos: [AX, 1.7, 3.2], look: [AX, 1.25, -3.0], fov: 42 },
    { f: 1225, pos: [AX + 0.15, 1.55, 0.3], look: [AX + 0.15, 1.2, -2.8], fov: 40 },
    { f: 1312, pos: [AX + 0.15, 1.52, 0.05], look: [AX + 0.15, 1.2, -2.8], fov: 39 },
  ],
  gone: [
    { f: 1313, pos: [OX - 0.25, 1.15, 3.9], look: [OX - 0.1, 0.7, 0.3], fov: 40 },
    { f: 1403, pos: [OX + 0.25, 1.1, 3.6], look: [OX + 0.1, 0.7, 0.3], fov: 38 },
  ],
  twist: [
    { f: 1404, pos: [OX + 0.95, 1.6, 4.4], look: [OX + 0.95, 1.05, -1.0], fov: 54 },
    { f: 1486, pos: [OX + 0.97, 1.58, 4.0], look: [OX + 0.97, 1.05, -1.0], fov: 52 },
    { f: 1560, pos: [OX + 1.55, 1.2, 1.25], look: [OX + 1.88, 1.1, -0.9], fov: 32, roll: 4 },
    { f: 1572, pos: [OX + 1.57, 1.2, 1.18], look: [OX + 1.88, 1.1, -0.9], fov: 31, roll: 4.5 },
  ],
};
const KICKS = [{ f: 270, a: 0.035 }, { f: 794, a: 0.04 }, { f: 1273, a: 0.045 }, { f: 1486, a: 0.03 }];
const flashAt = (f) => {
  for (const [a, d, k] of [[127, 6, 0.85], [696, 6, 0.85], [1165, 6, 0.85], [3, 3, 0.5], [30, 3, 0.45], [984, 3, 0.25]]) if (f >= a && f < a + d) return k * (1 - (f - a) / d);
  return 0;
};
export const camAt = (f) => {
  const S = shotAt(f);
  const c = camFromKeys(CAMS[S.id], f, { kicks: KICKS, creep: 0.0012 });
  c.flash = flashAt(f);
  c.shadowAt = { hook: [LX + 1, 0, -1], y65: [-6, 0, -3], heart: [-8, 0.9, -3], argue: [4, 0, -3], hire: [OX, 0, -1.5], pay: [OX, 0.9, -1.4], villain: [LX, 0, -1],
    journal: [OX + 0.35, 0.9, -1.4], noname: [OX - 0.35, 0.9, -1.3], fear: [-1, 0, -2.8], lowfat: [FXX, 0, -1], sugar: [FXX, 0, -1], letters: [AX, 0, -2.6], gone: [OX, 0, 0.4], twist: [OX + 1, 0, -0.8] }[S.id];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const at = (p, cinf, near = 1) => ({ focus: dist(C.pos, p), cinf, near });
  switch (S.id) {
    case 'hook': return f < 64 ? at([LX, 0.78, -1.0], 12) : at([LX + 2.9, 1.5, -1.5], 10);
    case 'y65': return f < 165 ? { focus: 20, cinf: 0 } : at([-8.3, 1.49, -3.95], lerp(0, 9, E.smooth(ramp(f, 180, 205))));
    case 'heart': return at([-8.05, 1.0, -3.0], 14);
    case 'argue': return { focus: 7, cinf: 0 };
    case 'hire': return f < 480 ? at([OX, 1.5, -2.4], 10) : { focus: 6, cinf: 0 };
    case 'pay': return f < 600 ? at([OX - 0.05, 0.98, -1.25], 13) : at([OX, 1.5, -2.4], 10);
    case 'villain': return at([LX, 0.78, -1.0], 11);
    case 'journal': return at([OX + 0.35, 0.87, -1.4], 12, 0.5);
    case 'noname': return at([OX - 0.35, 0.865, -1.25], 14, 0.5);
    case 'fear': return at([-1.0, 0.8, -2.8], 6);
    case 'lowfat': return at([FXX, 1.2, -1], 4);
    case 'sugar': return f < 1112 ? at([FXX - 0.4, 1.5, -2.0], 10) : at([FXX + 1.2, 2.6, -1], 7);
    case 'letters': return f < 1200 ? { focus: 6, cinf: 0 } : at([AX + 0.4, 1.4, -3.2], 9);
    case 'gone': return at([OX, 0.8, 0.4], 8);
    case 'twist': return f < 1486 ? { focus: 5, cinf: 0 } : at([OX + 1.88, 1.15, -0.9], lerp(0, 11, E.smooth(ramp(f, 1486, 1520))));
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
const YEARS = [1967, 1971, 1976, 1980, 1985, 1989, 1994, 1998, 2003, 2007, 2012, 2016];
export const worldAt = (f) => {
  const S = shotAt(f), W = { stamped: f >= 794, erase: 0, stamp: null, officeYear: 1965, archYear: 1967, belt: f * 0.045, sackTip: 0, lid: 0, chairs: false, lectern: false, dusk: false, armchair: false };
  if (S.id === 'journal' && f >= 752) {
    W.stamp = f < 782 ? lerp(1.2, 0.35, E.smooth(ramp(f, 752, 778))) : f < 794 ? lerp(0.35, 0, E.easeIn(ramp(f, 782, 794))) : f < 800 ? 0 : lerp(0, 1.4, E.easeOut(ramp(f, 800, 822)));
  }
  if (S.id === 'noname') W.erase = E.smooth(ramp(f, 862, 912));
  if (f >= 843) W.erase = S.id === 'noname' ? W.erase : 1;
  if (S.id === 'sugar') W.sackTip = f < 1116 ? 0 : 0.95 * E.back(ramp(f, 1116, 1132), 2.2) + (f > 1132 ? 0.02 * Math.sin((f - 1132) * 0.4) * Math.exp(-(f - 1132) * 0.05) : 0);
  if (S.id === 'letters') { const k = Math.floor(clamp((f - 1168) / 40) * (YEARS.length - 1)); W.archYear = YEARS[k]; W.lid = E.back(ramp(f, 1217, 1236)); }
  if (S.id === 'gone' || S.id === 'twist') { W.dusk = true; W.chairs = S.id === 'gone'; W.lectern = S.id === 'twist'; W.armchair = S.id === 'twist'; }
  if (S.id === 'gone') W.officeYear = 1967;
  if (S.id === 'twist') { const k = Math.floor(clamp((f - 1440) / 110) * (YEARS.length - 1)); W.officeYear = YEARS[k]; }
  if (['hire', 'pay', 'journal', 'noname'].includes(S.id)) W.officeYear = f < 696 ? 1965 : 1967;
  return W;
};

// ---------- actors (2D cards) ----------
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const B = (T, o, pos, extra = {}) => ({ key: 'butter' + JSON.stringify(o), draw: (p) => T.butterFront(p, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const life = (f, seed, o = {}) => { const I = idle(f, seed); return { seed, blink: blinkAt(f, seed), bob: q(I.bob, 3), tilt: q(I.tilt, 1), headTilt: q(I.headTilt, 1), ...o }; };
const pop = (f, f0) => f < f0 ? 0 : q(E.back(ramp(f, f0, f0 + 9), 2.4), 2);

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], tint = TINT[S.light];
  const push = (a) => { a.tint = a.tint || tint; out.push(a); };
  switch (S.id) {
    case 'hook': {
      const flinch = (f >= 3 && f < 8) || (f >= 30 && f < 35);
      push(B(T, { expr: flinch ? 'pained' : f > 40 ? 'nervous' : 'shock', blink: flinch ? 1 : blinkAt(f, 5), placard: ['ไขมัน', 'ผู้ต้องหา'], L: 'hold', R: 'hold', bob: q(idle(f, 5).bob, 3), tilt: q(idle(f, 5).tilt * 0.6, 1) }, [LX, 0, -1.0]));
      push(R(T, 'baron', life(f, 3, { expr: f > 74 ? 'smile' : 'neutral', look: -0.5, L: 'hip', R: 'hip' }), [LX + 2.9, 0, -1.5], { tint: '#8a8ab4' }));
      break;
    }
    case 'y65': {
      const pt = f >= 188;
      push(R(T, 'doctor', life(f, 7, { expr: pt ? 'stern' : 'neutral', L: pt ? 'point' : 'hang', facing: -1, look: -0.4 }), [-8.35, 0, -3.95]));
      const w1 = walk(f, 127, 0.5), w2 = walk(f, 127, 0.5);
      push(R(T, 'ladyA', life(f, 11, { step: q(w1.phase), facing: 1 }), [-10.1 + w1.dist, 0, -5.3]));
      push(R(T, 'manA', life(f, 12, { step: q(w2.phase), facing: -1 }), [-5.6 - w2.dist, 0, -5.0]));
      break;
    }
    case 'heart': {
      push(R(T, 'doctor', life(f, 7, { expr: f > 272 ? 'shock' : 'stern', L: 'point', facing: -1, look: -0.2 }), [-8.35, 0, -3.95]));
      const crack = clamp((f - 266) / 8);
      const shake = f >= 270 && f < 282 ? (f % 2 ? 1 : -1) * 0.006 : 0;
      out.push({ key: 'heart' + q(crack, 1), draw: (p) => T.heartCard(p, crack), x: -8.1 + shake, y: 0.86 - 0.215, z: -3.05, s: 0.42, blob: false, ground: 0.86, tint, order: 3 });
      [[-7.9, 240, -2.8], [-8.32, 247, -2.82], [-7.95, 254, -2.62], [-8.26, 261, -2.6]].forEach(([x, f0, z], i) => {
        const t = clamp((f - f0) / 9), y = 0.86 - 0.086 + (1 - E.easeIn(t)) * 0.9 + (t >= 1 ? 0.03 * Math.max(0, 1 - (f - f0 - 9) / 5) : 0);
        if (f >= f0 - 2) out.push({ key: 'cube', draw: (p) => T.cubeCard(p), x, y, z, s: 0.13, blob: false, tint, order: 4, roll: q((1 - t) * (i % 2 ? 0.5 : -0.4), 2) });
      });
      break;
    }
    case 'argue': {
      const late = f >= 370;
      push(R(T, 'baron', life(f, 3, { expr: late ? 'nervous' : (Math.floor(f / 5) % 3 ? 'grin' : 'smile'), L: late ? 'cheek' : 'up', R: 'hip', facing: 1, look: late ? 0.5 : 0 }), [4.0, 0.55, -3.4], { ground: 0.55 }));
      const crowd = [['manA', 3.1, -1.6, 21, 1], ['ladyA', 5.0, -1.5, 22, -1], ['manB', 5.5, -2.7, 23, -1], ['ladyB', 2.6, -2.8, 24, 1]];
      for (const [who, x, z, sd, fc] of crowd) {
        const laugh = late && f > 372 + (sd % 3) * 3;
        const lb = laugh ? q(Math.abs(Math.sin((f + sd) * 0.55)) * 0.02, 3) : 0;
        push(R(T, who, life(f, sd, laugh ? { expr: 'laugh', L: sd % 2 ? 'point' : 'belly', R: 'belly', facing: fc, bob: lb, tilt: q(4 * Math.sin(f * 0.5 + sd), 1) } : { expr: sd % 2 ? 'stern' : 'squint', L: 'cross', R: 'hang', facing: fc, headTilt: q(f > 330 && f < 366 ? 6 * Math.sin((f - 330) * 0.45) : 0, 1) }), [x, 0, z]));
      }
      break;
    }
    case 'hire': {
      push(R(T, 'baron', life(f, 3, { expr: f > 440 ? 'smile' : 'neutral', L: f > 445 && f < 480 ? 'point' : 'hip', R: 'hip', look: 0.1 }), [OX, 0, -2.4]));
      [['sciA', OX - 0.65, -0.45, 487, 31], ['sciB', OX + 1.3, -0.35, 500, 32], ['sciC', OX - 0.95, -2.0, 513, 33]].forEach(([who, x, z, f0, sd]) => {
        const k = pop(f, f0); if (k <= 0) return;
        push(R(T, who, life(f, sd, { expr: f > f0 + 12 ? 'smile' : 'whistle', L: f > f0 + 14 ? 'hip' : 'wave', facing: x < OX ? 1 : -1, wv: q(f * 0.5, 1) }), [x, 0, z], { s: k }));
      });
      break;
    }
    case 'pay': {
      push(R(T, 'baron', life(f, 3, { expr: f > 606 ? 'smile' : 'grin', L: 'hip', R: f >= 604 ? 'up' : 'hip', look: 0 }), [OX, 0, -2.4]));
      const bx = lerp(OX - 0.95, OX - 0.12, E.easeOut(ramp(f, 541, 562)));
      out.push({ key: 'bag', draw: (p) => T.bagCard(p), x: bx, y: 0.86 - 0.06, z: -1.22, s: 0.3, ground: 0.86, blob: false, tint, order: 3 });
      const tk = pop(f, 562);
      if (tk > 0 && f < 598) out.push({ key: 'tag', draw: (p) => T.tagCard(p, '$6,500'), x: bx + 0.12, y: 0.86 + 0.12, z: -1.18, s: 0.26 * tk, blob: false, tint, order: 4, roll: q(0.12 * Math.sin(f * 0.15), 2) });
      break;
    }
    case 'villain': {
      push(B(T, { expr: f > 652 ? 'shock' : 'nervous', blink: f > 652 ? 0 : blinkAt(f, 5), L: f > 652 ? 'cheek' : 'hang', R: f > 652 ? 'cheek' : 'hang', bob: q(idle(f, 5).bob, 3), tilt: q(f > 652 && f < 664 ? (f % 2 ? 2 : -2) : 0, 1) }, [LX, 0, -1.0]));
      const k = E.easeOut(ramp(f, 646, 660));
      push(R(T, 'sciA', life(f, 31, { expr: 'stern', L: 'hang', R: k > 0.5 ? 'point' : 'hang', facing: 1 }), [LX - 0.55, 0, -1.75]));
      push(R(T, 'sciC', life(f, 33, { expr: 'stern', L: k > 0.5 ? 'point' : 'hang', R: 'hang', facing: -1 }), [LX + 0.55, 0, -1.75]));
      break;
    }
    case 'noname': {
      const t = ramp(f, 860, 912), ex = OX - 0.5 + 0.3 * t + 0.02 * Math.sin(f * 0.9);
      if (f >= 852 && f <= 924) out.push({ key: 'eraser', draw: (p) => T.eraserCard(p), x: ex, y: 0.865 - 0.04 + (f < 860 ? (860 - f) * 0.02 : f > 912 ? (f - 912) * 0.02 : 0), z: -1.2, s: 0.16, blob: false, tint, order: 4, roll: q(0.15 * Math.sin(f * 0.9), 2) });
      break;
    }
    case 'fear': {
      push(B(T, { expr: 'nervous', sad: true, blink: blinkAt(f, 5), L: 'hang', R: 'hang', bob: q(idle(f, 5).bob, 3) }, [-1.0, 0, -2.8]));
      const k = E.easeOut(ramp(f, 936, 952));
      push(R(T, 'manA', life(f, 41, { expr: 'shock', L: 'cheek', R: 'cheek', facing: -1, tilt: q(-6 * k, 1) }), [-1.5 - 0.2 * k, 0, -2.2]));
      push(R(T, 'ladyA', life(f, 42, { expr: 'shock', L: 'up', R: 'up', facing: 1, tilt: q(6 * k, 1) }), [-0.5 + 0.2 * k, 0, -2.1]));
      push(R(T, 'manB', life(f, 43, { expr: 'nervous', L: 'cross', R: 'hang', facing: 1 }), [-0.45 + 0.1 * k, 0, -4.3]));
      break;
    }
    case 'sugar': {
      const ex = f < 1084 ? 'lick' : f < 1116 ? 'pained' : f < 1134 ? 'shock' : 'grin';
      push(R(T, 'worker', life(f, 51, { expr: ex, L: f < 1112 ? 'sip' : 'up', R: f < 1112 ? 'hang' : 'up', look: f > 1116 ? 0.5 : 0 }), [FXX - 0.4, 0, -1.75]));
      break;
    }
    case 'lowfat': {
      push(R(T, 'worker', life(f, 51, { expr: 'smile', L: 'hip', R: 'wave', wv: q(f * 0.4, 1) }), [FXX - 0.4, 0, -2.0]));
      break;
    }
    case 'letters': {
      const reach = f >= 1212 && f < 1240, shock = f >= 1273;
      push(R(T, 'researcher', life(f, 61, { expr: shock ? 'shock' : f > 1236 ? 'neutral' : 'neutral', L: reach ? 'lift' : shock ? 'cheek' : 'hang', R: reach ? 'lift' : shock ? 'cheek' : 'hang', look: shock ? 0 : -0.3 }), [AX + 0.4, 0, -3.25]));
      break;
    }
    case 'gone': {
      [[OX - 0.68, 0.45, -0.18], [OX, 0.05, 0], [OX + 0.68, 0.45, 0.18]].forEach(([x, z, r], i) => out.push({ key: 'coat' + i, draw: (p) => T.coatCard(p, i), x, y: 0.33, z: z - 0.17, s: 0.72, blob: false, tint, order: 2, roll: r * 0.3 }));
      break;
    }
    case 'twist': {
      const sip = f >= 1414 && f < 1470;
      push(R(T, 'baron', life(f, 3, { sit: true, cup: true, expr: f >= 1552 ? 'smile_closed' : sip ? 'whistle' : 'smile', L: 'hip', R: sip ? 'sip' : 'hold', look: f > 1490 && f < 1540 ? -0.5 : 0, bob: 0 }), [OX + 1.86, 0.18, -0.92], { blob: false }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'heart' && f >= 270 && f < 288) { const t = q((f - 270) / 18); out.push(FX('burst' + t, (p) => T.fxBurst(p, t, '#ffe6a0'), [-8.12, 0.92, -2.95], 0.5)); }
  if (S.id === 'hire') for (const f0 of [487, 500, 513]) if (f >= f0 && f < f0 + 14) { const t = q((f - f0) / 14); const x = { 487: OX - 0.65, 500: OX + 1.3, 513: OX - 0.95 }[f0], z = { 487: -0.45, 500: -0.35, 513: -2.0 }[f0]; out.push(FX('puff' + t, (p) => { p.g.translate(150, 700); p.g.scale(1.1, 1.1); T.fxPuff(p, t); }, [x, 0, z + 0.05], 0.9)); }
  if (S.id === 'pay' && f >= 562 && f < 576) { const t = q((f - 562) / 14); out.push(FX('star' + t, (p) => T.fxStars(p, t), [OX - 0.0, 1.05, -1.16], 0.3)); }
  if (S.id === 'journal' && f >= 794 && f < 810) { const t = q((f - 794) / 16); out.push(FX('dust' + t, (p) => T.fxPuff(p, t), [OX + 0.35, 0.88, -1.3], 0.32)); }
  if (S.id === 'sugar' && f >= 1122) { const t = q(((f - 1122) / 20) % 1); out.push(FX('grains' + t, (p) => T.fxGrains(p, t), [FXX + 1.45, 0.9, -0.95], 1.2, { alpha: clamp((f - 1122) / 4) })); }
  if (S.id === 'letters' && f >= 1273) {
    const t = q(clamp((f - 1273) / 16)); if (f < 1291) out.push(FX('burstL' + t, (p) => T.fxBurst(p, t, '#fff3b0', 12), [AX - 0.1, 1.05, -2.5], 0.9));
    for (let i = 0; i < 9; i++) { const k = (f - 1273) / 30, a = i * 0.7 + 0.3, x = AX - 0.1 + Math.cos(a * 2.1) * 0.9 * Math.min(1, k * 1.5), y = 1.2 + k * (1.6 + (i % 3) * 0.4) - k * k * 0.6, z = -2.4 + Math.sin(a * 1.7) * 0.4;
      out.push(FX('letter' + (i % 3), (p) => T.letterCard(p, i % 3), [x, y, z], 0.32, { roll: q(k * (i % 2 ? 2.5 : -2.2) + i, 1), order: 6 })); }
  }
  if (S.id === 'gone' || S.id === 'twist') for (let i = 0; i < 10; i++) { // dust motes in the golden light
    const t = ((f * 0.004 + i * 0.137) % 1), x = OX - 2.5 + (i * 0.53) % 5 + Math.sin(f * 0.02 + i) * 0.2, y = 0.5 + t * 2.2, z = 0.6 - (i % 4) * 0.5;
    out.push(FX('mote', (p) => p.ell(300, 500, 40, 40, '#fff2d0', 0), [x, y, z], 0.03, { alpha: 0.7 }));
  }
  if (S.id === 'twist') { // the journal keeps arguing for him
    const words = ['ไขมัน!', 'ไม่ใช่น้ำตาล!', 'ไขมัน!!'], per = 34, k = Math.floor((f - 1404) / per), t = q(((f - 1404) % per) / per);
    out.push(FX('voice' + k % 3 + t, (p) => T.fxVoice(p, t, words[k % 3]), [OX + 0.49, 0.83, 0.55], 0.6, { order: 6 }));
  }
  return out;
};
