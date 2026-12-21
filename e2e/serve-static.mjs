// Serveur statique reproduisant Cloudflare Pages pour les tests e2e :
//  - /dossier → /dossier/index.html ; fichier absent → 404.html (statut 404), ou index.html avec --spa
//  - /api/* relayé vers le Worker local (même origine, comme en production).
import { createServer, request as httpRequest } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const [dirArg, portArg, ...flags] = process.argv.slice(2);
const root = resolve(dirArg);
const port = Number(portArg);
const spa = flags.includes('--spa');
const API = { host: 'localhost', port: 8787 };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };

const fileFor = (urlPath) => {
  const p = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  let f = join(root, p);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  return f.startsWith(root) && existsSync(f) && statSync(f).isFile() ? f : null;
};

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const up = httpRequest({ ...API, path: req.url, method: req.method, headers: req.headers }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    up.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(up);
    return;
  }
  let file = fileFor(url.pathname);
  let status = 200;
  if (!file) {
    if (spa) file = join(root, 'index.html');
    else { file = join(root, '404.html'); status = 404; }
  }
  if (!existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(status, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`static ${dirArg} on ${port}${spa ? ' (spa)' : ''}`));
