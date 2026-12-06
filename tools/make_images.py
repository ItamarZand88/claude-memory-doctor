#!/usr/bin/env python3
"""Render the README images from the real page, using made-up demo data.

    python3 tools/make_images.py

Every image is drawn by code: the page itself for the screenshots, and a small
HTML card for the social preview. Headless Chrome turns them into PNG files in
docs/img/. Nothing here reads your own memories.
"""
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / "skills" / "memory-doctor" / "scripts"))

from memory_doctor import demo  # noqa: E402
from memory_doctor.__main__ import write_page  # noqa: E402

OUT = REPO / "docs" / "img"
CHROME = [
    os.environ.get("CHROME", ""),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    shutil.which("google-chrome") or "", shutil.which("chromium") or "", shutil.which("chromium-browser") or "",
]

# A folder with no user name in it, so no screenshot can show one.
DEMO_DIR = Path("/Users/Shared/memory-doctor-demo") if Path("/Users/Shared").is_dir() else Path.home() / ".cache" / "memory-doctor-demo"

STILL = "<style>*,*::before,*::after{transition:none!important;animation:none!important}</style>"

# name, route, theme, width, height, script run after load
SHOTS = [
    ("home-light", "home", "light", 1360, 850, ""),
    ("home-dark", "home", "dark", 1360, 850, ""),
    ("projects", "projects", "light", 1360, 850,
     "const c=document.querySelectorAll('.pcard')[1]; if(c){c.classList.add('show');}"),
    ("triage", "triage", "light", 1360, 850, ""),
    ("graph", "graph", "light", 1240, 760, ""),
    ("optimize", "home", "light", 1360, 850, "document.querySelector('[data-act=\"open-fix\"]').click();"),
]

INK = "#1f2fb0"
SERIF = 'Didot,"Bodoni 72","Source Serif 4","Iowan Old Style",Georgia,serif'


def stipple(cx, cy, r, n=11000, seed=7):
    """A sphere drawn in fine dots, lit from the upper left, cut into shelves."""
    import math
    import random
    rnd = random.Random(seed)
    dots = []
    tries = 0
    while len(dots) < n and tries < n * 30:
        tries += 1
        x, y = rnd.uniform(-1, 1), rnd.uniform(-1, 1)
        d2 = x * x + y * y
        if d2 > 1:
            continue
        z = math.sqrt(1 - d2)
        light = max(0.0, -0.5 * x - 0.62 * y + 0.6 * z)
        dark = (1 - light) ** 2.2
        rim = (1 - z) ** 3 * 0.35            # a soft dark edge so the ball reads as round
        band = (y + 1) * 3.5 % 1             # seven shelves
        if band < 0.075:
            continue
        if rnd.random() < min(1, dark * 0.9 + rim + 0.015):
            dots.append('<circle cx="%.1f" cy="%.1f" r="%.2f"/>' % (cx + x * r, cy + y * r, 0.45 + 0.4 * dark))
    return '<g fill="%s">%s</g>' % (INK, "".join(dots))


def halftone(w, h, step=9):
    """A field of dots whose size follows two soft hills: memory as a landscape."""
    import math
    out = []
    for j in range(int(h / step) + 1):
        for i in range(int(w / step) + 1):
            x, y = i * step + (step / 2 if j % 2 else 0), j * step
            f = (math.exp(-(((x - w * 0.30) / (w * 0.26)) ** 2 + ((y - h * 0.62) / (h * 0.42)) ** 2))
                 + 0.85 * math.exp(-(((x - w * 0.78) / (w * 0.22)) ** 2 + ((y - h * 0.34) / (h * 0.36)) ** 2)))
            r = 0.35 + 3.1 * min(1, f)
            out.append('<circle cx="%.1f" cy="%.1f" r="%.2f"/>' % (x, y, r))
    return '<g fill="%s">%s</g>' % (INK, "".join(out))


def dial(score, size=120, stroke=2.5):
    import math
    pt = lambda deg, rr: (60 + math.cos(math.radians(deg)) * rr, 60 + math.sin(math.radians(deg)) * rr)
    ticks = []
    for i in range(51):
        a = 135 + i * 5.4
        (x1, y1), (x2, y2) = pt(a, 55), pt(a, 58.5 if i % 5 else 62)
        ticks.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="currentColor" stroke-width=".7" opacity="%s"/>'
                     % (x1, y1, x2, y2, "1" if i * 2 <= score else ".3"))
    (sx, sy), (ex, ey) = pt(135, 50), pt(45, 50)
    arc = "M%.2f %.2f A50 50 0 1 1 %.2f %.2f" % (sx, sy, ex, ey)
    return ('<svg viewBox="-6 -6 132 132" width="%d" height="%d">%s'
            '<path d="%s" fill="none" stroke="currentColor" stroke-width=".7" stroke-dasharray="2 3" opacity=".4"/>'
            '<path d="%s" fill="none" stroke="currentColor" stroke-width="%s" pathLength="100" stroke-dasharray="%d 100"/></svg>'
            % (size, size, "".join(ticks), arc, arc, stroke, score))


def banner():
    """The banner and social card, 1280x640, drawn entirely here."""
    import random
    css = """
*{margin:0;box-sizing:border-box}
body{width:1280px;height:640px;overflow:hidden;background:#fbfbfe;color:#1f2fb0;position:relative;
 font:10.5px/1.5 "JetBrains Mono","SF Mono",ui-monospace,Menlo,monospace;letter-spacing:.09em;text-transform:uppercase}
.abs{position:absolute}
.left{left:0;top:0;width:404px;height:640px;border-right:1px solid rgb(31 47 176/.25)}
.grid{left:24px;top:98px;width:352px;height:320px;border:1px solid rgb(31 47 176/.42);
 background-image:linear-gradient(rgb(31 47 176/.26) 1px,transparent 1px),linear-gradient(90deg,rgb(31 47 176/.26) 1px,transparent 1px);background-size:32px 32px;background-position:-1px -1px}
.card{background:#fff;border:1px solid rgb(31 47 176/.5);padding:12px 14px}
.bars{display:flex;gap:6px;align-items:center;margin-bottom:12px}
.bars i{display:block;width:34px;height:9px;border:1px solid #1f2fb0;background:linear-gradient(90deg,#1f2fb0 var(--f),#fff var(--f))}
.bars b{width:12px;height:12px;border-radius:50%;background:#1f2fb0;margin-left:10px}
.box{border:1px solid #1f2fb0;padding:0 4px}
.frame{left:190px;top:310px;width:200px;height:146px;background:#fff;border:1px solid #1f2fb0;padding:6px;box-shadow:7px 7px 0 rgb(31 47 176/.12)}
.frame .in{width:100%;height:100%;background:#1f2fb0;color:#fbfbfe;display:grid;place-items:center;position:relative}
.frame .in b{position:absolute;font:300 42px/1 __SERIF__;letter-spacing:-.03em;top:44px}
.frame .in em{position:absolute;bottom:9px;font-style:normal;font-size:7.5px;letter-spacing:.16em;opacity:.85}
.frame u{position:absolute;right:5px;top:-13px;width:7px;height:7px;border:1px solid #1f2fb0;background:#fff}
.name{left:24px;top:28px;font-size:12px;letter-spacing:.18em;display:flex;gap:10px;align-items:center}
.pill{left:436px;top:26px;border:1px solid #1f2fb0;padding:3px 9px;background:#fff;text-transform:none;letter-spacing:.04em;font-size:11px}
.meta{right:28px;top:22px;text-align:right;line-height:1.45}.meta span{opacity:.6;display:block;font-size:9.5px}
h1{left:434px;top:88px;width:824px;font:400 56px/1.3 __SERIF__;letter-spacing:-.022em;text-transform:none}
h1 .w{border:1px solid rgb(31 47 176/.5);border-radius:6px;padding:0 9px 3px;margin:0 -2px;line-height:1}
h1 svg{width:44px;height:44px;vertical-align:-6px;margin:0 4px;fill:none;stroke:#1f2fb0;stroke-width:.6;stroke-linecap:round;stroke-linejoin:round}
.legend{left:30px;top:486px;display:grid;gap:9px}
.legend div{display:flex;align-items:center;gap:10px}
.legend i{flex:none;width:9px;height:9px;background:#1f2fb0}
.legend i.c{border-radius:50%}.legend i.s{background:none;border:1.200px solid #1f2fb0}.legend i.d{transform:rotate(45deg) scale(.82)}
.legend i.t{background:none;width:0;height:0;border:5px solid transparent;border-bottom:9px solid #1f2fb0;border-top:0}
.legend span{opacity:.6}
.chip{left:436px;bottom:30px;display:flex;border:1px solid #1f2fb0;font-size:10px}
.chip span{padding:5px 10px}.chip span:first-child{background:#1f2fb0;color:#fbfbfe}
.flow{left:436px;bottom:84px;display:flex;align-items:center;gap:16px}
.field{right:28px;bottom:30px;width:330px;height:190px;border:1px solid rgb(31 47 176/.5);background:#fff;overflow:visible}
.field::after{content:"";position:absolute;inset:-7px;border:1px solid #1f2fb0}
.field s{position:absolute;width:7px;height:7px;background:#fff;border:1px solid #1f2fb0;z-index:2}
.field s:nth-of-type(1){left:-11px;top:-11px}.field s:nth-of-type(2){right:-11px;top:-11px}.field s:nth-of-type(3){left:-11px;bottom:-11px}.field s:nth-of-type(4){right:-11px;bottom:-11px}
.field u{position:absolute;left:-8px;top:-31px;text-decoration:none;background:#1f2fb0;color:#fbfbfe;font-size:9.5px;letter-spacing:.06em;padding:3px 7px;text-transform:none}
.field em{position:absolute;right:-8px;bottom:-30px;font-style:normal;border:1px solid #1f2fb0;background:#fff;font-size:9.5px;padding:2px 6px;text-transform:none;letter-spacing:.04em}
""".replace("__SERIF__", SERIF)

    # scattered memory cards -> a tidy shelf
    rnd = random.Random(11)
    cards = []
    for _ in range(11):
        x, y, a = rnd.randint(10, 108), rnd.randint(8, 58), rnd.randint(-42, 42)
        cards.append('<g transform="translate(%d %d) rotate(%d)"><rect width="34" height="22" fill="#1f2fb0" stroke="#fbfbfe" stroke-width=".8"/>'
                     '<path d="M5 8h18M5 13h12" stroke="#fbfbfe" stroke-width=".7"/></g>' % (x, y, a))
    mess = ('<svg width="158" height="92" viewBox="0 0 158 92"><rect width="158" height="92" fill="#1f2fb0"/>%s</svg>' % "".join(cards))
    books = []
    for row, y in enumerate((30, 58, 86)):
        x = 14
        for k, w in enumerate(((9, 7, 11, 8, 9, 12, 7, 10, 8), (8, 11, 7, 9, 12, 8, 9, 7), (10, 8, 9, 7, 11, 9))[row]):
            hgt = (18, 21, 16, 20, 17)[(k + row) % 5]
            books.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s" stroke="#1f2fb0" stroke-width=".8"/>'
                         % (x, y - hgt, w, hgt, "#1f2fb0" if (k + row * 2) % 4 == 0 else "#fff"))
            x += w + 3
    neat = ('<svg width="158" height="92" viewBox="0 0 158 92"><rect x=".5" y=".5" width="157" height="91" fill="#fff" stroke="#1f2fb0" stroke-width="1"/>'
            '%s<path d="M8 30h142M8 58h142M8 86h142" stroke="#1f2fb0" stroke-width="1"/></svg>' % "".join(books))

    # links between memories, drawn over the dot field
    nodes = [(48, 132, "c"), (104, 78, "s"), (150, 140, "d"), (196, 60, "c"), (236, 118, "t"), (286, 70, "s"), (268, 158, "c"), (92, 30, "d")]
    edges = [(0, 1), (1, 2), (1, 3), (3, 4), (4, 5), (4, 6), (2, 4), (1, 7), (3, 5)]
    shape = {
        "c": lambda x, y: '<circle cx="%d" cy="%d" r="6" fill="#1f2fb0" stroke="#fff" stroke-width="2"/>' % (x, y),
        "s": lambda x, y: '<rect x="%d" y="%d" width="11" height="11" fill="#fff" stroke="#1f2fb0" stroke-width="1.400"/>' % (x - 5.5, y - 5.5),
        "d": lambda x, y: '<rect x="%d" y="%d" width="10" height="10" transform="rotate(45 %d %d)" fill="#1f2fb0" stroke="#fff" stroke-width="2"/>' % (x - 5, y - 5, x, y),
        "t": lambda x, y: '<path d="M%d %dl7 12h-14z" fill="#1f2fb0" stroke="#fff" stroke-width="2"/>' % (x, y - 7),
    }
    graph = ('<svg class="abs" style="left:0;top:0" width="330" height="190" viewBox="0 0 330 190">%s'
             '<g stroke="#fff" stroke-width="3.200" fill="none">%s</g><g stroke="#1f2fb0" stroke-width="1" fill="none">%s</g>%s</svg>') % (
        halftone(330, 190),
        "".join('<path d="M%d %dL%d %d"/>' % (nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1]) for a, b in edges),
        "".join('<path d="M%d %dL%d %d"/>' % (nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1]) for a, b in edges),
        "".join(shape[k](x, y) for x, y, k in nodes))

    logo = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.600"><path d="M4 5h16M4 12h16M4 19h16"/><path d="M7 5v7M11 5v7M16 12v7M12 12v7"/></svg>'
    note = '<svg viewBox="0 0 24 24"><path d="M6 2.500h8.500L19 7v14.500H6z"/><path d="M14.500 2.500V7H19"/><path d="M9 11h7M9 14.500h7M9 18h4"/></svg>'
    gauge = '<svg viewBox="0 0 24 24"><path d="M4.200 17.500a9 9 0 1 1 15.600 0"/><path d="M12 13l4.200-4.600"/><circle cx="12" cy="13" r="1.300"/><path d="M12 4v1.800M5.200 8.500l1.500.9M18.800 8.500l-1.500.9"/></svg>'
    tidy = '<svg viewBox="0 0 24 24"><rect x="3.500" y="4" width="12" height="4"/><rect x="3.500" y="10" width="12" height="4"/><rect x="3.500" y="16" width="12" height="4"/><path d="M17.500 12.500l2 2 3.500-4"/></svg>'
    art = ('<svg class="abs" style="left:0;top:0" width="404" height="640" viewBox="0 0 404 640" fill="none" stroke="%s">'
           '%s'
           '<ellipse cx="172" cy="254" rx="150" ry="38" stroke-width=".7" stroke-dasharray="1.500 4" transform="rotate(-18 172 254)"/>'
           '<path d="M112 190v16M104 198h16M262 300v14M255 307h14" stroke-width=".9"/>'
           '<path d="M38 332C8 292 8 232 44 196" stroke-width=".9"/><path d="M36 198l9-3-2 9" stroke-width=".9"/>'
           '<path d="M300 244h76" stroke-width=".8"/><rect x="376" y="239" width="10" height="10" fill="#fff" stroke-width=".9"/><rect x="379" y="242" width="4" height="4" fill="%s" stroke="none"/>'
           '</svg>') % (INK, stipple(172, 254, 116), INK)
    return ('<!doctype html><html><head><meta charset="utf-8"><style>%s</style></head><body>'
            '<svg class="abs" style="left:0;top:0" width="1280" height="640" fill="none" stroke="#1f2fb0" stroke-width=".12">'
            '<g opacity=".5"><path d="M0 64h1280M0 352h1280M0 432h1280M0 612h1280"/><path d="M24 0v640M436 0v640M836 0v640M908 0v640M1252 0v640"/></g>'
            '<g opacity=".8"><path d="M831 352h10M836 347v10M903 432h10M908 427v10M1247 64h10M1252 59v10M431 612h10M436 607v10"/></g></svg>'
            '<div class="abs left"></div><div class="abs grid"></div>%s'
            '<div class="abs name">%s memory doctor</div>'
            '<div class="abs card" style="left:94px;top:64px;width:262px"><div class="bars"><i style="--f:60%%"></i><i style="--f:35%%"></i><i style="--f:85%%"></i><i style="--f:50%%"></i><b></b></div>'
            'Everything Claude Code<br>remembers about you<br><span style="display:block;margin-top:8px">&mdash; on one <span class="box">local</span> page.</span></div>'
            '<div class="abs frame"><u></u><div class="in">%s<b>94</b><em>Memory Health</em></div></div>'
            '<div class="abs legend"><div><i class="c"></i>Feedback <span>how you like to work</span></div><div><i class="s"></i>Project <span>what is going on</span></div>'
            '<div><i class="d"></i>Reference <span>where things live</span></div><div><i class="t"></i>User <span>who you are</span></div></div>'
            '<div class="abs pill">Claude Code plugin</div>'
            '<div class="abs meta"><span>Runs on</span>your machine only</div>'
            '<h1 class="abs">See %s what <span class="w">Claude Code</span> <span class="w">remembers</span> about you. Score it %s and tidy it %s in minutes.</h1>'
            '<div class="abs flow">%s<svg width="30" height="12" viewBox="0 0 30 12" fill="none" stroke="#1f2fb0" stroke-width=".9"><path d="M0 6h28M23 1l5 5-5 5"/></svg>%s</div>'
            '<div class="abs chip"><span>No install</span><span>No server</span><span>Nothing leaves your machine</span></div>'
            '<div class="abs field"><s></s><s></s><s></s><s></s><u>links between memories</u><em>graph.svg</em>%s</div>'
            '</body></html>') % (css, art, logo, dial(94, 130, 2).replace('currentColor', '#fbfbfe'), note, gauge, tidy, mess, neat, graph)


def shoot(chrome, html_path, png, width, height, scale=2, budget=9000):
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                    "--force-device-scale-factor=%s" % scale, "--window-size=%d,%d" % (width, height),
                    *(["--timeout=%d" % budget] if budget > 9000 else ["--virtual-time-budget=%d" % budget]), "--screenshot=%s" % png, html_path.as_uri()],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print("  %s  %d KB" % (png.relative_to(REPO), png.stat().st_size // 1024))


def main():
    chrome = next((c for c in CHROME if c and Path(c).exists()), None)
    if not chrome:
        sys.exit("Chrome or Chromium is needed to render the images. Set CHROME=/path/to/chrome.")
    OUT.mkdir(parents=True, exist_ok=True)
    root, home = demo.build(DEMO_DIR)
    page, _ = write_page(root, home)
    source = page.read_text()
    with tempfile.TemporaryDirectory() as tmp:
        for name, route, theme, w, h, script in SHOTS:
            setup = ("<script>try{localStorage.setItem('memory-doctor-theme','%s')}catch(e){};"
                     "if(location.hash!=='#%s')location.hash='%s';</script>" % (theme, route, route))
            after = "<script>setTimeout(()=>{%s},600)</script></body>" % script if script else "</body>"
            html = source.replace("<head>", "<head>" + setup + STILL, 1).replace("</body>", after, 1)
            html = html.replace('<html lang="en">', '<html lang="en" data-theme="%s">' % theme, 1)
            f = Path(tmp) / (name + ".html")
            f.write_text(html)
            # the graph lays itself out over a few seconds, so give it time to settle
            shoot(chrome, f, OUT / (name + ".png"), w, h, budget=12000 if route == "graph" else 9000)
        f = Path(tmp) / "banner.html"
        f.write_text(banner())
        shoot(chrome, f, OUT / "banner.png", 1280, 640, scale=2)
        shoot(chrome, f, OUT / "social-preview.png", 1280, 640, scale=1)

if __name__ == "__main__":
    main()
