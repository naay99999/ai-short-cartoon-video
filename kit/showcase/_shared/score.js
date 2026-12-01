  // =====================================================================
  //  SHOWCASE SCORE — the same 9s cue sheet for every style (only the picture changes).
  //  plant (soft pad, plucks) -> wait (rain drops, a riser) -> SILENCE 6.0-6.5 -> the hit -> fruit run -> title chime.
  // =====================================================================
  const cu = CUE;
  to = 'm';
  pad(0.0, 5.95, ['D3', 'A3', 'Fs4'], 0.03, { type: 'triangle', cut: 900, att: 0.3, rel: 0.15 });
  [['D4', 0], ['Fs4', E8], ['A4', BEAT]].forEach(([n, dt], i) => pluck(cu.hop + dt, nz(n), 0.18, -0.2 + i * 0.2, 0.5, 2600, 0.3));
  pluck(cu.land, nz('D5'), 0.14, 0.25, 0.4, 3200, 0.3);
  // rain: little plucks on the drops' landings
  for (let i = 0; i < 10; i++) { const R = RNG('rainS', i); pluck(cu.rain0 + i * 0.15 + R.f() * 0.05, nz(['A5', 'Fs5', 'D6', 'E5', 'B5'][i % 5]), 0.05 + R.f() * 0.03, R.n(0.5), 0.25, 5000, 0.4); }
  chime(cu.sprout, [nz('D5'), nz('A5')], 0.12);
  chime(cu.leaves, [nz('Fs5'), nz('D6')], 0.1);
  // the payoff: a stab + sub on the hit, a bright chord after it
  bass(cu.grow, nz('D2'), 0.5);
  pad(cu.grow, 8.95, ['D3', 'A3', 'D4', 'Fs4', 'A4'], 0.07, { cut: 2200, att: 0.02, rel: 0.4, send: 0.5 });
  ['D5', 'E5', 'Fs5', 'A5', 'B5', 'D6', 'E6', 'Fs6'].forEach((n, i) => pluck(cu.fruit + i * 0.12, nz(n), 0.1, -0.4 + i * 0.11, 0.35, 4800, 0.35));
  chime(cu.title, [nz('D6'), nz('A6'), nz('Fs6')], 0.14);
  to = 's';
  blip(cu.hop + 0.15, 500, 900, 0.12, 0.05);
  noiseHit(cu.mound, 0.12, 'lowpass', 900, 0.7, 0.12, 0.2);
  riser(cu.tilt, cu.hush - 0.05, 0.05);
  sub(cu.grow, 0.6);
  noiseHit(cu.grow, 0.5, 'lowpass', 1800, 0.7, 0.28, 0);
  blip(cu.cheer + 0.05, 400, 1200, 0.15, 0.05);
  blip(cu.cheer + 0.6, 450, 1300, 0.15, 0.04);
