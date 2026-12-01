# Gallery UI (MVP) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local web app (`bun run app`) that shows every account and video under `accounts/` with status, pipeline stage, versions, caption and script, plays the videos, changes `VIDEO.md` status, and updates live when files change.

**Architecture:** Bun workspaces `app/server` (Elysia, reads the files, calls `kit/tools/status.py --json` through one spawn wrapper, SSE from a recursive `fs.watch`) and `app/web` (Vite + React + shadcn + TanStack Router/Query, typed client via Eden Treaty importing `type App` from the server). Files under `accounts/` stay the only source of truth.

**Tech Stack:** Bun 1.3, Elysia 1.x, `@elysiajs/eden`, `@elysiajs/static`, Vite, React 19, TypeScript, Tailwind v4 (`@tailwindcss/vite`), shadcn/ui, `@tanstack/react-router` + `@tanstack/router-plugin`, `@tanstack/react-query`, `react-markdown`; Python 3 stdlib `unittest` for `status.py`.

**Spec:** `docs/superpowers/specs/2026-11-10-gallery-ui-design.md`

## Global Constraints
- Package manager: **bun** (root `bun.lock`). Root `package.json` gets `"workspaces": ["app/*"]`. Packages: `@shorts/server`, `@shorts/web`.
- Server binds `127.0.0.1:3001`; Vite dev on 5173 proxies `/api` and `/media` to it.
- Ids: `account`, `slug`, `lang` match `^[a-z0-9-]+$` → else 400.
- `/media` serves only files under `<video>/versions/` or `<video>/publish/` → else 403. HTTP Range supported (206 + `Content-Range`).
- Statuses accepted by PATCH: `script | review | approved | posted`. In-progress group = `script`, `draft`, `-`, anything unknown.
- `approved` needs `publish/<slug>.mp4` (409, reason `เตรียม publish/ กับ Claude ก่อน`). `posted` needs a single-line `posted` value. Leaving `posted` sets `Posted: -`.
- VIDEO.md writes change only the `Status:` / `Posted:` lines; atomic (temp file in the same dir + rename).
- `status.py` text output byte-identical to before; `--json` added. Spawn timeout 10 000 ms. Python: `.venv/bin/python`.
- Watch debounce 1000 ms per id; SSE keep-alive comment every 25 s.
- UI copy in Thai: status labels `script`→`กำลังทำ`, `review`→`รอตรวจ`, `approved`→`พร้อมโพสต์`, `posted`→`โพสต์แล้ว`; stage error `ตรวจ stage ไม่ได้`; offline `ออฟไลน์`.
- `_sandbox/` is never listed. `.env` is never read.
- User rule: **no git commits** unless the user asks. Each task ends with a checkpoint (tests + typecheck green), not a commit.
- User rule: reply in Thai; code, names, docs in English.

## Review Focus
1. Posted value containing a newline (`"2026-11-11\nStatus: review"`) → 400, VIDEO.md untouched (would inject lines). Test: `rejects multi-line posted` (Task 5).
2. VIDEO.md with CRLF line endings or no trailing newline, or missing entirely (a video folder with only `SCRIPT.md`) → rewrite keeps the line endings / trailing state; a missing file is created as `Status: <s>\nPosted: -\n`. Tests: `keeps CRLF and no trailing newline`, `creates lines in empty text` (Task 3).
3. Encoded traversal in media path (`/media/a/s/versions/%2e%2e/%2e%2e/.env`) or a symlink inside `versions/` pointing outside → 403. Test: `refuses encoded traversal and symlink escape` (Task 6).
4. A render writing hundreds of frames in one second, or `rm -rf` of a `lang/` folder → one `video.changed` per id per debounce window, no crash on vanished paths. Test: `coalesces bursts and survives deletes` (Task 7).
5. `status.py` printing garbage / exiting non-zero / hanging (half-written `phrases.json`) → that video's pipeline is `{ error }`, every other video still loads. Test: `pipeline error does not break the account` (Task 4).

---

### Task 1: `status.py --json`

**Files:**
- Modify: `kit/tools/status.py` (`status()` returns a dict; printer formats it; `--json` flag; docstring usage lines)
- Create: `kit/tools/test_status.py`, `kit/tools/testdata/status_golden.json`

**Interfaces:**
- Produces: `status.py --json <video>` → object, `status.py --json --all` → array, each
  `{"path": str (relative to ROOT), "title": str, "status": str, "current": str, "stage": str, "done": bool, "next": str|null, "checks": [{"ok": bool, "label": str}]}`.
  `next` is the stage file name (`"5-build.md"`), `"7-render.md"` for picture test, `null` when done. `done` is true for stages starting with `done`. `checks` = checks that ran, up to and including the first failing one; `[]` on the done/picture-test shortcuts.
- Python: `result(P) -> dict` (keys above); `status(P, verbose=True)` keeps its current return value (the stage string) and prints exactly as now.

- [ ] **Step 1: Build fixtures + golden from the UNCHANGED script.** In `test_status.py`, `make_fixtures(tmp) -> dict[name, path]` creates video folders covering: `no-script` (only `web/story.js` with custom content), `draft` (`SCRIPT.md` `Status: draft`), `voice-missing` (approved script), `mid-3d` (approved + `voice.mp3` + `work/phrases.json {"frames30": 10}` + `work/PLAN.md` + custom `web/story.js`), `subs-wanted` (as mid-3d plus stills, music/sfx/mix_raw newer than phrases, 10 frames, `Subs: outline` in SCRIPT.md, no subs.mov), `done-cleared` (VIDEO.md `Status: approved`, `versions/v2.mp4`, no frames), `mid-2d` (`piece.json {"format":{"fps":24}}`, approved script, voice + `phrases.json {"duration": 1}`). Add a `__main__`-only helper `--write-golden` that runs the current `status.py <path>` on each and stores stdout with the tmp path replaced by `<P>` into `testdata/status_golden.json`. Run it once now.
  Run: `.venv/bin/python kit/tools/test_status.py --write-golden` → writes 7 entries. Also save `.venv/bin/python kit/tools/status.py --all > <scratch>/all_before.txt` (scratchpad dir) for Step 4.
- [ ] **Step 2: Write failing tests.** `test_text_unchanged` (each fixture's stdout, tmp path → `<P>`, equals golden); `test_json_matches_text` (for each fixture: `--json` parses; `stage` equals the `STAGE:` value up to the first ` (` for `done…` cases or exactly otherwise; `checks` labels/ok equal the `✓/✗` lines in order; `done` per rule; `next` equals the file named after `stages/` in the `NEXT:` line, or null for done); `test_json_all_is_array` (`--json --all` from repo root parses to a list whose `path` values equal the first column of `--all`).
  Run: `.venv/bin/python kit/tools/test_status.py -v` → `test_text_unchanged` PASS, json tests FAIL (unknown flag).
- [ ] **Step 3: Implement.** Refactor so `result(P)` builds the dict and the text printer formats from it; `__main__` handles `--json` before/after other args. Keep the `--all` text table identical.
- [ ] **Step 4: Run** `.venv/bin/python kit/tools/test_status.py -v` and `.venv/bin/python kit/tools/test_subs.py` → all PASS; `diff <scratch>/all_before.txt <(.venv/bin/python kit/tools/status.py --all)` → no output.
- [ ] **Step 5: Checkpoint** (no commit).

### Task 2: Workspace + server skeleton + path safety

**Files:**
- Modify: `package.json` (workspaces; scripts added in Task 11), `.gitignore` (`app/web/dist/`, `app/web/src/routeTree.gen.ts`)
- Create: `app/server/package.json` (`@shorts/server`, `"exports": {".": "./src/app.ts"}`, scripts `dev: bun --watch src/index.ts`, `test: bun test`, `typecheck: tsc --noEmit`), `app/server/tsconfig.json` (strict, `types: ["bun"]`), `app/server/src/config.ts`, `app/server/src/types.ts`, `app/server/src/fs/paths.ts`, `app/server/src/app.ts`, `app/server/src/index.ts`, `app/server/test/paths.test.ts`
- Deps: `bun add elysia @elysiajs/static` and `bun add -d @types/bun typescript` in `app/server`.

**Interfaces:**
- `config.ts`: `export const ROOT: string` (repo root, from `import.meta.dir`), `PORT = 3001`, `HOST = "127.0.0.1"`, `PYTHON = join(ROOT, ".venv/bin/python")`.
- `types.ts`: `VideoId = { account: string; slug: string; lang?: string }`; `Check = { ok: boolean; label: string }`; `Pipeline = { title: string; stage: string; done: boolean; next: string | null; checks: Check[] } | { error: string }`; `VersionEntry = { n: number; date: string; note: string }`; `LiveEvent = { type: "video.changed"; id: string } | { type: "account.changed"; account: string }`.
- `paths.ts`: `SEGMENT = /^[a-z0-9-]+$/`; `isSegment(s: string): boolean`; `videoKey(id: VideoId): string` (`a/s` or `a/s/lang/xx`); `videoDir(root: string, id: VideoId): string`; `resolveMedia(root: string, id: VideoId, rel: string): string | null` (decode, `realpath`, must be inside `realpath(videoDir)/versions/` or `/publish/` and be a file); `idFromPath(root: string, abs: string): LiveEvent | null` (`accounts/a/ACCOUNT.md` → account.changed; `accounts/a/s/...` → video `a/s`; `accounts/a/s/lang/xx/...` → `a/s/lang/xx`; anything else null).
- `app.ts`: `createApp(opts: { root: string; runner?: Runner; watch?: boolean })` returns the Elysia instance (routes added by later tasks); `export type App = ReturnType<typeof createApp>`. `GET /api/health` → `{ ok: true }`.
- `index.ts`: `createApp({ root: ROOT, watch: true }).listen({ hostname: HOST, port: PORT })`.

- [ ] **Step 1: Failing tests** in `paths.test.ts`: `isSegment` accepts `sample-clip`, rejects `Can`, `a/b`, `..`, `""`, `ก`; `videoKey` both forms; `idFromPath` for the four cases above incl. a frame file `accounts/a/s/frames/f0001.jpg` → `a/s`; `resolveMedia` returns the path for `versions/v3.mp4`, null for `work/x.json`, `../VIDEO.md`, missing file.
  Run: `cd app/server && bun test` → FAIL (module missing).
- [ ] **Step 2: Implement** `config.ts`, `types.ts`, `paths.ts`, `app.ts` (health only), `index.ts`.
- [ ] **Step 3: Run** `bun test` → PASS; `bun run typecheck` → 0 errors; `bun src/index.ts` then `curl -s 127.0.0.1:3001/api/health` → `{"ok":true}`.
- [ ] **Step 4: Checkpoint.**

### Task 3: Markdown parsers + VIDEO.md rewrite + status rules

**Files:**
- Create: `app/server/src/fs/md-fields.ts`, `app/server/src/fs/account-md.ts`, `app/server/src/fs/video-md.ts`, `app/server/src/status-rules.ts`, `app/server/test/md.test.ts`, `app/server/test/status-rules.test.ts`

**Interfaces:**
- `md-fields.ts`: `leadingFields(text: string): { fields: Record<string, string>; end: number /* line index after the last field line, 0 if none */; heading: string | null }` — skip one optional `# heading` and blank lines, then consume consecutive lines matching `/^([A-Z][A-Za-z ]*):\s*(.*)$/`; stop at the first other line. Never throws.
- `account-md.ts`: `parseAccountMd(text: string): { title: string | null; fields: Record<string, string>; notes: string }` (`notes` = text after the field block, trimmed).
- `video-md.ts`: `parseVideoMd(text: string): { fields: Record<string, string>; status: string; current: string; posted: string; versions: VersionEntry[] }` (missing → `"-"`; versions from lines `/^- v(\d+)\s+(\d{4}-\d{2}-\d{2})\s+(.*)$/` under `## Versions`, newest first); `setStatusLines(text: string, status: string, posted: string): string`; `writeAtomic(path: string, text: string): Promise<void>`.
- `status-rules.ts`: `STATUSES = ["script","review","approved","posted"] as const`; `type Status`; `statusGroup(raw: string): "progress" | "review" | "approved" | "posted"`; `checkTransition(to: Status, ctx: { hasPublishMp4: boolean; posted?: string }): { ok: true; posted: string } | { ok: false; reason: string }` — returns the `Posted:` value to write (`posted` when to=posted, else `"-"`).

- [ ] **Step 1: Failing tests** (`md.test.ts`): parse the real sample-clip VIDEO.md text (copy it inline) → status `approved`, current `v3`, `fields.Sponsor` starts `Acme`, versions `[3,2,1]` with dates `2026-11-10`; parse ACCOUNT.md text (inline copy) → title `demo-3d`, `fields.Look` starts `3d`, notes starts `## Notes`; garbage text `"\u0000\n:::\n"` → all `-`, no throw; `setStatusLines` on sample-clip text with (`posted`,`2026-11-11 tiktok.com/x`) changes exactly lines 1 and 3 (compare split arrays); `keeps CRLF and no trailing newline`; `creates lines in empty text` → `"Status: review\nPosted: -\n"`; missing `Posted:` line inserted right after the last field line.
  (`status-rules.test.ts`): `approved` without mp4 → `{ok:false, reason:"เตรียม publish/ กับ Claude ก่อน"}`; with mp4 → ok, posted `-`; `posted` without value → not ok; `posted` with value → ok + value; `statusGroup("draft")`, `("-")`, `("weird")` → `progress`.
  Run: `bun test` → FAIL.
- [ ] **Step 2: Implement** the four modules (`writeAtomic`: write `.<name>.tmp` in the same dir then `rename`).
- [ ] **Step 3: Run** `bun test` + `bun run typecheck` → PASS / 0 errors.
- [ ] **Step 4: Checkpoint.**

### Task 4: Scan, spawn wrapper, status service, catalog

**Files:**
- Create: `app/server/src/fs/scan.ts`, `app/server/src/kit/run.ts`, `app/server/src/kit/status.ts`, `app/server/src/catalog.ts`, `app/server/test/fixture.ts`, `app/server/test/catalog.test.ts`

**Interfaces:**
- `scan.ts`: `MARKERS = ["SCRIPT.md","VIDEO.md","piece.json","web"]`; `listAccounts(root): Promise<string[]>` (dirs under `accounts/` with a valid segment name); `listVideos(root, account): Promise<string[]>` (slugs with a marker); `listLangs(root, account, slug): Promise<string[]>`.
- `run.ts`: `type RunResult = { code: number | null; stdout: string; stderr: string; timedOut: boolean }`; `type Runner = (cmd: string[], opts: { cwd: string; timeoutMs: number }) => Promise<RunResult>`; `export const bunRunner: Runner` (`Bun.spawn`, kill on timeout).
- `kit/status.ts`: `createStatusService(root: string, runner: Runner): { get(id: VideoId): Promise<Pipeline>; invalidate(key: string): void }` — runs `[PYTHON, "kit/tools/status.py", "--json", "accounts/" + videoKey(id)]`, timeout 10 000, caches by `videoKey`; non-zero exit / timeout / JSON error → `{ error: <first 300 chars of stderr or "timeout"/"bad json"> }` (errors are not cached).
- `catalog.ts`: `createCatalog(root: string, status: StatusService)` with
  `accounts(): Promise<AccountSummary[]>` — `{ name, look: string, language: string, niche: string, videoCount: number, groups: Record<"progress"|"review"|"approved"|"posted", number> }` (from VIDEO.md only, no python);
  `account(name): Promise<AccountDetail | null>` — `{ name, title, fields, notes, videos: VideoCard[] }`;
  `video(id): Promise<VideoDetail | null>`;
  `setStatus(id, to: Status, posted?: string): Promise<{ ok: true } | { ok: false; code: 404 | 409; reason: string }>` (reads VIDEO.md fresh, `checkTransition`, `setStatusLines`, `writeAtomic`, then `status.invalidate`).
  `VideoCard = { account, slug, title: string, status: string, group, current: string, pipeline: Pipeline, cover: string | null, langs: string[] }` (`title` = pipeline title or slug);
  `VideoDetail = VideoCard & { lang: string | null; fields: Record<string,string>; posted: string; versions: (VersionEntry & { url: string | null })[]; publishVideo: string | null; script: string | null; caption: string | null }`.
  Media URLs: `/media/<account>/<slug>/<rel>` + `?lang=xx` for variants; `url` null when `versions/v<n>.mp4` is missing.
- `test/fixture.ts`: `makeTree(): Promise<string>` → temp root with `accounts/acc/ACCOUNT.md`, `accounts/acc/one/` (VIDEO.md `Status: approved`, `Current: v2`, versions log v2 + v1 but only `versions/v2.mp4` on disk, `publish/one.mp4`, `publish/cover.jpg`, `publish/caption.txt`, `SCRIPT.md`), `accounts/acc/two/` (only `SCRIPT.md`), `accounts/acc/one/lang/en/VIDEO.md`; `stubRunner(map: Record<string, RunResult | "hang">): Runner`.

- [ ] **Step 1: Failing tests** (`catalog.test.ts`): `accounts()` → one entry `acc`, `videoCount 2`, groups `{approved:1, progress:1, review:0, posted:0}`; `account("acc")` → cards `one`, `two` sorted by slug, `one.langs = ["en"]`, `one.cover = "/media/acc/one/publish/cover.jpg"`, `two.cover = null`; `video({acc,one})` → versions `[2,1]` with `url` set for 2 and null for 1, `publishVideo` set, `caption` text, `script` text; `video` for missing slug → null; `pipeline error does not break the account` (stub exits 1 for `two`, hangs for nothing else → `two.pipeline` has `error`, `one.pipeline.stage` set); status cache: two `get` calls → runner called once; after `invalidate` → twice; `setStatus` approved on `two` → 409; posted on `one` with value → VIDEO.md contains `Status: posted` and `Posted: <value>`.
  Run: `bun test` → FAIL.
- [ ] **Step 2: Implement** the four modules.
- [ ] **Step 3: Run** `bun test` + typecheck → PASS. Smoke against the real repo: `bun -e 'import {createCatalog} from "./src/catalog"; …'` prints sample-clip with stage `done (cleared)`.
- [ ] **Step 4: Checkpoint.**

### Task 5: API routes

**Files:**
- Create: `app/server/src/routes/accounts.ts`, `app/server/src/routes/videos.ts`, `app/server/test/routes.test.ts`
- Modify: `app/server/src/app.ts` (build status service + catalog from `opts`, mount routes, `onError` → JSON `{ error }`)

**Interfaces:**
- Routes exactly as in the spec's API block, each with `t.*` schemas for params, query (`lang?: string`), body and responses so Eden types flow. Params validated with `isSegment` → 400 `{ error: "bad id" }`. PATCH body `t.Object({ status: t.Union(STATUSES literals), posted: t.Optional(t.String({ pattern: "^[^\\r\\n]{1,200}$" })) })`. 404 `{ error: "not found" }`; 409 `{ error: reason }`.
- Routes are Elysia plugins: `accountRoutes(catalog)`, `videoRoutes(catalog)`.

- [ ] **Step 1: Failing tests** with `app.handle(new Request(...))` on the fixture tree: GET accounts 200 + shape; GET `/api/accounts/Acc` 400; GET unknown account 404; GET video detail; GET `?lang=en` returns the variant (`lang: "en"`); PATCH approved on `two` 409 with Thai reason; PATCH posted on `one` 200 then GET shows `status: "posted"`; `rejects multi-line posted` → 400/422 and VIDEO.md bytes unchanged.
  Run: `bun test` → FAIL.
- [ ] **Step 2: Implement** routes + wire in `createApp`.
- [ ] **Step 3: Run** `bun test` + typecheck → PASS.
- [ ] **Step 4: Checkpoint.**

### Task 6: Media route with Range

**Files:**
- Create: `app/server/src/routes/media.ts`, `app/server/test/media.test.ts`
- Modify: `app/server/src/app.ts` (mount)

**Interfaces:**
- `mediaRoutes(root: string)`: `GET /media/:account/:slug/*` (`?lang`). Uses `resolveMedia`; null → 403. No `Range` → 200 `Bun.file`. `Range: bytes=a-b|a-|-n` → 206 with `Content-Range: bytes a-b/size`, `Accept-Ranges: bytes`, body `file.slice(a, b+1)`; unsatisfiable → 416.

- [ ] **Step 1: Failing tests:** 200 full `publish/cover.jpg` with correct length; `Range: bytes=0-3` → 206, 4 bytes, `Content-Range: bytes 0-3/<size>`; `bytes=-2` → last 2 bytes; `bytes=999999-` → 416; `work/x` → 403; `refuses encoded traversal and symlink escape` (`versions/%2e%2e/VIDEO.md` → 403; symlink `versions/evil.mp4 → <tmp>/outside.txt` → 403).
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Run** `bun test` + typecheck → PASS. Manual: `curl -sI -H 'Range: bytes=0-99' 127.0.0.1:3001/media/demo-3d/sample-clip/versions/v3.mp4` → `206`.
- [ ] **Step 4: Checkpoint.**

### Task 7: Live update (bus, watcher, SSE)

**Files:**
- Create: `app/server/src/live/bus.ts`, `app/server/src/live/watch.ts`, `app/server/src/routes/events.ts`, `app/server/test/live.test.ts`
- Modify: `app/server/src/app.ts` (when `opts.watch`: watcher → `status.invalidate` + `bus.emit`; mount events route)

**Interfaces:**
- `bus.ts`: `createBus(): { emit(e: LiveEvent): void; subscribe(fn: (e: LiveEvent) => void): () => void }`.
- `watch.ts`: `createWatcher(root: string, onEvent: (e: LiveEvent) => void, debounceMs = 1000): { close(): void }` — `fs.watch(join(root,"accounts"), { recursive: true })`, map with `idFromPath`, one timer per key (`video:<id>` / `account:<name>`); errors from vanished paths are swallowed.
- `events.ts`: `eventRoutes(bus)`: `GET /api/events` → `Response` with `ReadableStream`, `Content-Type: text/event-stream`, `Cache-Control: no-cache`; each event `data: <json>\n\n`; `: ping\n\n` every 25 000 ms; unsubscribe on cancel.

- [ ] **Step 1: Failing tests:** bus subscribe/unsubscribe; watcher (debounce 50) on a fixture tree: write 200 files into `accounts/acc/one/frames/` within 100 ms → exactly one `{type:"video.changed", id:"acc/one"}`; edit `ACCOUNT.md` → `account.changed`; `coalesces bursts and survives deletes` (`rm -rf accounts/acc/one/lang` → event for `acc/one/lang/en` or `acc/one`, no throw, watcher still reports later writes); SSE: `app.handle(GET /api/events)`, emit on bus, read first chunk → `data: {"type":"video.changed","id":"acc/one"}`.
- [ ] **Step 2: Implement** + wiring.
- [ ] **Step 3: Run** `bun test` + typecheck → PASS.
- [ ] **Step 4: Checkpoint.**

### Task 8: Web scaffold + accounts page

**Files:**
- Create: `app/web/` from `bun create vite app/web --template react-ts`, then: `package.json` name `@shorts/web`, devDep `"@shorts/server": "workspace:*"`; `vite.config.ts` (react, `@tailwindcss/vite`, `TanStackRouterVite({ autoCodeSplitting: true })`, alias `@` → `src`, proxy `/api` and `/media` → `http://127.0.0.1:3001`); shadcn init (`bunx shadcn@latest init`) + components `button card badge dialog tabs input sonner skeleton toggle-group`; `src/lib/api.ts`; `src/lib/status.ts`; `src/routes/__root.tsx`; `src/routes/index.tsx`; `src/components/AccountCard.tsx`, `src/components/StatusBadge.tsx`; `src/main.tsx`.
- Deps: `@tanstack/react-router @tanstack/react-query @elysiajs/eden react-markdown`; dev `@tanstack/router-plugin @types/bun`.

**Interfaces:**
- `lib/api.ts`: `export const api = treaty<App>(location.origin)` (`import type { App } from "@shorts/server"`); query hooks `useAccounts()`, `useAccount(name)`, `useVideo(id: { account; slug; lang? })` with keys `["accounts"]`, `["account", name]`, `["video", account, slug, lang ?? null]`; each throws on `error`.
- `lib/status.ts`: `GROUP_LABEL: Record<group, string>` (Thai labels from Global Constraints), `GROUP_VARIANT` (badge colours: progress secondary, review amber, approved green, posted blue).
- Dark mode: shadcn default theme; `main.tsx` toggles the `dark` class on `<html>` from `matchMedia("(prefers-color-scheme: dark)")` (and its change event).
- `__root.tsx`: header (app name `Shorts`, link home, live dot slot), `<Outlet/>`, `<Toaster/>`, not-found component `ไม่พบหน้านี้`.
- `index.tsx`: grid of `AccountCard` (name, `look · language`, niche (2 lines), `n คลิป`, a `StatusBadge` + count per non-zero group); skeletons while loading; error box with the message.

- [ ] **Step 1: Scaffold + deps; run** `cd app/web && bun run build` → succeeds; `bunx tsc -b` → 0 errors (fix the Eden type import first: web tsconfig `types` includes `bun` if `@shorts/server` types need it).
- [ ] **Step 2: Implement** api/status libs, root, accounts page, cards.
- [ ] **Step 3: Verify:** server + `bun run dev` in `app/web`; open `http://localhost:5173` → one card `demo-3d`, `1 คลิป`, badge `พร้อมโพสต์ 1`. `bun run lint` → 0 errors.
- [ ] **Step 4: Checkpoint.**

### Task 9: Account page

**Files:**
- Create: `app/web/src/routes/$account/index.tsx`, `app/web/src/components/VideoCard.tsx`

**Interfaces:**
- Consumes `useAccount`. Header: title, fields as a definition list (all `fields`), Notes collapsed (`<details>` styled, rendered with `react-markdown`). Filter `ToggleGroup`: `ทั้งหมด | กำลังทำ | รอตรวจ | พร้อมโพสต์ | โพสต์แล้ว` (by `group`), kept in the search param `?g=`. `VideoCard`: 9:16 box with `cover` (`object-cover`) or a neutral placeholder with the slug; title, `StatusBadge`, stage text (or `ตรวจ stage ไม่ได้` in destructive colour when `pipeline.error`), `current`, lang badges; links to `/$account/$slug`.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify:** `/demo-3d` shows sample-clip card with cover, `พร้อมโพสต์`, `done (cleared)`, `v3`; filter `รอตรวจ` → empty state `ไม่มีคลิปในกลุ่มนี้`; `/Nope` → not-found page. `bunx tsc -b` + lint → 0 errors.
- [ ] **Step 3: Checkpoint.**

### Task 10: Video detail page + status dialog

**Files:**
- Create: `app/web/src/routes/$account/$slug.tsx`, `app/web/src/components/VideoPlayer.tsx`, `app/web/src/components/VersionList.tsx`, `app/web/src/components/PipelineChecklist.tsx`, `app/web/src/components/StatusDialog.tsx`

**Interfaces:**
- Route search `?lang=` (validated by `isSegment`-equivalent regex in `validateSearch`). Layout: two columns ≥ md, stacked below.
- `VideoPlayer({ sources: { label: string; url: string }[] })`: `<video controls playsInline>` 9:16, buttons per source; default = `publishVideo` if present (label `publish`), else current version.
- `VersionList({ versions })`: rows `vN · date · note`; missing url → muted with `ไม่มีไฟล์`.
- `PipelineChecklist({ pipeline })`: stage line, `next` as `stages/<next>` code, ✓/✗ list; error variant shows `ตรวจ stage ไม่ได้` + error text.
- `StatusDialog({ id, current, hasPublishMp4 })`: radio of 4 statuses; `approved` disabled with hint `เตรียม publish/ กับ Claude ก่อน` when no mp4; `posted` shows an input (default today `YYYY-MM-DD`, single line); submit → `api.api.videos(...).status.patch`, on 409/400 `toast.error(error)`, on success invalidate `["video",…]` and `["account", account]`.
- Tabs: `Caption` (pre-wrap text + copy button → `navigator.clipboard`, toast `คัดลอกแล้ว`) | `บท` (`react-markdown` of `script`). Fields list shows every `fields` entry except Status/Current/Posted (those sit in the header).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify** on `/demo-3d/sample-clip`: video plays and seeks (Range), switching v2/v3 works, v1 shows `ไม่มีไฟล์`, checklist shows `done (cleared)`, caption copies. Status: set `posted` with `2026-11-11` → `git diff accounts/demo-3d/sample-clip/VIDEO.md` shows only lines 1 and 3 changed → set back to `approved` → `git diff` empty except the posted reset (`Posted: -` equals original → diff empty). `bunx tsc -b` + lint → 0 errors.
- [ ] **Step 3: Checkpoint.**

### Task 11: Live client, run scripts, docs

**Files:**
- Create: `app/web/src/lib/live.ts`
- Modify: `app/web/src/routes/__root.tsx` (start live, dot), `app/server/src/app.ts` (when `opts.static`: `@elysiajs/static` serving `app/web/dist` with SPA fallback to `index.html` for non-`/api` non-`/media` paths), `app/server/src/index.ts` (`static: process.argv.includes("--static")`), root `package.json` scripts, `README.md` (section "Gallery UI")

**Interfaces:**
- `live.ts`: `useLive(queryClient): "online" | "offline"` — `EventSource("/api/events")`; `video.changed` id `a/s[/lang/xx]` → invalidate `["video", a, s, xx ?? null]`, `["account", a]`, `["accounts"]`; `account.changed` → `["account", a]`, `["accounts"]`; `onerror` → offline; `onopen` after an error → online + `invalidateQueries()` (refetch everything).
- Root scripts: `"app": "bun run --filter '@shorts/*' dev"` (web `dev` = vite, server `dev` = `bun --watch src/index.ts`), `"app:start": "bun run --filter @shorts/web build && bun app/server/src/index.ts --static"`, `"app:test": "bun run --filter @shorts/server test"`.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify live:** with `/demo-3d/sample-clip` open, `touch accounts/demo-3d/sample-clip/publish/caption.txt` and edit the `Current:` line by hand → page updates within ~2 s; stop the server → header dot `ออฟไลน์`; restart → online and data refetched. Revert the manual edit.
- [ ] **Step 3: Verify start mode:** `bun run app:start` → `http://127.0.0.1:3001/demo-3d/sample-clip` loads directly (SPA fallback), media plays.
- [ ] **Step 4: Full check:** `bun run app:test`, server `typecheck`, web `bunx tsc -b` + `bun run lint`, `.venv/bin/python kit/tools/test_status.py`, `.venv/bin/python kit/tools/test_subs.py` → all green. Report results.
- [ ] **Step 5: Checkpoint** (no commit; ask the user).
