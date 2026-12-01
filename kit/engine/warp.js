// Time warp: drive a finished shot plan (story.js, timed to one voiceover) with another take of the same script
// (a re-voice after a script fix, or a language variant) without re-timing every shot by hand.
//
// web/storyWarp.js in the video folder:
//   import * as S from './story.js';
//   import { warpStory } from './warp.js';
//   export const ANCHORS = [[0, 0], [66, 67], ..., [S.TOTAL, NEW_TOTAL]];   // [frame in story.js, frame in the new voice]
//   export const { TOTAL, SHOTS, LIGHTS, shotAt, camAt, dofAt, lightFor, worldAt, actorsAt, fxAt } = warpStory(S, ANCHORS);
// then main.js imports from './storyWarp.js' instead of './story.js'.
//
// Anchors: the same beat in both takes, one per phrase start (work/phrases.json of each) plus the ends of the pauses;
// the first is [0, 0] and the last is [old TOTAL, new TOTAL]. Between anchors time runs linearly, so every action keeps
// its place relative to its word. story.js must accept fractional frames (shotAt: f >= a && f < b + 1).
// audio.py uses the same anchors: F = lambda f: np.interp(f, old, new) / 30.
export const makeWarp = (ANCHORS) => (f) => {
  for (let i = 0; i < ANCHORS.length - 1; i++) {
    const [a0, b0] = ANCHORS[i], [a1, b1] = ANCHORS[i + 1];
    if (f <= b1) return a0 + (a1 - a0) * (f - b0) / Math.max(1e-9, b1 - b0);
  }
  return ANCHORS[ANCHORS.length - 1][0];
};

export const warpStory = (S, ANCHORS) => {
  const w = makeWarp(ANCHORS);
  return {
    TOTAL: ANCHORS[ANCHORS.length - 1][1], SHOTS: S.SHOTS, LIGHTS: S.LIGHTS,
    shotAt: (f) => S.shotAt(w(f)), camAt: (f) => S.camAt(w(f)), dofAt: (f) => S.dofAt(w(f)),
    lightFor: (sh, f) => S.lightFor(sh, w(f)), worldAt: (f) => S.worldAt(w(f)),
    actorsAt: (f, T) => S.actorsAt(w(f), T), fxAt: (f, T) => S.fxAt(w(f), T),
  };
};
