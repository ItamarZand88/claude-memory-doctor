# Memory Doctor

[![tests](https://github.com/ItamarZand88/claude-memory-doctor/actions/workflows/test.yml/badge.svg)](https://github.com/ItamarZand88/claude-memory-doctor/actions/workflows/test.yml) [![license: MIT](https://img.shields.io/badge/license-MIT-1f2fb0)](LICENSE) ![python 3.9+](https://img.shields.io/badge/python-3.9%2B-1f2fb0) ![dependencies: none](https://img.shields.io/badge/dependencies-none-1f2fb0)

**See, score and tidy everything Claude Code remembers about you.** A Claude Code plugin that opens one local HTML page. Nothing to install, nothing leaves your machine.

<img src="docs/img/banner.png" alt="Memory Doctor: see what Claude Code remembers about you, score it and tidy it in minutes" width="100%">

<img src="docs/video/demo.gif" alt="A 28-second tour: the Memory Health score, the Optimize memory dialog, project cards, triage with the arrow keys, and the link graph" width="720">

<sub>Made-up demo data. <a href="docs/video/demo.mp4">MP4 version</a>.</sub>

## Install

In Claude Code:

```
/plugin marketplace add ItamarZand88/claude-memory-doctor
```

```
/plugin install memory-doctor@memory-doctor
```

Then ask "how healthy is my memory?", or run `/memory-doctor:open`. To look around without touching your own files, run `/memory-doctor:open --demo`.

It needs only the `python3` (3.9+) already on your machine. There are no packages, no build step and no server.

## Why

Claude Code writes itself notes as it works: one small file per fact, in a memory folder per project. After a few months there are hundreds. Some sit where no session will ever load them, some are copies, and some stopped being true long ago. Memory Doctor puts them on one page, gives the whole thing a score, and helps you tidy it in a few minutes.

## What you get

<table>
<tr>
<td width="50%" valign="top">
<b>Triage</b><br>
A quick pass over the memories that need a decision: keep, trash or move, with the arrow keys.<br><br>
<img src="docs/img/triage.png" alt="A triage card showing one stranded memory, with Trash, Skip, Move to project and Keep">
</td>
<td width="50%" valign="top">
<b>Projects</b><br>
One card per project, with its own score, what needs a look, and its <code>CLAUDE.md</code>.<br><br>
<img src="docs/img/projects.png" alt="Project cards, each with a score and tags for what needs a look">
</td>
</tr>
<tr>
<td width="50%" valign="top">
<b>Optimize memory</b><br>
Pick what to focus on, and copy a ready request for Claude Code with the rules and the exact files.<br><br>
<img src="docs/img/optimize.png" alt="The Optimize memory dialog with focus options and a Copy prompt button">
</td>
<td width="50%" valign="top">
<b>Graph</b><br>
The <code>[[links]]</code> between memories, the copies, and names linked to but not written yet. Exports to JSON, DOT and Mermaid.<br><br>
<img src="docs/img/graph.png" alt="A graph of linked memories, shaped by type, with stranded ones in red">
</td>
</tr>
</table>

Plus full-text Browse across every project, with your global `CLAUDE.md` beside it.

| Command | What it does |
|---|---|
| `/memory-doctor:open` | Write the page and open it |
| `/memory-doctor:score` | Print the score |
| `/memory-doctor:tidy` | Go through the memories that need a decision, with you approving each change |

## How it works

1. A script reads your memory folders and writes **one self-contained HTML file**, then opens it. The page is a file, so there is no server and no port.
2. You look around and decide: keep this, trash that, move this one to a real project. The page collects your decisions.
3. You press **Copy request** and paste it into Claude Code. Claude runs one script that applies exactly those decisions.

In the made-up demo data, trashing one stranded memory moves the score from 78 to 79, and `undo` brings it back.

## What it reads, writes and never sends

- **Reads:** `~/.claude/projects/*/memory/*.md`, the `MEMORY.md` index in each, `~/.claude/CLAUDE.md`, and the `CLAUDE.md`, `.claude/CLAUDE.md` and `CLAUDE.local.md` of each project folder that has memories.
- **Writes:** the page at `~/.claude/memory-doctor/memory-doctor.html`, readable by you only. It holds the full text of your memories, so treat it like them. Next to it: `state.json` (what you kept, and the record of changes) and `trash/`.
- **Changes memory files only when you apply decisions.** Trash moves the file to `~/.claude/memory-doctor/trash/` and removes its `MEMORY.md` line in the same step. Nothing is deleted. Every change is recorded and can be undone.
- **Never sends anything.** The page has no outside scripts, fonts or images, and its content policy blocks all network requests. The scripts use only the Python standard library.

## What the score means

Memory Health is the share of your memory that a new session can actually use.

| Part | Weight | What counts as good |
|---|---|---|
| Reachable | 40 | The memory lives in a real project and `MEMORY.md` points to it |
| Fresh | 25 | It changed in the last 90 days, or you looked at it in Triage and kept it |
| Clean index | 20 | Each `MEMORY.md` line points to a real file, inside the part Claude loads |
| Unique | 15 | It is not a copy of another memory |

Every part can be raised from inside the tool. Links to memories that are not written yet do not lower the score.

What Memory Doctor looks for:

- **Stranded.** The memory was saved in a session with no project folder, or its project folder is gone. Memory folders are keyed by project path, so a new session somewhere else never reads them.
- **Not in index.** `MEMORY.md` does not list the file. Claude uses that index to know what is stored.
- **Past the limit.** Claude loads the first 200 lines or 25KB of `MEMORY.md` at the start of a session. Lines after that are not loaded.
- **Duplicate.** The same text, or nearly the same, in more than one place.
- **Stale.** Unchanged for 90 days. This is a prompt to look, not a verdict.
- **Broken index line.** `MEMORY.md` points to a file that no longer exists.

The 200-line and 25KB figures come from the [Claude Code memory docs](https://code.claude.com/docs/en/memory).

## Without the plugin

The same scripts run from a clone:

```bash
python3 skills/memory-doctor/scripts/run.py --demo
```

| Command | What it does |
|---|---|
| `run.py` | Write the page and open it |
| `run.py score` | Print the score. `--json` for scripts, `--min 80` to fail below a score |
| `run.py todo` | List the memories that need a decision, grouped by reason. `--json` for agents |
| `run.py apply` | Apply decisions copied from the page (JSON on stdin) |
| `run.py undo` | Undo the last change |
| `run.py graph --format json\|dot\|mermaid` | Export the links between memories |
| `run.py export --out page.html` | Write the page to a file you choose |
| `run.py serve` | Optional live page on `127.0.0.1`, where the buttons act at once |

All of them accept `--demo` and `--root <folder>`.

## Layout

```
.claude-plugin/            plugin manifest, marketplace entry, icon
skills/memory-doctor/           the skill that loads when you ask about memory
skills/memory-doctor/scripts/   run.py and the code behind it
skills/open, score, tidy   the three slash commands
tools/make_images.py       renders the images in this README from the demo data
tools/make_video.py        records the demo video from the demo data
tests/
```

## Development

```bash
python3 -m unittest discover -s tests
```

The tests build the demo data in a scratch folder and run every file operation against it. They never read `~/.claude`.

```bash
python3 tools/make_images.py
```

This redraws the README images from the demo data. It needs Chrome or Chromium.

```bash
python3 tools/make_video.py
```

This records the demo video and GIF in `docs/video/`. It needs Playwright and ffmpeg.

## Credits

The look, one ink on drafting paper with selection frames and file labels, is adapted from the [Synapse Folio Template](https://kedhar-components.pages.dev/#synapse-folio-template) by Kedhareswer Naidu (MIT). No code, fonts or images from it are included.

## License

MIT
