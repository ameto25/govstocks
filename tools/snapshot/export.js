// Run in the browser console of the running GovStocks app (http://localhost:8787) once everything has loaded.
// It sends the loaded data, without Senate trades, to receive.ps1 listening on port 8790.
(async () => {
  const r4 = x => x == null ? null : +x.toPrecision(6);
  const trades = S.trades.filter(t => t.chamber !== 'Senate').map(t => ({ ...t, live: 0 }));
  const insiders = S.insiders.map(i => ({ ...i, live: 0 }));
  const prices = {};
  for (const [k, p] of Object.entries(S.prices)) prices[k] = p ? { d: p.d, c: p.c.map(r4), last: r4(p.last) } : null;
  const snap = { taken: new Date().toISOString(), trades, insiders, investors: S.investors, prices, houseAnnual: S.houseAnnual, filings: S.filings, paper: S.paper, spy: S.spy };
  const res = await fetch('http://localhost:8790/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snap) });
  console.log('snapshot sent', res.status, trades.length, 'House trades');
})();
