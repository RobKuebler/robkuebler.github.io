// node tools/diagrams/preview-other.mjs <tables|formulas> <file.json> <out.png> [width=1400] [height=3000]
// Renders the new table / formula entries (same JSON shape as tools/tables.json / tools/formulas.json) next to the old image and screenshots it.
// Needs the review server on :8001 for assets. Exits non-zero (and prints the entry) when a table or LaTeX string does not render.
import { writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { renderInner, figureClass } from '../lib/tables-render.mjs';
const katex = createRequire(import.meta.url)('../../assets/vendor/katex-0.16.11/katex.min.js');
const [kind, file, out, width = '1400', height = '3000'] = process.argv.slice(2);
const data = JSON.parse(readFileSync(file, 'utf8'));
let bad = 0;
const rows = Object.entries(data).map(([key, v]) => {
  const slug = key.slice(0, key.indexOf('/')), src = key.slice(key.indexOf('/') + 1);
  let right = '';
  try {
    if (kind === 'formulas') right = '<figure class="formula">' + katex.renderToString(v, { displayMode: true, throwOnError: true, strict: 'ignore', trust: false }) + '</figure>';
    else right = v.skip ? '<i>skip: ' + v.skip + '</i>' : '<figure class="' + figureClass(v) + '">' + renderInner(v) + '</figure>';
  } catch (e) { bad++; console.error('FAILED ' + key + ': ' + e.message); right = '<b style="color:red">render error</b>'; }
  return '<section style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:0 0 20px;background:#fff;padding:12px;border-radius:12px"><div style="background:var(--surface-sunken);padding:8px"><b>' + key + '</b><br><img style="max-width:100%" src="/writing/' + slug + '/' + src + '"></div><div style="background:var(--bg);padding:8px"><div class="prose">' + right + '</div></div></section>';
}).join('');
const f = 'tools/diagrams/_pv_' + process.pid + '.html';
writeFileSync(f, '<!doctype html><meta charset=utf-8><link rel=stylesheet href=/assets/fonts/fonts.css><link rel=stylesheet href=/shared.css><link rel=stylesheet href=/writing/writing.css><link rel=stylesheet href=/assets/vendor/katex-0.16.11/katex.min.css><body style="margin:0;padding:16px;background:#eee;font-family:Figtree,sans-serif">' + rows);
try { execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--window-size=' + width + ',' + height, '--virtual-time-budget=1500', '--screenshot=' + out, 'http://localhost:8001/' + f], { stdio: 'ignore' }); } finally { rmSync(f); }
console.log('wrote ' + out + ' (' + Object.keys(data).length + ' entries' + (bad ? ', ' + bad + ' FAILED' : '') + ')');
process.exit(bad ? 1 : 0);
