// node tools/apply_diagrams.mjs [--dry]
// Replaces the <img> figures named in tools/diagrams/specs/*.mjs with the inline SVG figures. Idempotent: figures already converted are skipped.
import { readFileSync, writeFileSync } from 'node:fs';
import { render, resetIds } from './lib/diagrams-render.mjs';
import { specs } from './diagrams/specs/index.mjs';

const dry = process.argv.includes('--dry');
const boost = new Set(JSON.parse(readFileSync(new URL('./diagrams/boost.json', import.meta.url), 'utf8')));
const man = Object.fromEntries(JSON.parse(readFileSync(new URL('./diagrams/manifest.json', import.meta.url), 'utf8')).map((m) => [m.id, m]));
const root = new URL('../writing/', import.meta.url);
const esc = (s) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');

const byArticle = {};
for (const s of specs) (byArticle[man[s.old[0]].article] ||= []).push(s);

let done = 0, missing = [];
for (const [article, list] of Object.entries(byArticle)) {
  const path = new URL(article + '/index.html', root);
  let html = readFileSync(path, 'utf8'), anim = false;
  resetIds();
  for (const s of list) {
    const figs = s.old.map((id) => {
      const f = esc(man[id].src.replace('img/', ''));
      const re = new RegExp('(?:<figure[^>]*>\\s*<img src="img/' + f + '"[^>]*>|<figure class="diagram" data-src="img/' + f + '">(?:<svg[\\s\\S]*?</svg>|<span class="dg-math"[\\s\\S]*?<!--/dg-->)(?:<!--/dg-->)?)(<figcaption>[\\s\\S]*?</figcaption>)?\\s*</figure>');
      return { id, re, m: html.match(re) };
    });
    if (!figs[0].m) { if (!html.includes('data-src="' + man[s.old[0]].src + '"')) missing.push(s.old.join(',') + ' in ' + article); continue; }
    const cap = figs[0].m[1] || '';
    const fig = '<figure class="diagram" data-src="' + man[s.old[0]].src + '">' + render(s.spec, { boost: boost.has(s.old.join(',')) }) + cap + '</figure>';
    html = html.replace(figs[0].re, () => fig);
    // the same image can appear again later in the article ("shortcut to the picture above"): convert those too, keeping their own captions
    const again = new RegExp('<figure[^>]*>\\s*<img src="img/' + esc(man[s.old[0]].src.replace('img/', '')) + '"[^>]*>(<figcaption>[\\s\\S]*?</figcaption>)?\\s*</figure>', 'g');
    html = html.replace(again, (_, c) => '<figure class="diagram" data-src="' + man[s.old[0]].src + '">' + render(s.spec, { boost: boost.has(s.old.join(',')) }) + (c || '') + '</figure>');
    for (const f of figs.slice(1)) html = html.replace(f.re, () => '');
    if (s.animated || fig.includes('dg-anim')) anim = true; // step-through figures need diagrams.js
    done++;
  }
  if (!html.includes('/writing/diagrams.css')) html = html.replace(/(<link rel="stylesheet" href="\/writing\/writing.css" \/>)/, '$1\n  <link rel="stylesheet" href="/writing/diagrams.css" />');
  if (html.includes('class="katex"') && !html.includes('katex.min.css')) html = html.replace(/(<link rel="stylesheet" href="\/writing\/diagrams.css" \/>)/, '$1\n  <link rel="stylesheet" href="/assets/vendor/katex-0.16.11/katex.min.css" />');
  if (anim && !html.includes('/writing/diagrams.js')) html = html.replace(/(<script src="\/writing\/copy.js" defer><\/script>)/, '$1\n  <script src="/writing/diagrams.js" defer></script>');
  if (!dry) writeFileSync(path, html);
}
console.log((dry ? 'would convert ' : 'converted ') + done + ' figures in ' + Object.keys(byArticle).length + ' articles' + (missing.length ? '\nnot found: ' + missing.join('; ') : ''));
