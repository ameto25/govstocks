// Puts together the published site: app/index.html plus the data files written by run.js.
// Usage: node build-site.js [--data <dir>] [--out <dir>]   (defaults: ../data and ../site)
// The page notices data/meta.json next to it and switches to published mode (see bootStatic in app/index.html).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return path.resolve(i >= 0 ? args[i + 1] : d); };
const DATA = opt('--data', path.join(ROOT, 'data'));
const OUT = opt('--out', path.join(ROOT, 'site'));

const files = (await fs.readdir(DATA)).filter(f => f.endsWith('.json'));
if (!files.includes('meta.json')) { console.error(`No meta.json in ${DATA}: run "node run.js" first.`); process.exit(2); }

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(path.join(OUT, 'data'), { recursive: true });
// Beta: keep search engines out until launch. Pass --index (also in the workflow) when the site is ready to be found.
const INDEX = args.includes('--index');
let page = await fs.readFile(path.join(ROOT, 'app', 'index.html'), 'utf8');
if (!INDEX) {
  const tag = '<meta name="viewport" content="width=device-width, initial-scale=1">';
  if (!page.includes(tag)) { console.error('build-site: viewport tag not found in app/index.html, cannot add noindex'); process.exit(2); }
  page = page.replace(tag, tag + '\n<meta name="robots" content="noindex, nofollow">');
}
await fs.writeFile(path.join(OUT, 'index.html'), page);
for (const f of files) await fs.copyFile(path.join(DATA, f), path.join(OUT, 'data', f));
// static hosts: don't run Jekyll on GitHub Pages, and never cache the data files for long
await fs.writeFile(path.join(OUT, '.nojekyll'), '');
await fs.writeFile(path.join(OUT, '_headers'), '/data/*\n  Cache-Control: no-cache\n');
console.log(`Site ready in ${OUT}: index.html + ${files.length} data files`);
