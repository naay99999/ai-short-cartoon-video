# AGENTS.md

Instructions for AI coding agents other than Claude Code (Codex, Gemini CLI, Cursor, Copilot, OpenCode, ...).

**`CLAUDE.md` is the main instruction file for this repo. Read it first and follow it.** This file only adds what
an agent needs when it is not Claude Code; where they differ, `CLAUDE.md` wins. Keep project facts in `CLAUDE.md`,
not here.

## Skills
The workflow lives in `.claude/skills/` (also reachable as `.agents/skills/`, a symlink to the same folder). Each
skill is a folder with a `SKILL.md` whose front matter `description` says when to use it.
- Start at `.claude/skills/cartoon-short/SKILL.md` (the router: which phase skill fits the request) and read
  `.claude/skills/cartoon-short/RULES.md` before any phase.
- Phase skills: `cartoon-setup`, `cartoon-account`, `cartoon-ideas`, `cartoon-produce`, `cartoon-publish`,
  `cartoon-learn`. If your tool has no skill loader, open the right `SKILL.md` yourself and follow it.
- Read stage files (`cartoon-produce/stages/*.md`) one at a time, as the skills say.

## Claude Code terms in the skills
- "AskUserQuestion": ask the user all the listed questions in one message, with the options, and wait.
- "task list": keep a short visible checklist of the steps and their state.
- `$PY` is `.venv/bin/python`; commands run from the repo root unless a step says otherwise.

## Must not
- Print, log, commit or copy values from `.env` (API keys).
- Make paid calls (TTS, ElevenLabs SFX, Eleven Music) without the user's go-ahead; one TTS take per approved script.
- Commit or push unless the user asks.
