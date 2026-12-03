// Minimal static server to preview the built site locally: node serve-site.js [dir] [port]
// Only listens on this computer (127.0.0.1). Serves folder/index.html for "/folder/" URLs (Next.js trailingSlash export).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site'));
const port = +process.argv[3] || 8792;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
  '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
};

function resolve(url) {
  let rel;
  try { rel = decodeURIComponent(url.split('?')[0]); } catch { return null; }   // malformed %-escapes
  let f = path.resolve(dir, '.' + path.posix.normalize('/' + rel));
  if (f !== dir && !f.startsWith(dir + path.sep)) return null;
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
}

http.createServer((req, res) => {
  const f = resolve(req.url || '/');
  if (!f) {
    const notFound = path.join(dir, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.existsSync(notFound) ? fs.createReadStream(notFound).on('error', () => res.destroy()).pipe(res) : res.end('not found');
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);   // e.g. a file without read permission
}).listen(port, '127.0.0.1', () => console.log(`Serving ${dir} on http://localhost:${port}`));
