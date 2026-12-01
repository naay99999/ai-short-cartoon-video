# Gallery UI (MVP) — design

Date: 2026-11-10 · Status: draft for review

## Goal
A local web UI to see every account and video in this repo at a glance: what each account is, how many videos it has,
each video's status (VIDEO.md) and pipeline stage (`status.py`), its versions, caption and script, and to play the
video. It is the foundation for a later all-in-one workflow where the UI runs pipeline stages itself (TTS, render,
`finish.sh`) and shows their logs. Ideas and scripts stay in Claude Code.

### Success criteria
- `bun run app` → `http://localhost:5173` lists every account and video; status and stage match `status.py --all`.
- Changing a status in the UI rewrites only the `Status:` / `Posted:` lines of that `VIDEO.md`.
- When files under `accounts/` change (e.g. Claude finishes a render), open pages update within ~2 s without a reload.
- The Claude Code skill keeps working unchanged; `status.py` text output is byte-identical to before.

### Decisions
| Decision | Choice | Why |
|---|---|---|
| Where it runs | Local only, single user, bound to `127.0.0.1` | Data is the files on this Mac |
| Source of truth | The files under `accounts/`; no database | The skill already writes them |
| Backend | Elysia on Bun | Eden Treaty gives end-to-end types; Bun already in the repo |
| Frontend | Vite + React + TypeScript + shadcn/ui + TanStack Router (file-based) + TanStack Query | |
| Pipeline logic | Stays in `kit/tools/status.py`; the server calls `status.py --json` | One source of truth for stages; skill and UI cannot disagree |
| Boundary | `kit/` talks to the app only through CLI + JSON | Tools may change language later without touching the UI |
| "Project" in the UI | An account (`accounts/<account>/`) | |

## Scope
In: accounts list, account page with video grid, video detail page, video player (versions + publish), status change,
live update over SSE, `status.py --json`.

Out (later): running stages from the UI and job logs, editing script/caption, search, auth, `_sandbox/` videos.

## Data
| Data | Read from | By |
|---|---|---|
| Account fields (Platform, Niche, Look, Language, Voice, Subs, Hashtags, Loop, …) + Notes | `ACCOUNT.md`: leading `Key: value` lines; the rest kept as markdown | TS |
| Status, Current, Posted, other fields (Sponsor, Publish, Todo, …), version log | `VIDEO.md`: `Key: value` lines and the `## Versions` list (`- vN YYYY-MM-DD  note`) | TS |
| Title, stage, next stage file, checks (ok + label), done flag | `status.py --json` | Python |
| Script, caption, cover, mp4 | `SCRIPT.md`, `publish/caption.txt`, `publish/cover.jpg`, `versions/vN.mp4`, `publish/<slug>.mp4` | TS |

Videos are folders under `accounts/*/*` that `status.py` treats as videos (any of `SCRIPT.md`, `VIDEO.md`,
`piece.json`, `web/`). Their `lang/<xx>/` variants show as language badges on the parent card and open as their own
detail page (`/$account/$slug?lang=xx`). `_sandbox/` is not shown.

Version entries whose mp4 is missing (e.g. v1 "mp4 not kept") are listed but not playable.

### `status.py --json`
- `status.py --json --all` → JSON array; `status.py --json <video>` → one object.
- Object: `{ "path": "accounts/a/s", "title": str, "status": str, "current": str, "stage": str, "done": bool,
  "next": str | null, "checks": [{ "ok": bool, "label": str }] }`.
  `checks` holds the checks that ran (up to and including the first failing one); it is empty when a "done" shortcut
  or "picture test" returns before the checks run.
- Implementation: `status()` builds a result dict; the text printer formats that dict. Text output stays byte-identical
  (locked by a test that compares against the current output on a fixture folder).

## Server (`app/server`)
```
src/
  index.ts          Elysia app, listen 127.0.0.1:3001, export type App; serves web dist/ in start mode
  config.ts         repo ROOT, port, python path (.venv/bin/python)
  fs/paths.ts       id validation, path resolution, containment check
  fs/account-md.ts  parse ACCOUNT.md
  fs/video-md.ts    parse VIDEO.md; set Status/Posted lines (atomic write: temp file + rename)
  fs/scan.ts        list accounts, videos, lang variants
  kit/run.ts        spawn a kit tool (timeout, stdout/stderr capture, exit code)
  kit/status.ts     status.py --json with an in-memory cache per video
  live/bus.ts       in-process event bus
  live/watch.ts     recursive fs.watch on accounts/ → debounce → invalidate cache → emit event
  routes/           accounts.ts, videos.ts, media.ts, events.ts
```

### API
```
GET   /api/accounts                      accounts + video count + count per status
GET   /api/accounts/:account             account fields + notes + video cards (title, status, stage, current, cover, langs)
GET   /api/videos/:account/:slug         full detail (?lang=xx for a variant): fields, versions, checks, script, caption
PATCH /api/videos/:account/:slug/status  body { status, posted? } (?lang=xx) → rewrites VIDEO.md lines
GET   /media/:account/:slug/*path        files under versions/ and publish/ only (?lang=xx); HTTP Range supported
GET   /api/events                        SSE: { type: "video.changed", id } | { type: "account.changed", account }
```
All routes declare schemas (`t.*`) so Eden carries request and response types to the web app.

### Status rules
Order: `script` (what `setup.sh` writes; `draft`, `-` and unknown values count as the same "in progress" group) →
`review` → `approved` → `posted`. PATCH accepts `script | review | approved | posted`. Any move is allowed except:
- `approved` requires `publish/<slug>.mp4` to exist (otherwise 409 "prepare publish/ with Claude first").
- `posted` requires a `posted` value (date, optional links), written to the `Posted:` line.
Leaving `posted` resets `Posted:` to `-`. Only the `Status:` and `Posted:` lines change; if a line is missing it is
inserted after the last leading `Key: value` line. Every other byte of the file is kept.

### Safety
- `account`, `slug`, `lang` must match `^[a-z0-9-]+$` (400 otherwise).
- `/media` resolves the path and refuses anything outside `<video>/versions/` or `<video>/publish/` (403).
- Server binds `127.0.0.1` only. No secrets are read; `.env` is never touched.

### Live update
`watch.ts` maps a changed path to its video id (`account/slug[/lang/xx]`) or account (`ACCOUNT.md`), debounces 1 s per
id (renders write thousands of frames), drops the status cache entry, and emits on the bus. `/api/events` forwards bus
events as SSE with a 25 s keep-alive comment. During a render the stage line ("frames/ complete (n/total)") refreshes
about once a second, which serves as rough progress until jobs exist.

### Extension point (not built now)
`kit/run.ts` is the only place that spawns processes. A later `jobs/` module (queue, log streaming over the bus/SSE,
cancel) builds on it, and stage buttons call new `POST /api/videos/:id/jobs` routes.

## Web (`app/web`)
- Routes: `/` accounts, `/$account` account + video grid, `/$account/$slug` video detail; not-found page.
- Components: shadcn `ui/` plus AccountCard, VideoCard, StatusBadge, PipelineChecklist, VersionList, VideoPlayer,
  StatusDialog.
- `lib/api.ts` Eden Treaty client; `lib/live.ts` EventSource → `queryClient.invalidateQueries` for the video and its
  account; auto-reconnect; a grey dot in the header while disconnected.
- UI text in Thai; shadcn default theme with dark mode.

Pages:
- Accounts: one card per account (name, look · language, niche, video count, count per status).
- Account: header with ACCOUNT.md fields and collapsible Notes; filter (all / in progress / review / approved / posted);
  9:16 video cards with cover (falls back to a plain placeholder), title, status badge, stage, current version, lang badges.
- Video: player on the left with version picker (current version first; `publish/` mp4 marked); right side title,
  status button (opens StatusDialog), fields (Current, Posted, Sponsor, Todo, …), pipeline checklist with the stage and
  next stage file, version log; tabs Caption (copy button) | Script (SCRIPT.md rendered).

## Errors
- `status.py` fails (no venv, bad JSON, timeout 10 s): the video still renders; stage shows "ตรวจ stage ไม่ได้" with a
  short stderr. Other videos are unaffected.
- Malformed `.md`: unknown or missing fields show `-`; parsing never throws.
- Rejected PATCH → 409 with a reason, shown as a toast. Bad id → 400; missing video → 404.
- SSE drop → EventSource reconnects; queries refetch on reconnect.

## Running
- Root `package.json`: `"workspaces": ["app/*"]`; scripts `app` (server + Vite dev; Vite proxies `/api` and `/media`
  to 3001) and `app:start` (build web, server serves `dist/` on one port).
- Package manager: bun (existing `bun.lock`).

## Testing
- `bun test` in `app/server`: VIDEO.md parse and line rewrite (full file, missing lines, untouched bytes), ACCOUNT.md
  parse, path validation and containment, status rules, routes against a temp fixture `accounts/` tree (status.py
  stubbed through `kit/run.ts`).
- Python: a test for `status.py` that the text output is unchanged and `--json` matches it, on a fixture video folder.
- Web: typecheck (`tsc --noEmit`) and lint; no component tests in the MVP.
