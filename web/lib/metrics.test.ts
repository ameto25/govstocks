import { describe, expect, it } from "vitest";
import { feedItems, headline, memberPositions, memberSlugs, memberSummaries, mostBought, pageTickers, weeklyActivity } from "./metrics";
import type { Dataset, Trade } from "./types";

const trade = (o: Partial<Trade>): Trade => ({
  owner: "", asset: "Apple Inc (AAPL) [ST]", ticker: "AAPL", assetType: "ST", kind: "Buy", partial: false, date: "", amountText: "$1,001 - $15,000",
  low: 1001, high: 15000, iso: "2026-03-02", member: "Jane Doe", chamber: "House", state: "CA01", filed: "2026-03-20", docId: "1", url: "https://x/1.pdf", ...o,
});

const trades: Trade[] = [
  trade({}),
  trade({ kind: "Sell", iso: "2026-03-04", low: 15001, high: 50000 }),
  trade({ member: "John Roe", state: "TX02", ticker: "MSFT", asset: "Microsoft (MSFT) [ST]", iso: "2026-03-10", filed: "2026-04-01" }),
  trade({ member: "John Roe", state: "TX02", iso: "2026-03-11", filed: "2026-04-01" }),
  trade({ member: "John Roe", iso: "2027-01-01" }), // future date typed by the filer: ignored by analytics
  trade({ ticker: "", asset: "US Treasury Bill [GS]", assetType: "GS" }),
];

const d: Dataset = {
  meta: null,
  congress: { year: 2026, updatedAt: "", trades, filings: 3, paper: 0, failed: 0 },
  insiders: { year: 2026, updatedAt: "", insiders: [{ issuer: "Nvidia", ticker: "NVDA", owner: "A B", ownerCik: "1", role: "CEO", filed: "2026-03-01", ts: "2026-03-01T10:00:00Z", url: "https://sec/1", code: "P", kind: "Buy", acquired: true, shares: 10, value: 1000, price: 100, iso: "2026-02-28" }] },
  investors: { year: 2026, updatedAt: "", investors: [{ cik: "9", person: "W B", fund: "BH", name: "", period: "2025-12-31", filed: "2026-02-14", prevPeriod: "", total: 1e9, url: "https://sec/9",
    holdings: [{ cusip: "1", issuer: "APPLE INC", cls: "COM", put: "", value: 5e8, shares: 1, ticker: "AAPL", weight: 0.5, chg: "NEW", prevShares: 0 },
      { cusip: "2", issuer: "ZETA", cls: "COM", put: "", value: 5e8, shares: 1, ticker: "ZETA", weight: 0.5, chg: "SAME", prevShares: 1 }] }] },
};

describe("metrics", () => {
  it("member slugs are unique", () => {
    const s = memberSlugs([trade({ member: "A. Smith" }), trade({ member: "A Smith" })]);
    expect(new Set(s.values()).size).toBe(2);
  });
  it("member summaries count and add midpoints", () => {
    const jane = memberSummaries(trades).find(m => m.member === "Jane Doe")!;
    expect(jane.trades).toBe(3);
    expect(jane.buys).toBe(2);
    expect(jane.sells).toBe(1);
    expect(jane.volume).toBeCloseTo(8000.5 * 2 + 32500.5);
  });
  it("positions net buys against sells", () => {
    const p = memberPositions(trades.filter(t => t.member === "Jane Doe"));
    const aapl = p.find(x => x.ticker === "AAPL")!;
    expect(aapl.status).toBe("Sold");
    expect(p.find(x => x.assetType === "GS")?.status).toBe("Holding");
  });
  it("most bought ranks by distinct members and ignores future dates", () => {
    const hot = mostBought(trades, 2026, "2026-12-03");
    expect(hot[0]).toMatchObject({ ticker: "AAPL", members: 2, buys: 2 });
  });
  it("weekly activity groups by Monday", () => {
    const w = weeklyActivity(trades, 2026, "2026-12-03");
    expect(w[0]).toEqual({ week: "2026-03-02", buys: 1, sells: 1 });
  });
  it("feed merges all sources newest first", () => {
    const f = feedItems(d);
    expect(f.map(x => x.src)).toContain("Insider");
    expect(f.filter(x => x.src === "Fund")).toHaveLength(1); // SAME holdings are not moves
    expect(f[0].ts >= f[f.length - 1].ts).toBe(true);
  });
  it("ticker pages only for Congress and insider tickers", () => {
    expect(pageTickers(d)).toEqual(["AAPL", "MSFT", "NVDA"]);
  });
  it("headline", () => {
    const h = headline(d, 2026);
    expect(h.congressTrades).toBe(5);
    expect(h.newFundPositions).toBe(1);
  });
});
