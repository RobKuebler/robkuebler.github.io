#!/usr/bin/env node
// Builds writing/<slug>/index.html from source.md + cells.json (written by run_cells.py) and the figure SVGs that
// tools/plots/build.py renders into tools/plots/out/<slug>/. Run ./build.sh, not this file alone.
// Metadata (title, subtitle, date, canonical, tags) comes from writing/articles.json.
// PART=1..4 node build.mjs builds one of the four temporary part pages instead (parts/parts.json, parts/partN.md,
// parts/cells-partN.json on top of cells.json, see parts/README.md). They are not listed in articles.json.
//
// source.md: paragraphs, "## "/"### "/"#### " headings, "> " quote, "1. " lists, $inline$ and $$display$$ math (one line),
// **bold**, *italic*, `code`, [links](url), and one-line directives:
//   @code <cell>          the cell's code          @out <cell>    its printed output
//   @table <cell> | cap   its printed DataFrames as tables (other printed lines as output blocks)
//   @fig <name> | cap     a figure from tools/plots/figs/<slug>.py (registered there as "img/<name>.webp")
//   @fig <name> <ms> | cap   the same for a stepped figure, played at <ms> per step instead of the slide default
//   @dg <name> | cap      a diagram from figures.mjs (diagram kit, wide + phone version)
//   @img <file> WxH | cap a file from writing/<slug>/img/ (e.g. a GIF from a paper or blog post)
// A paragraph starting with **Note:** or **Important:** becomes a note callout.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderInner, figureClass } from "../../lib/tables-render.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const SLUG = "the-chronicles-of-chronos";
const katex = createRequire(import.meta.url)(join(ROOT, "assets/vendor/katex-0.19.1/katex.min.js"));
const PART = process.env.PART ? Number(process.env.PART) : 0;
const PARTS = JSON.parse(readFileSync(join(HERE, "parts", "parts.json"), "utf8"));
const part = PART ? PARTS[PART - 1] : null;
const meta = part || JSON.parse(readFileSync(join(ROOT, "writing/articles.json"), "utf8"))[SLUG];
const cells = JSON.parse(readFileSync(join(HERE, "cells.json"), "utf8"));
if (part) Object.assign(cells, JSON.parse(readFileSync(join(HERE, "parts", "cells-part" + PART + ".json"), "utf8")));
const src = readFileSync(part ? join(HERE, "parts", "part" + PART + ".md") : join(HERE, "source.md"), "utf8");
const PLOTS = join(ROOT, "tools/plots");
const dgs = JSON.parse(readFileSync(join(HERE, "figures.json"), "utf8"));
const figs = JSON.parse(readFileSync(join(PLOTS, "out", SLUG, "manifest.json"), "utf8"));
const svg = (name) => {
  const f = figs.find((m) => m.src === "img/" + name + ".webp");
  if (!f) throw new Error("no figure " + name);
  return readFileSync(join(ROOT, f.svg), "utf8");
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tex = (t, display = false) => katex.renderToString(t, { displayMode: display, throwOnError: true, strict: "ignore" });
const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const MARK = String.fromCharCode(0);

function inline(s) {
  const keep = [];
  const hold = (html) => MARK + (keep.push(html) - 1) + MARK;
  s = s.replace(/`([^`]+)`/g, (_, c) => hold("<code>" + esc(c) + "</code>"));
  s = s.replace(/\$([^$]+)\$/g, (_, t) => hold('<span class="tf nb" data-t="' + esc(t) + '">' + tex(t) + "</span><!--/tf-->"));
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => '<a href="' + u + '"' + (u.startsWith("http") ? ' rel="noopener"' : "") + ">" + t + "</a>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return s.split(MARK).map((part, i) => (i % 2 ? keep[+part] : part)).join("");
}

const codeBlock = (html, label) =>
  '<div class="code"><div class="code-bar"><span class="code-dots" aria-hidden="true"></span><span class="code-lang">' + label +
  '</span><button class="code-copy" type="button">Copy</button></div><pre><code>' + html + "</code></pre></div>";
const cell = (name) => { if (!cells[name]) throw new Error("no cell " + name); return cells[name]; };
const table = (spec, cap) => '<figure class="' + figureClass(spec) + '">' + renderInner(spec) + (cap ? "<figcaption>" + inline(cap) + "</figcaption>" : "") + "</figure>";

const out = [];
for (const block of src.split(/\n\s*\n/)) {
  const b = block.trim();
  if (!b) continue;
  const [head, ...rest] = b.split(" | ");
  const cap = rest.join(" | ");
  let m;
  if ((m = head.match(/^@code (\S+)$/))) out.push(codeBlock(cell(m[1]).html, "Python"));
  else if ((m = head.match(/^@out (\S+)$/))) out.push(codeBlock(esc(cell(m[1]).output), "Output"));
  else if ((m = head.match(/^@table (\S+)$/))) {
    for (const p of cell(m[1]).pieces) out.push(p.table ? table(p.table, cap) : codeBlock(esc(p.text), "Output"));
  } else if ((m = head.match(/^@dg (\S+)$/))) {
    if (!dgs[m[1]]) throw new Error("no diagram " + m[1]);
    out.push('<figure class="diagram">' + dgs[m[1]] + "<figcaption>" + inline(cap) + "</figcaption></figure>");
  } else if ((m = head.match(/^@img (\S+) (\d+)x(\d+)$/))) {
    const alt = cap.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`$]/g, "");
    out.push('<figure><img src="img/' + m[1] + '" alt="' + esc(alt) + '" width="' + m[2] + '" height="' + m[3] + '" loading="lazy"><figcaption>' + inline(cap) + "</figcaption></figure>");
  } else if ((m = head.match(/^@fig (\S+)(?: (\d+))?$/))) {
    const s = m[2] ? svg(m[1]).replace("<svg ", '<svg data-ms="' + m[2] + '" ') : svg(m[1]);
    out.push('<figure class="diagram" data-src="img/' + m[1] + '.webp">' + s + "<!--/dg--><figcaption>" + inline(cap) + "</figcaption></figure>");
  }
  else if ((m = b.match(/^\$\$(.+)\$\$$/s))) out.push('<figure class="formula">' + tex(m[1].trim(), true) + "</figure>");
  else if ((m = b.match(/^(#{2,4}) (.+)$/))) {
    const n = m[1].length, id = n < 4 ? ' id="' + slugify(m[2]) + '"' : "";
    out.push("<h" + n + id + ">" + inline(m[2]) + "</h" + n + ">");
  } else if (b.startsWith("> ")) out.push("<blockquote><p>" + inline(b.slice(2)) + "</p></blockquote>");
  else if (/^1\. /.test(b)) out.push("<ol>" + b.split(/\n(?=\d+\. )/).map((li) => "<li>" + inline(li.replace(/^\d+\. /, "")) + "</li>").join("") + "</ol>");
  else if (/^\*\*(Note|Important|Warning):\*\*/.test(b)) out.push('<blockquote class="note">' + inline(b) + "</blockquote>");
  else out.push("<p>" + inline(b.replace(/\n/g, " ")) + "</p>");
}

const fmtDate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const t = esc(meta.title), sub = esc(meta.subtitle), url = meta.canonical, desc = esc(meta.description);
const eyebrow = part
  ? '<p class="eyebrow origin">The Chronicles of Chronos · Part ' + PART + " of " + PARTS.length + "</p>"
  : '<p class="eyebrow origin">Originally published on <a href="' + url + '">Towards Data Science</a></p>';
const nb = (p, label) => '<a class="article-end-link" href="/writing/' + p.slug + '/"><span class="small subtle">' + label + '</span><span class="h3">' + esc(p.title) + "</span></a>";
const endPair = part
  ? '<div class="article-end-pair">' + (PART > 1 ? nb(PARTS[PART - 2], "Previous part") : "") + (PART < PARTS.length ? nb(PARTS[PART], "Next part") : "") + "</div>"
  : '<div class="article-end-pair"><a class="article-end-link" href="/writing/tserve/"><span class="small subtle">Older</span><span class="h3">TServe: self-host every forecasting model</span></a></div>';
const tags = meta.tags.map((g) => '<a class="tag tag--on-brand" href="/writing/?tag=' + encodeURIComponent(g) + '">' + esc(g) + "</a>").join("");
const page = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${t} – Robert Kübler</title>
  <meta name="description" content="${desc}" />${part ? '\n  <meta name="robots" content="noindex" />' : ""}
  <script src="/writing/copy.js" defer></script>
  <script src="/writing/diagrams.js" defer></script>
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${t}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="https://robert-kuebler.de/assets/images/avatar.jpg" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:image" content="https://robert-kuebler.de/assets/images/avatar.jpg" />
  <meta property="article:published_time" content="${meta.date}" />
  <link rel="preload" as="font" href="/assets/fonts/bricolage-grotesque-latin.woff2" type="font/woff2" crossorigin />
  <link rel="preload" as="font" href="/assets/fonts/figtree-latin.woff2" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/assets/fonts/fonts.css" />
  <link rel="stylesheet" href="/shared.css" />
  <link rel="stylesheet" href="/writing/writing.css" />
  <link rel="stylesheet" href="/writing/diagrams.css" />
  <link rel="stylesheet" href="/assets/vendor/katex-0.19.1/katex.min.css" />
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
    <a class="nav-crumb" href="/writing/"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"></path></svg>Writing</a>
  </div>
</header>
<main id="main">
  <section class="page-header" data-theme="dark">
    <div class="container">
      ${eyebrow}
      <h1 class="h1">${t}</h1>
      <p class="lead">${sub}</p>
      <p class="meta"><time datetime="${meta.date}">${fmtDate(meta.date)}</time> · ${meta.minutes} min read</p>
      <div class="tags">${tags}</div>
    </div>
  </section>
  <article class="section">
    <div class="container">
      <div class="prose">
${out.join("\n")}
      </div>
      <nav class="article-end" aria-label="More writing">
        <a class="btn btn--outline" href="/writing/">All writing</a>
        ${endPair}
      </nav>
    </div>
  </article>
</main>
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
`;
const OUT = part ? part.slug : SLUG;
mkdirSync(join(ROOT, "writing", OUT), { recursive: true });
writeFileSync(join(ROOT, "writing", OUT, "index.html"), page);
console.log("wrote writing/" + OUT + "/index.html");