// Static server for the repo plus POST /feedback for the review page. Run: node tools/diagrams/server.mjs [port]
import { createServer } from 'node:http';
import { readFile, appendFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[2]) || 8001;
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST' && url.pathname === '/feedback') {
      let body = ''; for await (const c of req) body += c;
      const { key, note } = JSON.parse(body);
      await appendFile(join(dir, 'feedback.jsonl'), JSON.stringify({ key: String(key), note: String(note), at: new Date().toISOString() }) + '\n');
      res.writeHead(204).end(); return;
    }
    if (url.pathname === '/' || url.pathname === '/review') { execFileSync('node', [join(dir, 'build-review.mjs'), ...(url.searchParams.has('all') ? ['--all'] : [])], { cwd: root }); res.writeHead(302, { location: '/tools/diagrams/review.html' }).end(); return; }
    if (url.pathname === '/tools/diagrams/review.html') execFileSync('node', [join(dir, 'build-review.mjs')], { cwd: root });
    let p = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
    if ((await stat(p).catch(() => null))?.isDirectory()) p = join(p, 'index.html');
    const data = await readFile(p);
    res.writeHead(200, { 'content-type': mime[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(data);
  } catch (e) { res.writeHead(e.code === 'ENOENT' ? 404 : 500).end(String(e.message)); }
}).listen(port, () => console.log('diagram review on http://localhost:' + port + '/review'));
