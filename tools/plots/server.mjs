// Static server for the repo plus POST /feedback. Run: node tools/plots/server.mjs [port]  ->  http://localhost:8002/review
import { createServer } from 'node:http';
import { readFile, appendFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), dir = fileURLToPath(new URL('.', import.meta.url)), port = Number(process.argv[2]) || 8002;
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST' && url.pathname === '/feedback') {
      let body = ''; for await (const c of req) body += c;
      const { key, note } = JSON.parse(body);
      await appendFile(join(dir, 'feedback.jsonl'), JSON.stringify({ key: String(key), note: String(note), at: new Date().toISOString() }) + '\n');
      res.writeHead(204).end(); return;
    }
    if (url.pathname === '/review') { execFileSync('node', [join(dir, 'review.mjs')], { cwd: root }); res.writeHead(302, { location: '/tools/plots/review.html' }).end(); return; }
    let p = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
    if ((await stat(p).catch(() => null))?.isDirectory()) p = join(p, 'index.html');
    res.writeHead(200, { 'content-type': mime[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(await readFile(p));
  } catch (e) { res.writeHead(e.code === 'ENOENT' ? 404 : 500).end(String(e.message)); }
}).listen(port, () => console.log('plot review on http://localhost:' + port + '/review'));
