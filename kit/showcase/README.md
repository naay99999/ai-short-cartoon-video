# Style showcase

One 9 s story, **"ปลูกเมล็ด → ต้นไม้ใหญ่"**, drawn in every style the repo can make, so the clips in
`_sandbox/styles/` compare side by side when picking a look for a short.

| beat | s | what happens | sound |
|---|---|---|---|
| plant | 0.0–3.0 | the hero tosses a seed into the soil; the style's name is tagged top-left | soft pad, plucks |
| wait | 3.0–6.0 | a rain cloud, a sprout opens two leaves, the hero leans in (camera pushes in) | drops, chimes, a riser |
| hush | 6.0–6.5 | silence | — |
| grow | 6.5–8.0 | **the tree bursts up and fruits pop**, the hero cheers, caption "ค่อย ๆ โต" | the loudest hit, a chord |
| title | 8.0–9.0 | the style's name, big | a chime |

Every piece shares the clock, the cue sheet, the camera and the choreography (`_shared/head.html`, `SC_*`
helpers), the score (`_shared/score.js`) and an empty `BRIDGES` (`_shared/bridges.js`). Each style only
supplies `src/fonts.js` (font stacks, `STYLE_TH`) and `src/scenes.js` (how it draws the same beats).

| piece | what it shows off |
|---|---|
| `1-3d-toon` | three.js toon shading, ink outlines, a billboard cast; the camera pushes in and whips back on the payoff |
| `2-cut-paper` | torn cutouts with shadows; the crown pops up like a pop-up book; a soil cutaway with roots |
| `3-crosshatch` | boiling ink, hatch / cross / pencil shading lit from the top-left |
| `4-riso` | three inks, halftone screens, misregistration; the yellow plate floods the sky on the payoff |
| `5-sketchbook` | the tree is pencilled, inked, then scribbled in colour, with the pencil following the line |
| `6-math` | a manim stage: the seed on a dashed parabola, the tree a binary fractal counted live by n = 2^k |
| `7-pixel` | 180x320 arcade: dithered sky, whole-pixel motion, a HUD whose score climbs +100 per fruit |
| `8-isometric` / `9-isometric-dark` | hairline product art; the crown assembles as plates dropping in on springs |

## Rebuild

```sh
bash kit/showcase/render-all.sh            # every piece -> _sandbox/styles/<piece>.mp4 + _sandbox/styles/all-styles.mp4
bash kit/showcase/render-all.sh 4-riso     # one piece, then re-join all-styles.mp4
node kit/animate/tools/still.mjs kit/showcase/4-riso 1.4,4.9,7.6 /tmp/riso.png --scale 0.33   # quick look
```

New 2D piece: `sh _shared/new-piece.sh <n-name> <style> < fonts.js`, then write `src/scenes.js` with
`sceneMain()` and `ERA_BG`. Build outputs (`index.html`, `renders/`, `frames/`, `toon.js`) are git-ignored.
