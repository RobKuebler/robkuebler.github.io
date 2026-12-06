"""Run every figure script and (optionally) put the SVGs into the articles.

    .venv/bin/python build.py              # render all figures -> out/<slug>/<name>.svg + out/manifest.json
    .venv/bin/python build.py <slug>       # only one article
    .venv/bin/python build.py --apply      # also replace the <img> figures in writing/<slug>/index.html (idempotent)

A figure script is tools/plots/figs/<slug>.py and registers figures with the decorator:

    from style import *
    from registry import figure

    @figure("img/abc.webp", alt="what the chart shows, in plain words", origin="code")   # origin: "code" (real code from the article, re-run)
    def runtime(): ...                                                                     #         "approx" (stochastic / data not available: looks alike)
        fig, ax = fig_ax(640, 380); ...; return fig
"""
import sys, json, re, importlib, hashlib, pathlib
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE))
from registry import REG
from style import to_svg

ROOT = HERE.parent.parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
apply = "--apply" in sys.argv
mods = sorted(p.stem for p in (HERE / "figs").glob("*.py"))
if args: mods = [m for m in mods if m in args]
manifest = []
KEEP = {(k.split("/img/")[0], "img/" + k.split("/img/")[1]) for k in json.loads((HERE / "keep_original.json").read_text())} if (HERE / "keep_original.json").exists() else set()
for slug in mods:
    REG.clear()
    importlib.import_module("figs." + slug) if "figs." + slug not in sys.modules else importlib.reload(sys.modules["figs." + slug])
    html_path = ROOT / "writing" / slug / "index.html"
    html = html_path.read_text()
    for f in list(REG):
        name = re.sub(r"\W", "", f["src"].split("/")[-1].rsplit(".", 1)[0])[:24]
        uid = "m" + hashlib.md5((slug + f["src"]).encode()).hexdigest()[:6]
        try:
            svg = to_svg(f["fn"](), f["alt"], uid, f.get("labels"))
        except Exception as e:
            print("FAIL", slug, f["src"], repr(e)); continue
        if (slug, f["src"]) in KEEP: continue
        out = HERE / "out" / slug; out.mkdir(parents=True, exist_ok=True)
        (out / (name + ".svg")).write_text(svg)
        manifest.append({"slug": slug, "src": f["src"], "svg": f"tools/plots/out/{slug}/{name}.svg", "origin": f["origin"], "note": f["note"], "alt": f["alt"]})
        if apply:
            esc = re.escape(f["src"])
            fig_re = re.compile(r'<figure(?: class="diagram")?[^>]*>\s*<img src="' + esc + r'"[^>]*>(\s*<figcaption>[\s\S]*?</figcaption>)?\s*</figure>')
            new = lambda m: '<figure class="diagram" data-src="' + f["src"] + '">' + svg + '<!--/dg-->' + (m.group(1) or "") + '</figure>'
            # figures already converted keep their data-src, which is not the img tag: match them too
            conv_re = re.compile(r'<figure class="diagram" data-src="' + esc + r'"><svg class="dg-svg dg-mpl[^"]*"[\s\S]*?</svg><!--/dg-->(\s*<figcaption>[\s\S]*?</figcaption>)?\s*</figure>')
            html, n1 = conv_re.subn(new, html)
            html, n2 = fig_re.subn(new, html)
            if n1 + n2 == 0: print("NOT FOUND", slug, f["src"])
    (HERE / "out" / slug).mkdir(parents=True, exist_ok=True)
    (HERE / "out" / slug / "manifest.json").write_text(json.dumps([m for m in manifest if m["slug"] == slug], indent=1))
    if apply:
        if "/writing/diagrams.css" not in html:
            html = html.replace('<link rel="stylesheet" href="/writing/writing.css" />', '<link rel="stylesheet" href="/writing/writing.css" />\n  <link rel="stylesheet" href="/writing/diagrams.css" />', 1)
        if "dg-slides" in html and "/writing/diagrams.js" not in html:
            html = html.replace('<script src="/writing/copy.js" defer></script>', '<script src="/writing/copy.js" defer></script>\n  <script src="/writing/diagrams.js" defer></script>', 1)
        html_path.write_text(html)
print(f"{len(manifest)} figures rendered")
