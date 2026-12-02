# Stage 3: Script

Part of the `cartoon-produce` skill. The script is written by the **`cartoon-script`** skill: read
`.claude/skills/cartoon-script/SKILL.md` and follow its mode (a new script → `write.md`; on a reference clip →
`reference.md`; the user's own script → `write.md`, tighten only; a send-back note → `revise.md`).

It ends at the only stop of production: the user approves the script (`Status: approved` in `SCRIPT.md`, the
narration in `script.txt`). After the yes, run everything to the end without asking ("just do it"), unless
something is truly blocked.

(This file stays as the stage-3 entry because `kit/ops/status.py` names it.)

Next: `4-voice.md`.
