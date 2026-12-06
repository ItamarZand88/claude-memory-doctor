# Changelog

## 0.1.0

First version.

- Memory Health score from four parts: Reachable, Fresh, Clean index, Unique.
- One self-contained HTML page: Home, Projects, Browse, Triage and Graph, in light and dark.
- Decisions made on the page are copied as a request and applied by `run.py apply`. Trash moves files to a trash folder, and `run.py undo` reverts the last change.
- Claude Code plugin with a `memory-doctor` skill and the `/memory-doctor:open`, `/memory-doctor:score` and `/memory-doctor:tidy` commands.
- `--demo` mode with made-up sample data.
