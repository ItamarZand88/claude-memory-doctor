#!/usr/bin/env python3
"""Record a short demo video of the real page, using made-up demo data.

    python3 tools/make_video.py

Drives the page with Playwright (pip install playwright && playwright install chromium)
and turns the recording into docs/video/demo.mp4 and docs/video/demo.gif with ffmpeg.
Nothing here reads your own memories.
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / "skills" / "memory-doctor" / "scripts"))
sys.path.insert(0, str(REPO / "tools"))

from make_images import DEMO_DIR  # noqa: E402
from memory_doctor import demo  # noqa: E402
from memory_doctor.__main__ import write_page  # noqa: E402

OUT = REPO / "docs" / "video"
W, H = 1280, 800

# A drawn pointer, since a headless browser has none to record.
CURSOR = """<style>#vc{position:fixed;left:0;top:0;width:22px;height:22px;z-index:99999;pointer-events:none;
transform:translate(-100px,-100px);transition:transform .02s linear}
#vc svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}#vc.down svg{transform:scale(.86)}</style>
<script>addEventListener('DOMContentLoaded',()=>{const c=document.createElement('div');c.id='vc';
c.innerHTML='<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15 9-6.5 1.6L9 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
document.body.appendChild(c);addEventListener('mousemove',e=>{c.style.transform=`translate(${e.clientX-3}px,${e.clientY-2}px)`},true);
addEventListener('mousedown',()=>c.classList.add('down'),true);addEventListener('mouseup',()=>c.classList.remove('down'),true);});</script>"""


def run(page_file, webm_dir):
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=1,
                                  record_video_dir=str(webm_dir), record_video_size={"width": W, "height": H})
        ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        page = ctx.new_page()
        pos = [W / 2, H / 2]

        def glide(sel, click=True, steps=28, nth=0):
            loc = page.locator(sel)
            box = next((b for b in (loc.nth(i).bounding_box() for i in range(nth, loc.count())) if b), None)
            if not box:
                return False
            x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            page.mouse.move(x, y, steps=steps)
            pos[:] = [x, y]
            page.wait_for_timeout(180)
            if click:
                page.mouse.down(); page.wait_for_timeout(90); page.mouse.up()

        def nav(view):
            glide('a.tab[href="#%s"]' % view)

        page.goto(page_file.as_uri() + "#home")
        page.mouse.move(*pos)
        page.wait_for_timeout(2600)                                  # 1. the score

        glide('[data-act="open-fix"]'); page.wait_for_timeout(900)  # 2. Optimize memory
        opts = page.locator("[data-pf]")
        for i in (1, 2):
            if opts.count() > i:
                glide("[data-pf]", nth=i, steps=14); page.wait_for_timeout(350)
        glide('[data-act="copy-health"]'); page.wait_for_timeout(1400)
        if not glide('[data-act="close-fix"]', steps=16):
            page.keyboard.press("Escape")
        page.wait_for_timeout(500)

        nav("projects"); page.wait_for_timeout(1200)                # 3. project cards
        glide(".pcard", click=False, nth=1, steps=22); page.wait_for_timeout(1300)

        nav("triage"); page.wait_for_timeout(1300)                  # 4. triage with arrow keys
        for key in ("ArrowLeft", "ArrowRight", "ArrowLeft"):
            page.keyboard.press(key); page.wait_for_timeout(1100)

        nav("graph"); page.wait_for_timeout(5200)                   # 5. the graph settles
        nav("home"); page.wait_for_timeout(1500)

        video = page.video.path()
        ctx.close(); browser.close()
        return Path(video)


def main():
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg is needed to encode the video.")
    OUT.mkdir(parents=True, exist_ok=True)
    root, home = demo.build(DEMO_DIR)
    page, _ = write_page(root, home)
    html = page.read_text().replace("<head>", "<head><script>try{localStorage.setItem('memory-doctor-theme','light')}catch(e){}</script>" + CURSOR, 1)
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "demo.html"
        f.write_text(html)
        webm = run(f, Path(tmp) / "rec")
        mp4, gif = OUT / "demo.mp4", OUT / "demo.gif"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(webm), "-c:v", "libx264", "-preset", "slow",
                        "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(mp4)], check=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(webm), "-vf",
                        "fps=10,scale=860:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
                        str(gif)], check=True)
    print(mp4, gif)


if __name__ == "__main__":
    main()
