// node tools/plots/compare.mjs <before-out-dir> <out.html> : before | after for every figure (after = tools/plots/out now); unchanged figures are collapsed at the end.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
const [beforeDir, outFile] = process.argv.slice(2);
const root = new URL('../../', import.meta.url).pathname;
const slugs = readdirSync(root + 'tools/plots/out').filter((s) => existsSync(root + 'tools/plots/out/' + s + '/manifest.json'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let changed = '', same = [], n = 0, nc = 0;
for (const s of slugs) {
  let sec = '';
  for (const it of JSON.parse(readFileSync(root + 'tools/plots/out/' + s + '/manifest.json', 'utf8'))) {
    n++;
    const after = readFileSync(root + it.svg, 'utf8'), bp = beforeDir + '/' + it.svg;
    const before = existsSync(bp) ? readFileSync(bp, 'utf8') : '';
    if (before === after) { same.push(s + '/' + it.svg.split('/').pop()); continue; }
    nc++;
    sec += '<div class=row><figure class=diagram>' + before + '</figure><figure class=diagram>' + after + '</figure></div>';
  }
  if (sec) changed += '<h2 id="' + s + '"><a href="#' + s + '">' + s + '</a></h2><div class=cols><b>before</b><b>after</b></div>' + sec;
}
const toc = slugs.filter((s) => changed.includes('id="' + s + '"')).map((s) => '<a href="#' + s + '">' + s + '</a>').join(' · ');
writeFileSync(outFile, '<!doctype html><meta charset=utf-8><title>charts before/after</title>' + ['assets/fonts/fonts.css', 'shared.css', 'writing/writing.css', 'writing/diagrams.css'].map((f) => '<link rel=stylesheet href=file://' + root + f + '>').join('') +
  '<style>body{background:var(--bg);margin:16px auto;max-width:1400px;font-family:Figtree,sans-serif;color:var(--text)}.row,.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:0 0 16px}.row figure{margin:0;padding:8px;border:1px solid var(--border);border-radius:10px}h2{margin:40px 0 8px}.toc{font-size:13px;line-height:1.9}</style>' +
  '<h1>' + nc + ' of ' + n + ' figures changed</h1><p class=toc>' + toc + '</p>' + changed + '<h2>unchanged (' + same.length + ')</h2><p class=toc>' + esc(same.join(', ')) + '</p>');
console.log('wrote ' + outFile + ': ' + nc + ' changed / ' + n);
