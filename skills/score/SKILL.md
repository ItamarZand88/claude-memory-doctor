---
name: score
description: Print the Memory Health score for the user's Claude Code memory, with its four parts.
allowed-tools: Bash
---

Run `python3 "${CLAUDE_PLUGIN_ROOT}/skills/memory-doctor/scripts/run.py" score` and show the score, the grade and the four parts. Add one sentence on the part that pulls the score down most, and mention `/memory-doctor:tidy` if anything needs a look.
