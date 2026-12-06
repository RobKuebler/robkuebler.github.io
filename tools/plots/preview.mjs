// node tools/plots/preview.mjs <slug> <out.png>   : before | after for every figure of one article (needs: node tools/plots/server.mjs 8002 running)
import { readFileSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [slug, out, w = '1500'] = process.argv.slice(2);
const root = new URL('../../', import.meta.url);
const mf = new URL('out/' + slug + '/manifest.json', import.meta.url);
const items = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : [];
const rows = items.map((m) => '<section style="display:grid;grid-template-columns:1fr 1fr;gap:16px;background:#fff;margin:0 0 16px;padding:12px;border-radius:12px"><div style="background:#eeede7;padding:8px"><img style="max-width:100%" src="http://localhost:8002/writing/' + slug + '/' + m.src + '"></div><div class="prose" style="background:var(--bg);padding:8px"><figure class="diagram" style="margin:0">' + readFileSync(new URL(m.svg, root), 'utf8') + '</figure><p style="font-size:12px;margin:4px 0 0">' + m.src + ' (' + m.origin + ')</p></div></section>').join('');
const f = new URL('_pv_' + process.pid + '.html', import.meta.url);
writeFileSync(f, '<!doctype html><meta charset=utf-8><link rel=stylesheet href=http://localhost:8002/assets/fonts/fonts.css><link rel=stylesheet href=http://localhost:8002/shared.css><link rel=stylesheet href=http://localhost:8002/writing/writing.css><link rel=stylesheet href=http://localhost:8002/writing/diagrams.css><body style="background:var(--bg);margin:12px">' + rows);
const h = Math.min(16000, 60 + items.length * 620);
try { execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--window-size=' + w + ',' + h, '--virtual-time-budget=2000', '--screenshot=' + out, 'file://' + f.pathname], { stdio: 'ignore' }); } finally { unlinkSync(f); }
console.log('wrote ' + out + ' (' + items.length + ' figures; if tall, crop with ImageMagick: magick ' + out + ' -crop 1500x1300 +repage part_%d.png)');
