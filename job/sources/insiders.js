// Company insiders: Form 4 filings from the SEC's "latest filings" feed.
// Port of form4Dirs / addForm4 from app/index.html. The feed only shows the last few hundred filings,
// so each run adds the new ones to what earlier runs saved and keeps a rolling window.
import { pool, titleCase, parseXml, byTag, v } from '../lib/util.js';

const PARSER_VERSION = 'v1';
const KEEP_DAYS = 30;

// every Form 4 transaction code, so the feed shows all movements, not only buys and sells
export const F4_CODES = { P: 'Buy', S: 'Sell', A: 'Award', M: 'Option exercise', X: 'Option exercise', C: 'Conversion', F: 'Tax withholding',
  G: 'Gift', D: 'Returned to company', J: 'Other', W: 'Inheritance', I: 'Discretionary', L: 'Small acquisition', K: 'Swap', E: 'Option expired', H: 'Option expired', O: 'Option exercise', U: 'Tender' };

const accOf = dir => (/\/(\d{18})\/?$/.exec(dir) || [, dir])[1];

async function form4Dirs(net, starts) {
  const dirs = new Map();
  for (const start of starts) {
    const x = parseXml(await net.getText(`https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=4&count=100&start=${start}&output=atom`, 0));
    for (const e of byTag(x, 'entry')) {
      const cat = byTag(e, 'category')[0];
      if (!cat || cat.getAttribute('term') !== '4') continue;
      const href = byTag(e, 'link')[0].getAttribute('href');
      const dir = href.slice(0, href.lastIndexOf('/') + 1);
      // the feed lists one filing once per person/company involved, each under its own folder: key by accession number
      const acc = accOf(dir);
      if (!dirs.has(acc)) dirs.set(acc, [dir, v(e, 'updated')]);
    }
  }
  return [...dirs.values()];
}

async function readForm4(net, dir, updated) {
  const idx = JSON.parse(await net.getText(dir + 'index.json', 0));
  const xmlName = idx.directory.item.map(i => i.name).find(n => /\.xml$/i.test(n));
  if (!xmlName) return [];
  const doc = parseXml(await net.getText(dir + xmlName, 0));
  const yes = s => s === '1' || s === 'true';
  const owner = v(doc, 'reportingOwner>rptOwnerName');
  const ownerCik = v(doc, 'reportingOwner>reportingOwnerId>rptOwnerCik').replace(/^0+/, '');
  const role = [v(doc, 'reportingOwnerRelationship>officerTitle'), yes(v(doc, 'isDirector')) ? 'Director' : '', yes(v(doc, 'isTenPercentOwner')) ? '10% owner' : ''].filter(Boolean).join(', ');
  const base = { issuer: v(doc, 'issuer>issuerName'), ticker: v(doc, 'issuer>issuerTradingSymbol').toUpperCase(), owner: titleCase(owner), ownerCik, role, filed: updated.slice(0, 10), ts: updated, url: dir };
  const agg = {};
  for (const t of byTag(doc, 'nonDerivativeTransaction')) {
    const code = v(t, 'transactionCoding>transactionCode') || '?';
    const sh = +v(t, 'transactionShares>value') || 0, px = +v(t, 'transactionPricePerShare>value') || 0;
    const a = agg[code] || (agg[code] = { shares: 0, value: 0, date: v(t, 'transactionDate>value'), dir: v(t, 'transactionAcquiredDisposedCode>value') });
    a.shares += sh; a.value += sh * px;
  }
  return Object.entries(agg).map(([code, a]) => ({ ...base, code, kind: F4_CODES[code] || `Code ${code}`, acquired: a.dir === 'A', shares: a.shares, value: a.value, price: a.shares && a.value ? a.value / a.shares : null, iso: a.date.slice(0, 10) }));
}

// previous: the insiders array from the last insiders.json (or []). Returns { insiders, added, failed }.
export async function loadInsiders({ net, cache, previous, log }) {
  const have = new Set(previous.map(i => accOf(i.url)));
  const list = await form4Dirs(net, [0, 100, 200]);
  const fresh = list.filter(([dir]) => !have.has(accOf(dir)));
  const rows = [];
  let failed = 0;
  await pool(fresh, 3, async ([dir, updated]) => {
    const key = `form4/${PARSER_VERSION}/${accOf(dir)}.json`;
    try {
      let r = await cache.getJSON(key);
      if (!r) { r = await readForm4(net, dir, updated); await cache.setJSON(key, r); }
      rows.push(...r);
    } catch (e) { failed++; log(`  ! Form 4 ${dir}: ${e.message}`); }
  });
  const cutoff = new Date(Date.now() - KEEP_DAYS * 86400e3).toISOString().slice(0, 10);
  const insiders = [...rows, ...previous].filter(i => i.filed >= cutoff)
    .sort((a, b) => b.ts.localeCompare(a.ts) || a.url.localeCompare(b.url) || a.code.localeCompare(b.code));
  // filings with only derivative (option) transactions add no rows, so they show up as "new" on every run; they come from the cache
  log(`  Insiders: ${list.length} filings in the feed, ${fresh.length} not yet in insiders.json, ${rows.length} movements added, ${insiders.length} kept (last ${KEEP_DAYS} days), ${failed} failed`);
  return { insiders, added: rows.length, failed };
}
