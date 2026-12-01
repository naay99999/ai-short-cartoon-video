# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary:** a solo creator who runs several cartoon-short channels from this repo on their own Mac. They make the
  shorts through an AI coding agent (the `.claude/skills/` workflow) and open the gallery to see what exists and decide
  what happens next.
- **Secondary:** people who clone the public repo and run it on their own machine. They did not build the app and may
  not know the pipeline yet, so the UI has to be understandable without the author explaining it.

## Product Purpose
A local gallery over `accounts/`: every account, its videos, their pipeline stage and versions, and the posting plan.
Jobs, in the user's words:
1. **Watch and approve clips:** open the current `versions/vN.mp4`, play it, move `Status:` (e.g. review → approved).
2. **Track the pipeline:** see which clip is stuck at which stage, across all accounts.
3. **Plan posting:** the plan page (calendar, buffer, today's post, pinned-comment choice).
4. **Keep data as files an AI can read:** everything the UI writes goes into the same plain files the skills read
   (`VIDEO.md`, `plan.csv`, `metrics.csv`, `publish/comments.json`), never into a separate app store.

Success: the user can tell at a glance what is ready, what is stuck, and what to post, then hand the next step to the
AI agent.

## Positioning
The gallery is a view over the repo's file database, not a separate app with its own state. The folder layout and
`VIDEO.md`/CSV files are the source of truth that both the UI and the AI-agent skills read and write, so the user can
switch between clicking in the gallery and talking to the agent without anything drifting.

## Operating Context
- Runs locally only (`bun run app`, binds `127.0.0.1`), on a desktop browser. Not used on mobile.
- Production (script, TTS, render, mix) happens through the AI agent in a terminal; the gallery shows the result and
  updates live (fs watch → SSE) as the agent writes files.
- Videos are vertical 1080x1920 shorts in Thai or English; accounts may have language variants (`lang/<xx>/`).
- Pipeline stage comes from `kit/ops/status.py --json`; plan and numbers from `plan.py` / `metrics.py --json`.

## Capabilities and Constraints
- Scope confirmed by the user: **view and change status only.** The UI does not run pipeline stages; production stays
  with the AI agent. (CLAUDE.md's "future direction: the UI runs pipeline stages" is not current product scope.)
- Writes: `Status:`/`Posted:` lines in `VIDEO.md`, the review decision line `Review:` in `VIDEO.md` (pass = `Review:
  passed vN DATE`, Status stays `review` until the agent builds `publish/`; send back = `Review: returned vN DATE — note`
  and `Status: script`), plan slot moves, chosen pinned comment. Every write stays a plain-file edit an agent can read.
- `/media` serves only `versions/` and `publish/`. Never show or expose `.env` values or `references/` material.
- Status values are defined in `app/server/src/status-rules.ts` (`approved` needs `publish/<slug>.mp4`).
- **Open decision:** UI language. Current UI is Thai (`lang="th"`, Thai labels); public cloners may need English.
  Not decided whether to localize.

## Brand Commitments
- Name in the app: "Shorts" (page title). The repo is "AI Short Cartoon Video".
- No other confirmed brand assets or voice rules for the gallery.
- Standing preference (user, 2026-12-01): clean, minimal, easy to use. Calm monochrome product style over themed
  visual worlds; not childish, not a generic admin template.

## Evidence on Hand
- Real data lives in local `accounts/` (git-ignored except `ACCOUNT.md`, `VIDEO.md`); `kit/` has a worked example.
- No testimonials, user counts, or metrics about the gallery itself. Do not invent any.

## Product Principles
1. **Files are the truth.** The UI reads and writes the same files the agent uses; no hidden state.
2. **Status at a glance.** Ready, stuck, and next-to-post should be obvious without opening each video.
3. **Watch first.** The video itself is the thing being judged; the player and versions come before metadata.
4. **Hand off cleanly to the agent.** The UI shows what to do next (stage file, next step); the agent does it.
5. **Understandable to a stranger.** Someone who just cloned the repo should be able to read every screen.
