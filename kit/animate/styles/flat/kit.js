// =====================================================================
//  styles/flat/kit.js — flat vector cartoon: no outlines, solid fills, soft gradients, round-headed people whose
//  limbs are thick round strokes that always overlap the torso (nothing floats apart). Smooth motion on 1s.
//  Built on kit/core.js. Own helpers are prefixed `fl`. Text is Kanit (OFL, kit/fonts).
//  Made for the ถ้าหาก account (what-if comedy): few details, complete silhouettes that read at a glance.
// =====================================================================
const FL = {
  ink: '#2b2a3a', white: '#ffffff', cream: '#f6efe2', coral: '#ef6b5a', red: '#d8433b', teal: '#2f9e94', navy: '#2c3e6b',
  yellow: '#f6c445', pink: '#f39ab0', green: '#5fb36a', purple: '#7a5cc0', grey: '#9aa3b2', dark: '#3a3f55',
  sky: '#bfe3f2', road: '#565b6e', skin: ['#f4cfa9', '#e3ad7f', '#c78d62'], hair: ['#2e2a33', '#5a3b2a', '#8a8f9c'],
};
const FLFONT = '"Kanit", "Prompt", sans-serif';

// ---- primitives (world coords, no outlines)
function flFill(P, c) { ctx.save(); ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = c; ctx.lineJoin = 'round'; ctx.fill(); ctx.restore(); }
function flRR(x, y, w, h, r, c) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); ctx.fillStyle = c; ctx.fill(); ctx.restore(); }
function flEll(x, y, rx, ry, c, rot = 0) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fillStyle = c; ctx.fill(); ctx.restore(); }
const flCirc = (x, y, r, c) => flEll(x, y, r, r, c);
function flLine(P, w, c, o = {}) { ctx.save(); ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = o.cap ?? 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
function flArc(x, y, r, a0, a1, w, c) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }
// a vertical gradient wall / sky, wider than the frame so a camera move never shows an edge
function flSky(c0, c1, y0 = -400, y1 = H + 400) { ctx.save(); const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(-600, y0, W + 1200, y1 - y0); ctx.restore(); }
function flGround(y, c, c1) { ctx.save(); const g = ctx.createLinearGradient(0, y, 0, H + 400); g.addColorStop(0, c); g.addColorStop(1, c1 || c); ctx.fillStyle = g; ctx.fillRect(-600, y, W + 1200, H + 400 - y); ctx.restore(); }
const flShadow = (x, y, rx, a = 0.16) => flEll(x, y, rx, rx * 0.22, `rgba(20,20,40,${a})`);

// ---- text
function flText(str, x, y, size, color, o = {}) {
  ctx.save(); ctx.font = `${o.weight ?? 700} ${size}px ${FLFONT}`; ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = o.base ?? 'middle';
  if (o.stroke) { ctx.lineWidth = o.sw ?? size * 0.22; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = color; ctx.fillText(str, x, y); const w = ctx.measureText(str).width; ctx.restore(); return w;
}
function flTextW(str, size, weight = 700) { ctx.save(); ctx.font = `${weight} ${size}px ${FLFONT}`; const w = ctx.measureText(str).width; ctx.restore(); return w; }
// a sign / label: a rounded plate sized to its text, centred on (x, y). Returns its width.
function flSign(str, x, y, size, bg, fg = FL.white, o = {}) {
  const w = (o.w ?? flTextW(str, size, o.weight)) + size * (o.padX ?? 1.1), h = size * (o.padY ?? 1.75);
  if (o.shadow !== false) flRR(x - w / 2, y - h / 2 + size * 0.14, w, h, o.r ?? h * 0.28, 'rgba(20,20,40,0.18)');
  flRR(x - w / 2, y - h / 2, w, h, o.r ?? h * 0.28, bg); flText(str, x, y + size * 0.04, size, fg, { weight: o.weight });
  return w;
}
// a card: white rounded panel with a soft drop shadow
function flCard(x, y, w, h, o = {}) { flRR(x + 4, y + 12, w, h, o.r ?? 36, 'rgba(20,20,40,0.16)'); flRR(x, y, w, h, o.r ?? 36, o.c ?? FL.white); }
// a speech bubble: lines of text in a rounded box with a tail towards [tx, ty]. (x, y) = the box centre.
function flBubble(lines, x, y, size, o = {}) {
  lines = [].concat(lines); const k = o.s ?? 1; if (k <= 0) return;
  const w = Math.max(...lines.map((l) => flTextW(l, size))) + size * 1.4, h = lines.length * size * 1.35 + size * 0.9, bg = o.bg ?? FL.white;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  if (o.tail) { const [tx, ty] = o.tail, bx = clamp(tx, x - w / 2 + 60, x + w / 2 - 60), by = ty > y ? y + h / 2 - 6 : y - h / 2 + 6; flFill([[bx - 34, by], [bx + 34, by], [tx, ty]], bg); }
  flRR(x - w / 2, y - h / 2, w, h, size * 0.7, bg);
  lines.forEach((l, i) => flText(l, x, y + (i - (lines.length - 1) / 2) * size * 1.35 + size * 0.04, size, o.fg ?? FL.ink, { weight: o.weight ?? 700 }));
  ctx.restore();
}
// headline at the top of the frame, screen size (after the camera). White with a dark outline; hl = second line in a plate.
function flTag(str, o = {}) {
  const t0 = E0, f = () => { const k = EZ.back(clamp((TT - t0 - (o.at ?? 0)) / 0.22)); if (k <= 0 || (o.a ?? 1) <= 0) return; ctx.save(); ctx.globalAlpha = o.a ?? 1; ctx.translate(W / 2, o.y ?? 330); ctx.scale(k, k);
    flText(str, 0, 0, o.size ?? 76, FL.white, { weight: 800, stroke: FL.ink, sw: 16 });
    if (o.hl) flSign(o.hl, 0, (o.size ?? 76) * 1.35, (o.size ?? 76) * 0.86, o.c ?? FL.red, FL.white, { weight: 800 });
    ctx.restore(); };
  if (DEFER) DEFER.push(f); else f();
}

// ---- people. flPerson(x, y, s, o): (x, y) = the ground point between the feet; height ~570*s.
//  o: skin, hair (colour), do: 'perm' | 'bun' | 'short' | 'long' | 'bald' | 'cap', top, bottom, skirt, shoe, sleeve ('short' | 'long'),
//     wide (torso width factor), face (-1 left, 0 front, 1 right), mood: 'smile' | 'happy' | 'flat' | 'open' | 'angry' | 'worry',
//     glasses: 'on' | 'head', cheeks, capC, armL / armR: a preset name or [dx, dy] of the hand from the shoulder (in units of s),
//     key (phase of the idle), still (no idle), sit (legs bent forward, for chairs).
//  Returns { handL, handR, head: [x, y], r, shoulderY } for props (a phone in a hand, a bubble tail at the mouth).
const FL_ARM = { down: [16, 172], hip: [-6, 138], up: [70, -150], wave: [120, -120], point: [176, -6], out: [150, 70], phone: [-36, 74], chest: [-70, 40], give: [150, 40], cheek: [-10, -86] };
function flPerson(x, y, s, o = {}) {
  const key = o.key ?? 'p', ph = hash(key) % 100 / 100 * TAU, bob = o.still ? 0 : Math.sin(TT * TAU * 0.45 + ph) * 3 * s;
  const skin = o.skin ?? FL.skin[0], top = o.top ?? FL.teal, bottom = o.bottom ?? FL.navy, face = o.face ?? 0, tw = 150 * s * (o.wide ?? 1);
  const hipY = y - 232 * s + bob * 0.4, shY = y - 404 * s + bob, hx = x, hy = y - 492 * s + bob, r = 80 * s;
  const out = { head: [hx, hy], r, shoulderY: shY };
  flShadow(x, y, 120 * s * (o.wide ?? 1));
  // legs: hip -> knee -> foot, one stroke each, starting inside the torso
  for (const sd of [-1, 1]) {
    const hip = [x + sd * tw * 0.24, hipY - 10 * s], foot = o.sit ? [x + sd * tw * 0.3 + (face || 1) * 90 * s, y - 16 * s] : [x + sd * tw * 0.27, y - 16 * s];
    const knee = o.sit ? [hip[0] + (face || 1) * 100 * s, hip[1] + 14 * s] : [lerp(hip[0], foot[0], 0.5), lerp(hip[1], foot[1], 0.5)];
    flLine([hip, knee, foot], (o.skirt ? 34 : 50) * s, o.skirt ? skin : bottom);
    flEll(foot[0] + (face || 0) * 12 * s, foot[1] + 6 * s, 36 * s, 17 * s, o.shoe ?? FL.ink);
  }
  if (o.skirt) flFill([[x - tw * 0.5, hipY - 30 * s], [x + tw * 0.5, hipY - 30 * s], [x + tw * 0.62, hipY + 110 * s], [x - tw * 0.62, hipY + 110 * s]], bottom);
  else flRR(x - tw * 0.5, hipY - 40 * s, tw, 70 * s, 26 * s, bottom);
  // torso
  flRR(x - tw / 2, shY - 12 * s, tw, hipY - shY + 6 * s, 44 * s, top);
  if (o.collar) flFill([[x - 34 * s, shY - 12 * s], [x + 34 * s, shY - 12 * s], [x, shY + 44 * s]], o.collar);
  // neck
  flRR(x - 20 * s, hy + r * 0.6, 40 * s, shY - hy - r * 0.6 + 12 * s, 10 * s, skin);
  // arms: two-bone IK from the shoulder to the hand target; the upper arm is the sleeve
  const L1 = 96 * s, L2 = 96 * s;
  for (const [sd, spec, nm] of [[-1, o.armL ?? 'down', 'handL'], [1, o.armR ?? 'down', 'handR']]) {
    const S = [x + sd * (tw / 2 - 18 * s), shY + 20 * s]; let d = typeof spec === 'string' ? FL_ARM[spec] : spec;
    if (spec === 'wave') d = [d[0] + Math.sin(TT * TAU * 1.6 + ph) * 26, d[1]];
    const Hd = [S[0] + sd * d[0] * s, S[1] + d[1] * s], dd = clamp(dist(S, Hd), 4, L1 + L2 - 2), a = Math.atan2(Hd[1] - S[1], Hd[0] - S[0]);
    const ang = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), bend = (Hd[1] > S[1] ? -sd : sd);
    const E = [S[0] + Math.cos(a + bend * ang) * L1, S[1] + Math.sin(a + bend * ang) * L1];
    const Hn = [S[0] + Math.cos(a) * dd, S[1] + Math.sin(a) * dd];
    if (o.sleeve === 'long') flLine([S, E, Hn], 40 * s, top); else { flLine([S, E, Hn], 32 * s, skin); flLine([S, [lerp(S[0], E[0], 0.7), lerp(S[1], E[1], 0.7)]], 42 * s, top); }
    flCirc(Hn[0], Hn[1], 21 * s, skin); out[nm] = Hn;
  }
  flHead(hx, hy, r, { ...o, skin, key });
  return out;
}
// the head alone (also for crowds, portraits on a phone, a face in a car window)
function flHead(hx, hy, r, o = {}) {
  const skin = o.skin ?? FL.skin[0], hair = o.hair ?? FL.hair[0], face = o.face ?? 0, fx = hx + face * r * 0.16, dv = o.do ?? 'short', key = o.key ?? 'h';
  if (dv === 'long') flRR(hx - r * 1.06, hy - r * 0.5, r * 2.12, r * 2.0, r * 0.5, hair);
  if (dv === 'bun') flCirc(hx, hy - r * 1.2, r * 0.42, hair);
  for (const sd of [-1, 1]) flCirc(hx + sd * r * 0.96, hy + r * 0.08, r * 0.17, skin);
  flCirc(hx, hy, r, skin);
  // hair: a cap clipped to the head's top, plus the style's extras
  if (dv !== 'bald') {
    ctx.save(); ctx.beginPath(); ctx.rect(hx - r * 1.4, hy - r * 1.5, r * 2.8, r * (dv === 'cap' ? 1.02 : 1.12)); ctx.clip(); flCirc(hx, hy - r * 0.02, r * 1.07, dv === 'cap' ? (o.capC ?? FL.navy) : hair); ctx.restore();
    if (dv === 'perm') { const n = 7; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; flCirc(hx + Math.cos(a) * r * 0.9, hy - r * 0.18 + Math.sin(a) * r * 0.82, r * 0.36, hair); } }
    if (dv === 'short' || dv === 'long' || dv === 'bun') flEll(fx - face * r * 0.1, hy - r * 0.52, r * 0.86, r * 0.3, hair);
    if (dv === 'cap' && o.puffs) for (const sd of [-1, 1]) for (const dy of [-0.1, 0.25]) flCirc(hx + sd * r * 0.98, hy + dy * r, r * 0.3, hair);
    if (dv === 'cap') { flRR(hx - r * 1.1 + face * r * 0.2, hy - r * 0.5, r * 2.2, r * 0.2, r * 0.1, FL.ink); flCirc(hx, hy - r * 0.86, r * 0.16, FL.yellow); }
  }
  // face
  const mood = o.mood ?? 'smile', blink = (B + hash(key) % 37) % 43 < 2, ex = r * 0.34, ey = hy + r * 0.02, ink = FL.ink;
  for (const sd of [-1, 1]) {
    const cx = fx + sd * ex;
    if (o.eyes === 'closed') flArc(cx, ey - r * 0.04, r * 0.11, Math.PI * 0.15, Math.PI * 0.85, r * 0.07, ink);
    else if (mood === 'happy' || blink) flArc(cx, ey + r * 0.04, r * 0.11, Math.PI * 1.1, Math.PI * 1.9, r * 0.07, ink);
    else flEll(cx, ey, r * 0.085, r * (mood === 'open' ? 0.12 : 0.1), ink);
    if (mood === 'angry') flLine([[cx - sd * r * 0.18, ey - r * 0.3], [cx + sd * r * 0.14, ey - r * 0.2]].map(([a, b]) => [a, b]), r * 0.07, ink);
    if (mood === 'worry') flLine([[cx - sd * r * 0.16, ey - r * 0.2], [cx + sd * r * 0.14, ey - r * 0.3]], r * 0.06, ink);
    if (o.makeup) { for (let j = 0; j < 3; j++) flLine([[cx + sd * r * (0.04 + j * 0.05), ey - r * 0.09], [cx + sd * r * (0.08 + j * 0.07), ey - r * 0.2]], r * 0.035, ink); flArc(cx, ey - r * 0.24, r * 0.13, Math.PI * 1.15, Math.PI * 1.85, r * 0.05, o.hair ?? FL.hair[0]); }
    if (o.cheeks || o.makeup) flEll(cx + sd * r * 0.14, ey + r * 0.3, r * 0.15, r * 0.1, 'rgba(240,110,110,0.45)');
  }
  const my = hy + r * 0.44;
  if (o.mask) { flRR(fx - r * 0.62, hy + r * 0.12, r * 1.24, r * 0.66, r * 0.24, o.mask === true ? '#bfe3ee' : o.mask); }
  else {
  if (mood === 'smile') flArc(fx, my - r * 0.16, r * 0.26, Math.PI * 0.2, Math.PI * 0.8, r * 0.07, ink);
  else if (mood === 'happy') { ctx.save(); ctx.beginPath(); ctx.arc(fx, my - r * 0.1, r * 0.26, 0, Math.PI); ctx.closePath(); ctx.fillStyle = '#7a2a2a'; ctx.fill(); ctx.restore(); }
  else if (mood === 'open') flEll(fx, my, r * 0.13, r * 0.17, '#7a2a2a');
  else if (mood === 'angry' || mood === 'worry') flArc(fx, my + r * 0.2, r * 0.22, Math.PI * 1.25, Math.PI * 1.75, r * 0.07, ink);
  else flLine([[fx - r * 0.16, my], [fx + r * 0.16, my]], r * 0.07, ink);
  if (o.makeup && mood !== 'happy' && mood !== 'open') flEll(fx, my - r * 0.06, r * 0.17, r * 0.08, '#d8384f');
  }
  // glasses: on the eyes, or pushed up into the hair
  if (o.shades) { const gy = o.shades === 'head' ? hy - r * 0.62 : ey; for (const sd of [-1, 1]) flRR(fx + sd * ex - r * 0.27, gy - r * 0.17, r * 0.54, r * 0.36, r * 0.14, o.shadeC ?? '#22222e');
    flLine([[fx - ex + r * 0.27, gy - r * 0.08], [fx + ex - r * 0.27, gy - r * 0.08]], r * 0.06, '#22222e'); if (o.shades !== 'head') for (const sd of [-1, 1]) flLine([[fx + sd * ex - r * 0.16, gy - r * 0.08], [fx + sd * ex - r * 0.06, gy - r * 0.02]], r * 0.04, 'rgba(255,255,255,0.5)'); }
  if (o.glasses) { const gy = o.glasses === 'head' ? hy - r * 0.62 : ey, gc = o.glassC ?? FL.red;
    ctx.save(); ctx.lineWidth = r * 0.075; ctx.strokeStyle = gc; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + sd * ex, gy, r * 0.25, r * (o.glasses === 'head' ? 0.16 : 0.22), 0, 0, TAU); if (o.glasses === 'head') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(); } ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(fx - ex + r * 0.25, gy); ctx.lineTo(fx + ex - r * 0.25, gy); ctx.stroke(); ctx.restore(); }
}
// the stock character of this account: a Thai mom (permed hair, glasses pushed up, a bright blouse, a long skirt)
const FL_MOMS = [{ top: '#e85d75', bottom: '#5a4a8a', hair: '#3a2f2f' }, { top: '#2f9e94', bottom: '#8a4a5a', hair: '#4a3328' }, { top: '#f2a03d', bottom: '#3f6a8a', hair: '#6b6f7a' }, { top: '#8a6fd0', bottom: '#40584a', hair: '#2e2a33' }];
const flMom = (x, y, s, i = 0, o = {}) => flPerson(x, y, s, { do: 'perm', glasses: 'head', cheeks: true, skirt: true, wide: 1.12, skin: FL.skin[i % 2], shoe: '#7a4a3a', ...FL_MOMS[i % 4], key: 'mom' + i, ...o });

// ---- props
// a phone: (x, y) = centre, w wide; o.c body, o.screen colour. Returns the screen rect [x, y, w, h] for content.
function flPhone(x, y, w, o = {}) { const h = w * (o.ratio ?? 2); ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? 0); flRR(-w / 2, -h / 2, w, h, w * 0.16, o.c ?? FL.ink); flRR(-w / 2 + w * 0.06, -h / 2 + w * 0.06, w * 0.88, h - w * 0.12, w * 0.11, o.screen ?? '#eaf3f7'); ctx.restore(); return [x - w * 0.44, y - h / 2 + w * 0.06, w * 0.88, h - w * 0.12]; }
// a chat message bubble (a generic messenger: no brand colours): left (theirs, white) or right (mine, o.mine)
function flChat(str, x, y, size, o = {}) { const w = flTextW(str, size, 600) + size * 1.3, h = size * 1.9, x0 = o.mine ? x - w : x; flRR(x0, y, w, h, size * 0.7, o.bg ?? (o.mine ? '#bfe8c9' : FL.white)); flText(str, x0 + w / 2, y + h / 2 + size * 0.04, size, o.fg ?? FL.ink, { weight: 600 }); return w; }
function flCloud(x, y, s, c = FL.white) { flEll(x, y, 90 * s, 34 * s, c); flCirc(x - 34 * s, y - 22 * s, 38 * s, c); flCirc(x + 22 * s, y - 34 * s, 48 * s, c); }
function flTree(x, y, s, c = FL.green) { flRR(x - 12 * s, y - 120 * s, 24 * s, 124 * s, 8 * s, '#7a5a44'); flCirc(x, y - 170 * s, 80 * s, c); flCirc(x - 50 * s, y - 130 * s, 52 * s, c); flCirc(x + 52 * s, y - 136 * s, 56 * s, c); }
// a block of flats with a window grid: (x, y) = bottom-left
function flBuilding(x, y, w, h, c, o = {}) { flRR(x, y - h, w, h + 20, 10, c); const n = o.cols ?? Math.max(2, Math.round(w / 70)), m = o.rows ?? Math.max(2, Math.round(h / 90)), gw = w / n, gh = (h - 30) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) flRR(x + i * gw + gw * 0.24, y - h + 24 + j * gh, gw * 0.52, gh * 0.5, 6, o.win ?? 'rgba(255,255,255,0.38)'); }
// a car seen from the side: (x, y) = the ground under its middle; o.driver(headX, headY, r) draws who sits inside
function flCar(x, y, s, c, o = {}) {
  flShadow(x, y + 4 * s, 330 * s, 0.2);
  flFill([[x - 190 * s, y - 150 * s], [x - 130 * s, y - 280 * s], [x + 110 * s, y - 280 * s], [x + 190 * s, y - 150 * s]], c);
  ctx.save(); trace([[x - 160 * s, y - 158 * s], [x - 116 * s, y - 258 * s], [x + 98 * s, y - 258 * s], [x + 158 * s, y - 158 * s]], true); ctx.clip(); flRR(x - 200 * s, y - 300 * s, 400 * s, 200 * s, 0, o.glass ?? '#d7eef5'); if (o.driver) o.driver(x + 60 * s, y - 206 * s, 50 * s); ctx.restore();
  flRR(x - 14 * s, y - 262 * s, 14 * s, 110 * s, 0, c);
  flRR(x - 320 * s, y - 170 * s, 640 * s, 130 * s, 50 * s, c);
  flRR(x + 290 * s, y - 136 * s, 34 * s, 30 * s, 10 * s, FL.yellow); flRR(x - 324 * s, y - 136 * s, 26 * s, 30 * s, 8 * s, FL.red);
  for (const sd of [-1, 1]) { flCirc(x + sd * 200 * s, y - 44 * s, 62 * s, FL.ink); flCirc(x + sd * 200 * s, y - 44 * s, 28 * s, FL.grey); }
}
// a road across the frame with a dashed centre line that scrolls with o.scroll (px)
function flRoad(y, h, o = {}) { flGround(y, FL.road, '#474b5c'); flRR(-600, y, W + 1200, 14, 0, '#e9e4d6'); const d = mod(o.scroll ?? 0, 240); for (let x = -600 - d; x < W + 600; x += 240) flRR(x, y + h * 0.5, 130, 16, 8, '#f3efe2'); }

// =====================================================================
//  STYLE — the renderer's hooks (styles/README.md)
// =====================================================================
const STYLE = {
  name: 'flat',
  paper: FL.cream,
  backdrop(c) { fillAll(c); },
  window(P, key, src) { ctx.save(); trace(P, true); ctx.clip(); ctx.drawImage(src, 0, 0); ctx.restore(); },
  blob(P, c) { flFill(P, c); },
  hero(x, y, r, o = {}) { flHead(x, y, r * 0.7, { do: 'perm', glasses: 'head', cheeks: true, mood: 'happy', key: o.key }); },
  heroColor: FL.skin[0],
  heroPts(x, y, r) { return ellipsePts(x, y, r * 0.7, r * 0.7, 0, 64); },
  post() {   // a soft stage light: brighter in the middle, a touch darker at the corners
    const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.5, H * 0.75); g.addColorStop(0, 'rgba(20,20,50,0)'); g.addColorStop(1, 'rgba(20,20,50,0.16)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
  ones: true,
};
