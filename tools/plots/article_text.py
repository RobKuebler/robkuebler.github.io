"""Print an article as plain text: code blocks fenced, images/figures as [IMG src | alt | caption] markers.
    .venv/bin/python article_text.py <slug>
"""
import sys, pathlib
from bs4 import BeautifulSoup
slug = sys.argv[1]
soup = BeautifulSoup((pathlib.Path(__file__).parent.parent.parent / "writing" / slug / "index.html").read_text(), "lxml")
root = soup.find(class_="prose") or soup.body
for k in root.select(".katex-mathml, .katex-html"):
    k.decompose() if k.name else None
for k in root.select("svg"):
    k.replace_with("[SVG diagram]")
for tf in root.select(".tf"):
    tf.replace_with("$" + tf.get("data-t", "") + "$")
out = []
for el in root.find_all(["h1", "h2", "h3", "p", "li", "pre", "figure", "blockquote", "table"], recursive=True):
    if el.name == "pre":
        out.append("```\n" + el.get_text() + "\n```")
    elif el.name == "figure":
        img = el.find("img"); cap = el.find("figcaption")
        if img: out.append("[IMG %s | alt=%s | cap=%s]" % (img.get("src"), (img.get("alt") or "")[:100], cap.get_text(" ", strip=True)[:120] if cap else ""))
        elif el.find(class_="code"): pass
        else: out.append("[figure non-img]")
    elif el.find_parent("figure") or el.find_parent("pre") or el.find_parent("table") and el.name != "table":
        continue
    elif el.name == "table": out.append("[TABLE]")
    else: out.append(("# " if el.name in "h1h2h3" else "") + el.get_text(" ", strip=True))
print("\n\n".join(out))
