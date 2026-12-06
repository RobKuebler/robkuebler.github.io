"""Put the original <img> figure back for everything listed in keep_original.json (taken from git HEAD) and drop its SVG.
    .venv/bin/python revert.py
"""
import json, re, subprocess, pathlib
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parent.parent
keys = json.loads((HERE / "keep_original.json").read_text())
for k in keys:
    slug, src = k.split("/img/")[0], "img/" + k.split("/img/")[1]
    p = ROOT / "writing" / slug / "index.html"
    html = p.read_text()
    head = subprocess.run(["git", "show", f"HEAD:writing/{slug}/index.html"], cwd=ROOT, capture_output=True, text=True).stdout
    m = re.search(r'<figure[^>]*>\s*<img src="' + re.escape(src) + r'"[^>]*>(?:\s*<figcaption>[\s\S]*?</figcaption>)?\s*</figure>', head)
    if not m: print("original not found", k); continue
    conv = re.compile(r'<figure class="diagram" data-src="' + re.escape(src) + r'"><svg class="dg-svg dg-mpl"[\s\S]*?</svg><!--/dg-->(?:\s*<figcaption>[\s\S]*?</figcaption>)?\s*</figure>')
    html, n = conv.subn(lambda _: m.group(0), html)
    p.write_text(html)
    print("reverted" if n else "was not converted", k)
    # remove from manifest
    mf = HERE / "out" / slug / "manifest.json"
    if mf.exists():
        items = [i for i in json.loads(mf.read_text()) if i["src"] != src]
        mf.write_text(json.dumps(items, indent=1))
