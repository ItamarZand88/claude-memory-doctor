"""Tests run against the made-up demo tree in a temp folder, never against ~/.claude."""
import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "skills" / "memory-doctor" / "scripts"))

from memory_doctor import actions, demo
from memory_doctor.scan import graph_export, scan
from memory_doctor.server import page_html, serve


class Base(unittest.TestCase):
    def setUp(self):
        # not the system temp folder: Memory Doctor rightly treats projects under /tmp as throwaway
        base = Path(__file__).resolve().parent.parent / ".demo"
        base.mkdir(exist_ok=True)
        self.tmp = tempfile.TemporaryDirectory(dir=str(base))
        self.root, self.home = demo.build(Path(self.tmp.name) / "demo")
        self.data = scan(self.root, self.home)

    def tearDown(self):
        self.tmp.cleanup()

    def find(self, file, label_part, data=None):
        data = data or self.data
        labels = {p["id"]: p["label"] for p in data["projects"]}
        return next(m for m in data["memories"] if m["file"] == file and label_part in labels[m["project"]])

    def rescan(self):
        return scan(self.root, self.home)


class ScanTest(Base):
    def test_counts_and_project_kinds(self):
        self.assertEqual(len(self.data["memories"]), len(demo.MEMORIES))
        kinds = sorted(p["kind"] for p in self.data["projects"])
        self.assertEqual(kinds, ["home", "orphan", "project", "project", "project", "temp", "temp"])

    def test_flags(self):
        self.assertIn("stranded", self.find("reference_staging_urls.md", "No-folder")["flags"])
        self.assertIn("stranded", self.find("project_prototype_search.md", "prototype")["flags"])
        self.assertIn("unindexed", self.find("project_gateway_auth_notes.md", "api")["flags"])
        self.assertIn("stale", self.find("project_billing_export_v1.md", "api")["flags"])
        self.assertIn("dup", self.find("feedback_run_tests_before_commit.md", "web")["flags"])
        self.assertEqual(self.find("feedback_no_mocks_for_db.md", "api")["flags"], [])

    def test_project_folders_with_odd_names_resolve(self):
        from memory_doctor.scan import resolve_dir
        for name in ("my__app_", "_lead", "a.b c-d", ".hidden"):
            real = self.home / "odd" / name
            real.mkdir(parents=True)
            self.assertEqual(resolve_dir(demo.key_for(real.resolve())), real.resolve())
        self.assertIsNone(resolve_dir("-Users-nobody-does-not-exist"))

    def test_broken_index_lines(self):
        broken = sorted(b for p in self.data["projects"] for b in p["broken"])
        self.assertEqual(broken, ["project_billing_events_pipeline.md", "reference_checkout_research.md"])

    def test_links_and_unwritten(self):
        g = self.data["graph"]
        self.assertTrue(any(e["kind"] == "link" for e in g["edges"]))
        self.assertTrue(any(e["kind"] == "dup" for e in g["edges"]))
        names = [x["name"] for x in g["ghosts"]]
        self.assertIn("incident-template", names)
        self.assertNotIn("ci-pipeline-layout", names)
        self.assertIn("ACME-142", [h["name"] for h in g["hubs"]])

    def test_health_is_bounded_and_explained(self):
        h = self.data["health"]
        self.assertTrue(0 <= h["score"] <= 100)
        self.assertEqual(sum(p["weight"] for p in h["parts"]), 100)
        self.assertGreater(h["todo"], 0)

    def test_each_project_has_its_own_score_and_claude_md(self):
        by_label = {p["label"]: p for p in self.data["projects"]}
        for p in self.data["projects"]:
            self.assertTrue(0 <= p["health"]["score"] <= 100)
            self.assertNotIn("_real", p)
            if p["kind"] in ("temp", "orphan"):
                self.assertEqual(p["instructions"], [])
                self.assertEqual(p["health"]["parts"][0]["score"], 0)  # nothing stranded is reachable
        api = next(p for label, p in by_label.items() if label.endswith("acme/api"))
        self.assertEqual(len(api["instructions"]), 1)
        f = self.data["instructions"][api["instructions"][0]]
        self.assertEqual((f["scope"], f["project"], f["name"]), ("project", api["id"], "CLAUDE.md"))
        self.assertIn("make test", f["body"])
        # the global file is listed once, and never again as the home project's own
        self.assertEqual([i["scope"] for i in self.data["instructions"]].count("user"), 1)
        home = next(p for p in self.data["projects"] if p["kind"] == "home")
        self.assertEqual(home["instructions"], [])

    def test_todo_lists_each_flagged_memory_once(self):
        from memory_doctor.__main__ import todo
        t = todo(self.data)
        paths = [i["path"] for g in t["groups"] for i in g["items"]]
        self.assertEqual(len(paths), len(set(paths)))
        named = set(paths) | {x for g in t["groups"] for i in g["items"] for x in i["sameAs"]}
        flagged = {m["path"] for m in self.data["memories"] if m["flags"] and not m["kept"]}
        self.assertEqual(named, flagged)
        self.assertEqual(sum(len(b["missing"]) for b in t["brokenIndexLines"]), 2)
        self.assertTrue(t["trash"].endswith("/memory-doctor/trash/"))

    def test_graph_exports(self):
        self.assertIn("edges", json.loads(graph_export(self.data, "json")))
        self.assertTrue(graph_export(self.data, "dot").startswith("digraph"))
        self.assertTrue(graph_export(self.data, "mermaid").startswith("graph LR"))

    def test_single_file_export_has_no_external_requests(self):
        html = page_html(inline_data=self.data, read_only=True)
        self.assertNotIn('src="app.js"', html)
        self.assertNotIn("https://cdn", html)
        self.assertNotIn("fonts.googleapis", html)


class ActionTest(Base):
    def test_trash_moves_file_removes_index_line_and_undoes(self):
        m = self.find("project_i18n_rollout.md", "web")
        path = self.root / "projects" / m["project"] / "memory" / m["file"]
        index = path.parent / "MEMORY.md"
        before = index.read_text()
        entry = actions.trash(self.root, m["id"])
        self.assertFalse(path.exists())
        self.assertNotIn(m["file"], index.read_text())
        self.assertTrue(Path(entry["moves"][0][1]).exists())
        self.assertEqual(sum(len(p["broken"]) for p in self.rescan()["projects"]), 2)  # no new broken line
        actions.undo(self.root, entry["id"])
        self.assertTrue(path.exists())
        self.assertEqual(index.read_text(), before)
        with self.assertRaises(actions.ActionError):
            actions.undo(self.root, entry["id"])

    def test_undo_survives_an_index_edit_in_between(self):
        m = self.find("project_i18n_rollout.md", "web")
        index = self.root / "projects" / m["project"] / "memory" / "MEMORY.md"
        entry = actions.trash(self.root, m["id"])
        index.write_text(index.read_text() + "- [new](new.md) — added meanwhile\n")
        actions.undo(self.root, entry["id"])
        text = index.read_text()
        self.assertIn(m["file"], text)
        self.assertIn("new.md", text)

    def test_keep_clears_stale_without_touching_the_file(self):
        m = self.find("project_billing_export_v1.md", "api")
        path = self.root / "projects" / m["project"] / "memory" / m["file"]
        text, mtime = path.read_text(), path.stat().st_mtime
        entry = actions.keep(self.root, m["id"])
        self.assertEqual((path.read_text(), path.stat().st_mtime), (text, mtime))
        self.assertNotIn("stale", self.find(m["file"], "api", self.rescan())["flags"])
        actions.undo(self.root, entry["id"])
        self.assertIn("stale", self.find(m["file"], "api", self.rescan())["flags"])

    def test_keep_takes_any_card_out_of_the_queue_but_not_out_of_the_score(self):
        m = self.find("reference_staging_urls.md", "No-folder")
        before = self.data["health"]
        actions.keep(self.root, m["id"])
        after = self.rescan()
        kept = self.find("reference_staging_urls.md", "No-folder", after)
        self.assertTrue(kept["kept"])
        self.assertIn("stranded", kept["flags"])
        self.assertEqual(after["health"]["todo"], before["todo"] - 1)
        self.assertEqual(after["health"]["parts"][0]["good"], before["parts"][0]["good"])

    def test_rescue_moves_into_project_and_indexes_it(self):
        m = self.find("reference_staging_urls.md", "No-folder")
        target = next(p for p in self.data["projects"] if p["label"].endswith("acme/api"))
        before = self.data["health"]["score"]
        entry = actions.rescue(self.root, m["id"], target["id"])
        after = self.rescan()
        moved = self.find("reference_staging_urls.md", "api", after)
        self.assertEqual(moved["flags"], [])
        self.assertGreaterEqual(after["health"]["score"], before)
        actions.undo(self.root, entry["id"])
        self.assertIn("stranded", self.find("reference_staging_urls.md", "No-folder", self.rescan())["flags"])

    def test_index_add_and_prune(self):
        m = self.find("project_gateway_auth_notes.md", "api")
        actions.index_add(self.root, m["id"])
        self.assertNotIn("unindexed", self.find(m["file"], "api", self.rescan())["flags"])
        with self.assertRaises(actions.ActionError):
            actions.index_add(self.root, m["id"])
        entry = actions.index_prune(self.root, m["project"])
        api = next(p for p in self.rescan()["projects"] if p["id"] == m["project"])
        self.assertEqual(api["broken"], [])
        actions.undo(self.root, entry["id"])

    def test_refuses_paths_outside_memory_folders(self):
        outside = self.root / "CLAUDE.md"
        for bad in ("../CLAUDE.md", "x/../../CLAUDE.md", "a/b/c.md", "/etc/passwd", "proj/MEMORY.md", "", None,
                    "..%2f/x.md", "proj\\..\\x.md"):
            with self.assertRaises(actions.ActionError):
                actions.trash(self.root, bad)
        m = self.find("project_i18n_rollout.md", "web")
        link = self.root / "projects" / m["project"] / "memory" / "link.md"
        link.symlink_to(outside)
        with self.assertRaises(actions.ActionError):
            actions.trash(self.root, m["project"] + "/link.md")
        self.assertTrue(outside.exists())


class ServerTest(Base):
    def setUp(self):
        super().setUp()
        self.httpd, url = serve(self.root, self.home, port=47810)
        self.base, self.token = url.split("/#t=")
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        super().tearDown()

    def call(self, path, body=None, token=None, headers=None):
        h = dict(headers or {})
        if token:
            h["X-Shelf-Token"] = token
        req = urllib.request.Request(self.base + path, data=json.dumps(body).encode() if body else None, headers=h)
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    def test_data_needs_the_token(self):
        self.assertEqual(self.call("/api/data")[0], 401)
        self.assertEqual(self.call("/api/data", token="wrong")[0], 401)
        status, body = self.call("/api/data", token=self.token)
        self.assertEqual(status, 200)
        self.assertEqual(len(json.loads(body)["memories"]), len(demo.MEMORIES))

    def test_act_needs_token_and_same_origin(self):
        m = self.find("project_i18n_rollout.md", "web")
        req = {"action": "trash", "id": m["id"]}
        self.assertEqual(self.call("/api/act", req)[0], 401)
        self.assertEqual(self.call("/api/act", req, self.token, {"Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.call("/api/data", token=self.token, headers={"Host": "evil.example"})[0], 403)
        status, body = self.call("/api/act", req, self.token)
        self.assertEqual(status, 200)
        out = json.loads(body)
        self.assertEqual(len(out["data"]["memories"]), len(demo.MEMORIES) - 1)
        self.assertEqual(self.call("/api/act", {"action": "undo", "journal": out["entry"]["id"]}, self.token)[0], 200)
        self.assertEqual(self.call("/api/act", {"action": "trash", "id": "../x.md"}, self.token)[0], 400)

    def test_read_only_server_refuses_changes(self):
        httpd, url = serve(self.root, self.home, port=47840, read_only=True)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        try:
            base, tok = url.split("/#t=")
            m = self.find("project_i18n_rollout.md", "web")
            req = urllib.request.Request(base + "/api/act", data=json.dumps({"action": "trash", "id": m["id"]}).encode(),
                                         headers={"X-Shelf-Token": tok})
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(req)
            self.assertEqual(ctx.exception.code, 403)
            ctx.exception.close()
            self.assertTrue((self.root / "projects" / m["project"] / "memory" / m["file"]).exists())
        finally:
            httpd.shutdown()
            httpd.server_close()

    def test_export_survives_script_like_text(self):
        html = page_html(inline_data={"x": "<!-- <script>alert(1)</script>"}, read_only=True)
        self.assertNotIn("<!-- <script>alert", html)

    def test_page_and_assets_load(self):
        self.assertEqual(self.call("/")[0], 200)
        self.assertEqual(self.call("/app.js")[0], 200)
        self.assertEqual(self.call("/app.css")[0], 200)
        self.assertEqual(self.call("/../actions.py")[0], 404)



class PageFileTest(Base):
    def run_cli(self, argv, stdin=""):
        import contextlib
        import io
        from memory_doctor.__main__ import main
        out, old = io.StringIO(), sys.stdin
        sys.stdin = io.StringIO(stdin)
        try:
            with contextlib.redirect_stdout(out):
                main(argv + ["--root", str(self.root)])
        finally:
            sys.stdin = old
        return out.getvalue()

    def test_page_is_one_private_file_with_no_outside_requests(self):
        out = self.run_cli(["open", "--no-open"])
        page = self.root / "memory-doctor" / "memory-doctor.html"
        self.assertIn(str(page), out)
        self.assertEqual(page.stat().st_mode & 0o777, 0o600)
        html = page.read_text()
        self.assertIn("default-src 'none'", html)
        self.assertNotIn('src="app.js"', html)
        self.assertNotIn("http://", html.split("<script>")[0])
        self.assertIn('"runPath"', html)

    def test_apply_runs_decisions_reports_each_and_undo_reverts(self):
        victim = next(m for m in self.data["memories"] if "stale" in m["flags"])
        decisions = [{"action": "trash", "id": victim["id"]}, {"action": "trash", "id": "nope/missing.md"},
                     {"action": "undo", "journal": "x"}]
        out = self.run_cli(["apply"], json.dumps(decisions))
        self.assertIn("1 applied, 2 skipped", out)
        self.assertNotIn(victim["id"], {m["id"] for m in scan(self.root, self.home)["memories"]})
        self.assertTrue((self.root / "memory-doctor" / "memory-doctor.html").exists())
        out = self.run_cli(["undo"])
        self.assertIn("Undone", out)
        self.assertIn(victim["id"], {m["id"] for m in scan(self.root, self.home)["memories"]})


if __name__ == "__main__":
    unittest.main()
