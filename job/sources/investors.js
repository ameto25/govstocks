// Famous investors: the two most recent 13F-HR filings of each fund in config.json.
// Port of loadInvestors / load13FTable / tickerFor from app/index.html, including the 13F-NT fix
// (when a fund's latest filing is a 13F-NT, its holdings are reported by the "otherManager" it names).
import { pool, FOREVER, parseXml, byTagNS, text } from '../lib/util.js';

const STOP = new Set(['INC', 'CORP', 'CORPORATION', 'CO', 'COMPANY', 'LTD', 'LIMITED', 'PLC', 'LLC', 'LP', 'HLDGS', 'HOLDINGS', 'HOLDING', 'GROUP', 'THE', 'NEW', 'COM', 'SA', 'NV', 'AG', 'SE', 'DEL', 'CL', 'CLASS', 'ORD', 'SHS', 'ADR', 'SPONSORED', 'INCORPORATED', 'N', 'V']);
const ALIAS = { 'BANK AMER': 'BAC', 'OCCIDENTAL PETE': 'OXY', 'ALPHABET': 'GOOGL', 'BERKSHIRE HATHAWAY': 'BRK-B', 'UNITEDHEALTH': 'UNH', 'TAIWAN SEMICONDUCTOR': 'TSM', 'CRH': 'CRH', 'RESTAURANT BRANDS': 'QSR', 'STATE STR SPDR S AND P 500': 'SPY', 'ALPHA METALLURGICAL': 'AMR', 'JPMORGAN CHASE': 'JPM', 'GOLDMAN SACHS': 'GS', 'SPDR S&P 500 ETF TR': 'SPY', 'SPDR S AND P 500 ETF TR': 'SPY', 'ISHARES TR': null, 'INVESCO QQQ TR': 'QQQ' };
const STOP_LIST = [...STOP];
const norm = s => {
  const w = s.toUpperCase().replace(/\/[A-Z]{2,4}\/?/g, ' ').replace(/&/g, ' AND ').replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  // 13F names are cut at ~28 chars: drop a trailing fragment of "INC", "CORP", ...
  if (w.length > 1 && w[w.length - 1].length <= 3 && STOP_LIST.some(x => x.length > 1 && x.startsWith(w[w.length - 1]))) w.pop();
  return w.filter(x => !STOP.has(x)).join(' ');
};
// does a (possibly truncated) normalized name match a full title? last word may be cut short
function wordsMatch(n, t) {
  const a = n.split(' '), b = t.split(' ');
  if (a.length > b.length || a.join('').length < 5) return false;
  return a.every((w, i) => b[i] === w || (i === a.length - 1 && w.length >= 3 && b[i].startsWith(w)));
}
async function loadTickers(net) {
  const j = await net.getJSON('https://www.sec.gov/files/company_tickers.json', 604800);
  const exact = new Map(), list = [];
  for (const x of Object.values(j)) { const n = norm(x.title); if (!n) continue; if (!exact.has(n)) exact.set(n, x.ticker); list.push([n, x.ticker]); }
  return { exact, list };
}
function tickerFor(tickers, issuer) {
  const n = norm(issuer);
  if (n in ALIAS) return ALIAS[n];
  for (const k in ALIAS) if (n.startsWith(k + ' ') && ALIAS[k]) return ALIAS[k];
  if (!tickers || !n) return null;
  if (tickers.exact.has(n)) return tickers.exact.get(n);
  for (const [t, tk] of tickers.list) if (wordsMatch(n, t)) return tk;
  for (const [t, tk] of tickers.list) if (t.length >= 5 && n.startsWith(t + ' ')) return tk;
  return null;
}

async function load13FTable(net, cik, acc) {
  const dir = `https://www.sec.gov/Archives/edgar/data/${cik}/${acc.replace(/-/g, '')}/`;
  const idx = await net.getJSON(dir + 'index.json', FOREVER);
  const xmlName = idx.directory.item.map(i => i.name).find(n => /\.xml$/i.test(n) && n !== 'primary_doc.xml');
  if (!xmlName) throw new Error('no info table in ' + acc);
  const doc = parseXml(await net.getText(dir + xmlName, FOREVER));
  const pos = new Map();
  for (const it of byTagNS(doc, 'infoTable')) {
    const g = t => text(it.getElementsByTagNameNS('*', t).item(0));
    const put = g('putCall');
    const key = g('cusip') + (put ? ':' + put : '');
    const p = pos.get(key) || { cusip: g('cusip'), issuer: g('nameOfIssuer'), cls: g('titleOfClass'), put, value: 0, shares: 0 };
    p.value += +g('value') || 0; p.shares += +g('sshPrnamt') || 0;
    pos.set(key, p);
  }
  // values should be in dollars since 2023, but some filers still report thousands
  const vals = [...pos.values()], sum = vals.reduce((s, p) => s + p.value, 0);
  if (vals.length && sum / vals.length < 1e6) vals.forEach(p => { p.value *= 1000; });
  return { pos, dir };
}

const submissions = (net, cik) => net.getJSON(`https://data.sec.gov/submissions/CIK${cik.padStart(10, '0')}.json`, 3600);

// list: config.json investors. Returns { investors, failed }.
export async function loadInvestors({ net, list, log }) {
  const tickers = await loadTickers(net).catch(e => { log('  ! ticker list: ' + e.message); return null; });
  const out = [];
  let failed = 0;
  await pool(list, 2, async (inv, order) => {
    try {
      let cik = String(inv.cik).replace(/^0+/, '');
      let sub = await submissions(net, cik);
      const lastIdx = sub.filings.recent.form.findIndex(f => f === '13F-HR' || f === '13F-NT');
      if (lastIdx >= 0 && sub.filings.recent.form[lastIdx] === '13F-NT') {
        const acc = sub.filings.recent.accessionNumber[lastIdx].replace(/-/g, '');
        const nt = parseXml(await net.getText(`https://www.sec.gov/Archives/edgar/data/${cik}/${acc}/primary_doc.xml`, FOREVER));
        const om = nt.getElementsByTagNameNS('*', 'otherManager').item(0);
        const other = om && text(om.getElementsByTagNameNS('*', 'cik').item(0)).replace(/^0+/, '');
        if (other) { cik = other; sub = await submissions(net, cik); }
      }
      const r = sub.filings.recent, picks = [];
      for (let i = 0; i < r.form.length && picks.length < 2; i++) if (r.form[i] === '13F-HR') picks.push(i);
      if (!picks.length) throw new Error('no 13F-HR filings');
      const cur = await load13FTable(net, cik, r.accessionNumber[picks[0]]);
      const prev = picks[1] != null ? await load13FTable(net, cik, r.accessionNumber[picks[1]]).catch(() => null) : null;
      const total = [...cur.pos.values()].filter(p => !p.put).reduce((s, p) => s + p.value, 0);
      const holdings = [];
      for (const [k, p] of cur.pos) {
        const old = prev && prev.pos.get(k);
        let chg = 'SAME';
        if (prev && !old) chg = 'NEW';
        else if (old && p.shares > old.shares * 1.005) chg = 'ADD';
        else if (old && p.shares < old.shares * 0.995) chg = 'TRIM';
        holdings.push({ ...p, ticker: tickerFor(tickers, p.issuer), weight: p.put ? null : p.value / total, chg, prevShares: old ? old.shares : 0 });
      }
      if (prev) for (const [k, p] of prev.pos) if (!cur.pos.has(k)) holdings.push({ ...p, ticker: tickerFor(tickers, p.issuer), weight: 0, value: 0, prevValue: p.value, prevShares: p.shares, shares: 0, chg: 'EXIT' });
      holdings.sort((a, b) => b.value - a.value || (b.prevValue || 0) - (a.prevValue || 0));
      out.push({ order, inv: { ...inv, name: sub.name, period: r.reportDate[picks[0]], filed: r.filingDate[picks[0]], prevPeriod: picks[1] != null ? r.reportDate[picks[1]] : null, total, holdings, url: cur.dir } });
    } catch (e) { failed++; log(`  ! 13F ${inv.person}: ${e.message}`); }
  });
  const investors = out.sort((a, b) => a.order - b.order).map(x => x.inv);
  log(`  Investors: ${investors.length} of ${list.length} funds loaded, ${failed} failed`);
  return { investors, failed };
}
