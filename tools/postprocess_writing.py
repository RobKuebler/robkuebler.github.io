#!/usr/bin/env python3
"""Idempotent clean-up of the imported article pages (run by medium_import.py after each import).

- stray commas next to inline math ("x, ,so" / "x,, and") -> one comma
- missing space after a full stop between sentences (text nodes only, never code or math)
- <strong> wrapped around a whole heading -> plain heading
- tags in the page header -> links to the filtered index (/writing/?tag=...)
- callouts: "Note: ..." -> blockquote.note, short link-only callouts -> blockquote.related
Usage: python3 -I tools/postprocess_writing.py [slug ...]
"""
import re, sys
from pathlib import Path
from urllib.parse import quote

W = Path(__file__).resolve().parent.parent / "writing"
TOKEN = re.compile(r"<!--.*?-->|<[^>]+>|[^<]+", re.S)
SKIP = ("pre", "code", "math", "svg", "script", "style")
NOTE = re.compile(r"^(note|important note|fun fact|remember|side note)\b", re.I)

def fix_text(s):
    return re.sub(r"(?<=[a-z]{2}\.)(?=[A-Z][a-z])", " ", s)

def fix_prose(page):
    head, sep, body = page.partition('<div class="prose">')
    body = re.sub(r"(<!--/tf-->),\s?,\s*", r"\1, ", body)
    # "x</em>" where the importer left the punctuation both inside and after the <em>: "<!--/tf-->, </em>,and" -> "</em>, and"
    def _dup(m):
        keep_em = "" if m.group(1) else "</em>"
        sp = " " if (m.group(3) or m.group(4)) else ""
        if not sp and re.match(r"[A-Za-z0-9’“(]", m.group(5)): sp = " "
        return keep_em + m.group(2) + sp
    body = re.sub(r"(<em><!--x-->)?([,.;:!?])(\s*)</em>(\s*)\2(?=(.?))", _dup, body)
    out, depth = [], 0
    for t in TOKEN.findall(body):
        if t.startswith("<!--"): out.append(t); continue
        if t.startswith("<"):
            m = re.match(r"<(/?)([a-zA-Z0-9]+)", t)
            if m and m.group(2).lower() in SKIP and not t.endswith("/>"):
                depth += -1 if m.group(1) else 1
            elif m and 'class="tf"' in t and not m.group(1):
                pass
            out.append(t); continue
        out.append(t if depth > 0 else fix_text(t))
    return head + sep + "".join(out)

def fix_headings(page):
    def strip(m):
        return re.sub(r"</?strong>", "", m.group(0))
    return re.sub(r"<h([23])>.*?</h\1>", strip, page, flags=re.S)

def fix_tags(page):
    return re.sub(r'<span class="tag tag--on-brand">([^<]+)</span>',
                  lambda m: f'<a class="tag tag--on-brand" href="/writing/?tag={quote(m.group(1))}">{m.group(1)}</a>', page)

def fix_callouts(page):
    def cls(m):
        inner = m.group(1)
        text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", inner)).strip()
        if NOTE.match(text): return f'<blockquote class="note">{inner}</blockquote>'
        if "<a " in inner and len(text) < 160: return f'<blockquote class="related">{inner}</blockquote>'
        return m.group(0)
    return re.sub(r"<blockquote>(.*?)</blockquote>", cls, page, flags=re.S)

def main(slugs):
    for p in sorted(W.glob("*/index.html")):
        if slugs and p.parent.name not in slugs: continue
        t = p.read_text(encoding="utf8")
        n = fix_callouts(fix_tags(fix_headings(fix_prose(t))))
        if n != t: p.write_text(n, encoding="utf8"); print("fixed", p.parent.name)

if __name__ == "__main__":
    main(set(sys.argv[1:]))
