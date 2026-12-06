---
name: memory-doctor
description: See, score, audit and clean up what Claude Code remembers - auto memory files, MEMORY.md indexes and CLAUDE.md. Use this whenever the user asks what Claude remembers about them, how healthy or organized their memory is, why a memory is not being picked up, or wants to find duplicate, stale, stranded or unindexed memories, tidy or shrink their memory, see memories per project, or says "memory doctor" - even if they do not name the tool. Also use it when the user pastes a request that starts "Apply the decisions I made in Memory Doctor". Runs a bundled local script; nothing is installed and nothing leaves the machine.
---

# Memory Doctor

Memory Doctor reads `~/.claude/projects/*/memory/` and the user's `CLAUDE.md` files, scores them (Memory Health, 0-100) and shows them on one local HTML page.

Everything runs from `scripts/run.py` in this skill's folder. There is nothing to install: it needs only the `python3` (3.9+) already on the machine, and it makes no network requests.

```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/run.py" <command>
```

If that variable is empty in your environment, use the path of the folder this SKILL.md is in.

| The user wants | Command |
|---|---|
| To see or browse their memories, the score, the project cards or the graph | `open` - writes one HTML file, opens it in the browser and exits |
| Just the number | `score` (add `--json` for the parts) |
| You to clean up or improve the memory | `todo --json`, then "Tidying" below |
| To apply decisions they made on the page | `apply` with their JSON on stdin |
| To take back the last change | `undo` |
| The links between memories | `graph --format mermaid` (or `json`, `dot`) |
| To try it without touching their files | add `--demo` to any command |

## The page

`open` prints a score line and a `Page:` path, then exits. The page is a file, not a server, so there is nothing to keep running or stop. It holds the full text of the user's memories; it is written inside their Claude config folder and only they can read it, so do not copy it elsewhere.

On the page the user decides what to keep, trash or move. Those decisions change nothing by themselves. The page gathers them into a request the user copies and pastes back to you. That request contains an `apply` command with a JSON list. Run it exactly as written, and do not move or delete the files yourself: `apply` checks every path, moves trashed files to a trash folder, keeps `MEMORY.md` in step and records each change so `undo` can revert it. Hand-made changes skip all of that.

`apply` reports each decision as `ok` or `skip` (a skip usually means the page was stale and the file already moved), prints the score before and after, and rewrites the page. Tell the user what it printed and that they can reload the page.

## What the flags mean

- **stranded**: saved in a session with no project folder, or the project folder is gone. No new session loads it.
- **dup**: the same text, or nearly, in more than one place.
- **unindexed**: the project's `MEMORY.md` does not list the file.
- **overflow**: its `MEMORY.md` line is past the first 200 lines or 25KB, which is all that loads at session start.
- **stale**: unchanged for 90+ days. A prompt to look, not a verdict.
- **broken index line**: `MEMORY.md` points to a file that no longer exists.

## Tidying

The memories are the user's own notes, so every change is theirs to approve.

1. Run `todo --json`. It lists each memory that needs a decision once, grouped by reason, with the projects that can receive moved memories.
2. Read each file before you judge it. Check a stale memory against the project before calling it outdated.
3. Propose a decision per memory (keep, trash, move, add to index) one group at a time, and wait for the user's OK.
4. Apply what they approved through `apply`, with a JSON list on stdin. The `id` is `<project folder name>/<file name>`:

```json
[
  {"action": "trash", "id": "-Users-me-code-api/project_old_plan.md"},
  {"action": "keep", "id": "-Users-me-code-api/feedback_small_prs.md"},
  {"action": "rescue", "id": "<stranded project>/reference_urls.md", "project": "-Users-me-code-api"},
  {"action": "index_add", "id": "-Users-me-code-api/project_notes.md"},
  {"action": "index_prune", "project": "-Users-me-code-api"}
]
```

5. For duplicates, keep the copy in the project where it is used. If the other copy has something extra, fold it into the kept file with a normal edit first, then trash the other through `apply`.
6. Report the score before and after, what changed, and what you left for the user. Mention that `undo` reverts the last change.

If the user would rather decide themselves, offer `open`: Triage on the page shows one card at a time.
