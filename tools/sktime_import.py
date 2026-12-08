#!/usr/bin/env python3
"""Mirror one article from the sktime blog into writing/<slug>/ (canonical stays on sktime.net).

Usage: python3 -I tools/sktime_import.py https://www.sktime.net/blog/tserve/ [Tag ...]
Then rebuild the index: python3 -I tools/medium_import.py --index
"""
import json, re, sys, urllib.request
from urllib.parse import urljoin, urlparse, parse_qs, unquote
from bs4 import BeautifulSoup
sys.path.insert(0, str(__import__("pathlib").Path(__file__).parent))
import medium_import as mi

url, tags = sys.argv[1], sys.argv[2:] or ["Time Series", "Software Engineering"]
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read()
s = BeautifulSoup(get(url), "html.parser")
b = s.select_one(".article-body")
slug = url.rstrip("/").rsplit("/", 1)[-1]
title = s.select_one("h1").get_text(strip=True)
desc = s.find("meta", attrs={"name": "description"})["content"]
date = s.select_one("time")["datetime"][:10]
dest = mi.W / slug / "img"; dest.mkdir(parents=True, exist_ok=True)

def img_file(src):
    href = parse_qs(urlparse(src).query).get("href", [src])[0]
    full = urljoin(url, unquote(href)); name = full.rsplit("/", 1)[-1]
    if not (dest / name).exists(): (dest / name).write_bytes(get(full))
    p = mi.to_webp(dest / name) if not name.endswith(".svg") else dest / name
    return "img/" + p.name
for im in b.find_all("img"):
    im["src"] = img_file(im["src"])
    for k in ("srcset", "sizes", "width", "height", "decoding"): im.attrs.pop(k, None)
    im["loading"] = "lazy"
for pre in b.find_all("pre"):
    lang, code = pre.get("data-language"), pre.get_text().rstrip("\n")
    body = mi.py_highlight(code) if lang == "python" else mi.esc(code)
    pre.replace_with(BeautifulSoup(mi.code_block(body, lang), "html.parser"))
for a in b.find_all("a", href=True):
    a["href"] = urljoin(url, a["href"]); a["rel"] = "noopener"
# Hand-styled SVG figures (marked by an inline style) are redrawn with the shared diagram kit; captions stay in the figure.
import json as _j, subprocess
kit = _j.loads(subprocess.run(["node", str(mi.ROOT / "tools/diagrams/tserve-figures.mjs")], check=True, capture_output=True, text=True).stdout)
for f, key in zip([f for f in b.find_all("figure") if f.get("style")], ["arch", "cov"]):
    cap = f.find("figcaption")
    f.replace_with(BeautifulSoup('<figure class="diagram">' + kit[key] + (f"<figcaption>{cap.decode_contents()}</figcaption>" if cap else "") + "</figure>", "html.parser"))
for f in b.find_all("figure"): f.attrs.pop("class", None) if not (f.get("class") or ["x"])[0] == "diagram" else None
for t in b.find_all("table"):
    t["class"] = ["tbl", "tbl--plain"]
    for th in t.find_all("th"): th["scope"] = "col"
    t.replace_with(BeautifulSoup('<figure class="table"><div class="tbl-box"><div class="tbl-wrap" role="region" tabindex="0" aria-label="Table">' + str(t) + "</div></div></figure>", "html.parser"))
# Reading time as the reading bar on the page counts it (copy.js: all text in the article, 230 wpm), so index and bar agree.
minutes = max(1, round(len(b.get_text(" ").split()) / 230))
content = "\n".join(str(c) for c in b.children if str(c).strip())
meta = json.loads(mi.META.read_text())
old = meta.get(slug, {})
rec = dict(slug=slug, title=title, subtitle=desc, description=desc, date=date, tags=tags, canonical=url,
           source="the sktime blog", medium="", tds=False, minutes=minutes, recommended=old.get("recommended", False), **({"views": old["views"]} if "views" in old else {}))
meta[slug] = rec; mi.META.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")
page = mi.article_page(rec, content)
if "dg-svg" in page: page = page.replace('<link rel="stylesheet" href="/writing/writing.css" />', '<link rel="stylesheet" href="/writing/writing.css" />\n  <link rel="stylesheet" href="/writing/diagrams.css" />', 1)
(mi.W / slug / "index.html").write_text(page, encoding="utf8")
import subprocess, sys
subprocess.run([sys.executable, "-I", str(mi.ROOT / "tools" / "recount_minutes.py")], check=True)  # reading time as the reading bar counts it (also updates the index row)
print("wrote", slug)
