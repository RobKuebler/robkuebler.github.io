#!/usr/bin/env node
// Swap the LaTeX screenshots in writing/*/index.html for real KaTeX markup (pre-rendered, no JS on the page).
// Source of truth: tools/formulas.json  { "<slug>/img/<file>.webp": "<latex>" }
// Idempotent: replaces either the original <figure><img>…</figure> or an earlier <figure class="formula" data-src="…">.
// Run again after tools/medium_import.py (the importer calls it), or after editing formulas.json.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const katex = createRequire(import.meta.url)(join(ROOT, "assets/vendor/katex-0.19.1/katex.min.js"));
const formulas = JSON.parse(readFileSync(join(ROOT, "tools/formulas.json"), "utf8"));
// Formulas wider than the 672px column get shrunk (--fs = font-size factor) so they fit like the old images did; measured, see formula_sizes.json
const sizes = JSON.parse(readFileSync(join(ROOT, "tools/formula_sizes.json"), "utf8"));
const CSS = '  <link rel="stylesheet" href="/assets/vendor/katex-0.19.1/katex.min.css" />\n';
const GENERIC = /^(images? (by|created by) (me|the author|author)\.?)$/i;  // captions that only say "made by the author"
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const bySlug = {};
for (const [key, latex] of Object.entries(formulas)) {
  const i = key.indexOf("/");
  (bySlug[key.slice(0, i)] ??= []).push([key.slice(i + 1), latex]);
}

let total = 0, missing = 0;
for (const [slug, entries] of Object.entries(bySlug)) {
  const file = join(ROOT, "writing", slug, "index.html");
  let html = readFileSync(file, "utf8");
  for (const [src, latex] of entries) {
    const rendered = katex.renderToString(latex, { displayMode: true, throwOnError: true, strict: "ignore", trust: (c) => c.command === "\\htmlClass" });  // htmlClass: row highlights etc. (class styled in writing.css)
    // every copy of this image on the page: the original figure, or one we converted earlier
    const both = new RegExp('<figure><img src="' + esc(src) + '"[^>]*>(?:<figcaption>.*?</figcaption>)?</figure>|<figure class="formula" data-src="' + esc(src) + '"[^>]*>.*?</figure>', "gs");
    let n = 0;
    const swap = (m) => {
      n++;
      const c = m.match(/<figcaption>(.*?)<\/figcaption>/s);
      const text = c ? c[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";  // \s also covers the nbsp Medium puts in captions
      const cap = c && !GENERIC.test(text) ? "<figcaption>" + c[1] + "</figcaption>" : "";
      return '<figure class="formula" data-src="' + src + '"' + (sizes[slug + "/" + src] ? ' style="--fs:' + sizes[slug + "/" + src] + '"' : "") + ">" + rendered + cap + "</figure>";
    };
    html = html.replace(both, swap);
    if (!n) { console.log("  ! not found:", slug, src); missing++; continue; }
    total += n;
  }
  if (!html.includes("katex.min.css")) html = html.replace(/(  <link rel="stylesheet" href="\/writing\/writing\.css" \/>\n)/, "$1" + CSS);
  writeFileSync(file, html);
}

// Plain-text formulas ("Σ|Aᵢ| = n · (n − 1)! = n!") typed as text in blockquotes, paragraphs and list items -> KaTeX.
// tools/text_formulas.json: [{id, slug, text (the block's plain text), latex}]. Blocks that are only a formula become
// centred display math; list items get inline math. Idempotent via data-tf.
const norm = (s) => s.replace(/<[^>]+>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
let tfDone = 0;
const tfBySlug = {};
for (const t of JSON.parse(readFileSync(join(ROOT, "tools/text_formulas.json"), "utf8"))) (tfBySlug[t.slug] ??= []).push(t);
for (const [slug, list] of Object.entries(tfBySlug)) {
  const file = join(ROOT, "writing", slug, "index.html");
  let html = readFileSync(file, "utf8");
  for (const t of list) {
    const inline = (d) => katex.renderToString(t.latex, { displayMode: d, throwOnError: true, strict: "ignore", trust: false });
    const done = new RegExp('<figure class="formula" data-tf="' + t.id + '">.*?</figure>|<span class="tf" data-tf="' + t.id + '">.*?</span></li>', "s");
    let n = 0;
    const out = html.replace(done, (m) => { n++; return m.startsWith("<figure") ? '<figure class="formula" data-tf="' + t.id + '">' + inline(true) + "</figure>" : '<span class="tf" data-tf="' + t.id + '">' + inline(false) + "</span></li>"; })
      .replace(/<(blockquote|p|li)>(.*?)<\/\1>/gs, (m, tag, inner) => {
        if (n || norm(inner) !== t.text) return m;
        n++;
        return tag === "li" ? '<li><span class="tf" data-tf="' + t.id + '">' + inline(false) + "</span></li>" : '<figure class="formula" data-tf="' + t.id + '">' + inline(true) + "</figure>";
      });
    if (!n) console.log("  ! text formula not found:", t.id, slug);
    html = out; tfDone += n;
  }
  if (!html.includes("katex.min.css")) html = html.replace(/(  <link rel="stylesheet" href="\/writing\/writing\.css" \/>\n)/, "$1" + CSS);
  writeFileSync(file, html);
}
console.log("formulas applied:", total, "| not found:", missing, "| text formulas:", tfDone);

// Plain-text formulas inside prose ("Dₙ = n · Dₙ₋₁ + (−1)ⁿ", "O(n²)") -> inline KaTeX, like $...$ in LaTeX.
// tools/text_formulas2.json: [{slug, block (the block's plain text, tags -> §), spans:[{text, latex}]}], generated by a detector pass.
// Each converted span stays recoverable: <span class="tf" data-t="original html">KATEX</span>, so re-runs restore and redo it.
const SUBS = "ᵢⱼₖₙₘₐₑₒₓₚₛₜ₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎";
const plainView = (html) => {
  let plain = "", map = [], i = 0;
  while (i < html.length) {
    if (html[i] === "<") { const j = html.indexOf(">", i); const tag = html.slice(i, j + 1); i = j + 1; if (/^<\/?(em|i)>$/.test(tag)) continue; plain += "§"; map.push(i - tag.length); continue; }
    if (html[i] === "&") { const j = html.indexOf(";", i); const dec = { "&lt;": "<", "&gt;": ">", "&amp;": "&", "&nbsp;": " ", "&quot;": '"' }[html.slice(i, j + 1)]; if (dec !== undefined && j - i < 7) { plain += dec; map.push(i); i = j + 1; continue; } }
    plain += html[i]; map.push(i); i++;
  }
  return { plain, map };
};
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const unattr = (s) => s.replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const tf2BySlug = {};
for (const t of JSON.parse(readFileSync(join(ROOT, "tools/text_formulas2.json"), "utf8"))) (tf2BySlug[t.slug] ??= []).push(t);
let inlineDone = 0;
for (const [slug, list] of Object.entries(tf2BySlug)) {
  const file = join(ROOT, "writing", slug, "index.html");
  let html = readFileSync(file, "utf8");
  html = html.replace(/(?:<\/em><!--x-->)*<span class="tf" data-t="([^"]*)">.*?<\/span><!--\/tf-->(?:<em><!--x-->)*/gs, (m, o) => unattr(o));  // undo earlier runs
  const byBlock = new Map(list.map((t) => [t.block, t]));
  html = html.replace(/<(p|li|blockquote|figcaption|h2|h3|td)>(.*?)<\/\1>/gs, (m, tag, inner) => {
    if (inner.includes('class="katex')) return m;
    const { plain, map } = plainView(inner);
    const t = byBlock.get(plain);
    if (!t) return m;
    let cur = 0, pieces = [];
    for (const s of t.spans) {
      const a = s.at !== undefined && plain.startsWith(s.text, s.at) ? s.at : plain.indexOf(s.text, cur);  // `at`: exact offset (short texts like "x" occur earlier inside words)
      if (a < 0 || a < cur) continue;
      const b = a + s.text.length; cur = b;
      let hs = map[a], he = b < plain.length ? map[b] : inner.length;
      let raw = inner.slice(hs, he);
      for (;;) {  // keep <em> pairs balanced
        const op = (raw.match(/<(em|i)>/g) || []).length, cl = (raw.match(/<\/(em|i)>/g) || []).length;
        if (cl > op && /<(em|i)>(\s|&nbsp;)*$/.test(inner.slice(0, hs))) hs = inner.slice(0, hs).search(/<(em|i)>(\s|&nbsp;)*$/);
        else if (op > cl && /^(\s|&nbsp;)*<\/(em|i)>/.test(inner.slice(he))) he = inner.indexOf(">", he) + 1;
        else break;
        raw = inner.slice(hs, he);
      }
      pieces.push([hs, he, raw, s.latex]);
    }
    pieces.sort((x, y) => x[0] - y[0]);
    for (let q = 1; q < pieces.length; q++) if (pieces[q][0] < pieces[q - 1][1]) { pieces[q][0] = pieces[q - 1][1]; pieces[q][2] = inner.slice(pieces[q][0], pieces[q][1]); }  // adjacent spans must not overlap after the <em> widening above
    let res = inner;
    for (const [hs, he, raw, latex] of pieces.reverse()) {
      const k = katex.renderToString(latex, { displayMode: false, throwOnError: true, strict: "ignore", trust: false });
      const net = (raw.match(/<(em|i)>/g) || []).length - (raw.match(/<\/(em|i)>/g) || []).length;  // unmatched em tags in the span: keep the italics state outside it
      const pre = net < 0 ? "</em><!--x-->".repeat(-net) : "", post = net > 0 ? "<em><!--x-->".repeat(net) : "";
      res = res.slice(0, hs) + pre + '<span class="tf" data-t="' + attr(raw) + '">' + k + "</span><!--/tf-->" + post + res.slice(he);
      inlineDone++;
    }
    return "<" + tag + ">" + res + "</" + tag + ">";
  });
  if (!html.includes("katex.min.css")) html = html.replace(/(  <link rel="stylesheet" href="\/writing\/writing\.css" \/>\n)/, "$1" + CSS);
  writeFileSync(file, html);
}
console.log("inline text formulas:", inlineDone);
