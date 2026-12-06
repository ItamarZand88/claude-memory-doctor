"""Command line: run.py [open | apply | undo | score | todo | graph | export | serve]."""
import argparse
import json
import os
import sys
import webbrowser
from pathlib import Path

from . import __version__, actions, demo
from .scan import graph_export, load_state, scan
from .server import page_html, serve


def _roots(args):
    if args.demo:
        dest = Path(args.demo_dir or Path.home() / ".cache" / "memory-doctor-demo").expanduser().resolve()
        if getattr(args, "fresh", False) or not (dest / "home" / ".claude").is_dir():
            demo.build(dest)
        return dest / "home" / ".claude", dest / "home"
    root = Path(args.root or os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude").expanduser().resolve()
    if not (root / "projects").is_dir():
        sys.exit("No Claude Code data found at %s. Pass --root, or try --demo." % root)
    return root, Path.home()


RUN_PY = Path(__file__).resolve().parent.parent / "run.py"


def write_page(root, home, out=None):
    """Write the whole page as one self-contained HTML file and return its path.

    The file holds the full text of every memory, so it goes next to them
    (inside the Claude config folder) and only its owner can read it.
    """
    data = scan(root, home)
    data["readOnly"] = True
    data["runPath"] = str(RUN_PY)
    if str(root) != str(Path.home() / ".claude"):
        data["rootArg"] = str(root)
    path = Path(out) if out else root / "memory-doctor" / "memory-doctor.html"
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(str(path), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        fh.write(page_html(inline_data=data, read_only=True))
    os.chmod(str(path), 0o600)
    return path, data


def cmd_open(args):
    root, home = _roots(args)
    path, data = write_page(root, home)
    h = data["health"]
    print("Memory Doctor %s  ·  read %s%s" % (__version__, root, "  (demo data)" if args.demo else ""))
    print("Memory Health %d/100 (%s), %d memories, %d to look at" % (h["score"], h["grade"], h["memories"], h["todo"]))
    print("Page:  %s" % path)
    print("One self-contained file. No server, nothing leaves this machine.")
    if not args.no_open:
        webbrowser.open(path.as_uri())


def cmd_serve(args):
    root, home = _roots(args)
    httpd, url = serve(root, home, args.port, read_only=args.read_only)
    print("Memory Doctor %s  ·  reading %s%s" % (__version__, root, "  (demo data)" if args.demo else ""))
    print("Open:  %s" % url)
    print("Nothing leaves this machine. Press Ctrl+C to stop.")
    if not args.no_open:
        webbrowser.open(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print()


def _describe(entry):
    what = {"trash": "Trashed", "keep": "Kept", "rescue": "Moved", "index_add": "Indexed",
            "index_prune": "Removed broken lines in", "undo": "Undid"}.get(entry.get("kind"), entry.get("kind"))
    return "%s %s" % (what, entry.get("label") or entry.get("memory") or entry.get("project") or "")


def cmd_apply(args):
    """Apply decisions made on the page. Each goes through the same checks, trash folder and journal."""
    root, home = _roots(args)
    try:
        requests = json.loads(sys.stdin.read() or "[]")
    except ValueError as err:
        sys.exit("The decisions are not valid JSON: %s" % err)
    if isinstance(requests, dict):
        requests = requests.get("decisions", [])
    before = scan(root, home)["health"]["score"]
    done = failed = 0
    for request in requests:
        try:
            if not isinstance(request, dict) or request.get("action") == "undo":
                raise actions.ActionError("Not a decision")
            entry = actions.run(root, request)
            done += 1
            print("ok    %s  [undo id %s]" % (_describe(entry), entry.get("id")))
        except (actions.ActionError, ValueError, OSError) as err:
            failed += 1
            print("skip  %s %s: %s" % (request.get("action") if isinstance(request, dict) else "?",
                                      request.get("id") or request.get("project") or "" if isinstance(request, dict) else "", err))
    path, data = write_page(root, home)
    print("\n%d applied, %d skipped. Memory Health %d -> %d." % (done, failed, before, data["health"]["score"]))
    print("Nothing was deleted: trashed files are in %s" % (root / "memory-doctor" / "trash"))
    print("Page refreshed: %s (reload it in the browser)" % path)


def cmd_undo(args):
    root, home = _roots(args)
    journal = load_state(root)["journal"]
    target = args.id or next((e["id"] for e in reversed(journal) if not e.get("undone") and e.get("kind") != "undo"), None)
    if not target:
        sys.exit("Nothing to undo.")
    try:
        entry = actions.run(root, {"action": "undo", "journal": target})
    except (actions.ActionError, ValueError, OSError) as err:
        sys.exit("Could not undo: %s" % err)
    path, data = write_page(root, home)
    print("Undone: %s. Memory Health is now %d." % (entry.get("label") or entry.get("memory") or target, data["health"]["score"]))
    print("Page refreshed: %s" % path)


def cmd_score(args):
    root, home = _roots(args)
    h = scan(root, home)["health"]
    if args.json:
        print(json.dumps(h, indent=2))
        return
    print("Memory Health  %d / 100  (%s)   %d memories, %d to look at" % (h["score"], h["grade"], h["memories"], h["todo"]))
    for p in h["parts"]:
        bar = "#" * int(round(p["score"] / 5)) + "." * (20 - int(round(p["score"] / 5)))
        print("  %-12s %s %3d   %d of %d" % (p["label"], bar, p["score"], p["good"], p["total"]))
    if args.min is not None and h["score"] < args.min:
        sys.exit(1)


TODO_GROUPS = [
    ("stranded", "Stranded: no new session loads these. Move what still matters into a real project's memory folder and add a MEMORY.md line; trash the rest."),
    ("dup", "Duplicates: the same memory in more than one place. Keep the copy where it is used."),
    ("unindexed", "Not in MEMORY.md: add a line for the file, or trash it."),
    ("overflow", "Past the load limit: the MEMORY.md line sits after the first 200 lines or 25KB. Trash or merge older memories."),
    ("stale", "Stale: unchanged for %d+ days. Keep the ones that are still true."),
]


def todo(data):
    """What needs a decision, grouped by reason. Each memory is listed once."""
    by_id = {m["id"]: m for m in data["memories"]}
    live = [m for m in data["memories"] if m["flags"] and not m["kept"]]
    seen, groups = set(), []
    for flag, how in TODO_GROUPS:
        items = []
        for m in live:
            if flag not in m["flags"] or m["id"] in seen:
                continue
            seen.add(m["id"])
            twins = [by_id[d["id"]]["path"] for d in m.get("dups", []) if d["id"] in by_id] if flag == "dup" else []
            seen.update(d["id"] for d in m.get("dups", []) if flag == "dup")
            items.append({"id": m["id"], "path": m["path"], "name": m["name"], "flags": m["flags"], "sameAs": twins})
        if items:
            groups.append({"flag": flag, "how": how % data["staleDays"] if "%d" in how else how, "items": items})
    broken = [{"project": p["id"], "index": p["indexPath"], "missing": p["broken"]} for p in data["projects"] if p["broken"]]
    targets = [{"project": p["id"], "label": p["label"], "memoryDir": p["indexPath"][:-len("MEMORY.md")]}
               for p in data["projects"] if p["kind"] in ("project", "home")]
    return {"health": data["health"], "trash": data["root"] + "/memory-doctor/trash/",
            "groups": groups, "brokenIndexLines": broken, "moveTargets": targets}


def cmd_todo(args):
    root, home = _roots(args)
    t = todo(scan(root, home))
    if args.json:
        print(json.dumps(t, indent=2))
        return
    h = t["health"]
    print("Memory Health %d/100 (%s). %d to look at." % (h["score"], h["grade"], h["todo"]))
    for g in t["groups"]:
        print("\n%s (%d)" % (g["how"], len(g["items"])))
        for i in g["items"]:
            print("- " + i["path"])
            for twin in i["sameAs"]:
                print("  same as " + twin)
    if t["brokenIndexLines"]:
        print("\nBroken index lines: MEMORY.md points to files that are gone.")
        for b in t["brokenIndexLines"]:
            print("- %s: %s" % (b["index"], ", ".join(b["missing"])))
    print("\nTrash folder (move, never delete): " + t["trash"])


def cmd_graph(args):
    root, home = _roots(args)
    text = graph_export(scan(root, home), args.format)
    if args.out:
        Path(args.out).write_text(text)
        print("Wrote %s" % args.out)
    else:
        sys.stdout.write(text)


def cmd_export(args):
    root, home = _roots(args)
    path, data = write_page(root, home, args.out)
    print("Wrote %s (holds the full text of %d memories; readable by you only)" % (path, len(data["memories"])))


def main(argv=None):
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--root", help="Claude config folder (default: ~/.claude)")
    common.add_argument("--demo", action="store_true", help="use made-up sample data instead of your own")
    common.add_argument("--demo-dir", help=argparse.SUPPRESS)
    common.add_argument("--fresh", action="store_true", help="with --demo: rebuild the sample data")

    parser = argparse.ArgumentParser(prog="run.py", parents=[common],
                                     description="See, score and tidy everything Claude Code remembers about you.")
    parser.add_argument("--version", action="version", version=__version__)
    sub = parser.add_subparsers(dest="cmd")

    p = sub.add_parser("open", parents=[common], help="write the page as one HTML file and open it (default)")
    for target in (parser, p):
        target.add_argument("--no-open", action="store_true", help="write the file but don't open the browser")
    p.set_defaults(fn=cmd_open)

    p = sub.add_parser("apply", parents=[common], help="apply decisions copied from the page (JSON on stdin)")
    p.set_defaults(fn=cmd_apply)

    p = sub.add_parser("undo", parents=[common], help="undo the last change, or the one with this id")
    p.add_argument("id", nargs="?")
    p.set_defaults(fn=cmd_undo)

    p = sub.add_parser("serve", parents=[common], help="optional: a live local page where the buttons act at once")
    p.add_argument("--port", type=int, default=4777)
    p.add_argument("--read-only", action="store_true", help="look only; no file can be changed")
    p.add_argument("--no-open", action="store_true", help="don't open the browser")
    p.set_defaults(fn=cmd_serve)

    p = sub.add_parser("score", parents=[common], help="print the Memory Health score")
    p.add_argument("--json", action="store_true")
    p.add_argument("--min", type=int, help="exit with status 1 if the score is below this")
    p.set_defaults(fn=cmd_score)

    p = sub.add_parser("todo", parents=[common], help="list the memories that need a decision, grouped by reason")
    p.add_argument("--json", action="store_true")
    p.set_defaults(fn=cmd_todo)

    p = sub.add_parser("graph", parents=[common], help="export the links between memories")
    p.add_argument("--format", choices=["json", "dot", "mermaid"], default="json")
    p.add_argument("--out", help="write to this file instead of the terminal")
    p.set_defaults(fn=cmd_graph)

    p = sub.add_parser("export", parents=[common], help="write the page to a file you choose")
    p.add_argument("--out", default="memory-doctor.export.html")
    p.set_defaults(fn=cmd_export)

    args = parser.parse_args(argv)
    (getattr(args, "fn", None) or cmd_open)(args)


if __name__ == "__main__":
    main()
