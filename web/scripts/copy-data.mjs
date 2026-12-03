// Copies the JSON files written by the data job (../data, or DATA_DIR) into public/data,
// so `next dev` serves them and `next build` puts them in out/data next to the pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.env.DATA_DIR || path.join(here, '..', '..', 'data'));
const dst = path.join(here, '..', 'public', 'data');
fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(dst, { recursive: true });
const files = fs.existsSync(src) ? fs.readdirSync(src).filter(f => f.endsWith('.json')) : [];
for (const f of files) fs.copyFileSync(path.join(src, f), path.join(dst, f));
if (!files.includes('meta.json')) console.warn(`copy-data: no meta.json in ${src}. Run "node job/run.js" first; the site will show its empty state.`);
else console.log(`copy-data: ${files.length} files from ${src}`);
