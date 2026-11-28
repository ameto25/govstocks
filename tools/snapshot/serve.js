// Tiny static server to preview the snapshot locally (wraps the page like the artifact host does).
const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2];
http.createServer((req, res) => {
  const p = req.url === '/' ? 'index.html' : req.url.slice(1).split('?')[0];
  const f = path.join(dir, path.basename(p));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (p === 'index.html') body = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + body + '</body></html>';
  res.writeHead(200, { 'Content-Type': p.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' });
  res.end(body);
}).listen(8791, () => console.log('ready 8791'));
