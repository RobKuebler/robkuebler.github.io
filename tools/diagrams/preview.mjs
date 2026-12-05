// node tools/diagrams/preview.mjs <specs/batch.mjs> <out.png> [width=1600] [height=4000] [fromIndex=0]
// Renders that batch's specs next to the old images and screenshots it (needs the server on :8001 for assets).
import { writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { render } from '../lib/diagrams-render.mjs';
const [batch, out, width = '1600', height = '4000', from = '0'] = process.argv.slice(2);
const { specs } = await import(new URL(batch, 'file://' + process.cwd() + '/tools/diagrams/').href.replace('/tools/diagrams/tools/diagrams/', '/tools/diagrams/'));
const man = Object.fromEntries(JSON.parse(readFileSync('tools/diagrams/manifest.json', 'utf8')).map((m) => [m.id, m]));
const rows = specs.slice(Number(from)).map((s) => '<section style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:0 0 20px;background:#fff;padding:12px;border-radius:12px"><div style="background:var(--surface-sunken);padding:8px"><b>#' + s.old.join(' #') + '</b><br>' +
  s.old.map((id) => '<img style="max-width:' + (s.old.length > 1 ? '48%' : '100%') + '" src="/writing/' + man[id].article + '/' + man[id].src + '">').join('') + '</div><div style="background:var(--bg);padding:8px"><div class="prose"><figure class="diagram" style="margin:0">' + render(s.spec) + '</figure></div></div></section>').join('');
const f = 'tools/diagrams/_pv_' + process.pid + '.html';
writeFileSync(f, '<!doctype html><meta charset=utf-8><link rel=stylesheet href=/assets/fonts/fonts.css><link rel=stylesheet href=/shared.css><link rel=stylesheet href=/writing/writing.css><link rel=stylesheet href=/writing/diagrams.css><link rel=stylesheet href=/assets/vendor/katex-0.16.11/katex.min.css><body style="margin:0;padding:16px;background:#eee;font-family:Figtree,sans-serif">' + rows + '<script src=/writing/diagrams.js></script>');
try { execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--window-size=' + width + ',' + height, '--virtual-time-budget=1500', '--screenshot=' + out, 'http://localhost:8001/' + f]); } finally { rmSync(f); }
console.log('wrote ' + out + ' (' + specs.length + ' specs)');
