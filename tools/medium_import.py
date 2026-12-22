#!/usr/bin/env python3
"""Convert Medium export posts into static pages under writing/.

Usage: python3 -I tools/medium_import.py <export>/posts <slug-substring> [...]
       python3 -I tools/medium_import.py --index      (rebuild writing/index.html only)

Article metadata lives in writing/articles.json (written here, hand-editable:
"recommended" and "views" are set by hand). Images are downloaded next to the page.
LaTeX screenshots listed in tools/formulas.json are then swapped for pre-rendered KaTeX (tools/apply_formulas.mjs, needs node).
"""
import html, json, mimetypes, re, sys, urllib.request
from urllib.parse import quote
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
W = ROOT / "writing"
META = W / "articles.json"
PROMO = re.compile(r"LinkedIn|All About Algorithms|membership|subscription|this link|supporting|Medium member|allaboutalgorithms", re.I)

TDS = {}
_tl = Path(__file__).with_name("tds_links.txt")
if _tl.exists():
    for _u in _tl.read_text().split():
        _m = re.search(r"-([0-9a-f]{11,12})/?$", _u)
        if _m: TDS[_m.group(1)] = _u
        else: print("  ! TDS link without story id:", _u)

def esc(s): return html.escape(s, quote=True)
def slugify(t): return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", t.lower())).strip("-")

def to_webp(p):
    """Re-encode a downloaded image as WebP (animated GIFs stay animated). Keeps the original if WebP isn't smaller."""
    from PIL import Image
    if p.suffix == ".webp": return p
    out = p.with_suffix(".webp")
    with Image.open(p) as im:
        if p.suffix == ".gif" and getattr(im, "n_frames", 1) > 1:
            im.save(out, "WEBP", save_all=True, quality=75, method=4)
        elif p.suffix in (".jpg", ".jpeg"):
            im.save(out, "WEBP", quality=82, method=6)
        else:
            lossy = p.stat().st_size > 100_000 and "A" not in im.getbands() and im.mode != "P"
            if p.stat().st_size > 100_000 and im.mode == "P": im = im.convert("RGB"); lossy = True
            im.save(out, "WEBP", quality=85, method=6) if lossy else im.save(out, "WEBP", lossless=True, method=6)
    if out.stat().st_size < p.stat().st_size:
        p.unlink(); return out
    out.unlink(); return p

def fetch_image(img_id, dest_dir):
    stem = re.sub(r"\.(png|jpe?g|gif|webp)$", "", re.sub(r"[^A-Za-z0-9._-]", "-", img_id), flags=re.I)
    for p in dest_dir.glob(stem + ".*"):
        return p.name
    req = urllib.request.Request(
        f"https://miro.medium.com/v2/resize:fit:1400/{img_id}",
        headers={"Accept": "image/png,image/jpeg,image/gif,*/*;q=0.5", "User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        ext = mimetypes.guess_extension(r.headers.get_content_type()) or ".png"
        ext = {".jpe": ".jpg"}.get(ext, ext)
        raw = dest_dir / (stem + ext)
        raw.write_bytes(r.read())
    return to_webp(raw).name

def highlighted(node):
    """Keep Medium's highlight.js token spans (hljs-*), escape everything else."""
    out = []
    for c in node.children:
        if isinstance(c, str):
            out.append(esc(c))
        elif c.name == "span" and any(k.startswith("hljs-") for k in c.get("class", [])):
            cl = " ".join(k for k in c["class"] if k.startswith("hljs-"))
            out.append(f'<span class="{cl}">{highlighted(c)}</span>')
        else:
            out.append(highlighted(c))
    return "".join(out)

import builtins, keyword
_BUILTINS = set(dir(builtins)) - {"True", "False", "None"}
_PY = re.compile(r'''(?P<comment>\#[^\n]*)
  |(?P<string>[rRbBfFuU]{0,2}(?:"""[\s\S]*?(?:"""|\Z)|\'\'\'[\s\S]*?(?:\'\'\'|\Z)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))
  |(?P<number>\b\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?j?\b|\.\d+)
  |(?P<name>[A-Za-z_]\w*)''', re.X)
_SHELL = re.compile(r"^\s*(!|\$ |pip3? |conda |git |cd |sudo |python3? -|make\b|ls\b|mkdir |brew |apt)")
_PYISH = re.compile(r"(^|\n)\s*(import |from \S+ import |def |class |for .+ in |if .+:|return |@\w)|\w+\s*=\s*\S|\w+\(.*\)|^\s*#", re.S)

def looks_python(text):
    return not _SHELL.match(text) and bool(_PYISH.search(text))

def py_highlight(text):
    """Token-colour Python with the same hljs-* classes Medium's export uses (for blocks Medium left plain)."""
    out, pos, prev = [], 0, ""
    for m in _PY.finditer(text):
        out.append(esc(text[pos:m.start()]))
        kind, tok = m.lastgroup, m.group()
        cls = None
        if kind in ("comment", "string", "number"): cls = "hljs-" + kind
        else:
            if prev in ("def", "class"): cls = "hljs-title"
            elif tok in ("True", "False", "None"): cls = "hljs-literal"
            elif keyword.iskeyword(tok): cls = "hljs-keyword"
            elif tok in _BUILTINS: cls = "hljs-built_in"
            prev = tok
        if kind != "name": prev = ""
        out.append(f'<span class="{cls}">{esc(tok)}</span>' if cls else esc(tok))
        pos = m.end()
    out.append(esc(text[pos:]))
    return "".join(out)

LANGS = {"python": "Python", "python-repl": "Python", "bash": "Shell", "sql": "SQL", "csharp": "C#", "makefile": "Makefile"}

def code_block(code_html, lang, note=""):
    label = LANGS.get(lang or "", "") + note
    return ('<div class="code"><div class="code-bar"><span class="code-dots" aria-hidden="true"></span>'
            f'<span class="code-lang">{label}</span>'
            '<button class="code-copy" type="button">Copy</button></div>'
            f'<pre><code>{code_html}</code></pre></div>')

def clean_inline(tag):
    for t in tag.find_all(True):
        keep = {"a": ["href"]}.get(t.name, [])
        t.attrs = {k: v for k, v in t.attrs.items() if k in keep}
        if t.name == "a" and t.get("href", "").startswith("http"):
            t["rel"] = "noopener"

def convert(src, slug_hint=None):
    s = BeautifulSoup(Path(src).read_text(encoding="utf8"), "lxml")
    title = s.select_one("h1.p-name").get_text(strip=True)
    slug = slugify(title)
    date = s.select_one("time.dt-published")["datetime"][:10]
    tags = [a.get_text(strip=True) for a in s.select("a.p-tag") if a.get_text(strip=True) not in ("Editors Pick", "Programming", "Math")]
    canonical = s.select_one("a.p-canonical")["href"]
    body = s.select_one("section[data-field=body]")
    blocks = [b for b in body.select(".section-inner > *")]
    # Drop kicker (h4 before title), title, and take the subtitle
    t_idx = next(i for i, b in enumerate(blocks) if "graf--title" in b.get("class", []))
    blocks = blocks[t_idx + 1:]
    subtitle = ""
    if blocks and blocks[0].name == "h4":
        subtitle = blocks.pop(0).get_text(" ", strip=True)
    # Strip trailing self-promo
    dropped = []
    while blocks and (blocks[-1].name == "div" or PROMO.search(blocks[-1].get_text())):
        dropped.append(blocks.pop().get_text(" ", strip=True)[:70])
    merged = []  # Medium renders adjacent <pre> blocks as one box: join them
    for b in blocks:
        if b.name == "pre" and merged and merged[-1].name == "pre":
            merged[-1].append("\n")
            for c in list(b.contents): merged[-1].append(c.extract())
        else:
            merged.append(b)
    blocks = merged
    out_dir = W / slug
    img_dir = out_dir / "img"
    img_dir.mkdir(parents=True, exist_ok=True)
    parts, words, first_p = [], 0, ""
    for b in blocks:
        n = b.name
        if n == "figure" and b.find("img"):
            img = b.find("img")
            f = fetch_image(img["data-image-id"], img_dir)
            cap = b.find("figcaption")
            cap_html = ""
            if cap:
                clean_inline(cap); cap_html = cap.decode_contents().strip()
            wh = f' width="{img["data-width"]}" height="{img["data-height"]}"' if img.get("data-width") else ""
            alt = esc(cap.get_text(" ", strip=True)) if cap else ""
            parts.append(f'<figure><img src="img/{f}" alt="{alt}"{wh} loading="lazy">' + (f"<figcaption>{cap_html}</figcaption>" if cap_html else "") + "</figure>")
        elif n == "pre":
            for br in b.find_all("br"): br.replace_with("\n")
            lang = b.get("data-code-block-lang")
            lang = None if lang == "undefined" else lang
            text = b.get_text().strip("\n")
            if b.select('[class*="hljs"]'):
                parts.append(code_block(highlighted(b).strip("\n"), lang or "python"))
            elif lang in (None, "python", "python-repl") and looks_python(text):
                parts.append(code_block(py_highlight(text), "python"))
            else:
                parts.append(code_block(esc(text), lang or ("bash" if _SHELL.match(text) else None)))
        elif n in ("h3", "h4"):
            clean_inline(b)
            lvl = 2 if n == "h3" or not any(p.startswith("<h2") for p in parts) else 3  # never open with an h3
            parts.append(f"<h{lvl}>{b.decode_contents()}</h{lvl}>")
        elif n in ("p", "blockquote", "ul", "ol"):
            clean_inline(b)
            if n in ("ul", "ol"):
                for li in b.find_all("li"): li.attrs = {}
            parts.append(f"<{n}>{b.decode_contents()}</{n}>")
            words += len(b.get_text().split())
            if n == "p" and not first_p: first_p = b.get_text(" ", strip=True)
        elif n == "figure" and b.find("script", src=re.compile(r"gist\.github\.com")):  # inline the gist as a plain code block
            g = re.search(r"gist\.github\.com/([\w-]+)/(\w+)\.js", b.find("script")["src"])
            try:
                code = urllib.request.urlopen(f"https://gist.githubusercontent.com/{g.group(1)}/{g.group(2)}/raw", timeout=30).read().decode("utf8")
                parts.append(code_block(esc(code.strip(chr(10))), "python"))
            except Exception as ex:
                fb = Path(__file__).with_name("gist_fallback") / f"{g.group(2)}.py"  # gone from GitHub: restored from the repo
                if fb.exists():
                    parts.append(code_block(py_highlight(fb.read_text().strip("\n")), "python", " · restored from the GitHub repo"))
                else:
                    print("  ! gist fetch failed", slug, g.group(0), ex)
        elif n == "figure" and b.find("iframe"):  # no third-party embeds (privacy): link YouTube, drop dead ones
            src = b.find("iframe").get("src", "")
            yt = re.search(r"youtube\.com/embed/([\w-]+)", src)
            if yt:
                parts.append(f'<p><a href="https://www.youtube.com/watch?v={yt.group(1)}" rel="noopener">Watch the video on YouTube</a></p>')
            else:
                print("  ! dropped embed", slug, src)
        elif n == "div" and b.find("a", href=True):  # Medium link card: keep as a plain link
            a = b.find("a", href=True)
            parts.append(f'<p><a href="{esc(a["href"])}" rel="noopener">{esc(b.find(["strong","h2","h3"]).get_text(" ", strip=True) if b.find(["strong","h2","h3"]) else a["href"])}</a></p>')
        else:
            print("  ! unhandled block", n, b.get_text(" ", strip=True)[:60])
    mins = max(1, round(words / 220))
    desc = subtitle or first_p[:200]
    tds = TDS.get(canonical.rstrip("/").rsplit("-", 1)[-1])
    rec = {"slug": slug, "title": title, "subtitle": subtitle, "description": desc,
           "date": date, "tags": tags, "canonical": tds or canonical, "medium": canonical, "tds": bool(tds), "minutes": mins}
    meta = json.loads(META.read_text()) if META.exists() else {}
    old = meta.get(slug, {})
    rec["recommended"] = old.get("recommended", False)
    if old.get("tags"): rec["tags"] = old["tags"]  # keep hand-curated tags
    if "views" in old: rec["views"] = old["views"]
    meta[slug] = rec
    META.write_text(json.dumps(dict(sorted(meta.items())), indent=2, ensure_ascii=False) + "\n")
    (out_dir / "index.html").write_text(article_page(rec, "\n".join(parts)), encoding="utf8")
    print(f"{slug}: {len(blocks)} blocks, {mins} min, dropped tail: {dropped}")

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <meta name="description" content="{desc}" />
{extra}  <link rel="preload" as="font" href="/assets/fonts/bricolage-grotesque-latin.woff2" type="font/woff2" crossorigin />
  <link rel="preload" as="font" href="/assets/fonts/figtree-latin.woff2" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/assets/fonts/fonts.css" />
  <link rel="stylesheet" href="/shared.css" />
  <link rel="stylesheet" href="/writing/writing.css" />
  <script src="/shared.js" defer></script>
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/apple-touch-icon.png" />
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32x32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/icons/favicon-16x16.png" />
  <link rel="icon" href="/favicon.ico" />
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-nav" data-theme="dark">
  <div class="container">
    <a class="wordmark" href="/">Dr. Robert Kübler</a>
    <a class="nav-crumb" href="{crumb_href}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"></path></svg>{crumb}</a>
  </div>
</header>
<main id="main">
"""
FOOT = """</main>
<footer class="site-footer" data-theme="dark">
  <div class="container">
    <ul class="footer-links">
        <li><a href="https://www.linkedin.com/in/robert-kuebler/">LinkedIn</a></li>
        <li><a href="https://dr-robert-kuebler.medium.com/">Medium</a></li>
        <li><a href="https://github.com/RobKuebler">GitHub</a></li>
        <li><a href="https://scholar.google.com/citations?user=BHCd2EYAAAAJ">Scholar</a></li>
        <li><a href="/writing/">Writing</a></li>
        <li><a href="/apps/">Apps</a></li>
        <li><a href="mailto:robert.jo.kuebler@gmail.com">Email</a></li>
        <li><a href="/datenschutz.html">Datenschutz</a></li>
        <li><a href="/impressum.html">Impressum</a></li>
    </ul>
    <p class="footer-copy">© 2026 Dr. Robert Kübler</p>
  </div>
</footer>
</body>
</html>
"""

def fmt_date(d):
    import datetime
    return datetime.date.fromisoformat(d).strftime("%B %-d, %Y")

def fmt_day(d):
    import datetime
    return datetime.date.fromisoformat(d).strftime("%b %-d")

# Medium publications with their own domain, named on the article's origin line
PUBLICATIONS = {"allaboutalgorithms.com": "All About Algorithms", "sciencespectrumu.com": "Science Spectrum",
                "www.cantorsparadise.com": "Cantor's Paradise", "levelup.gitconnected.com": "Level Up Coding"}

def origin(r):
    name = PUBLICATIONS.get(r["canonical"].split("/")[2])
    if name:
        prep, label = "in", f"{name} on Medium"
    else:
        prep, label = "on", r.get("source") or ("Towards Data Science" if r["tds"] else "Medium")
    return f'Originally published {prep} <a href="{esc(r["canonical"])}">{label}</a>'

def article_page(r, content):
    url = f"https://robert-kuebler.de/writing/{r['slug']}/"
    # TDS stories canonicalise to towardsdatascience.com
    canon = r["canonical"] if r.get("source") else r["canonical"].rstrip("/") + "/" if r["tds"] else r["medium"]
    extra = ('  <script src="/writing/copy.js" defer></script>\n'
             f'  <link rel="canonical" href="{esc(canon)}" />\n'
             f'  <meta property="og:type" content="article" />\n'
             f'  <meta property="og:title" content="{esc(r["title"])}" />\n'
             f'  <meta property="og:description" content="{esc(r["description"])}" />\n'
             f'  <meta property="og:url" content="{esc(canon)}" />\n'
             '  <meta property="og:image" content="https://robert-kuebler.de/assets/images/avatar.jpg" />\n'
             '  <meta name="twitter:card" content="summary" />\n'
             '  <meta name="twitter:image" content="https://robert-kuebler.de/assets/images/avatar.jpg" />\n'
             f'  <meta property="article:published_time" content="{r["date"]}" />\n')
    tags = "".join(f'<a class="tag tag--on-brand" href="/writing/?tag={quote(t)}">{esc(t)}</a>' for t in r["tags"][:3])
    sub = f'<p class="lead">{esc(r["subtitle"])}</p>' if r["subtitle"] else ""
    return (HEAD.format(title=esc(r["title"]) + " – Robert Kübler", desc=esc(r["description"]), extra=extra,
                        crumb_href="/writing/", crumb="Writing")
        + f"""  <section class="page-header" data-theme="dark">
    <div class="container">
      <p class="eyebrow origin">{origin(r)}</p>
      <h1 class="h1">{esc(r["title"])}</h1>
      {sub}
      <p class="meta"><time datetime="{r["date"]}">{fmt_date(r["date"])}</time> · {r["minutes"]} min read</p>
      <div class="tags">{tags}</div>
    </div>
  </section>
  <article class="section">
    <div class="container">
      <div class="prose">
{content}
      </div>
    </div>
  </article>
""" + FOOT)

# Tags are curated by hand in articles.json (the Medium tags were too fine-grained and overlapping).
# Keep to this list so the dropdown on the index stays coherent.
TAGS = ["Probability", "Bayesian Methods", "Statistics", "Causal Inference", "Machine Learning", "Deep Learning",
        "Explainable AI", "Reinforcement Learning", "Time Series", "Recommender Systems", "Marketing Mix Modeling",
        "Algorithms", "Optimization", "Software Engineering"]

def build_index():
    meta = sorted(json.loads(META.read_text()).values(), key=lambda r: r["date"], reverse=True)
    def pick(r):
        return (f'<li><a href="/writing/{r["slug"]}/"><span class="h3">{esc(r["title"])}</span>'
                f'<span class="small muted">{esc(r["description"])}</span></a></li>')
    rec = sorted([r for r in meta if r["recommended"]], key=lambda r: -r.get("views", 0))
    by_year = {}
    for r in meta: by_year.setdefault(r["date"][:4], []).append(r)
    rows = "".join(
        f'<h2 class="year">{y}</h2><ul class="article-list">' +
        "".join(f'<li data-tags="|{esc("|".join(t.lower() for t in r["tags"]))}|"><a href="/writing/{r["slug"]}/"><span class="h3">{esc(r["title"])}</span><span class="small subtle row-meta">{fmt_day(r["date"])}</span><span class="small muted row-dek">{esc(r["description"])}</span></a></li>' for r in rs) + "</ul>"
        for y, rs in by_year.items())
    return (HEAD.format(title="Writing – Robert Kübler", desc="Articles on probability, Bayesian methods, causal inference, recommender systems and algorithms.", extra='  <script src="/writing/index.js" defer></script>\n', crumb_href="/", crumb="Home")
        + f"""  <section class="page-header" data-theme="dark">
    <div class="container">
      <p class="eyebrow">Writing</p>
      <h1 class="display">Hard ideas, <span class="scribble">explained</span>.</h1>
      <p class="lead">{len(meta)} articles since 2019 on probability, Bayesian methods, causal inference, recommender systems and algorithms. Also on <a href="https://towardsdatascience.com/author/dr-robert-kuebler/">Towards Data Science</a>, <a href="https://dr-robert-kuebler.medium.com/">Medium</a> and the <a href="https://www.sktime.net/blog/">sktime blog</a>.</p>
    </div>
  </section>
  <section class="section section--picks reveal">
    <div class="container">
      <p class="eyebrow">Recommended</p>
      <ul class="pick-list">{"".join(pick(r) for r in rec)}</ul>
    </div>
  </section>
  <section class="section reveal">
    <div class="container">
      <p class="eyebrow">All articles</p>
      <div class="topic-filter" role="search" hidden>
        <input type="search" class="filter-search" placeholder="Search articles" aria-label="Search articles" autocomplete="off" />
        <select class="filter-select" aria-label="Filter by tag">
          <option value="">All tags</option>{"".join(f'<option value="{esc(t)}">{esc(t)}</option>' for t in TAGS)}
        </select>
      </div>
      <p class="small muted filter-status" role="status" aria-live="polite" hidden></p>
      {rows}
    </div>
  </section>
""" + FOOT)

if __name__ == "__main__":
    args = sys.argv[1:]
    if args != ["--index"]:
        posts = Path(args[0])
        for key in args[1:]:
            f = next(p for p in sorted(posts.iterdir()) if key in p.name)
            convert(f)
    if args != ["--index"]:  # LaTeX screenshots -> real KaTeX markup (tools/formulas.json)
        import subprocess
        subprocess.run(["node", str(ROOT / "tools" / "apply_formulas.mjs")], check=False)
    if args != ["--index"]:
        import subprocess
        subprocess.run([sys.executable, "-I", str(ROOT / "tools" / "postprocess_writing.py")], check=False)
    (W / "index.html").write_text(build_index(), encoding="utf8")
    import subprocess
    subprocess.run([sys.executable, "-I", str(ROOT / "tools" / "recount_minutes.py")], check=False)  # reading times as the reading bar counts them
    print("index rebuilt")
