"""A small local web server for the page. It listens on 127.0.0.1 only.

Every request needs the per-run token, so another page open in the same
browser can neither read the memories nor move a file.
"""
import hmac
import json
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from . import actions
from .scan import scan

WEB = Path(__file__).parent / "web"
STATIC = {"/app.css": "text/css", "/app.js": "text/javascript"}


def page_html(inline_data=None, read_only=False):
    """index.html, optionally with css, js and data folded in for a single-file export."""
    html = (WEB / "index.html").read_text()
    if inline_data is None:
        return html
    css = (WEB / "app.css").read_text()
    js = (WEB / "app.js").read_text()
    blob = json.dumps(inline_data, ensure_ascii=False).replace("<", "\\u003c")
    csp = ('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; '
           'style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">\n')
    html = html.replace('<link rel="stylesheet" href="app.css">', csp + "<style>\n" + css + "\n</style>")
    boot = "<script>window.MEMDOCTOR_DATA = %s; window.MEMDOCTOR_READONLY = %s;</script>\n" % (
        blob, "true" if read_only else "false")
    return html.replace('<script src="app.js"></script>', boot + "<script>\n" + js + "\n</script>")


def make_handler(root, home, token, read_only):
    class Handler(BaseHTTPRequestHandler):
        server_version = "memory-doctor"

        def log_message(self, *args):
            pass

        def _send(self, status, body, ctype="application/json"):
            data = body if isinstance(body, bytes) else body.encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", ctype + "; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy",
                             "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
                             "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'")
            self.end_headers()
            self.wfile.write(data)

        def _local(self):
            host = (self.headers.get("Host") or "").split(":")[0]
            return host in ("127.0.0.1", "localhost")

        def _authed(self):
            got = self.headers.get("X-Shelf-Token") or ""
            return self._local() and hmac.compare_digest(got, token)

        def _data(self):
            data = scan(root, home)
            data["readOnly"] = read_only
            return data

        def do_GET(self):
            path = self.path.split("?")[0]
            if not self._local():
                return self._send(403, '{"error":"Local requests only"}')
            if path == "/":
                return self._send(200, page_html(), "text/html")
            if path in STATIC:
                return self._send(200, (WEB / path[1:]).read_bytes(), STATIC[path])
            if path == "/api/data":
                if not self._authed():
                    return self._send(401, '{"error":"Open the link printed in the terminal; this one has no access token"}')
                return self._send(200, json.dumps(self._data(), ensure_ascii=False))
            return self._send(404, '{"error":"Not found"}')

        def do_POST(self):
            if self.path != "/api/act":
                return self._send(404, '{"error":"Not found"}')
            if not self._authed():
                return self._send(401, '{"error":"Missing or wrong access token"}')
            origin = self.headers.get("Origin")
            if origin and origin.split("://")[-1].split(":")[0] not in ("127.0.0.1", "localhost"):
                return self._send(403, '{"error":"Cross-site request refused"}')
            if read_only:
                return self._send(403, '{"error":"Started with --read-only, so nothing can be changed"}')
            try:
                length = int(self.headers.get("Content-Length") or 0)
                if length > 65536:
                    raise ValueError("too large")
                request = json.loads(self.rfile.read(length) or b"{}")
                entry = actions.run(root, request)
            except actions.ActionError as err:
                return self._send(400, json.dumps({"error": str(err)}))
            except (ValueError, OSError) as err:
                return self._send(400, json.dumps({"error": "Could not do that: %s" % err}))
            return self._send(200, json.dumps({"ok": True, "entry": _public(entry), "data": self._data()},
                                              ensure_ascii=False))

    return Handler


def _public(entry):
    return {k: entry.get(k) for k in ("id", "kind", "memory", "label", "to", "project", "at", "undone")}


def serve(root, home, port=4777, read_only=False):
    """Start the server on the first free port at or after `port`. Returns (server, url)."""
    token = secrets.token_urlsafe(24)
    handler = make_handler(root, home, token, read_only)
    last = None
    for candidate in range(port, port + 20):
        try:
            httpd = ThreadingHTTPServer(("127.0.0.1", candidate), handler)
        except OSError as err:
            last = err
            continue
        return httpd, "http://127.0.0.1:%d/#t=%s" % (candidate, token)
    raise last
