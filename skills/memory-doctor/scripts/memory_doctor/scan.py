"""Read every Claude Code memory under a Claude config folder and describe its health.

Nothing here writes to disk. The result is one plain dict that the web page,
the CLI and the tests all read.
"""
import difflib
import json
import os
import re
import time
from pathlib import Path

STALE_DAYS = 90
INDEX_LINE_LIMIT = 200
INDEX_BYTE_LIMIT = 25 * 1024
TYPES = ("user", "feedback", "project", "reference")
STATE_DIR = "memory-doctor"

FRONTMATTER = re.compile(r"^---\s*\n(.*?)\n---\s*\n?", re.S)
WIKILINK = re.compile(r"\[\[([^\]\n|#]+)(?:[|#][^\]\n]*)?\]\]")
INDEX_LINK = re.compile(r"\]\(([^)\s]+\.md)\)")
TICKET = re.compile(r"(?<![A-Za-z0-9-])([A-Z][A-Z0-9]{1,9}-\d{2,6})(?![A-Za-z0-9-])")
WORD = re.compile(r"[a-z0-9֐-׿]{3,}")


def state_dir(root):
    return Path(root) / STATE_DIR


def load_state(root):
    path = state_dir(root) / "state.json"
    try:
        data = json.loads(path.read_text())
    except (OSError, ValueError):
        data = {}
    data.setdefault("reviewed", {})
    data.setdefault("journal", [])
    return data


def resolve_dir(key):
    """Turn a project key such as -Users-me-code-api back into the folder it names.

    Claude Code replaces every character that is not a letter or digit with a
    dash, so the key is ambiguous: "my-app", "my_app" and "my/app" all look the
    same. Walk the real filesystem and match folder names encoded the same way.
    """
    target = key[1:] if key.startswith("-") else key
    budget = [4000]  # folders we are willing to list before giving up

    def walk(path, rest):
        if not rest:
            return path
        if budget[0] <= 0:
            return None
        budget[0] -= 1
        try:
            children = [c for c in os.listdir(str(path)) if (path / c).is_dir()]
        except OSError:
            return None
        hits = []
        for child in children:
            enc = re.sub(r"[^A-Za-z0-9]", "-", child)
            if rest == enc or rest.startswith(enc + "-"):
                hits.append((len(enc), child))
        for size, child in sorted(hits, reverse=True):
            found = walk(path / child, rest[size + 1:])
            if found is not None:
                return found
        return None

    return walk(Path("/"), target)


def describe_project(key, home):
    """Label a project folder key and say whether a new session can still reach it."""
    scratch = re.search(r"scratch-workspaces-.*scratch-(\d{4}-\d{2}-\d{2})-[0-9a-f]+$", key)
    if scratch:
        return {"label": "No-folder session " + scratch.group(1), "path": None, "kind": "temp"}
    if re.match(r"^-(private-)?(tmp|var-folders)(-|$)", key):
        return {"label": "Temporary folder", "path": None, "kind": "temp"}
    real = resolve_dir(key)
    if real is None:
        guess = "/" + key.strip("-").replace("-", "/")
        return {"label": guess.rsplit("/", 1)[-1] or key, "path": guess, "kind": "orphan"}
    shown = str(real)
    home = str(home)
    if shown == home:
        return {"label": "Home folder", "path": "~", "kind": "home", "_real": real}
    if shown.startswith(home + os.sep):
        shown = "~" + shown[len(home):]
    tail = shown.split("/")
    label = "/".join(tail[-2:]) if len(tail) > 2 else shown
    return {"label": label, "path": shown, "kind": "project", "_real": real}


CLAUDE_MD_PLACES = ("CLAUDE.md", ".claude/CLAUDE.md", "CLAUDE.local.md")
CLAUDE_MD_MAX = 200 * 1024


def project_instructions(real, root, home):
    """The CLAUDE.md files a session started in this project folder loads from the folder itself."""
    found = []
    for rel in CLAUDE_MD_PLACES:
        path = real / rel
        try:
            if not path.is_file() or path.resolve() == (root / "CLAUDE.md").resolve():
                continue  # ~/.claude/CLAUDE.md is the global file, listed once on its own
            text = path.read_text(errors="ignore")[:CLAUDE_MD_MAX]
            mtime = int(path.stat().st_mtime)
        except OSError:
            continue
        found.append({"name": rel, "path": _tilde(path, home), "body": text,
                      "mtime": mtime, "lines": len(text.splitlines())})
    return found


def parse_memory(text):
    meta, body = {}, text
    m = FRONTMATTER.match(text)
    if m:
        body = text[m.end():]
        for line in m.group(1).splitlines():
            mm = re.match(r"^\s*([A-Za-z_]+):\s*(.*)$", line)
            if mm and mm.group(2).strip():
                value = mm.group(2).strip()
                if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                    value = value[1:-1].replace('\\"', '"')
                meta[mm.group(1)] = value
    return meta, body.strip()


def memory_type(meta, filename):
    declared = (meta.get("type") or "").lower()
    if declared in TYPES:
        return declared
    for t in TYPES:
        if filename.lower().startswith(t):
            return t
    return "other"


def _tokens(memory):
    text = memory["name"] + " " + memory["description"] + " " + memory["body"][:1500]
    return set(WORD.findall(text.lower()))


def _find_duplicates(memories):
    """Pairs that say the same thing: same name, or heavily overlapping words."""
    toks = [_tokens(m) for m in memories]
    pairs = []
    for i in range(len(memories)):
        for j in range(i + 1, len(memories)):
            a, b, ta, tb = memories[i], memories[j], toks[i], toks[j]
            if not ta or not tb:
                continue
            jac = len(ta & tb) / len(ta | tb)
            same_name = a["name"].lower() == b["name"].lower()
            close = jac >= 0.55
            if not close and not same_name and jac >= 0.38:
                close = difflib.SequenceMatcher(None, a["description"], b["description"]).ratio() >= 0.75
            if same_name or close:
                why = "identical" if jac > 0.9 else ("same name" if same_name else "similar")
                pairs.append((a["id"], b["id"], round(jac, 2), why))
    return pairs


def scan(root=None, home=None, now=None):
    """Scan <root>/projects/*/memory and return memories, projects, links and the score."""
    home = Path(home) if home else Path.home()
    root = Path(root) if root else home / ".claude"
    now = now or time.time()
    state = load_state(root)
    projects_dir = root / "projects"

    memories, projects, project_md = [], [], {}
    for key in sorted(os.listdir(projects_dir)) if projects_dir.is_dir() else []:
        mdir = projects_dir / key / "memory"
        if not mdir.is_dir():
            continue
        files = sorted(f for f in os.listdir(mdir) if f.endswith(".md"))
        if not files:
            continue
        info = describe_project(key, home)
        real = info.pop("_real", None)
        project_md[key] = project_instructions(real, root, home) if real else []
        index_path = mdir / "MEMORY.md"
        index_text = index_path.read_text(errors="ignore") if index_path.exists() else ""
        index_lines = index_text.splitlines()
        linked = [os.path.basename(x) for x in INDEX_LINK.findall(index_text)]
        linked_set = set(linked)
        loaded_text = "\n".join(index_lines[:INDEX_LINE_LIMIT])[:INDEX_BYTE_LIMIT]
        loaded_set = set(os.path.basename(x) for x in INDEX_LINK.findall(loaded_text))
        count, last = 0, 0
        for f in files:
            if f == "MEMORY.md":
                continue
            fp = mdir / f
            try:
                text = fp.read_text(errors="ignore")
                st = fp.stat()
            except OSError:
                continue
            meta, body = parse_memory(text)
            count += 1
            last = max(last, st.st_mtime)
            memories.append({
                "id": key + "/" + f,
                "project": key,
                "file": f,
                "path": _tilde(fp, home),
                "name": meta.get("name") or f[:-3],
                "description": meta.get("description", ""),
                "type": memory_type(meta, f),
                "body": body,
                "mtime": int(st.st_mtime),
                "size": st.st_size,
                "indexed": f in linked_set,
                "loaded": f in loaded_set,
            })
        projects.append(dict(info, **{
            "id": key,
            "count": count,
            "indexLines": len(index_lines),
            "indexBytes": len(index_text.encode("utf-8")),
            "indexPath": _tilde(index_path, home),
            "index": index_text,
            "broken": sorted(x for x in linked_set if not (mdir / x).exists()),
            "last": int(last),
        }))

    project_kind = {p["id"]: p["kind"] for p in projects}
    by_id = {m["id"]: m for m in memories}

    dup_pairs = _find_duplicates(memories)
    dups = {m["id"]: [] for m in memories}
    for a, b, score, why in dup_pairs:
        dups[a].append({"id": b, "score": score, "why": why})
        dups[b].append({"id": a, "score": score, "why": why})

    # links: [[name]] resolves inside the project first, then anywhere
    def norm(s):
        return re.sub(r"[\s_]+", "-", s.strip().lower())

    by_name = {}
    for m in memories:
        for k in {norm(m["name"]), norm(m["file"][:-3])}:
            by_name.setdefault(k, []).append(m)
    edges, ghosts, seen = [], {}, set()
    for m in memories:
        for raw in WIKILINK.findall(m["body"]):
            name = norm(raw)
            if not name:
                continue
            hits = by_name.get(name, [])
            target = next((h for h in hits if h["project"] == m["project"]), hits[0] if hits else None)
            if target is None:
                ghosts.setdefault(name, {"name": raw.strip(), "from": []})
                if m["id"] not in ghosts[name]["from"]:
                    ghosts[name]["from"].append(m["id"])
            elif target["id"] != m["id"] and (m["id"], target["id"]) not in seen:
                seen.add((m["id"], target["id"]))
                edges.append({"s": m["id"], "t": target["id"], "kind": "link"})
    for a, b, score, why in dup_pairs:
        edges.append({"s": a, "t": b, "kind": "dup", "score": score, "why": why})
    tickets = {}
    for m in memories:
        for t in set(TICKET.findall(m["name"] + " " + m["description"] + " " + m["body"])):
            tickets.setdefault(t, []).append(m["id"])
    hubs = [{"id": "ticket:" + t, "name": t, "members": ids}
            for t, ids in sorted(tickets.items()) if 2 <= len(ids) <= 12]

    degree = {}
    for e in edges:
        if e["kind"] == "link":
            degree[e["s"]] = degree.get(e["s"], 0) + 1
            degree[e["t"]] = degree.get(e["t"], 0) + 1

    reviewed = state["reviewed"]
    for m in memories:
        kind = project_kind[m["project"]]
        flags = []
        if kind in ("temp", "orphan"):
            flags.append("stranded")
        elif not m["indexed"]:
            flags.append("unindexed")
        elif not m["loaded"]:
            flags.append("overflow")
        if dups[m["id"]]:
            flags.append("dup")
        seen_at = reviewed.get(m["id"], {})
        kept = seen_at.get("mtime") == m["mtime"]
        if (now - m["mtime"]) / 86400 > STALE_DAYS and not kept:
            flags.append("stale")
        m["flags"] = flags
        m["kept"] = kept
        m["dups"] = sorted(dups[m["id"]], key=lambda d: -d["score"])[:6]
        m["links"] = degree.get(m["id"], 0)

    instructions = []
    for scope, path in (("user", root / "CLAUDE.md"),):
        if path.exists():
            text = path.read_text(errors="ignore")
            instructions.append({"scope": scope, "path": _tilde(path, home), "body": text,
                                 "mtime": int(path.stat().st_mtime), "lines": len(text.splitlines())})
    for p in projects:
        mine = [m for m in memories if m["project"] == p["id"]]
        h = health(mine, [p])
        p["health"] = {"score": h["score"], "grade": h["grade"], "todo": h["todo"],
                       "parts": [{"key": x["key"], "label": x["label"], "score": x["score"]} for x in h["parts"]]}
        p["instructions"] = []
        for f in project_md.get(p["id"], []):
            p["instructions"].append(len(instructions))
            instructions.append(dict(f, scope="project", project=p["id"]))

    return {
        "generated": int(now),
        "root": _tilde(root, home),
        "staleDays": STALE_DAYS,
        "indexLimit": INDEX_LINE_LIMIT,
        "instructions": instructions,
        "projects": projects,
        "memories": memories,
        "graph": {"edges": edges, "ghosts": sorted(ghosts.values(), key=lambda g: g["name"].lower()), "hubs": hubs},
        "health": health(memories, projects),
        "journal": state["journal"][-200:],
    }


def health(memories, projects):
    """Memory Health: 0-100, built from four parts that each map to an action in the tool."""
    n = len(memories)

    def share(count, total):
        return 100.0 if total == 0 else 100.0 * count / total

    reachable = sum(1 for m in memories if not ({"stranded", "unindexed", "overflow"} & set(m["flags"])))
    fresh = sum(1 for m in memories if "stale" not in m["flags"])
    unique = sum(1 for m in memories if "dup" not in m["flags"])
    index_total = sum(len(p["broken"]) for p in projects) + sum(1 for m in memories if m["indexed"])
    index_ok = sum(1 for m in memories if m["indexed"] and m["loaded"])
    parts = [
        {"key": "reachable", "label": "Reachable", "weight": 40, "score": share(reachable, n),
         "good": reachable, "total": n,
         "hint": "A new session can actually load it: it lives in a real project and MEMORY.md points to it."},
        {"key": "fresh", "label": "Fresh", "weight": 25, "score": share(fresh, n),
         "good": fresh, "total": n,
         "hint": "Changed in the last %d days, or you looked at it in Triage and kept it." % STALE_DAYS},
        {"key": "unique", "label": "Unique", "weight": 15, "score": share(unique, n),
         "good": unique, "total": n,
         "hint": "Not a copy of another memory somewhere else."},
        {"key": "index", "label": "Clean index", "weight": 20, "score": share(index_ok, index_total),
         "good": index_ok, "total": index_total,
         "hint": "MEMORY.md lines that point to a real file and fit inside the part Claude loads."},
    ]
    total = sum(p["score"] * p["weight"] for p in parts) / 100.0
    for p in parts:
        p["score"] = round(p["score"])
    score = int(round(total)) if n else 100
    grade = "A" if score >= 90 else "B" if score >= 80 else "C" if score >= 70 else "D" if score >= 60 else "F"
    todo = sum(1 for m in memories if m["flags"] and not m["kept"]) + sum(len(p["broken"]) for p in projects)
    return {"score": score, "grade": grade, "parts": parts, "todo": todo, "memories": n}


def _tilde(path, home):
    s, h = str(path), str(home)
    return "~" + s[len(h):] if s == h or s.startswith(h + os.sep) else s


def graph_export(data, fmt="json"):
    """The relationship graph as JSON, Graphviz DOT or Mermaid text."""
    mems = {m["id"]: m for m in data["memories"]}
    g = data["graph"]
    if fmt == "json":
        return json.dumps({
            "nodes": [{"id": m["id"], "name": m["name"], "type": m["type"], "project": m["project"],
                       "path": m["path"], "flags": m["flags"]} for m in data["memories"]],
            "edges": g["edges"],
            "unwritten": g["ghosts"],
            "tickets": g["hubs"],
        }, indent=2, ensure_ascii=False)
    ids = {}

    def nid(key):
        return ids.setdefault(key, "n%d" % len(ids))

    def clean(s):
        return re.sub(r'["\[\]{}|<>]', " ", s)

    lines = []
    if fmt == "dot":
        lines.append("digraph memories {")
        lines.append('  rankdir=LR; node [shape=box, style=rounded, fontname="Helvetica"];')
        for e in g["edges"]:
            for k in (e["s"], e["t"]):
                if k not in ids:
                    lines.append('  %s [label="%s"];' % (nid(k), clean(mems[k]["name"])))
            style = ' [style=dashed, dir=none, label="duplicate"]' if e["kind"] == "dup" else ""
            lines.append("  %s -> %s%s;" % (nid(e["s"]), nid(e["t"]), style))
        for gh in g["ghosts"]:
            key = "ghost:" + gh["name"]
            lines.append('  %s [label="%s", style="rounded,dotted"];' % (nid(key), clean(gh["name"])))
            for src in gh["from"]:
                if src not in ids:
                    lines.append('  %s [label="%s"];' % (nid(src), clean(mems[src]["name"])))
                lines.append("  %s -> %s [style=dotted];" % (nid(src), nid(key)))
        lines.append("}")
    elif fmt == "mermaid":
        lines.append("graph LR")
        for e in g["edges"]:
            a = '%s["%s"]' % (nid(e["s"]), clean(mems[e["s"]]["name"]))
            b = '%s["%s"]' % (nid(e["t"]), clean(mems[e["t"]]["name"]))
            lines.append("  %s %s %s" % (a, "-.-" if e["kind"] == "dup" else "-->", b))
        for gh in g["ghosts"]:
            for src in gh["from"]:
                lines.append('  %s["%s"] -.-> %s(["%s (not written)"])' % (
                    nid(src), clean(mems[src]["name"]), nid("ghost:" + gh["name"]), clean(gh["name"])))
    else:
        raise ValueError("unknown format: " + fmt)
    return "\n".join(lines) + "\n"
