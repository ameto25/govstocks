// Shapes of the JSON files written by job/run.js (data/*.json). Keep in sync with job/sources/*.

export type SourceName = "house" | "insiders" | "investors";

export interface SourceMeta {
  status: "ok" | "error" | string;
  file: string;
  count: number;
  lastOkAt: string | null;
  lastRunAt: string | null;
  error: string | null;
  [k: string]: unknown;
}

export interface Meta {
  sources: Partial<Record<SourceName, SourceMeta>>;
  generatedAt: string;
  version: number;
}

export type TradeKind = "Buy" | "Sell" | "Exchange" | string;

export interface Trade {
  owner: "" | "SP" | "JT" | "DC" | string;
  asset: string;
  ticker: string;
  assetType: string;
  kind: TradeKind;
  partial: boolean;
  date: string;
  amountText: string;
  low: number;
  high: number;
  iso: string;
  member: string;
  chamber: "House" | "Senate" | string;
  state: string;
  filed: string;
  docId: string;
  url: string;
}

export interface CongressFile {
  year: number;
  updatedAt: string;
  trades: Trade[];
  filings: number;
  paper: number;
  failed: number;
  houseAnnual?: Record<string, { url: string; filed: string; year: string }>;
}

export interface InsiderTrade {
  issuer: string;
  ticker: string;
  owner: string;
  ownerCik: string;
  role: string;
  filed: string;
  ts: string;
  url: string;
  code: string;
  kind: string;
  acquired: boolean;
  shares: number;
  value: number;
  price: number;
  iso: string;
}

export interface InsidersFile {
  year: number;
  updatedAt: string;
  insiders: InsiderTrade[];
}

export type HoldingChange = "NEW" | "ADD" | "TRIM" | "EXIT" | "SAME";

export interface Holding {
  cusip: string;
  issuer: string;
  cls: string;
  put: string;
  value: number;
  prevValue?: number;
  shares: number;
  ticker: string;
  weight: number;
  chg: HoldingChange;
  prevShares: number;
}

export interface Investor {
  cik: string;
  person: string;
  fund: string;
  name: string;
  period: string;
  filed: string;
  prevPeriod: string;
  total: number;
  holdings: Holding[];
  url: string;
}

export interface InvestorsFile {
  year: number;
  updatedAt: string;
  investors: Investor[];
}

export interface Dataset {
  meta: Meta | null;
  congress: CongressFile | null;
  insiders: InsidersFile | null;
  investors: InvestorsFile | null;
}
