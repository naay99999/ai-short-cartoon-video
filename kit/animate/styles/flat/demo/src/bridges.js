// =====================================================================
//  ERAS, CAMERAS, BRIDGES — flat demo (read by kit/morph.js): the phone -> the car's cabin
// =====================================================================
const ERA_BG = ['#9fd3ee', '#a9d8f0'];
function pieceCam(era, t) { return era === 1 ? push(t, 4.5, 5.6, { z: 1.08, p: [540, 900], to: [540, 900] }) : null; }
const BRIDGES = [
  { tc: 3.0,
    A: () => ({ P: rrectPts(PHONE[0] - PHONE[2] / 2, PHONE[1] - PHONE[2], PHONE[2], PHONE[2] * 2, 24, 6), c: '#2b2a3a' }),
    B: () => { const [x, y, s] = CAR; return { P: [[x - 190 * s, y - 150 * s], [x - 130 * s, y - 280 * s], [x + 110 * s, y - 280 * s], [x + 190 * s, y - 150 * s]], c: '#4f8fd0' }; } },
];
