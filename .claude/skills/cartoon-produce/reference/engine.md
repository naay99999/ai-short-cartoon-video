# Engine reference

Read only when editing `kit/engine/` or the passes in `web/main.js`.

## Engine gotchas (keep them if editing the engine)
- `#include <fog_vertex>` / `<fog_fragment>` go on their own lines.
- The final pass writes `linearToOutputTexel(...)` (render targets are linear HalfFloat).
- The normal+depth pass swaps materials per mesh: world → normal/depth, cards → alpha-tested mask (rgb 0, a = depth), blobs/clouds/sky hidden, water → flat normal. Fog and shadows are off during it.
- Ink goes on the near side of depth jumps only. Creases come from the normal dot. Card neighbours are skipped. Ink fades at ~140-520 m.
- DOF: 48 taps with a per-sample CoC test (no foreground bleed).
- The sun comes from az/el per light preset. The shadow camera is centred on each shot's action.

## Architecture
- `web/index.html` loads `main.js` (ES module); `render.mjs` serves `web/` on 127.0.0.1 and drives it with Playwright.
- `main.js`: renderer, toon materials, world, cards (1200x2000 CanvasTexture planes, origin at soles), passes colour (RT samples 4) → normal/depth → ink+grade (saturation, gain/lift, vignette, flash) → DOF to screen. Exposes `window.renderFrame(f)` and `window.ready`.
- `render.mjs`: `renderFrame(f)` → `toDataURL('image/jpeg', .96)` → `frames/f0000.jpg`. Env `GL=metal|gl|swiftshader`.
- `tts.py` / `timing.py` → `work/words.json` + `work/phrases.json` (same shapes). `mix.py`: gated-RMS level lock. `finish.sh`: linear loudness, limiter, encode, QA.
