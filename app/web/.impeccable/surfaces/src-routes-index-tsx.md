---
version: 1
slug: "src-routes-index-tsx"
primary_target: "src/routes/index.tsx"
related_targets: ["src/routes/__root.tsx"]
---

# วันนี้ (home) + app shell

Scope: the whole gallery app's shell and its home route `/` ("วันนี้"). Mode: Operate.
Audience/job: solo Thai creator (and repo cloners) opens the gallery to see what needs them today across all channels: review clips, see what is stuck, see what posts today, then hand the next step to the AI agent.
Constraints: UI Thai; stack unchanged (React + TanStack + Base UI/shadcn + Tailwind); every write is a plain-file edit (VIDEO.md); light, calm, not an admin template, not childish.
Phase 1 = tokens + shell + วันนี้ with review pane. Phase 2 = account, video and plan pages in the same system.

## Direction contract

THESIS: one list of today's work, one pane to decide it; reviewing a clip never leaves the page. Refuses the admin dashboard of cards, stat tiles and badges.

OWN-WORLD: near-white ground #fafafa, white surface, ink #0a0a0a, secondary #737373, 1px hairlines #e5e5e5, no shadows, no nested cards, radius ≤8px. One accent (blue #2563eb) only on the primary action ผ่าน and the selected row; amber text only for ค้าง. Geist + Anuphan, weights 400/600, scale 13/15/20/28.

STORY: the visitor sees how many clips wait for review, picks the top one, watches it in place, presses A (ผ่าน, writes `Review: passed vN`) or R (ส่งกลับ + โน้ต, writes `Review: returned` and Status: script), and J moves to the next. Stuck clips show their stage in Thai and the sentence to tell the agent.

FIRST VIEWPORT: sidebar 220px (Shorts, วันนี้, ช่อง list, live state) · list column ~520px grouped รอตรวจ / รอ publish / ค้าง / ลงวันนี้ with 9:16 thumbs · preview pane with a 9:16 player, title, version switch v1|v2, ผ่าน (accent) and ส่งกลับ, note field, key hints. Primary action = ผ่าน in the pane.

FORM: monochrome product canon chosen by the user over the rolled worlds ("clean/minimal ใช้งานง่าย"), layout = variant แบบ 1 รายการ + พรีวิว (list + preview, mail-client structure). seed: seed:b287fd24560ca8b5 (user adopted declined challenger digital-design-canon-monochrome-product-marketing; then picked mono-split).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
