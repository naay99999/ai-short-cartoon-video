# Stage 5: Build the picture

Part of the `cartoon-produce` skill. Rules in `.claude/skills/cartoon-short/RULES.md` apply. Inside a video folder: `R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools`.

Work inside the project: `cd accounts/<account>/<slug>`.

### 5.1 Shot plan (`work/PLAN.md` before code)
One row per shot: frames, words, setting, light, camera move, characters/poses/expressions, effects and SFX cue.
- Frame 0 is already the hook image.
- Usually one shot per phrase. Merge tiny phrases into the next shot.
- Illustrate every sentence literally. Props carry the jokes.
- Vary shot sizes: hook MCU → wide reveal → two-shot → insert close-up on the key object → reaction close-up → environment move for the payoff.
- Use light for beats: day for normal, golden for decline or drama, night-blue for explanation. A time jump gets a 6-frame white flash.
- The twist line gets a sting (music stops, low hit, push-in with roll). The last shot's physical payoff lands on the final word.

### 5.2 Story (`web/story.js`)
Rewrite the soldier `story.js` for the new story: `TOTAL` = `frames30`, `SHOTS`, `camAt`, `dofAt`, `LIGHTS`/`lightFor`, `worldAt`, `actorsAt(f, T)`, `fxAt(f, T)`. All are pure functions of the frame. Put the phrase table in the header comment.

### 5.3 World (`web/main.js`)
Keep the engine sections: toon materials, ink contract, `add`/`tbox`, sky, lights, cards, render targets/post, `applyLight`, `drawActors`, `swapForNd`, `renderFrame`. Replace the example world between `// ---------- world ----------` and `// ---------- cards ----------`, plus the story parts of `worldState()`.
- Build from primitives with painted canvas textures (`paint.js`: planks, beams, rotten wood, stone, moss/ivy, grass, dirt, plaster, roof tiles, marble, banners, carved text). Write new painters in the same flat-with-dark-seams style.
- Use `tbox` for constant texel density, a 2-step toon gradient, and fog = horizon colour.
- Background: hills (half-buried spheres), mountains (cones + snow caps), cypress/pine trees, distant houses, painted cloud billboards.
- Set pieces (collapses, falls, doors) are pivoted groups driven by 0..1 progress from `worldAt(f)`, with eased and staggered parts.
- Curved diegetic text uses planar UVs. Check it isn't mirrored.

### 5.4 Cast (`web/roman.js` + `web/cast.js` → `web/toon.js`)
- `romanFront(p, outfitKey, opts)` draws on a 600x1000 design canvas with soles at y=975. The card is 2.25 m tall, so 1 unit = 0.00225 m.
- Add outfits to `OUTFITS` (tunic/cape/armor/helmet/hair/cap/beard/apron/dress/toga) and new headgear and props in the same style. Rename the file's role freely; it is the cast for this story.
- Arm poses: hang, spear, point, up, wave, hip, belly, temple (+swirl), lift, reach (+lift), cheek, shield, cross, thumb, push (finger on the glasses bridge; with `glassUp`), sip, hold.
- Modern outfit options (see the head of `kit/engine/roman.js`): hair, tie + vest, coatLen, trousers + pants, hips, belt, glasses (`true` | `"soft"` + `frame`), pens, sit.
- **Account cast**: when the account has `cast/`, its characters arrive in `web/cast.js` (`OUTFITS.<key>`). Follow its `CAST.md` (fixed look, seed, gestures, do/don't) and compare host shots with its `sheet.png`. Don't recolour them in `roman.js`; a lasting design change goes into `accounts/<account>/cast/` (then `node $R/kit/tools/castsheet.mjs <account>`). Story-only extras stay in `web/roman.js`.
- Expressions: the toon.ts FACE set plus snore, stubborn, squint. Extend FACE for more.
- Rebuild after edits with `cat web/toonbase.js web/roman.js web/cast.js > web/toon.js` (older videos without `web/cast.js`: leave it out). Render a character test sheet before using new designs.
- Billboards turn on yaw only, get a contact blob and an alpha-tested shadow, and are never inked by the world pass.
- Build card keys from `q()`-rounded values (so the canvas redraws only on visible change).
- A detached part (e.g. a lifted helmet) is its own card, aligned with `headCenter(seed)`: y = DECK + (partY − hc) × 0.00225.

### 5.5 Motion: smooth and alive (`web/motion.js`)
- **Cameras**: `camFromKeys(keys, f, {kicks})`. Use smootherstep glides (18-45 f), `easeOut` for reveals and whips, and `path` via-points (Catmull-Rom) for curved moves. Every hold creeps and nothing is static for 4+ frames. Use 3-5° rolls on drama and 7-frame flip-shakes on impacts.
- **Continuity**: prefer continuous moves (pull back from a close-up into the wide, rack focus, crane through the deck, push into an object). Hard cut only on place or time jumps, with a flash.
- **Characters never freeze**: apply `idle(f, seed)` to every card, `blinkAt` blinks, and head bobs on stressed words.
- **Actions**: anticipation → `back` overshoot → `spring` settle. A stamp is a 2-frame dip + dust puff + kick. Laughs are an alternating tilt + bob.
- **Secondary motion**: banner cloth waves, leaves/dust/drips/Zzz effect cards, flowing water. Something always moves.
- **Walks**: `walk()` gives distance + step phase. Feet planted, bob 3-7 %.
- **Lens**: DOF on close-ups and mediums (cInf 8-14 px), focus on the eyes. Wides are sharp. Racks take ~14 f.

### 5.6 Look check (before the full render)
Render stills at each shot's middle plus the transitions and key actions, then a contact sheet, and look at it:
```
node $K/render.mjs stills/a "5,40,..." && $PY $K/sheet.py stills/a stills/sheet_a.jpg
```
- Compare against the numbers in `.claude/skills/cartoon-produce/reference/look.md` (ink weight, colour, DOF, characters). Fix what is clearly off.
- **Narrow vertical frame**: horizontal half-width = d·tan(hfov/2), with hfov = 2·atan(tan(vfov/2)·0.5625). At 4 m and fov 40 that is ±0.8 m, so stage characters in depth.
- Railings or posts across faces (camera inside the rail or ~2.5 m up). The camera path through houses, roofs or bushes. Foreground props under ~2 m away. The hero hidden behind a pillar.
- Language: `node $K/langcheck.mjs` lists every string drawn (cards, signs, painted and carved textures) and FAILS on Latin words in a Thai short. The kit's example painters are English (`P.banner()` = "SPQR", `P.helmetInside()` = "THE BRIDGE IS NOT SAFE"): don't reuse them in a Thai short; write Thai painters like `sign()` in `kit/example/sugar-gate/paint.js`.
- Mirrored text. A detached-part card offset the wrong way. Extrude material groups: 0 = caps, 1 = sides+top.
- Missing ink: debug the edge-only output (`HASH=#e`) or normal/depth (`HASH=#nd`). Ink radius ~2.5 px at 1080. The sky counts as far depth, not a card.
Send the sheet to the user with a one-line shot summary, then continue (don't wait).

### 5.7 Lessons from multi-set stories (verified)
- Several locations: build every set in the same scene, far apart (x 0 / 100 / 200 ...), and switch by camera. Interiors are three-walled stages with no ceiling (the sun still lights them; the camera never looks up).
- Signs, labels, calendars, book covers: `MeshBasicMaterial` with a canvas texture (unlit), Thai text in `Kanit` (or another `kit/fonts/` family; never a system font, `render.mjs` fails on one). Swap or redraw the canvas from `worldAt(f)` for changing text (calendar years, a name being erased).
- Staging math, half-width ≈ 0.26·d at fov 50, 0.2·d at fov 40, 0.15·d at fov 30: compute it for every character in a wide. Crowds go in depth (a few rows within ±half-width), not side by side.
- Camera heights: face height = (975 − faceY) × 0.00225 m (≈1.5 m standing adult); look at the face, not the card centre.
- Props on a table: card y = tableTop − (975 − propBottomPx) × 0.00225 × s, `blob: false`.
- An insert of flat paper needs distance ≈ width / 0.34 at fov 36 (vertical frame), or redesign the paper taller than wide.
- A seated character: shorten the legs (thighs toward camera) and hide the lap behind the chair seat; a 3D armchair in front does the rest.

### 5.8 Lessons from a product / experiment short (a sponsored can short, verified)
- Real-scale props work: a 330 ml can is r 0.0285 × h 0.146 m. Cameras then sit 0.2-1.0 m away; compute the half-width (5.6) for every shot, tight inserts at fov 34-40 still need ~0.3 m.
- A sponsor label: load the flat wrap (`label.png`) with `TextureLoader` and set `window.ready` only after it loads. On `CylinderGeometry` u = 0 faces +z; to face panel u0 to the camera use `rotation.y = 2π(1 − u0)`.
- Bean-head cards are 2.25 m tall: next to tabletop props scale them to ~0.75 and raise them behind the counter so the face sits just above the prop.
- X-ray (show what is inside): a transparent shell over an opaque inner mesh. Toggling `material.transparent` needs `material.needsUpdate = true`, set the shell `depthWrite` off and skip it in the normal/depth pass (`userData.ndSkip`), and give the inner mesh `receiveShadow = false`.
- Glass and water: transparent, `ndSkip` (never inked); a thin dark frame carries the outline; a bright line on the front glass reads as the waterline.
- 2D tag cards near small props: keep them inside the frame at the closest camera of the shot, and above the subtitle band.
- Loop: the last shot whips to the frame-0 camera (a short flash hides any reset) and eases the frame-0 objects into their frame-0 pose with zero speed (`easeOut` to the apex), so frame 0 continues the motion.

### 5.9 Lessons from re-conceptualising a finished short (a sponsored can short, v4, verified)
- New account host or look first: render several options as flat card sheets (vary glasses/outfit/colours), let the
  user pick, then a 3D still in the real set, then store it in `accounts/<account>/cast/` (5.4) before building.
- A new take with a changed opening: keep `story.js` and add `web/storyV4.js` (any name) with a segment table:
  reused shots carry `map: [[old frame, new frame], ...]` (per-segment anchors, like `warp.js`), new shots get their
  own cameras/actors/fx in the same file. Removed old ranges simply have no segment. `audio.py` maps old cues with
  the joined anchors and writes cues for new shots in new frames (`G(f) = f / 30`); drop cues of removed ranges.
- A cut into a different world (inside a drink): build it far away in the same scene (x 200) with its own light
  (sky + fog in the liquid's colour), switch by camera, hide the cut with a short white flash. Pushing into a card
  (the host's lens): end ≥ 0.1 m in front of it (near plane 0.08), easeIn, white out over the last ~14 frames.
- Tags in a moving field: anchor them to the camera's path, not to a molecule, and check the last frame of the shot.

### 5.10 Lessons from the second short of an account (the second short of an account, verified)
- Reuse, don't copy by hand: `setup.sh` brings the cast; copy the account's `sets/*.js` into `web/`; start `main.js`
  from the previous short of the account and replace only the world section. Upgrades to a set go back into
  `accounts/<account>/sets/` with new options that default to the old behaviour.
- **Accounts with their own engine** (`accounts/<account>/sets/main.js`, e.g. a story account): `setup.sh` links `web/` to
  it (`kit/ops/acct_engine.py`): never copy or hand-wire `main.js`. The story names its places in `story.js`
  (`export const SETS = ['rentroom', 'market', 'house']`, plus `'can'` for the sponsor can) and a re-voiced story is
  picked up from `web/storyWarp.js` automatically. A fix or a new option goes into `sets/` (it reaches every linked
  video, so keep the old behaviour as the default); a change only this video needs: make that one file a local copy
  and say why in `work/PLAN.md`. `acct_engine.py status <account>` shows linked / frozen / legacy videos.
- Callout cards (`qCard`, `pillCard`, `arrowCard`, `xCard`, `bubblesCard`, `equalCard`) live in `kit/engine/roman.js`.
- A micro field must be dense where the camera is: a close camera (1-2 m) sees only a few m³, so shrink the field
  (`gasBox`) and add molecules instead of moving the camera inside a sparse box. Hide molecules within ~0.55 m of
  the lens.
- Tags in a field: place them ~0.9 m straight ahead of the camera (`ahead(d, dx, dy)` in the camera frame), closer
  than any molecule, so nothing covers them; scale ~0.15.
- Transparent props (a glass): keep the shell in the normal/depth pass (its silhouette gets ink), skip the liquid,
  ice and drops. Condensation reads as drops on the glass only with a visible trickle + streak.

### 5.11 Characters on furniture, shot rhythm, screens (one of our EP1s + a sponsor brand account study, 2026-11-25)
User on a story EP1: "นั่งบนที่นอนแล้วจมที่นอน, นอนผิดท่า". Causes found in the frames, and what to do:
- **Sitting on a bed / sofa (`sit: true`)**: the card's sole line is the seat, so its y must be the top of the
  **highest** mesh under it (duvet, blanket, cushion), not the mattress, and nothing taller may stand in front of it.
  EP1 put the hero at y 0.48 (mattress top) inside the duvet box (top 0.56, spanning z −2.1…−0.8), so the duvet cut
  him off at the waist. Read the set's boxes (`add(box(w, h, d), ..., x, y, z)`: top = y + h/2) before placing.
- **Lying down**: `lying()` / `lyingC()` (sets/hud.js) roll the card −90° in the picture plane. That is right only when
  the camera looks across the bed (side view). From the foot of the bed (looking along it) it lays the bodies across
  the bed with the legs out of the side (EP1 "คืนนั้นในห้องนี้"). From the foot or the front, draw them **tucked in**:
  the card upright with its head on the pillow, the duvet mesh in front of it up to the chin (only the head and
  shoulders show), eyes closed, a slow breathing bob; or move the camera to the side of the bed.
- **Check every furniture pose in a still from the shot's own camera** (5.6) before the full render: hips visible
  above the seat edge, head on the pillow, no limb through a mesh.
- **Frame around the hard poses**: the study channel shows people chest-up (MCU), standing, or behind a desk/table
  that hides the lap; it never needed a full body on furniture. Prefer that to a wide of a seated or lying card.
- **Rhythm**: a new shot about every 3 s (the study channel: 25-34 cuts in 95-129 s; EP1: 14 cuts in 80 s, most of
  it the same bed wide). About a third are **inserts of the evidence**: the object, screen or paper the line is about
  (a lunchbox note, a ledger with a row per day, an HR email, a CCTV frame with REC + clock, a receipt, a nutrition
  label, a calendar). Plan them in `work/PLAN.md`.
- **Screens and papers fill the frame** (≥ 70 % of the width, readable on a phone) with the key line marked (yellow
  highlight, red circle); small badges pop on the object or person: "×23", "18 ปี", "3,500 บาท", "วันที่ 15", a name
  plate for a new character ("หัวหน้า คุณอนันต์ · 18 ปี").
- **Vote card**: the two options as two cards with an icon each and "หรือ" between, a "คอมเมนต์มาคำเดียว" banner,
  held 2-3 s after the last word (`pauses.py` tail).

Next: `6-sound.md`.
