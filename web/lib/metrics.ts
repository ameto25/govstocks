// Calculations over the data files. Pure functions (no React, no fetch): tested in lib/metrics.test.ts.
// Returns since a trade need a licensed price feed (see docs/monetizacion.md); until then every widget
// here works from disclosed amounts and counts only.
import { cleanAsset, money, num, slugify, titleCase } from "./format";
import type { Dataset, Holding, InsiderTrade, Investor, Trade } from "./types";

export const mid = (t: Pick<Trade, "low" | "high">) => (t.high ? (t.low + t.high) / 2 : t.low);

/** Stock buys/sells with a plausible date (filers sometimes type a future year by mistake). */
export const isStockTrade = (t: Trade, today: string) =>
  !!t.ticker && t.assetType === "ST" && (t.kind === "Buy" || t.kind === "Sell") && !!t.iso && t.iso <= today;

export type MoveKind = "Buy" | "Sell" | "Other";
export const moveKind = (k: string): MoveKind => (k === "Buy" ? "Buy" : k === "Sell" ? "Sell" : "Other");

// ---------- members ----------

/** Stable, unique slug per member name (two members with the same slug get -2, -3...). */
export function memberSlugs(trades: Trade[]): Map<string, string> {
  const names = [...new Set(trades.map(t => t.member))].sort();
  const used = new Map<string, number>();
  const out = new Map<string, string>();
  for (const n of names) {
    const base = slugify(n) || "member";
    const k = (used.get(base) ?? 0) + 1;
    used.set(base, k);
    out.set(n, k === 1 ? base : `${base}-${k}`);
  }
  return out;
}

export interface MemberSummary {
  member: string;
  slug: string;
  state: string;
  chamber: string;
  trades: number;
  buys: number;
  sells: number;
  volume: number;
  lastTraded: string;
  lastFiled: string;
}

export function memberSummaries(trades: Trade[]): MemberSummary[] {
  const slugs = memberSlugs(trades);
  const by = new Map<string, MemberSummary>();
  for (const t of trades) {
    const m = by.get(t.member) ?? {
      member: t.member, slug: slugs.get(t.member)!, state: t.state, chamber: t.chamber,
      trades: 0, buys: 0, sells: 0, volume: 0, lastTraded: "", lastFiled: "",
    };
    m.trades++;
    if (t.kind === "Buy") m.buys++;
    else if (t.kind === "Sell") m.sells++;
    m.volume += mid(t);
    if (t.iso > m.lastTraded) m.lastTraded = t.iso;
    if (t.filed > m.lastFiled) m.lastFiled = t.filed;
    by.set(t.member, m);
  }
  return [...by.values()];
}

export interface Position {
  key: string;
  ticker: string;
  asset: string;
  assetType: string;
  buys: number;
  sells: number;
  bought: number;
  sold: number;
  net: number;
  first: string;
  last: string;
  owners: string[];
  status: "Holding" | "Holding (part sold)" | "Sold";
}

/** Estimated positions from a member's disclosed trades (ranges -> midpoints). */
export function memberPositions(trades: Trade[]): Position[] {
  const pos = new Map<string, Position & { ownerSet: Set<string> }>();
  for (const t of trades) {
    const key = t.ticker || cleanAsset(t.asset);
    const p = pos.get(key) ?? {
      key, ticker: t.ticker, asset: cleanAsset(t.asset), assetType: t.assetType, buys: 0, sells: 0, bought: 0, sold: 0,
      net: 0, first: t.iso, last: t.iso, owners: [], ownerSet: new Set<string>(), status: "Holding" as const,
    };
    const m = mid(t);
    if (t.kind === "Buy") { p.buys++; p.bought += m; }
    else if (t.kind === "Sell") { p.sells++; p.sold += m; }
    if (t.iso && t.iso < p.first) p.first = t.iso;
    if (t.iso && t.iso > p.last) p.last = t.iso;
    p.ownerSet.add(t.owner === "SP" ? "Spouse" : t.owner === "JT" ? "Joint" : t.owner === "DC" ? "Child" : "Self");
    pos.set(key, p);
  }
  return [...pos.values()]
    .map(({ ownerSet, ...p }) => {
      const net = p.bought - p.sold;
      const status: Position["status"] = net > 0 ? (p.sells ? "Holding (part sold)" : "Holding") : "Sold";
      return { ...p, net, owners: [...ownerSet], status };
    })
    .sort((a, b) => b.net - a.net || b.bought + b.sold - (a.bought + a.sold));
}

// ---------- tickers ----------

export interface HotTicker { ticker: string; buys: number; members: number; volume: number }

/** Stocks bought by the most distinct members this year. */
export function mostBought(trades: Trade[], year: number, today: string, limit = 12): HotTicker[] {
  const hot = new Map<string, { ticker: string; buys: number; who: Set<string>; volume: number }>();
  for (const t of trades) {
    if (!isStockTrade(t, today) || t.kind !== "Buy" || !t.iso.startsWith(String(year))) continue;
    const h = hot.get(t.ticker) ?? { ticker: t.ticker, buys: 0, who: new Set<string>(), volume: 0 };
    h.buys++; h.who.add(t.member); h.volume += mid(t);
    hot.set(t.ticker, h);
  }
  return [...hot.values()]
    .map(h => ({ ticker: h.ticker, buys: h.buys, members: h.who.size, volume: h.volume }))
    .sort((a, b) => b.members - a.members || b.buys - a.buys)
    .slice(0, limit);
}

/** Tickers that get their own /ticker/[symbol] page: traded by Congress or by insiders.
 *  (Fund-only holdings, ~2,700 tickers, would multiply the site size for little value.) */
export function pageTickers(d: Dataset): string[] {
  const s = new Set<string>();
  for (const t of d.congress?.trades ?? []) if (t.ticker && t.assetType === "ST") s.add(t.ticker);
  for (const i of d.insiders?.insiders ?? []) if (i.ticker) s.add(i.ticker);
  return [...s].filter(t => /^[A-Z0-9.\-]{1,10}$/.test(t)).sort();
}

export const tickerSlug = (t: string) => t.toLowerCase().replace(/\./g, "-");

export interface TickerActivity {
  ticker: string;
  name: string;
  congress: Trade[];
  insiders: InsiderTrade[];
  funds: { investor: Investor; holding: Holding }[];
}

export function tickerActivity(d: Dataset, ticker: string): TickerActivity {
  const congress = (d.congress?.trades ?? []).filter(t => t.ticker === ticker).sort((a, b) => b.iso.localeCompare(a.iso));
  const insiders = (d.insiders?.insiders ?? []).filter(i => i.ticker === ticker).sort((a, b) => b.iso.localeCompare(a.iso));
  const funds = (d.investors?.investors ?? [])
    .flatMap(investor => investor.holdings.filter(h => h.ticker === ticker && !h.put).map(holding => ({ investor, holding })))
    .sort((a, b) => b.holding.value - a.holding.value);
  const name = insiders[0]?.issuer || (funds[0] && titleCase(funds[0].holding.issuer)) || (congress[0] && cleanAsset(congress[0].asset)) || ticker;
  return { ticker, name, congress, insiders, funds };
}

// ---------- activity over time ----------

export interface WeekPoint { week: string; buys: number; sells: number }

/** Congress stock buys and sells per ISO week (Monday) for the year, oldest first. */
export function weeklyActivity(trades: Trade[], year: number, today: string): WeekPoint[] {
  const weeks = new Map<string, WeekPoint>();
  for (const t of trades) {
    if (!isStockTrade(t, today) || !t.iso.startsWith(String(year))) continue;
    const d = new Date(`${t.iso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const week = d.toISOString().slice(0, 10);
    const w = weeks.get(week) ?? { week, buys: 0, sells: 0 };
    if (t.kind === "Buy") w.buys++; else w.sells++;
    weeks.set(week, w);
  }
  return [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week));
}

// ---------- live feed ----------

export type FeedSource = "Congress" | "Insider" | "Fund";

export interface FeedItem {
  id: string;
  ts: string;
  src: FeedSource;
  who: string;
  href: string | null;
  sub: string;
  kind: MoveKind;
  label: string;
  ticker: string;
  what: string;
  amount: string;
  traded: string;
  url: string;
}

const FUND_MOVE: Partial<Record<Holding["chg"], [MoveKind, string]>> = {
  NEW: ["Buy", "New position"], ADD: ["Buy", "Added"], TRIM: ["Sell", "Trimmed"], EXIT: ["Sell", "Sold out"],
};

/** Every movement from the three sources, newest disclosure first. */
export function feedItems(d: Dataset): FeedItem[] {
  const out: FeedItem[] = [];
  const trades = d.congress?.trades ?? [];
  const slugs = memberSlugs(trades);
  trades.forEach((t, i) => out.push({
    id: `c${i}`, ts: t.filed, src: "Congress", who: t.member, href: `/congress/${slugs.get(t.member)}/`,
    sub: t.chamber === "Senate" ? `Senate · ${t.state}` : `House · ${t.state}`, kind: moveKind(t.kind),
    label: t.kind + (t.partial ? " (partial)" : ""), ticker: t.ticker, what: cleanAsset(t.asset), amount: t.amountText,
    traded: t.iso, url: t.url,
  }));
  (d.insiders?.insiders ?? []).forEach((i, k) => out.push({
    id: `i${k}`, ts: i.ts || i.filed, src: "Insider", who: i.owner, href: null, sub: i.role, kind: moveKind(i.kind),
    label: i.kind, ticker: i.ticker, what: i.issuer,
    amount: i.value ? money(i.value) + (i.price ? ` @ $${i.price.toFixed(2)}` : "") : `${num(i.shares)} shares`,
    traded: i.iso, url: i.url,
  }));
  for (const v of d.investors?.investors ?? []) v.holdings.forEach((h, k) => {
    const m = FUND_MOVE[h.chg];
    if (!m || h.put) return;
    out.push({
      id: `f${v.cik}-${k}`, ts: v.filed, src: "Fund", who: v.person, href: `/investors/${v.cik}/`, sub: v.fund,
      kind: m[0], label: m[1], ticker: h.ticker || "", what: titleCase(h.issuer), amount: money(h.value || h.prevValue || 0),
      traded: v.period, url: v.url,
    });
  });
  return out.sort((a, b) => b.ts.localeCompare(a.ts));
}

// ---------- headline numbers ----------

export interface Headline {
  congressTrades: number;
  members: number;
  buys: number;
  sells: number;
  filings: number;
  insiderBuys: number;
  insiderBuyValue: number;
  fundsTracked: number;
  newFundPositions: number;
}

export function headline(d: Dataset, year: number): Headline {
  const yr = (d.congress?.trades ?? []).filter(t => t.iso.startsWith(String(year)));
  const insBuys = (d.insiders?.insiders ?? []).filter(i => i.kind === "Buy");
  const investors = d.investors?.investors ?? [];
  return {
    congressTrades: yr.length,
    members: new Set(yr.map(t => t.member)).size,
    buys: yr.filter(t => t.kind === "Buy").length,
    sells: yr.filter(t => t.kind === "Sell").length,
    filings: d.congress?.filings ?? 0,
    insiderBuys: insBuys.length,
    insiderBuyValue: insBuys.reduce((s, i) => s + i.value, 0),
    fundsTracked: investors.length,
    newFundPositions: investors.reduce((s, v) => s + v.holdings.filter(h => h.chg === "NEW" && !h.put).length, 0),
  };
}
