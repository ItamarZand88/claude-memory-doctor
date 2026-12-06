---
name: open
description: Open the Memory Doctor page - Memory Health score, project cards, triage and graph. Use when the user wants to look at or browse their Claude Code memories.
argument-hint: "[--demo]"
allowed-tools: Bash
---

Run `python3 "${CLAUDE_PLUGIN_ROOT}/skills/memory-doctor/scripts/run.py" open $ARGUMENTS`. It writes one self-contained HTML file, opens it in the browser and exits; there is no server to keep running. Tell the user the score line it printed and the `Page:` path.

Say in one line that the page is a local file, and that the decisions they make on it (Trash, Keep, Move) change nothing until they press Copy request and paste it back here. When they paste such a request, run the `apply` command in it exactly as written, then report what it printed.
