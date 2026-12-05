// Builds tools/diagrams/review.html: old image on the left, the shared-kit figure on the right, a "Fix this" button per row.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { render, esc } from '../lib/diagrams-render.mjs';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderInner, figureClass } from '../lib/tables-render.mjs';
const katex = createRequire(import.meta.url)('../../assets/vendor/katex-0.16.11/katex.min.js');
// default view: only the new batches (n*.mjs, new/*.json); "?all" shows the earlier approved figures too (server passes --all)
const ALL = process.argv.includes('--all');
const batchFiles = readdirSync(new URL('./specs/', import.meta.url)).filter((f) => (ALL ? /^(b\d|pilot|n\d)/ : /^n\d+\.mjs$/).test(f) && f.endsWith('.mjs')).sort();
const mods = await Promise.all(batchFiles.map((f) => import('./specs/' + f)));
const specs = mods.flatMap((m) => m.specs);
const skipped = mods.flatMap((m) => m.skipped || []);
const readJson = (f) => (existsSync(new URL('new/' + f, import.meta.url)) ? JSON.parse(readFileSync(new URL('new/' + f, import.meta.url), 'utf8')) : {});
const newFiles = existsSync(new URL('new/', import.meta.url)) ? readdirSync(new URL('new/', import.meta.url)) : [];
const tables = Object.assign({}, ...newFiles.filter((f) => f.startsWith('tables-')).sort().map(readJson));
const formulas = Object.assign({}, ...newFiles.filter((f) => f.startsWith('formulas-')).sort().map(readJson));

const dir = new URL('.', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
const boost = new Set(existsSync(new URL('boost.json', dir)) ? JSON.parse(readFileSync(new URL('boost.json', dir), 'utf8')) : []);
const byId = Object.fromEntries(manifest.map((m) => [m.id, m]));
const fbFile = new URL('feedback.jsonl', dir);
const feedback = existsSync(fbFile) ? readFileSync(fbFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

const notesFor = (key) => feedback.filter((f) => f.key === key).map((f) => '<li>' + esc(f.note) + '</li>').join('');
const APPROX = new Set([1441, 1444, 1344, 1345, 1346, 1347, 1348, 1334, 1435, 1290, 1425, 1299, 1300, 1302, 1305, 1308, 1310, 1085, 1143, 1436, 1445, 1379, 1381, 1386, 1385]); // redrawn from the picture or simulated, not the exact original data
const PAPER = /^(a-performant-recommender|building-a-simple-auto|find-hidden-laws|neural-networks-for-periodic|papers-simplified|memory-efficient|hands-on-deep-q|tarnet-and-dragonnet)/;
const chipOf = (t) => ' <span class="chip chip--warn">' + t + '</span>';
const row = ({ key, anchor, title, article, chip = '', left, right, cls = '' }) =>
  '<section class="row" id="' + anchor + '" data-key="' + esc(key) + '">' +
  '<header><h2>' + title + chip + '</h2><a href="/writing/' + article + '/">' + article + '</a><button type="button" class="btn btn--outline fix">Fix this</button></header>' +
  '<div class="cols"><div class="col old' + cls + '"><p class="lbl">Before</p>' + left + '</div>' +
  '<div class="col new"><p class="lbl">After</p><div class="prose">' + right + '</div></div></div>' +
  '<form class="fixform" hidden><textarea rows="3" placeholder="What is wrong? (colour, spacing, wording, missing detail…)"></textarea><button class="btn btn--primary" type="submit">Send</button></form>' +
  '<ul class="notes">' + notesFor(key) + '</ul></section>';
const imgOf = (article, src, alt) => '<img src="/writing/' + article + '/' + src + '" alt="' + alt + '" loading="lazy">';
import { existsSync as _ex } from 'node:fs';
const gone = (a, s) => !_ex(new URL('../../writing/' + a + '/' + s, import.meta.url));
const keyParts = (k) => [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)];
const specRows = specs.filter((s) => !s.old.some((id) => byId[id] && gone(byId[id].article, byId[id].src))).map((s) => {
  const key = s.old.join(','), olds = s.old.map((id) => byId[id]);
  return row({ key, anchor: 'f' + s.old[0], title: '#' + key.replace(/,/g, ' · #'), article: olds[0].article, chip: (s.animated ? ' <span class="chip">animated</span>' : '') + (s.old.some((i) => APPROX.has(i)) ? chipOf('approximated, not the exact data') : ''), cls: olds.length > 1 ? ' multi' : '',
    left: olds.map((m) => imgOf(m.article, m.src, 'Old image ' + m.id)).join(''), right: '<figure class="diagram">' + render(s.spec, { boost: boost.has(key) }) + '</figure>' });
});
const tableRows = Object.entries(tables).filter(([k, v]) => !v.skip && !gone(...keyParts(k))).map(([k, v], i) => { const [a, src] = keyParts(k); let r; try { r = '<figure class="' + figureClass(v) + '">' + renderInner(v) + '</figure>'; } catch (e) { r = '<p>render error: ' + esc(e.message) + '</p>'; }
  return row({ key: 'table:' + k, anchor: 't' + i, title: 'Table ' + (i + 1), chip: PAPER.test(a) ? chipOf('from a paper') : '', article: a, left: imgOf(a, src, 'Old table image'), right: r }); });
const formulaRows = Object.entries(formulas).filter(([k]) => !gone(...keyParts(k))).map(([k, v], i) => { const [a, src] = keyParts(k); let r; try { r = '<figure class="formula">' + katex.renderToString(v, { displayMode: true, throwOnError: true, strict: 'ignore', trust: false }) + '</figure>'; } catch (e) { r = '<p>render error: ' + esc(e.message) + '</p>'; }
  return row({ key: 'formula:' + k, anchor: 'm' + i, title: 'Formula ' + (i + 1), chip: PAPER.test(a) ? chipOf('from a paper') : '', article: a, left: imgOf(a, src, 'Old formula image'), right: r }); });
const skipRows = skipped.filter((s, i, a) => byId[s.id] && a.findIndex((t) => t.id === s.id) === i).map((s) => { const m = byId[s.id];
  return row({ key: 'skipped:' + s.id, anchor: 's' + s.id, title: 'Left as an image · #' + s.id, article: m.article, left: imgOf(m.article, m.src, 'Image ' + s.id), right: '<p class="why">' + esc(s.reason) + '</p><p class="why">Hit “Fix this” and tell me to convert it anyway if you disagree.</p>' }); });
const sect = (id, title, list) => list.length ? '<h2 class="sec" id="' + id + '">' + title + ' <span class="chip">' + list.length + '</span></h2>' + list.join('\n') : '';
const rows = sect('plots', 'Plots and diagrams', specRows) + sect('tables', 'Tables', tableRows) + sect('formulas', 'Formulas', formulaRows) + sect('skipped', 'Left as images, with the reason', skipRows);
const nav = '<nav class="bar"><a href="#plots">Plots and diagrams (' + specRows.length + ')</a><a href="#tables">Tables (' + tableRows.length + ')</a><a href="#formulas">Formulas (' + formulaRows.length + ')</a><a href="#skipped">Left as images (' + skipRows.length + ')</a></nav>';

const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Diagram review</title>' +
  '<link rel="stylesheet" href="/assets/fonts/fonts.css"><link rel="stylesheet" href="/shared.css"><link rel="stylesheet" href="/writing/writing.css"><link rel="stylesheet" href="/writing/diagrams.css"><link rel="stylesheet" href="/assets/vendor/katex-0.16.11/katex.min.css">' +
  '<style>' +
  'body{background:var(--bg);color:var(--text);font-family:var(--font-text);margin:0}' +
  '.wrap{max-width:1600px;margin:0 auto;padding:var(--space-8) var(--gutter)}' +
  'h1{font-family:var(--font-display);margin:0 0 var(--space-2)} .intro{color:var(--text-muted);margin:0 0 var(--space-6)}' +
  '.bar{display:flex;gap:var(--space-4);align-items:center;margin-bottom:var(--space-6);font-size:.9375rem}' +
  '.row{background:var(--surface);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);padding:var(--space-6);margin-bottom:var(--space-8)}' +
  '.row header{display:flex;gap:var(--space-4);align-items:center;flex-wrap:wrap;margin-bottom:var(--space-4)} .row h2{font-family:var(--font-display);font-size:1.25rem;margin:0}' +
  '.row header a{color:var(--link);font-size:.9375rem} .row header .fix{margin-left:auto}' +
  '.chip{font-size:.8125rem;background:var(--accent-soft);color:var(--accent-text);border-radius:var(--radius-pill);padding:2px 10px;margin-left:var(--space-2)}' +
  '.cols{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-6);align-items:start} .col{min-width:0;border-radius:var(--radius-md);padding:var(--space-4)}' +
  '.old{background:var(--surface-sunken)} .new{background:var(--bg)} .old img{display:block;max-width:100%;height:auto;margin:0 auto var(--space-3)}' +
  '.chip.chip--warn{background:var(--surface-sunken);color:var(--text);border:1px solid var(--border-strong)}' +
  'h2.sec{font-family:var(--font-display);font-size:1.75rem;margin:var(--space-10) 0 var(--space-5)} .why{color:var(--text-muted);margin:0 0 var(--space-3)} nav.bar a{color:var(--link);font-weight:600}' +
  '.lbl{font-size:.8125rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text-subtle);margin:0 0 var(--space-3)}' +
  '.prose figure{margin:0} .fixform[hidden]{display:none}.old.multi{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-3)}.old.multi .lbl{grid-column:1/-1}.old.multi img{margin:0}.fixform{margin-top:var(--space-4);display:flex;gap:var(--space-3);align-items:flex-start} .fixform textarea{flex:1;font:inherit;padding:var(--space-3);border:1.5px solid var(--border-strong);border-radius:var(--radius-md);background:var(--surface);color:var(--text)}' +
  '.notes{margin:var(--space-3) 0 0;padding-left:var(--space-5);color:var(--accent-text);font-size:.9375rem} .notes:empty{display:none}' +
  'body.narrow .cols{grid-template-columns:1fr} body.narrow .col.new{max-width:375px}' +
  '@media(max-width:900px){.cols{grid-template-columns:1fr}}' +
  '</style></head><body><div class="wrap"><h1>Diagram review</h1><p class="intro">Left: the old image from the article. Right: the HTML/SVG/KaTeX rewrite. Hit “Fix this” on anything that is off.</p>' +
  nav + '<div class="bar"><label><input type="checkbox" id="nar"> Preview the new figure at 375px</label><span id="saved"></span></div>' + rows + '</div>' +
  '<script>' +
  'document.getElementById("nar").onchange=e=>document.body.classList.toggle("narrow",e.target.checked);' +
  'document.querySelectorAll(".row").forEach(r=>{const form=r.querySelector(".fixform"),ta=form.querySelector("textarea");' +
  'r.querySelector(".fix").onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)ta.focus()};' +
  'form.onsubmit=async e=>{e.preventDefault();if(!ta.value.trim())return;const res=await fetch("/feedback",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({key:r.dataset.key,note:ta.value.trim()})});' +
  'if(res.ok){const li=document.createElement("li");li.textContent=ta.value.trim();r.querySelector(".notes").append(li);ta.value="";form.hidden=true;document.getElementById("saved").textContent="Saved. I will pick it up."}else alert("Could not save: "+res.status)}});' +
  '</script><script src="/writing/diagrams.js"></script></body></html>';
writeFileSync(new URL('review.html', dir), html);
console.log('review.html: ' + specRows.length + ' figures, ' + tableRows.length + ' tables, ' + formulaRows.length + ' formulas, ' + skipRows.length + ' skipped');
