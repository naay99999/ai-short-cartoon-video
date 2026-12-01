  // SCORE BODY — flat demo (inside buildScore(); see kit/score-head.js)
  const T = TIMELINE, cu = T.cues;
  to = 'm';
  pad(0.0, 3.0, ['C3', 'G3', 'E4'], 0.03, { type: 'triangle', cut: 1000, att: 0.05, rel: 0.2 });
  pluck(cu.rose, nz('G5'), 0.14, 0.2, 0.4, 3200, 0.3);
  pad(3.0, 6.0, ['F3', 'C4', 'A4'], 0.035, { cut: 1200, att: 0.2, rel: 0.3, send: 0.3 });
  [['C5', 0], ['E5', E8], ['G5', E8 * 2]].forEach(([n, dt]) => pluck(cu.eat + dt, nz(n), 0.14, 0, 0.4, 3000, 0.3));
