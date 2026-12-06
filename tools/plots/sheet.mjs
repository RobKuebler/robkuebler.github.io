// node tools/plots/sheet.mjs <out.png> <slug>... [--cols=2] [--h=2400] : all rendered figures of the given articles on one styled page, as PNG (headless chrome)
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [out, ...slugs] = args.filter((a) => !a.startsWith('--'));
const root = new URL('../../', import.meta.url).pathname;
let html = '<!doctype html><meta charset=utf-8>' + ['assets/fonts/fonts.css', 'shared.css', 'writing/writing.css', 'writing/diagrams.css'].map((f) => '<link rel=stylesheet href=file://' + root + f + '>').join('') + '<body style="background:var(--bg);margin:8px;display:grid;grid-template-columns:repeat(' + (opt.cols || 2) + ',1fr);gap:8px">';
for (const s of slugs) for (const it of JSON.parse(readFileSync(root + 'tools/plots/out/' + s + '/manifest.json', 'utf8'))) html += '<figure class=diagram style="margin:0">' + readFileSync(root + it.svg, 'utf8') + '</figure>';
const f = root + 'tools/plots/_sheet_' + process.pid + '.html';
writeFileSync(f, html);
try { execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--window-size=1500,' + (opt.h || 2400), '--virtual-time-budget=3000', '--screenshot=' + out, 'file://' + f], { stdio: 'ignore' }); } finally { unlinkSync(f); }
console.log('wrote ' + out);
