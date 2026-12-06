---
name: tidy
description: Go through the Claude Code memories that need a decision and clean them up together with the user, one group at a time.
argument-hint: "[stranded | duplicates | index | stale]"
allowed-tools: Bash, Read
---

Start from `python3 "${CLAUDE_PLUGIN_ROOT}/skills/memory-doctor/scripts/run.py" todo --json`, then follow the "Tidying" steps of the memory-doctor skill. If the user named a focus ($ARGUMENTS), handle only that group.

The memories are the user's own notes, so propose each decision and wait for their OK. Apply approved decisions with `python3 "${CLAUDE_PLUGIN_ROOT}/skills/memory-doctor/scripts/run.py" apply` instead of moving files by hand, and finish with the score before and after.
