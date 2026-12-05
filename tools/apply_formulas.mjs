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
const katex = createRequire(import.meta.url)(join(ROOT, "assets/vendor/katex-0.16.11/katex.min.js"));
const formulas = JSON.parse(readFileSync(join(ROOT, "tools/formulas.json"), "utf8"));
// Formulas wider than the 672px column get shrunk (--fs = font-size factor) so they fit like the old images did; measured, see formula_sizes.json
const sizes = JSON.parse(readFileSync(join(ROOT, "tools/formula_sizes.json"), "utf8"));
const CSS = '  <link rel="stylesheet" href="/assets/vendor/katex-0.16.11/katex.min.css" />\n';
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
    const rendered = katex.renderToString(latex, { displayMode: true, throwOnError: true, strict: "ignore", trust: false });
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
console.log("formulas applied:", total, "| not found:", missing);
