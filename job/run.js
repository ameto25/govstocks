// GovStocks data job (Phase 1 of PLAN-LIVE.md).
// Downloads public filings and writes ready-to-use JSON files for the static site:
//   data/congress.json   House PTR trades + annual-report links
//   data/insiders.json   Form 4 movements (rolling 30 days)
//   data/investors.json  13F holdings of the funds in config.json
//   data/meta.json       when each source last updated and whether it worked
// If a source fails, its previous file is kept and meta.json says so, so the site never goes empty.
//
// Usage: node run.js [house] [insiders] [investors] [--force] [--out <dir>] [--cache <dir>]
//   With no source names, runs all that are due (13F at most once every 20 hours unless --force).
//   User-Agent for the SEC: env GOVSTOCKS_UA, else "userAgent" in config.local.json, else in config.json.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCache, createNet } from './lib/util.js';
import { suspiciousEmpty } from './lib/guards.js';
import { loadHouse } from './sources/house.js';
import { loadInsiders } from './sources/insiders.js';
import { loadInvestors } from './sources/investors.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const OUT = path.resolve(opt('--out') || path.join(ROOT, 'data'));
const CACHE = path.resolve(opt('--cache') || path.join(HERE, '.cache'));
const FORCE = args.includes('--force');
const ALL = ['house', 'insiders', 'investors'];
const picked = args.filter(a => !a.startsWith('--'));
for (const p of picked) if (!ALL.includes(p)) { console.error(`Unknown source "${p}". Use: ${ALL.join(', ')}`); process.exit(2); }

const log = s => console.log(`${new Date().toISOString().slice(11, 19)} ${s}`);
const readJSON = async f => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return null; } };
async function writeJSON(name, obj, pretty) {
  const f = path.join(OUT, name), tmp = f + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(obj, null, pretty ? 2 : 0));
  await fs.rename(tmp, f);   // atomic: readers never see a half-written file
}

const config = await readJSON(path.join(ROOT, 'config.json'));
if (!config) { console.error('config.json not found or invalid'); process.exit(2); }
// config.local.json (not in git) holds private settings such as the real contact email for the SEC
const local = (await readJSON(path.join(ROOT, 'config.local.json'))) || {};
const ua = process.env.GOVSTOCKS_UA || local.userAgent || config.userAgent;
if (!ua || /example\.com/i.test(ua)) log('WARNING: the SEC asks for a real contact email in the User-Agent. Set GOVSTOCKS_UA or "userAgent" in config.json.');

await fs.mkdir(OUT, { recursive: true });
const cache = createCache(CACHE);
const stats = { requests: 0, stale: [] };
const net = createNet({ ua, cache, stats });
const meta = (await readJSON(path.join(OUT, 'meta.json'))) || { sources: {} };
const year = new Date().getUTCFullYear();

const SOURCES = {
  house: {
    file: 'congress.json', every: 0,
    run: () => loadHouse({ net, cache, year, log }),
    count: d => d.trades.length,
    info: d => ({ filings: d.filings, paper: d.paper, failed: d.failed }),
  },
  insiders: {
    file: 'insiders.json', every: 0,
    run: async () => {
      const prev = await readJSON(path.join(OUT, 'insiders.json'));
      const r = await loadInsiders({ net, cache, previous: prev ? prev.insiders : [], log });
      return { insiders: r.insiders, _info: { added: r.added, failed: r.failed } };
    },
    count: d => d.insiders.length,
    info: d => d._info,
  },
  investors: {
    file: 'investors.json', every: 20 * 3600,
    run: async () => {
      const list = config.investors || [];
      const r = await loadInvestors({ net, list, log });
      // a fund that failed this time keeps its previous holdings (marked stale) instead of vanishing from the site
      const prev = r.failed ? ((await readJSON(path.join(OUT, 'investors.json'))) || {}).investors || [] : [];
      const got = new Map(r.investors.map(i => [String(i.cik), i]));
      const old = new Map(prev.map(i => [String(i.cik), i]));
      const investors = list.map(c => got.get(String(c.cik)) || (old.has(String(c.cik)) ? { ...old.get(String(c.cik)), stale: true } : null)).filter(Boolean);
      return { investors: r.investors.length ? investors : [], _info: { failed: r.failed, keptFromPreviousRun: investors.filter(i => i.stale).length } };
    },
    count: d => d.investors.length,
    info: d => d._info,
  },
};

const t0 = Date.now();
let errors = 0;
for (const name of picked.length ? picked : ALL) {
  const src = SOURCES[name], m = meta.sources[name] || {};
  const lastOk = m.lastOkAt ? Date.parse(m.lastOkAt) : 0;
  if (!FORCE && !picked.length && src.every && Date.now() - lastOk < src.every * 1000) { log(`${name}: skipped, updated ${Math.round((Date.now() - lastOk) / 60000)} min ago`); continue; }
  log(`${name}: updating…`);
  const started = Date.now();
  try {
    const data = await src.run();
    const n = src.count(data);
    // a source that suddenly returns nothing is more likely broken than empty: keep the old file (not on New Year)
    const prevYear = n === 0 ? ((await readJSON(path.join(OUT, src.file))) || {}).year : null;
    if (suspiciousEmpty({ count: n, prevCount: m.count || 0, prevYear, year })) throw new Error(`returned 0 records (previous run had ${m.count})`);
    const info = src.info(data);
    delete data._info;
    await writeJSON(src.file, { year, updatedAt: new Date().toISOString(), ...data });
    meta.sources[name] = { status: 'ok', file: src.file, count: n, ...info, lastOkAt: new Date().toISOString(), lastRunAt: new Date().toISOString(), seconds: Math.round((Date.now() - started) / 1000), error: null };
    log(`${name}: ok, ${n} records in ${meta.sources[name].seconds}s`);
  } catch (e) {
    errors++;
    meta.sources[name] = { ...m, status: 'error', file: src.file, lastRunAt: new Date().toISOString(), error: String(e.message || e).slice(0, 300) };
    log(`${name}: FAILED, keeping previous data: ${e.message}`);
  }
}
meta.generatedAt = new Date().toISOString();
meta.version = 1;
await writeJSON('meta.json', meta, true);
log(`done in ${Math.round((Date.now() - t0) / 1000)}s, ${stats.requests} requests${stats.stale.length ? `, ${stats.stale.length} served from an older cached copy` : ''}, output in ${OUT}`);
process.exitCode = errors ? 1 : 0;
