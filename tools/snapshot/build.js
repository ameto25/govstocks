// Builds a static, offline snapshot of GovStocks (House + insiders + 13F, no Senate) for publishing as an artifact.
const fs = require('fs'), path = require('path');
const [, , srcHtml, snapJson, outDir] = process.argv;
let h = fs.readFileSync(srcHtml, 'utf8');
const snap = JSON.parse(fs.readFileSync(snapJson, 'utf8'));
const taken = snap.taken.slice(0, 10);
const takenLabel = new Date(taken + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const rep = (a, b) => { if (!h.includes(a)) throw new Error('not found: ' + a.slice(0, 80)); h = h.split(a).join(b); };

// page skeleton: the artifact host adds doctype/html/head/body
rep('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n', '');
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>\n', '');
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>\n', '');
rep('</head>\n<body>\n', '');
rep('</body>\n</html>', '');
rep("pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';\n", '');

// theme: honour the viewer's explicit light/dark choice as well as the system setting
const darkTokens = /@media \(prefers-color-scheme: dark\)\{\n  :root\{([\s\S]*?)\n  \}\n\}/.exec(h);
if (!darkTokens) throw new Error('dark tokens not found');
h = h.replace(darkTokens[0], `@media (prefers-color-scheme: dark){\n  :root:not([data-theme="light"]){${darkTokens[1]} color-scheme:dark;\n  }\n}\n:root[data-theme="dark"]{${darkTokens[1]} color-scheme:dark;\n}`);
rep('header{position:sticky;top:0;', 'header{position:sticky;top:env(safe-area-inset-top,0px);');
rep('.hide{display:none}', '.hide{display:none!important}');

// snapshot wording, no live controls
rep('<span class="livebadge" id="livebadge"><span class="dot"></span><span id="livetext">Loading…</span></span>\n    <button class="btn" id="refresh" title="Re-download the latest filing lists">Refresh</button>',
    `<span class="livebadge" id="livebadge"><span class="dot"></span><span id="livetext">Snapshot · ${takenLabel}</span></span>\n    <button class="btn hide" id="refresh"></button>`);
rep('<div class="progress" id="progress"></div>',
    `<div class="progress hide" id="progress"></div>\n  <div class="note">Snapshot of public filings taken on ${takenLabel}. It does not update. Prices are closing prices from that day. Senate trades are not included.</div>`);
rep('<label class="sm mut nw" style="align-self:center"><input type="checkbox" id="l-new"> Only new since I opened the app</label>',
    '<input type="checkbox" id="l-new" class="hide">');
rep('<h2>Live feed: every movement</h2>', '<h2>Feed: every movement</h2>');
rep('<select id="f-chamber"><option value="">House and Senate</option><option>House</option><option>Senate</option></select>', '<select id="f-chamber" class="hide"><option value="">House</option></select>');
rep('Periodic Transaction Reports filed with the House Clerk and the Senate this year.', 'Periodic Transaction Reports filed with the House Clerk this year.');
rep(' New filings are added automatically.', '');

// About: describe the snapshot
h = h.replace(/<li><b>Congress:<\/b>[\s\S]*?<\/li>/, '<li><b>Congress:</b> Periodic Transaction Reports (STOCK Act) from the House Clerk at disclosures-clerk.house.gov. Each PDF is read to pull out the trades. Paper filings that were scanned as images can\'t be read. Senate trades are not part of this snapshot.</li>');
rep('<h3>Where the data comes from</h3>', `<h3>About this snapshot</h3>\n      <p>This page is a copy of GovStocks with the data as of ${takenLabel}. It works without a server and does not update. Insider portfolio pages need the live app.</p>\n      <h3>Where the data comes from</h3>`);

rep("`House ${yr.filter(t => t.chamber === 'House').length.toLocaleString()} · Senate ${yr.filter(t => t.chamber === 'Senate').length.toLocaleString()}`", "'U.S. House only'");

// pin dates to the snapshot day
rep('const YEAR = new Date().getFullYear();', `const YEAR = ${taken.slice(0, 4)};`);
rep('const TODAY = new Date().toISOString().slice(0, 10);', `const TODAY = '${taken}';`);

// replace the network boot with the snapshot
const bootStart = h.indexOf('// ---------- boot ----------');
const bootEnd = h.indexOf('</script>', bootStart);
h = h.slice(0, bootStart) + `// ---------- boot (snapshot) ----------
loadPrices = async () => {};
loadInsiderProfile = async p => { p.data = { error: 'insider portfolios need the live app; this page is a snapshot' }; renderProfile(); };
(async function boot() {
  renderAll();
  try {
    const d = await (await fetch('data.json')).json();
    Object.assign(S, { trades: d.trades, insiders: d.insiders, investors: d.investors, prices: d.prices, houseAnnual: d.houseAnnual, filings: d.filings, paper: d.paper, spy: d.spy, senPaper: 0 });
  } catch (e) {
    $('#live-sub').textContent = 'The data file did not load. Reload the page to try again.';
    return;
  }
  renderAll();
})();
` + h.slice(bootEnd);

h = '<meta name="description" content="GovStocks snapshot">\n' + h;
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), h);
const { taken: _t, ...data } = snap;
fs.writeFileSync(path.join(outDir, 'data.json'), JSON.stringify(data));
console.log('ok', taken, h.length, fs.statSync(path.join(outDir, 'data.json')).size);
