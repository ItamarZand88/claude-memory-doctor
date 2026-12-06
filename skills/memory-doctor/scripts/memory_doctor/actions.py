"""The only code that changes memory files. Every change is journaled and can be undone.

Nothing is ever deleted: "trash" moves the file into <root>/memory-doctor/trash/
and takes its line out of MEMORY.md in the same step.
"""
import json
import os
import re
import shutil
import time
from pathlib import Path

from .scan import INDEX_LINK, load_state, parse_memory, state_dir

MEMORY_ID = re.compile(r"^[^/\\\0]+/[^/\\\0]+\.md$")


class ActionError(Exception):
    pass


def _memory_path(root, memory_id):
    """Resolve an id like <project>/<file>.md to a path, refusing anything outside memory folders."""
    if not isinstance(memory_id, str) or not MEMORY_ID.match(memory_id):
        raise ActionError("Not a memory id")
    project, name = memory_id.split("/", 1)
    if name == "MEMORY.md" or project in (".", "..") or name.startswith("."):
        raise ActionError("Not a memory file")
    projects = (Path(root) / "projects").resolve()
    path = (projects / project / "memory" / name)
    real = path.resolve()
    if real.parent != (projects / project / "memory").resolve() or projects not in real.parents:
        raise ActionError("Path escapes the memory folder")
    if not path.is_file() or path.is_symlink():
        raise ActionError("That memory file no longer exists")
    return path


def _project_dir(root, project):
    if not isinstance(project, str) or "/" in project or "\\" in project or project in ("", ".", ".."):
        raise ActionError("Not a project")
    mdir = Path(root) / "projects" / project / "memory"
    if not mdir.is_dir():
        raise ActionError("That project has no memory folder")
    return mdir


def _save_state(root, state):
    d = state_dir(root)
    d.mkdir(parents=True, exist_ok=True)
    tmp = d / "state.json.tmp"
    tmp.write_text(json.dumps(state, indent=1))
    os.replace(tmp, d / "state.json")


def _write(path, text):
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text)
    os.replace(tmp, path)


def _drop_index_lines(index_path, filename):
    """Remove MEMORY.md lines that link to filename. Returns (before, after) or None."""
    if not index_path.exists():
        return None
    before = index_path.read_text(errors="ignore")
    kept = [ln for ln in before.splitlines(True)
            if filename not in [os.path.basename(x) for x in INDEX_LINK.findall(ln)]]
    after = "".join(kept)
    if after == before:
        return None
    _write(index_path, after)
    return before, after


def _index_line(path):
    meta, body = parse_memory(path.read_text(errors="ignore"))
    title = (meta.get("name") or path.stem).replace("[", "(").replace("]", ")")
    hook = meta.get("description") or (body.splitlines()[0] if body else "")
    hook = re.sub(r"\s+", " ", hook).strip()[:140]
    return "- [%s](%s)%s\n" % (title, path.name, " — " + hook if hook else "")


def _add_index_line(index_path, path):
    before = index_path.read_text(errors="ignore") if index_path.exists() else ""
    after = before + ("" if before.endswith("\n") or not before else "\n") + _index_line(path)
    _write(index_path, after)
    return before, after


def _journal(root, state, entry):
    entry["id"] = "%d-%d" % (int(time.time() * 1000), len(state["journal"]))
    entry["at"] = int(time.time())
    entry["undone"] = False
    state["journal"].append(entry)
    state["journal"] = state["journal"][-200:]
    _save_state(root, state)
    return entry


def _index_change(index_path, change):
    return None if change is None else {"path": str(index_path), "before": change[0], "after": change[1]}


def trash(root, memory_id):
    path = _memory_path(root, memory_id)
    state = load_state(root)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    dest_dir = state_dir(root) / "trash" / stamp / memory_id.split("/", 1)[0]
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / path.name
    n = 1
    while dest.exists():
        dest = dest_dir / ("%s.%d.md" % (path.stem, n))
        n += 1
    change = _drop_index_lines(path.parent / "MEMORY.md", path.name)
    shutil.move(str(path), str(dest))
    state["reviewed"].pop(memory_id, None)
    return _journal(root, state, {"kind": "trash", "memory": memory_id, "label": path.stem,
                                  "moves": [[str(path), str(dest)]],
                                  "index": [c for c in [_index_change(path.parent / "MEMORY.md", change)] if c]})


def keep(root, memory_id):
    path = _memory_path(root, memory_id)
    state = load_state(root)
    previous = state["reviewed"].get(memory_id)
    state["reviewed"][memory_id] = {"mtime": int(path.stat().st_mtime), "at": int(time.time())}
    return _journal(root, state, {"kind": "keep", "memory": memory_id, "label": path.stem,
                                  "moves": [], "index": [], "previous": previous})


def rescue(root, memory_id, target_project):
    """Move a stranded memory into a real project and list it in that project's MEMORY.md."""
    path = _memory_path(root, memory_id)
    target_dir = _project_dir(root, target_project)
    if target_dir.resolve() == path.parent.resolve():
        raise ActionError("It is already in that project")
    state = load_state(root)
    dest = target_dir / path.name
    n = 1
    while dest.exists():
        dest = target_dir / ("%s-%d.md" % (path.stem, n))
        n += 1
    out = _drop_index_lines(path.parent / "MEMORY.md", path.name)
    shutil.move(str(path), str(dest))
    added = _add_index_line(target_dir / "MEMORY.md", dest)
    state["reviewed"].pop(memory_id, None)
    return _journal(root, state, {"kind": "rescue", "memory": memory_id, "label": path.stem,
                                  "to": target_project, "moves": [[str(path), str(dest)]],
                                  "index": [c for c in [_index_change(path.parent / "MEMORY.md", out),
                                                        _index_change(target_dir / "MEMORY.md", added)] if c]})


def index_add(root, memory_id):
    path = _memory_path(root, memory_id)
    index_path = path.parent / "MEMORY.md"
    current = index_path.read_text(errors="ignore") if index_path.exists() else ""
    if path.name in [os.path.basename(x) for x in INDEX_LINK.findall(current)]:
        raise ActionError("MEMORY.md already lists it")
    state = load_state(root)
    change = _add_index_line(index_path, path)
    return _journal(root, state, {"kind": "index_add", "memory": memory_id, "label": path.stem,
                                  "moves": [], "index": [_index_change(index_path, change)]})


def index_prune(root, project):
    """Remove MEMORY.md lines that point to files that are gone."""
    mdir = _project_dir(root, project)
    index_path = mdir / "MEMORY.md"
    if not index_path.exists():
        raise ActionError("That project has no MEMORY.md")
    before = index_path.read_text(errors="ignore")
    kept, dropped = [], 0
    for ln in before.splitlines(True):
        targets = [os.path.basename(x) for x in INDEX_LINK.findall(ln)]
        if targets and not any((mdir / t).exists() for t in targets):
            dropped += 1
        else:
            kept.append(ln)
    if not dropped:
        raise ActionError("No broken lines to remove")
    after = "".join(kept)
    _write(index_path, after)
    state = load_state(root)
    return _journal(root, state, {"kind": "index_prune", "project": project,
                                  "label": plural(dropped, "broken line"),
                                  "moves": [], "index": [_index_change(index_path, (before, after))]})


def plural(n, word):
    return "%d %s%s" % (n, word, "" if n == 1 else "s")


def undo(root, journal_id):
    state = load_state(root)
    entry = next((e for e in state["journal"] if e.get("id") == journal_id), None)
    if entry is None:
        raise ActionError("Nothing to undo with that id")
    if entry.get("undone"):
        raise ActionError("Already undone")
    for src, dst in entry.get("moves", []):
        if not Path(dst).exists():
            raise ActionError("The moved file is gone, so this can't be undone")
        if Path(src).exists():
            raise ActionError("A file with the original name exists again, so this can't be undone")
    for src, dst in entry.get("moves", []):
        Path(src).parent.mkdir(parents=True, exist_ok=True)
        shutil.move(dst, src)
    for change in entry.get("index", []):
        p = Path(change["path"])
        current = p.read_text(errors="ignore") if p.exists() else ""
        if current == change["after"]:
            _write(p, change["before"])
        else:  # the index changed since: put back only the lines we removed, drop the ones we added
            removed = [ln for ln in change["before"].splitlines(True) if ln not in change["after"].splitlines(True)]
            added = [ln for ln in change["after"].splitlines(True) if ln not in change["before"].splitlines(True)]
            lines = [ln for ln in current.splitlines(True) if ln not in added]
            text = "".join(lines)
            if removed and text and not text.endswith("\n"):
                text += "\n"
            _write(p, text + "".join(ln for ln in removed if ln not in lines))
    if entry["kind"] == "keep":
        if entry.get("previous"):
            state["reviewed"][entry["memory"]] = entry["previous"]
        else:
            state["reviewed"].pop(entry["memory"], None)
    entry["undone"] = True
    _save_state(root, state)
    return entry


ACTIONS = {
    "trash": lambda root, a: trash(root, a.get("id")),
    "keep": lambda root, a: keep(root, a.get("id")),
    "rescue": lambda root, a: rescue(root, a.get("id"), a.get("project")),
    "index_add": lambda root, a: index_add(root, a.get("id")),
    "index_prune": lambda root, a: index_prune(root, a.get("project")),
    "undo": lambda root, a: undo(root, a.get("journal")),
}


def run(root, request):
    fn = ACTIONS.get(request.get("action"))
    if fn is None:
        raise ActionError("Unknown action")
    return fn(root, request)
