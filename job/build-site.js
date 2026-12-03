// Puts together the published site from the data files written by run.js.
// Usage: node build-site.js [--data <dir>] [--out <dir>] [--web <dir>] [--legacy] [--index]
//   default: the Next.js export in web/out (build it first: cd web && npm ci && npm run build) plus fresh data/*.json
//   --legacy: the old single-page app/index.html instead (to roll back without the new frontend)
//   --index:  legacy only; the new site takes SITE_INDEX=1 at `npm run build` time instead
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return path.resolve(i >= 0 ? args[i + 1] : d); };
const DATA = opt('--data', path.join(ROOT, 'data'));
const OUT = opt('--out', path.join(ROOT, 'site'));
const WEB = opt('--web', path.join(ROOT, 'web', 'out'));
const LEGACY = args.includes('--legacy');
const exists = p => fs.access(p).then(() => true, () => false);

const files = (await exists(DATA)) ? (await fs.readdir(DATA)).filter(f => f.endsWith('.json')) : [];
if (!files.includes('meta.json')) { console.error(`No meta.json in ${DATA}: run "node run.js" first.`); process.exit(2); }

await fs.rm(OUT, { recursive: true, force: true });
if (LEGACY) {
  await fs.mkdir(OUT, { recursive: true });
  // Beta: keep search engines out until launch. Pass --index when the site is ready to be found.
  let page = await fs.readFile(path.join(ROOT, 'app', 'index.html'), 'utf8');
  if (!args.includes('--index')) {
    const tag = '<meta name="viewport" content="width=device-width, initial-scale=1">';
    if (!page.includes(tag)) { console.error('build-site: viewport tag not found in app/index.html, cannot add noindex'); process.exit(2); }
    page = page.replace(tag, tag + '\n<meta name="robots" content="noindex, nofollow">');
  }
  await fs.writeFile(path.join(OUT, 'index.html'), page);
} else {
  if (!(await exists(path.join(WEB, 'index.html')))) { console.error(`No Next.js export in ${WEB}: run "npm ci && npm run build" in web/ first.`); process.exit(2); }
  await fs.cp(WEB, OUT, { recursive: true });
}
// the latest data, even if the pages were built a moment earlier
await fs.mkdir(path.join(OUT, 'data'), { recursive: true });
for (const f of files) await fs.copyFile(path.join(DATA, f), path.join(OUT, 'data', f));
await fs.writeFile(path.join(OUT, '.nojekyll'), '');   // GitHub Pages: serve _next/ as is
console.log(`Site ready in ${OUT}: ${LEGACY ? 'legacy app/index.html' : 'Next.js export'} + ${files.length} data files`);
