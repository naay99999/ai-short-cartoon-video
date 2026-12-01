# flat

Flat vector cartoon for comedy shorts (made for the ถ้าหาก account): no outlines, solid fills, soft vertical gradients,
round-headed people, few details. Every object is a complete, readable silhouette. Motion on 1s (smooth), springs and pops.
Measured from flat-vector Thai what-if reels (look only; characters, sets and palette here are our own).

## The numbers
- **Palette** (`FL`): ink `#2b2a3a`, cream paper `#f6efe2`, coral `#ef6b5a`, red `#d8433b`, teal `#2f9e94`, navy `#2c3e6b`,
  yellow `#f6c445`, pink, green, purple, grey; three skin tones, three hair colours. Backgrounds are two-stop vertical
  gradients (`flSky`), the ground a second gradient (`flGround`). 3-5 hues per scene; yellow/red are for signs and gags.
- **Line:** none. Edges are colour against colour. Limbs are round-capped strokes 32-50 px wide at s = 1.
- **People:** ~570 px tall at s = 1, head r = 80 (about 1/3.5 of the height). Use s 0.72-0.96 for actors, ~0.45 for crowds.
- **Text:** Kanit. Headline 62-76 px, weight 800, white with a 16 px ink outline (`flTag`, y ~310); the emphasised words
  on a red plate under it (`hl`). Signs are plates sized to the text (`flSign`). Speech in white bubbles (`flBubble`).
- **Light:** `STYLE.post` adds a soft vignette (corners 16 % darker). Soft ellipse shadows under people and cars.

## Layout rules (9:16)
- Feet stand on y ~1260. **y 1290-1450 stays empty ground**: the burned subtitles sit at y 1370.
- Headline at y ~300-330; nothing important above y 240 or right of x 940.
- One gag object per beat, popped in (`popS`) 2 frames before its word; keep bubbles off faces.

## Kit API (`kit.js`, all prefixed `fl`)
- Shapes: `flFill(P, c)`, `flRR`, `flEll`, `flCirc`, `flLine(P, w, c)`, `flArc`, `flSky`, `flGround`, `flShadow`.
- Text: `flText`, `flTextW`, `flSign`, `flCard`, `flBubble(lines, x, y, size, { s, tail })`, `flTag(str, { hl, at, y, size, a })`.
- People: `flPerson(x, y, s, o)` → `{ handL, handR, head, r, shoulderY }`; `flHead`; `flMom(x, y, s, i, o)` (the stock mom:
  perm, glasses on the head, blush, bright blouse, long skirt; four colourways). Arms are two-bone IK to a hand target
  (`FL_ARM` presets `down hip up wave point out phone chest give cheek`, or `[dx, dy]` from the shoulder), legs start
  inside the torso: **a limb never detaches**. Hairdos `perm bun short long bald cap` (+ `puffs`), moods
  `smile happy flat open angry worry`, `glasses: 'on' | 'head'`, `shades: 'on' | 'head'`, `makeup`, `eyes: 'closed'`, `mask` (true or a colour), `skirt`, `sleeve: 'long'`, `collar`, `sit`.
- Props: `flPhone` (returns the screen rect), `flChat` (generic messenger bubbles: no brand colours), `flCloud`, `flTree`,
  `flBuilding`, `flCar(x, y, s, c, { driver })`, `flRoad(y, h, { scroll })`.

## Frame checklist (on top of grammar/FRAME.md)
- [ ] Can every object be named at a glance at half size? If not, simplify the shape, don't add detail.
- [ ] Every hand, foot and neck overlaps its body; props sit in a hand returned by `flPerson`, not near it.
- [ ] No outlines, no textures; at most one gradient per surface.
- [ ] The subtitle band (y 1290-1450) holds only ground; no face or sign under it.
- [ ] Thai text only, Kanit only; bubbles and plates fit the frame at the scene's camera zoom.
- [ ] A dark scene still separates figure from ground (lighter tops, a light pool, or a lighter floor).

## Loop (one-off clips)
The last scene turns back into frame 0: draw the first scene's back and front layers through a growing iris with
`TT = TT - DURATION` and `B = 0`, lerp the shared character's place and pose to her frame-0 values, and pull the camera
back to z = 1 (a `sceneCta` scene drawing a `hookBack` of the first scene). The voice gets a ~1.3 s tail from `pauses.py` for it.

## Do / don't
- Do reuse `flMom` as the account's recurring type; change the outfit by job (cap + khaki = police, sash = PM).
- Do tell the gag with a sign, a bubble or a prop that pops on the word.
- Don't draw real logos, flags or app UIs; chat screens are generic.
- Don't call `trace()` for flat polygons (it rounds them); `flFill` draws straight edges.

## Not matched
The references use subtle inner shading and animated limb rigs with walk cycles; this kit has neither yet (idle bob, arm
poses and springs only).

## Proven on
An 85 s what-if clip (15 scenes, hard cuts on the voice). Demo: `demo/` (6 s, two eras, one morph).
