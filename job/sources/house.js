// House of Representatives: Periodic Transaction Reports (PDF) listed in the Clerk's yearly index ZIP.
// Port of loadHouse / parsePTR / loadHouseAnnual from app/index.html.
import JSZip from 'jszip';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { pool, toIso, parseXml, byTag, v } from '../lib/util.js';

const BASE = 'https://disclosures-clerk.house.gov/public_disc';
const PARSER_VERSION = 'v1';   // bump when parsePTR changes, so cached results are re-read

const HEAD_WORDS = new Set(['ID', 'Owner', 'Asset', 'Transaction', 'Type', 'Date', 'Notification', 'Amount', 'Cap.', 'Gains >', '$200?']);
const SUBLABEL = /^([A-Z] ){0,3}[A-Z]:/;   // "F S: New", "S O: ...", "D: ..." (small-caps labels lose their lowercase letters)

export async function parsePTR(buf) {
  const doc = await getDocument({ data: new Uint8Array(buf), isEvalSupported: false, verbosity: 0 }).promise;
  const clean = s => s.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim();
  let cols = null, textCount = 0;
  const rows = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const items = (await page.getTextContent()).items
      .map(i => ({ s: clean(i.str || ''), x: i.transform[4], y: i.transform[5] })).filter(i => i.s);
    textCount += items.length;
    const hdr = items.find(i => i.s === 'Asset');
    if (hdr) {
      const H = items.filter(i => Math.abs(i.y - hdr.y) < 1.5);
      const fx = t => { const h = H.find(i => i.s.startsWith(t)); return h ? h.x : null; };
      const c = { owner: fx('Owner'), asset: fx('Asset'), type: fx('Transaction'), date: fx('Date'), notif: fx('Notification'), amount: fx('Amount'), cap: fx('Cap') };
      if (c.asset != null && c.date != null && c.amount != null) cols = c;
    }
    if (!cols) continue;
    const order = Object.entries(cols).filter(([, x]) => x != null).sort((a, b) => a[1] - b[1]);
    const colOf = x => { let k = null; for (const [n, cx] of order) if (x + 4 >= cx) k = n; return k; };
    const foot = items.find(i => /^\* ?For the complete list/i.test(i.s));
    const bottom = foot ? foot.y : -Infinity;
    const body = items.filter(i => i.y > bottom + 0.5 && !(hdr && i.y > hdr.y - 30 && HEAD_WORDS.has(i.s)) && !(hdr && i.y > hdr.y + 1));
    const starts = body.filter(i => colOf(i.x) === 'date' && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(i.s)).sort((a, b) => b.y - a.y);
    starts.forEach((st, k) => {
      const yTop = st.y + 3, yBot = k + 1 < starts.length ? starts[k + 1].y + 3 : bottom;
      const cell = {};
      body.filter(i => i.y <= yTop && i.y > yBot).sort((a, b) => b.y - a.y || a.x - b.x).forEach(i => {
        const c = colOf(i.x); if (c) (cell[c] = cell[c] || []).push(i.s);
      });
      const assetLines = [];
      for (const l of cell.asset || []) { if (SUBLABEL.test(l)) break; assetLines.push(l); }
      const asset = assetLines.join(' ').replace(/\s+/g, ' ').trim();
      const typeRaw = (cell.type || []).join(' ');
      const amountText = (cell.amount || []).join(' ').replace(/\s+/g, ' ').trim();
      const nums = [...amountText.matchAll(/\$([\d,]+)/g)].map(m => +m[1].replace(/,/g, ''));
      const tick = [...asset.matchAll(/\(([A-Z][A-Z0-9.\-]{0,7})\)/g)].pop();
      const at = /\[([A-Z]{2})\]/.exec(asset);
      rows.push({
        owner: (cell.owner || []).join(' '), asset, ticker: tick ? tick[1] : '', assetType: at ? at[1] : '',
        kind: /^P/.test(typeRaw) ? 'Buy' : /^S/.test(typeRaw) ? 'Sell' : /^E/.test(typeRaw) ? 'Exchange' : typeRaw || '?',
        partial: /partial/i.test(typeRaw), date: st.s, amountText, low: nums[0] || 0, high: /over/i.test(amountText) ? null : (nums[1] || nums[0] || 0),
      });
    });
  }
  await doc.destroy();
  return { paper: textCount < 8, rows };
}

const houseName = f => `${f.first.replace(/^Hon\.?\s*/i, '')} ${f.last}${f.suffix ? ' ' + f.suffix : ''}`.trim();

async function houseIndex(net, year, ttl) {
  const zip = await JSZip.loadAsync(await net.getBuf(`${BASE}/financial-pdfs/${year}FD.zip`, ttl));
  const xf = Object.values(zip.files).find(f => /\.xml$/i.test(f.name));
  const xml = parseXml(await xf.async('string'));
  return byTag(xml, 'Member').map(m => {
    const g = t => v(m, t);
    return { first: g('First'), last: g('Last'), suffix: g('Suffix'), type: g('FilingType'), state: g('StateDst'), year: g('Year') || String(year), filed: toIso(g('FilingDate')), docId: g('DocID') };
  });
}

// Returns { trades, filings, paper, failed, houseAnnual }.
export async function loadHouse({ net, cache, year, log }) {
  const all = await houseIndex(net, year, 600);
  const filings = all.filter(f => f.type === 'P' && f.docId).sort((a, b) => b.filed.localeCompare(a.filed));

  // Annual reports (type O) list everything a member owns. Reports covering last year are in last year's index.
  const houseAnnual = {};
  for (const y of [year - 2, year - 1, year]) {
    const idx = y === year ? all : await houseIndex(net, y, 86400).catch(() => []);
    for (const f of idx) if (f.type === 'O' && f.docId) houseAnnual[houseName(f)] = { url: `${BASE}/financial-pdfs/${f.year}/${f.docId}.pdf`, filed: f.filed, year: f.year };
  }

  const trades = [];
  let paper = 0, failed = 0, fresh = 0, done = 0;
  await pool(filings, 4, async f => {
    const url = `${BASE}/ptr-pdfs/${f.year}/${f.docId}.pdf`;
    try {
      const key = `house/${PARSER_VERSION}/${f.docId}.json`;
      let res = await cache.getJSON(key);
      if (!res) { res = await parsePTR(await net.getBuf(url, 0)); await cache.setJSON(key, res); fresh++; }
      if (res.paper) paper++;
      const member = houseName(f);
      for (const r of res.rows) trades.push({ ...r, iso: toIso(r.date), member, chamber: 'House', state: f.state, filed: f.filed, docId: f.docId, url });
    } catch (e) { failed++; log(`  ! House ${f.docId}: ${e.message}`); }
    if (++done % 100 === 0) log(`  House: ${done} / ${filings.length} filings`);
  });
  // stable order regardless of download timing: newest filing first, then as listed in the PDF
  const order = new Map(filings.map((f, i) => [f.docId, i]));
  trades.sort((a, b) => order.get(a.docId) - order.get(b.docId));
  log(`  House: ${trades.length} trades from ${filings.length} filings (${fresh} newly read, ${paper} paper, ${failed} failed)`);
  return { trades, filings: filings.length, paper, failed, houseAnnual };
}
