#!/usr/bin/env node
// Swap the table screenshots in writing/*/index.html for real HTML tables (pandas dumps, paper tables, hand-made grids).
// Source of truth: tools/tables.json  { "<slug>/img/<file>.webp": <table spec> }, rendered by tools/lib/tables-render.mjs.
// Idempotent: replaces either the original <figure><img>…</figure> or an earlier <figure class="table" data-src="…">.
// A spec with {"skip": "reason"} keeps the image. Run again after tools/medium_import.py or after editing tables.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderInner, figureClass, inline } from "./lib/tables-render.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const tables = JSON.parse(readFileSync(join(ROOT, "tools/tables.json"), "utf8"));
const KATEX = '  <link rel="stylesheet" href="/assets/vendor/katex-0.16.11/katex.min.css" />\n';
const GENERIC = /^(images? (by|created by) (me|the author|author)\.?)$/i;  // captions that only say "made by the author"
const esc = (s) => s.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");

const bySlug = {};
for (const [key, spec] of Object.entries(tables)) {
  const i = key.indexOf("/");
  (bySlug[key.slice(0, i)] ??= []).push([key.slice(i + 1), spec]);
}

let total = 0, kept = 0, missing = 0;
for (const [slug, entries] of Object.entries(bySlug)) {
  const file = join(ROOT, "writing", slug, "index.html");
  let html = readFileSync(file, "utf8");
  for (const [src, spec] of entries) {
    if (spec.skip) { kept++; continue; }
    const inner = renderInner(spec);
    const both = new RegExp('<figure><img src="' + esc(src) + '"[^>]*>(?:<figcaption>.*?</figcaption>)?</figure>|<figure class="table[^"]*" data-src="' + esc(src) + '"[^>]*>.*?</figure>', "gs");
    let n = 0;
    html = html.replace(both, (m) => {
      n++;
      const c = m.match(/<figcaption>(.*?)<\/figcaption>/s);
      const text = c ? c[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";
      const cap = c && !GENERIC.test(text) ? "<figcaption>" + c[1] + "</figcaption>" : spec.caption ? "<figcaption>" + inline(spec.caption) + "</figcaption>" : "";
      return '<figure class="' + figureClass(spec) + '" data-src="' + src + '">' + inner + cap + "</figure>";
    });
    if (!n) { console.log("  ! not found:", slug, src); missing++; continue; }
    total += n;
  }
  if (html.includes("katex") && !html.includes("katex.min.css")) html = html.replace(/(  <link rel="stylesheet" href="\/writing\/writing\.css" \/>\n)/, "$1" + KATEX);
  writeFileSync(file, html);
}
console.log("tables: " + total + " swapped, " + kept + " kept as images, " + missing + " missing");
