#!/usr/bin/env python3
"""Set every article's reading time the way the reading bar on the page counts it (writing/copy.js):
all text inside .prose except the h2 headings (KaTeX's hidden MathML, copy buttons, SVG figure text and inline style/script removed; code blocks count), at 230 words per minute, rounded up (the bar's "min left" at the top of the page).
Updates "minutes" in writing/articles.json, "N min read" in each article page and "N min" on writing/index.html.
Usage: python3 -I tools/recount_minutes.py
"""
import json, math, re
from pathlib import Path
from bs4 import BeautifulSoup

W = Path(__file__).resolve().parent.parent / "writing"
WPM = 230

def minutes(html):
    prose = BeautifulSoup(html, "html.parser").select_one(".prose")
    words = 0
    for el in prose.find_all(recursive=False):
        if el.name == "h2" or "copy-bar" in el.get("class", []): continue
        for n in el.select(".katex-mathml, .copy-btn, svg, style, script"): n.decompose()
        words += len(el.get_text().split())
    return max(1, math.ceil(words / WPM))

meta = json.loads((W / "articles.json").read_text())
index = (W / "index.html").read_text()
changed = 0
for slug, r in meta.items():
    page = W / slug / "index.html"
    if not page.exists(): print("  ! no page", slug); continue
    html = page.read_text()
    m = minutes(html)
    if r["minutes"] != m: changed += 1
    r["minutes"] = m
    page.write_text(re.sub(r"(</time> · )\d+( min read)", rf"\g<1>{m}\2", html, count=1))
    index = re.sub(rf'(href="/writing/{re.escape(slug)}/">.*?· )\d+( min</span>)', rf"\g<1>{m}\2", index, count=1, flags=re.S)
# the temporary part pages of the Chronos series are not in articles.json
parts = Path(__file__).resolve().parent / "articles" / "the-chronicles-of-chronos" / "parts" / "parts.json"
if parts.exists():
    for r in json.loads(parts.read_text()):
        page = W / r["slug"] / "index.html"
        if page.exists():
            html = page.read_text()
            page.write_text(re.sub(r"(</time> · )\d+( min read)", rf"\g<1>{minutes(html)}\2", html, count=1))
(W / "articles.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")
(W / "index.html").write_text(index)
print(f"{len(meta)} articles, {changed} changed")
