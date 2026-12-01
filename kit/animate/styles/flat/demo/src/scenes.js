// =====================================================================
//  SCENES — flat demo. World coords 1080x1920; feet on y ~1260, y 1290-1450 left empty (subtitles).
// =====================================================================
const PHONE = [590, 770, 150];   // the phone in era 1: centre x, y, width (the bridge object)
const CAR = [650, 1262, 0.92];   // the car in era 2
function demoRose(x, y, s) { flLine([[x, y + 10 * s], [x + 6 * s, y + 96 * s]], 9 * s, FL.green); flEll(x + 30 * s, y + 58 * s, 26 * s, 11 * s, FL.green, -0.5); flCirc(x, y, 40 * s, '#e0364f'); flCirc(x - 14 * s, y - 8 * s, 22 * s, '#f0566c'); flCirc(x + 12 * s, y + 6 * s, 20 * s, '#c82a44'); }
function sceneMom() {
  flSky('#9fd3ee', '#e9f5f2'); flCloud(220 + TT * 10, 520, 1.0); flCloud(860 - TT * 8, 610, 0.8);
  flGround(1000, '#8fc98a', '#6fb07a'); flTree(120, 1010, 1.1); flTree(960, 1010, 0.9, '#57a565');
  flBuilding(380, 1000, 320, 300, '#f3ecde', { win: '#bfe3f2' });
  const m = flMom(360, 1262, 0.95, 0, { armR: [150, -60], armL: 'hip', mood: TT > TIMELINE.cues.rose ? 'happy' : 'smile', face: 1 });
  flPhone(PHONE[0], PHONE[1], PHONE[2], { screen: '#bfe8c9' });
  const k = popS(TIMELINE.cues.rose); if (k > 0) { ctx.save(); ctx.translate(820, 560); ctx.scale(k, k); flCard(-110, -130, 220, 260, { c: '#fff3c4', r: 26 }); demoRose(0, -40, 1.3); ctx.restore(); }
  flTag('สวัสดีวันจันทร์', { size: 76, y: 320 });
}
function sceneRoad() {
  flSky('#a9d8f0', '#eaf6f4'); flCloud(820, 470, 0.9);
  [[-40, 300, 360, '#9fb7c9'], [700, 260, 420, '#a7bccb']].forEach(([x, w, h, c]) => flBuilding(x, 1000, w, h, c));
  flTree(520, 1004, 0.9); flRoad(1000, 520);
  flCar(CAR[0], CAR[1], CAR[2], '#4f8fd0', { driver: (hx, hy, r) => { flRR(hx - r * 0.9, hy + r * 0.8, r * 1.8, r * 2, r * 0.5, FL.coral); flHead(hx, hy, r, { face: -1, mood: 'worry', skin: FL.skin[1], key: 'drv' }); } });
  const eat = TT > TIMELINE.cues.eat;
  const m = flMom(230, 1268, 0.84, 1, { do: 'cap', puffs: true, capC: '#6b5a44', top: '#8a7558', bottom: '#5c4c3a', glasses: 'on', sleeve: 'long', face: 1, armR: TT < TIMELINE.cues.stop ? 'hip' : [150, -60], armL: 'hip', mood: eat ? 'happy' : 'smile' });
  flBubble(['กินข้าวยังลูก?'], 470, 640, 78, { s: popS(TIMELINE.cues.eat), tail: [m.head[0] + 70, m.head[1] - 30] });
  flTag('ตำรวจทางหลวง', { size: 72, y: 310 });
}
