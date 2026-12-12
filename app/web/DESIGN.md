---
name: Shorts
description: A calm monochrome desk for reviewing, tracking and planning cartoon shorts over the repo's own files.
colors:
  primary: "oklch(0.546 0.215 262.9)"
  primary-foreground: "oklch(0.99 0 0)"
  selected: "oklch(0.97 0.014 262)"
  warn: "oklch(0.53 0.14 52)"
  ok: "oklch(0.5 0.12 155)"
  destructive: "oklch(0.55 0.2 27)"
  background: "oklch(0.985 0 0)"
  card: "oklch(1 0 0)"
  foreground: "oklch(0.145 0 0)"
  muted-foreground: "oklch(0.52 0 0)"
  muted: "oklch(0.965 0 0)"
  accent: "oklch(0.96 0 0)"
  border: "oklch(0.922 0 0)"
  input: "oklch(0.88 0 0)"
  sidebar: "oklch(0.975 0 0)"
  sidebar-accent: "oklch(0.94 0 0)"
  stage: "oklch(0.2 0 0)"
typography:
  display:
    fontFamily: "'Geist Variable', 'Anuphan', Thonburi, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.25
  headline:
    fontFamily: "'Geist Variable', 'Anuphan', Thonburi, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.375
  title:
    fontFamily: "'Geist Variable', 'Anuphan', Thonburi, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "'Geist Variable', 'Anuphan', Thonburi, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Geist Variable', 'Anuphan', Thonburi, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  thumb: "4px"
  md: "6.4px"
  lg: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 10px"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 10px"
  button-ghost-hover:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    height: "28px"
    padding: "0 10px"
  input-note:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  nav-item:
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 10px"
  nav-item-active:
    backgroundColor: "{colors.sidebar-accent}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 10px"
  list-row:
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  list-row-hover:
    backgroundColor: "{colors.accent}"
  list-row-selected:
    backgroundColor: "{colors.selected}"
  version-segment-active:
    backgroundColor: "{colors.foreground}"
    textColor: "{colors.background}"
    typography: "{typography.label}"
    rounded: "5px"
    height: "28px"
    padding: "0 12px"
  tab:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.body}"
  tab-active:
    textColor: "{colors.foreground}"
    typography: "{typography.title}"
---

# Design System: Shorts

## Overview

**Creative North Star: "The Quiet Review Desk"**

The gallery is a desk, not a dashboard. One list of what needs the creator today sits beside one pane where the clip plays and gets decided; everything else in the app is the same paper, ink and hairline arrangement at a different scale. The clip is the only saturated thing on screen, so the chrome stays monochrome and gets out of its way.

Density is calm and readable rather than packed: two text sizes carry almost every screen (15px for content, 13px for everything said about it), rows breathe at 8px by 12px, and the review pane holds a 32px margin around a tall 9:16 player. Structure comes from 1px hairlines and white-on-near-white surfaces, never from shadows, tinted cards or badges. Status is said in words, in the weight and tone of the text.

The system rejects the admin template the app replaced: no stat-tile grids, no coloured pills, no nested cards, no shadowed panels. It also stays clear of anything childish despite the cartoon content; the playfulness belongs to the videos, not the frame.

**Key Characteristics:**
- Near-white ground, white surfaces, ink text, 1px hairlines, no shadows.
- One blue accent, spent only on the primary decision and the current selection.
- Status as typography: weight and one of three text tones, never a filled pill.
- A four-step type scale (13 / 15 / 20 / 28) in Geist with Anuphan for Thai.
- List + preview (mail-client) structure; the video is the hero, metadata comes after.
- Light and dark themes that follow the OS.

## Colors

A neutral grey ramp with zero chroma, one cobalt blue for action, and two quiet text tones (amber and green) for state.

### Primary
- **Decision Blue** (`primary`): the fill of the one primary action on a screen (ผ่าน vN in the review pane), the focus ring, the text caret, the chosen pinned-comment border, and text links that lead to a decision. Also the source of the text-selection tint (22% mix).
- **Selection Mist** (`selected`): a barely-blue tint that marks the selected list row and the chosen option. It is the accent's shadow, not a second accent.

### Secondary
- **Hold Amber** (`warn`): text only, and narrow. On the home list it marks a clip sent back from review (its meta line) and a clip whose stage could not be read; in the review pane, the "you are watching an older version" warning; in the shell, the offline dot. On the plan page it marks one thing: an overdue slot ("เลยวันแล้ว ยังไม่ได้ลง"). The ready-queue count and urgent empty days are ink at 600, not amber.
- **Passed Green** (`ok`): text only, for done-and-good: "ผ่าน vN", the พร้อมโพสต์ status word, passed checklist ticks, and the live-connection dot.
- **Error Red** (`destructive`): errors only: a failed load (the error box's message and its faint red hairline), a stage read that failed, and a failed check's cross icon. Lateness and gaps in the plan are amber, never red. It never fills a surface.

### Neutral
- **Paper Ground** (`background`): the app ground behind everything.
- **White Sheet** (`card`): the surfaces that sit on the ground: the today list column, plan panels, the prompt box, the note field.
- **Ink** (`foreground`): titles and content text; also the fill of the active version segment (inverted).
- **Pencil Grey** (`muted-foreground`): every secondary line: meta, counts, hints, dates. Tuned to keep 4.5:1 on both ground and sheet.
- **Fog** (`muted`): thumbnail placeholders, inline code, the send-back note block in the review pane, plan slot chips.
- **Hover Fog** (`accent`): hover fill for rows and quiet links.
- **Hairline** (`border`): every divider and outline, always 1px.
- **Field Line** (`input`): the slightly stronger outline of text fields and the scrollbar thumb.
- **Sidebar Paper** (`sidebar`) and **Sidebar Press** (`sidebar-accent`): the shell column and its active nav item.
- **Stage Black** (`stage`): the letterbox behind the video player.

### Named Rules
**The One Blue Rule.** Blue appears on at most one control per view (the primary decision) plus the current selection. Secondary buttons are outlined in hairline, never blue.

**The Text-Only Signal Rule.** Amber, green and red colour words, small icons and dots only. They never fill a chip, a card or a row; red may at most draw the faint outline of an error box.

**The Red-Means-Broken Rule.** Red is reserved for something that failed to load or failed a check. Lateness is amber; emptiness and gaps are said in ink weight, not colour.

**The Narrow Amber Rule.** Amber marks only what is already overdue or returned and owes a fix: a sent-back clip, an unreadable stage, an overdue plan slot, the stale-version warning, the offline dot. Something merely coming up (a short queue, an empty day in the next three) is ink at 600; plan slot states are pencil grey (posted, in production), green (ready) or ink (missing, open).

## Typography

**Display Font:** Geist Variable (with Anuphan for Thai glyphs, then Thonburi, sans-serif)
**Body Font:** the same stack; there is one family.
**Label/Mono Font:** none; tabular figures (`tabular-nums`) on counts, times and version numbers instead of a mono face.

**Character:** Geist's neutral, engineered Latin carries slugs and version numbers; Anuphan's clean loopless-leaning Thai matches its x-height so mixed Thai/English lines read as one voice. The system has exactly two weights, 400 and 600: Anuphan is loaded at those, and the medium weight token is remapped to 600 so Thai and Latin emphasis always match. Weight is spent sparingly: of the buttons on a screen only the filled primary is 600; outline, ghost and secondary labels stay 400.

### Hierarchy
- **Display** (600, 28px, 1.25): page titles on account, clip and plan pages, and the one headline figure in the week review panel.
- **Headline** (600, 20px, 1.375): the วันนี้ header, the clip title in the review pane, empty-state headlines.
- **Title** (600, 15px): section and group headings (folded groups), the selected row's title, the active tab, the filled primary button's label. List titles at rest, inactive tabs and every non-primary button stay 400.
- **Body** (400, 15px, 1.5): content text, list titles, outline and ghost buttons in the review pane, the note field, the send-back note block. Long prose caps at 72ch.
- **Label** (400, 13px): everything said about the content: meta lines, counts, dates, hints, field labels, section heads in the today list (600 there).

### Named Rules
**The Two Sizes Rule.** A screen is built from 15px and 13px; 20px and 28px appear once per view as its title. If a third size seems needed, change weight or tone instead.

**The One Primary Weight Rule.** Among buttons, 600 belongs to the filled primary alone; a screen has one. Outline, ghost and secondary labels are 400, so the decision is the only heavy control in view.

**The Weight Ladder Rule.** Emphasis has one step, 400 → 600, and stops; a medium weight renders as 600. No bold 700, no all-caps or letter-spaced kickers above headings. Uppercase is reserved for short codes (language tags like TH/EN, comment option ids).

## Layout

A fixed 220px sidebar (wordmark, วันนี้ with its review count, the account list, a live-state footer) sits beside a scrolling main area; the shell fills the viewport height.

The home route splits main into a list column (`clamp(340px, 34vw, 520px)`, white sheet, hairline right edge) and a preview pane. The pane is a two-column grid: the tallest 9:16 player that still leaves a 260px info column, capped at 720px tall, with 32px padding and 32px gap. Info stacks in 24px steps; the secondary links pin to the bottom.

The account, clip and plan pages are part of the same desk: each sits in a centred column up to 72rem wide with 32px padding, stacking sections 24 to 32px apart, and switches views with an underline tab row. Account clips lay out as a grid of 9:16 cards; the plan board uses four columns; the plan calendar is a 7-column hairline grid; plan health above it is prose (one status sentence and a bulleted list of what needs doing), not a panel of numbers.

Spacing rhythm: 4 / 8 / 12 / 20 / 24 / 32px. Rows pad 8px by 12px with 12px between thumb and text; list section headings inset 20px. Desktop only (the product runs locally on a Mac); responsive behaviour is limited to plan panels stacking below `md`.

## Elevation & Depth

Flat. Depth is told by tone and line: the near-white ground, white sheets on it, and 1px hairlines between them. There are no shadows at rest or on hover; hover is a fog fill, selection a blue mist, focus a 2px blue outline offset 2px. The only element with weight is the video itself on its stage-black letterbox.

### Named Rules
**The Hairline-Not-Shadow Rule.** If two areas need separating, use a 1px `border` line or a step from ground to sheet. Never a drop shadow, never a card inside a card.

## Shapes

Gentle, small corners: 4px on list thumbnails, about 6px on rows, nav items, fields, prompt boxes and the error box, 8px on buttons, cards, panels, dialogs, loading skeletons and the video frame. Nothing exceeds 8px. Video covers are always 9:16 and clipped to their corner. Dashed hairline outlines mark an absent video ("ยังไม่มีวิดีโอ"). Status dots are the only full circles (6px).

## Components

### Buttons
Quiet and plain; the one blue button is the decision.
- **Shape:** gently curved (8px).
- **Primary:** Decision Blue fill, near-white 600 text (the only button label at 600), 40px tall in the review pane with 15px text and an inline key hint (A); hover lightens to 80%.
- **Outline:** hairline border on the ground colour, ink text at 400, fog fill on hover (ส่งกลับ, the plan link).
- **Ghost:** no border, 400 text; fog on hover (copy, folder, small links). Used for every tertiary action.
- **Focus:** 2px Decision Blue outline, 2px offset. Pressed buttons drop 1px.

### Key Hints
Inline `kbd` tags inside buttons (A, R): a hairline in the current text colour at 25%, 70% opacity, tiny and quiet. Keyboard shortcuts J/K/A/R are explained in a 13px hint line, not a legend panel.

### Version Switch
A segmented control inside a 1px hairline box (6px corner, 2px inset): segments are 28px tall, 13px tabular numbers; the active one inverts to ink on paper, the others are pencil grey that darkens on hover.

### Status Text
Status is a word, never a pill. รอตรวจ is ink at 600, พร้อมโพสต์ is Passed Green at 600, กำลังทำ, โพสต์แล้ว and พักไว้ are pencil grey at 400. A detail follows after a middle dot in pencil grey ("รอตรวจ · v3"); "ลงแล้วหรือยัง?" (an approved clip 2+ days old) is ink at 600, an unknown Status word is destructive red.

### List Rows (Today List)
- **Structure:** a 36px-wide 9:16 thumbnail (4px corner, fog placeholder with a film glyph when there is no cover), a 15px title and a 13px meta line, and a right-aligned 13px tabular side value: the version, the posting time, or for in-production clips an age ("N วัน") counted from the folder's last change (`touched`), shown only from one day up.
- **States:** hover fills Hover Fog; selected fills Selection Mist and lifts the title to 600; the meta line turns Hold Amber only when the clip was sent back from review or its stage could not be read. An old age alone stays pencil grey.
- **Grouping:** sections (รอตรวจ, รอ publish, ค้าง, ลงวันนี้) are headed by a 13px semibold label with its count in pencil grey and separated by hairlines.

### Cards / Containers
- **Corner Style:** 8px.
- **Background:** White Sheet on Paper Ground.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px hairline; panels split internally with hairline dividers rather than nested boxes.
- **Internal Padding:** 20px in plan panels, 12px in option cards.

### Clip Cards (account grid)
A 9:16 cover with an 8px corner and no frame, a two-line 15px title that underlines on hover, and one status line. A language tag (11px, uppercase code, translucent paper) may sit in the top-right corner.

### Inputs / Fields
- **Style:** White Sheet fill, 1px Field Line, 6px corner, 15px text, pencil-grey placeholder, Decision Blue caret.
- **Focus:** border turns Decision Blue with a soft 3px ring at 20%.

### Agent Prompt (signature)
The hand-off to the AI agent: a hairline-outlined white box holding the exact sentence to paste, in 15px body text, with a ghost "คัดลอก" button at its right end. Every stuck or waiting clip ends with one.

### Review Pane
The decision surface beside the today list. The clip title leads (20px, 600, balanced); directly under it a 13px pencil-grey slugline reads "account · slug" on one line, with the series ("ซีรีส์ …") on its own 13px line below when it differs from the title. Then the player, the version switch, the send-back note block when the clip was returned earlier, the note field and the decision row. Nothing sits above the title.

**Send-back note:** a Fog-filled block (6px corner, 8px by 12px padding) in 15px ink stating which version was sent back, when, and the note; a 13px pencil-grey line under it asks whether the current version fixed it. It sits above the decision actions. Fog, not amber: it is context for the decision, not an alarm.

### Tabs
One tab language everywhere (account filters, plan views, the clip page's post / script / fields): a row of plain words over a full-width hairline, with no box or fill. Triggers are 15px. Inactive tabs are 400 pencil grey and darken on hover; the active tab alone is ink at 600 with a 2px ink underline sitting on the hairline. Counts follow a tab name in 13px tabular pencil grey.

### Dialogs
A white sheet with an 8px corner and a faint ink ring at 10% instead of a shadow, 20px padding, opening with a short fade and slight zoom. The footer is a Fog strip behind a top hairline, bleeding to the sheet's edges and rounded on its bottom corners (8px) to follow the sheet.

### Navigation
Sidebar nav items are 32px tall, 15px text at 80% ink, 6px corner, a 16px line icon at 70% opacity where there is one, and a right-aligned 13px tabular count. Hover fills Sidebar Press; active is Sidebar Press plus 600 weight. The account's plan link indents under its account. The footer states live sync in 13px with a 6px green (online) or amber (offline) dot.

## Do's and Don'ts

### Do:
- **Do** keep the accent to the primary decision and the selection (One Blue Rule); make every other action outline or ghost.
- **Do** say status in words with weight and tone (ink 600 for รอตรวจ, green for ready, pencil grey for the rest).
- **Do** build each screen from 15px content and 13px meta, with one 20px or 28px title.
- **Do** separate areas with 1px hairlines and the ground-to-sheet step.
- **Do** show clips at 9:16 and put the player before metadata.
- **Do** end a waiting state with the sentence to give the agent and a copy button.
- **Do** keep amber for what is overdue or sent back, say upcoming gaps in ink 600, and keep red for things that failed.
- **Do** give the 600 weight to the one filled primary button; every other button label is 400.
- **Do** use tabular figures for counts, times and version numbers.
- **Do** define every colour for both themes through the `:root` and `.dark` tokens.

### Don't:
- **Don't** use shadows, nested cards, or corners above 8px.
- **Don't** put status in coloured pills or badges, or fill a surface with amber, green or red.
- **Don't** add stat-tile grids or dashboard chrome; one big number per plan panel at most.
- **Don't** use uppercase or letter-spaced labels above headings, or weights above 600.
- **Don't** introduce a second accent hue or a second type family.
