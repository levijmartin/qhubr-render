import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/css/style.css', ['css/style.css', 'text/css; charset=utf-8']],
  ['/js/engine.js', ['js/engine.js', 'text/javascript; charset=utf-8']],
  ['/js/app.js', ['js/app.js', 'text/javascript; charset=utf-8']],
]);
for (const file of ["lab.html","lab.js","lab-core.js","style.css","lab.css","chip-background.svg","holo.css","holo.js"]) {const ext=file.split('.').pop();files.set('/h200/'+file,['h200/'+file,({html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'})[ext]+'; charset=utf-8']);}
export function createServer() {
  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return;
    }
    const path = (req.url || '/').split('?')[0];
    const entry = files.get(path);
    if (!entry) {
      try {
        const data = await readFile(new URL('../dist/404.html', import.meta.url));
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': data.length });
        res.end(req.method === 'HEAD' ? undefined : data);
      } catch {
        res.writeHead(404); res.end('Not found');
      }
      return;
    }
    try {
      const data = await readFile(new URL('../dist/' + entry[0], import.meta.url));
      res.writeHead(200, { 'Content-Type': entry[1], 'Content-Length': data.length });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch { res.writeHead(500); res.end('Build unavailable'); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build();
  const port = Number(process.env.PORT || 3000), host = process.env.HOST || '127.0.0.1';
  createServer().listen(port, host, () => console.log('QHUB:R listening on http://' + host + ':' + port));
}
