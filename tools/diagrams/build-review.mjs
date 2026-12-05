// Builds tools/diagrams/review.html: old image on the left, the shared-kit figure on the right, a "Fix this" button per row.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { render, esc } from '../lib/diagrams-render.mjs';
import { specs } from './specs/index.mjs';

const dir = new URL('.', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
const boost = new Set(existsSync(new URL('boost.json', dir)) ? JSON.parse(readFileSync(new URL('boost.json', dir), 'utf8')) : []);
const byId = Object.fromEntries(manifest.map((m) => [m.id, m]));
const fbFile = new URL('feedback.jsonl', dir);
const feedback = existsSync(fbFile) ? readFileSync(fbFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

const rows = specs.map((s) => {
  const key = s.old.join(',');
  const olds = s.old.map((id) => byId[id]);
  const left = olds.map((m) => '<img src="/writing/' + m.article + '/' + m.src + '" alt="Old image ' + m.id + '" loading="lazy">').join('');
  const notes = feedback.filter((f) => f.key === key).map((f) => '<li>' + esc(f.note) + '</li>').join('');
  return '<section class="row" id="f' + s.old[0] + '" data-key="' + key + '">' +
    '<header><h2>#' + key.replace(/,/g, ' · #') + (s.animated ? ' <span class="chip">animated</span>' : '') + '</h2><a href="/writing/' + olds[0].article + '/">' + olds[0].article + '</a>' +
    '<button type="button" class="btn btn--outline fix">Fix this</button></header>' +
    '<div class="cols"><div class="col old' + (olds.length > 1 ? ' multi' : '') + '"><p class="lbl">Before</p>' + left + '</div>' +
    '<div class="col new"><p class="lbl">After</p><div class="prose"><figure class="diagram">' + render(s.spec, { boost: boost.has(key) }) + '</figure></div></div></div>' +
    '<form class="fixform" hidden><textarea rows="3" placeholder="What is wrong? (colour, spacing, wording, missing detail…)"></textarea><button class="btn btn--primary" type="submit">Send</button></form>' +
    '<ul class="notes">' + notes + '</ul></section>';
}).join('\n');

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
  '.lbl{font-size:.8125rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text-subtle);margin:0 0 var(--space-3)}' +
  '.prose figure{margin:0} .fixform[hidden]{display:none}.old.multi{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-3)}.old.multi .lbl{grid-column:1/-1}.old.multi img{margin:0}.fixform{margin-top:var(--space-4);display:flex;gap:var(--space-3);align-items:flex-start} .fixform textarea{flex:1;font:inherit;padding:var(--space-3);border:1.5px solid var(--border-strong);border-radius:var(--radius-md);background:var(--surface);color:var(--text)}' +
  '.notes{margin:var(--space-3) 0 0;padding-left:var(--space-5);color:var(--accent-text);font-size:.9375rem} .notes:empty{display:none}' +
  'body.narrow .cols{grid-template-columns:1fr} body.narrow .col.new{max-width:375px}' +
  '@media(max-width:900px){.cols{grid-template-columns:1fr}}' +
  '</style></head><body><div class="wrap"><h1>Diagram review</h1><p class="intro">Left: the old image from the article. Right: what the shared kit renders now. Hit “Fix this” on anything that is off.</p>' +
  '<div class="bar"><label><input type="checkbox" id="nar"> Preview the new figure at 375px</label><span id="saved"></span></div>' + rows + '</div>' +
  '<script>' +
  'document.getElementById("nar").onchange=e=>document.body.classList.toggle("narrow",e.target.checked);' +
  'document.querySelectorAll(".row").forEach(r=>{const form=r.querySelector(".fixform"),ta=form.querySelector("textarea");' +
  'r.querySelector(".fix").onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)ta.focus()};' +
  'form.onsubmit=async e=>{e.preventDefault();if(!ta.value.trim())return;const res=await fetch("/feedback",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({key:r.dataset.key,note:ta.value.trim()})});' +
  'if(res.ok){const li=document.createElement("li");li.textContent=ta.value.trim();r.querySelector(".notes").append(li);ta.value="";form.hidden=true;document.getElementById("saved").textContent="Saved. I will pick it up."}else alert("Could not save: "+res.status)}});' +
  '</script><script src="/writing/diagrams.js"></script></body></html>';
writeFileSync(new URL('review.html', dir), html);
console.log('review.html: ' + specs.length + ' figures');
