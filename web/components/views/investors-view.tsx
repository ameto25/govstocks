"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DataTable, type Column } from "@/components/data-table";
import { FilterBar, SelectField } from "@/components/filters";
import { ExternalLink, TickerLink } from "@/components/links";
import { MoveBadge } from "@/components/move-badge";
import { ErrorState, LoadingState } from "@/components/states";
import { KpiCard, PageHeader, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { fmtDate, money, num, titleCase } from "@/lib/format";
import type { Holding, Investor } from "@/lib/types";

const CHG: Record<Holding["chg"], { label: string; kind: "Buy" | "Sell" | "Other" }> = {
  NEW: { label: "New", kind: "Buy" }, ADD: { label: "Added", kind: "Buy" }, TRIM: { label: "Trimmed", kind: "Sell" },
  EXIT: { label: "Sold out", kind: "Sell" }, SAME: { label: "No change", kind: "Other" },
};
const counts = (v: Investor) => v.holdings.reduce((a, h) => ({ ...a, [h.chg]: (a[h.chg] ?? 0) + 1 }), {} as Record<string, number>);

export function InvestorsView() {
  const d = useDataset();
  const invs = useMemo(() => [...(d.investors?.investors ?? [])].sort((a, b) => b.total - a.total), [d.investors]);
  return (
    <>
      <PageHeader title="Famous investors" description="Quarterly 13F holdings of well-known funds, compared with the previous quarter. 13F filings arrive up to 45 days after each quarter ends." />
      {d.state === "error" ? <ErrorState message={d.error} onRetry={d.retry} /> : !d.investors ? <LoadingState rows={8} /> : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {invs.map(v => {
            const c = counts(v);
            return (
              <li key={v.cik}>
                <Link href={`/investors/${v.cik}/`} className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{v.person}</p>
                      <p className="text-xs text-muted-foreground">{v.fund}</p>
                    </div>
                    <p className="num font-mono text-lg font-semibold">{money(v.total)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.NEW ? <MoveBadge kind="Buy" label={`${c.NEW} new`} /> : null}
                    {c.ADD ? <MoveBadge kind="Buy" label={`${c.ADD} added`} /> : null}
                    {c.TRIM ? <MoveBadge kind="Sell" label={`${c.TRIM} trimmed`} /> : null}
                    {c.EXIT ? <MoveBadge kind="Sell" label={`${c.EXIT} sold out`} /> : null}
                  </div>
                  <p className="mt-auto text-xs text-muted-foreground">Quarter ending {fmtDate(v.period)} · {v.holdings.length} positions</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

const holdingColumns: Column<Holding & { i: number }>[] = [
  { id: "issuer", header: "Company", sortValue: h => h.issuer, cell: h => (
    <div className="min-w-48"><div className="flex items-baseline gap-2"><TickerLink ticker={h.ticker} /><span className="text-sm">{titleCase(h.issuer)}</span></div>
      <div className="text-xs text-muted-foreground">{h.cls}{h.put ? ` · ${h.put}` : ""}</div></div>
  ) },
  { id: "value", header: "Value", align: "right", sortValue: h => h.value || h.prevValue || 0, cell: h => money(h.value || h.prevValue || 0) },
  { id: "weight", header: "% of fund", align: "right", sortValue: h => h.weight, cell: h => (
    <div className="flex items-center justify-end gap-2">
      <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-secondary sm:block" aria-hidden><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, h.weight * 100 * 2)}%` }} /></span>
      {h.weight ? `${(h.weight * 100).toFixed(2)}%` : "–"}
    </div>
  ) },
  { id: "shares", header: "Shares", align: "right", hideOnMobile: true, sortValue: h => h.shares || h.prevShares, cell: h => num(h.shares || h.prevShares) },
  { id: "chg", header: "Change", sortValue: h => h.chg, cell: h => {
    const d = h.shares - h.prevShares;
    return (
      <div><MoveBadge kind={CHG[h.chg].kind} label={CHG[h.chg].label} />
        {(h.chg === "ADD" || h.chg === "TRIM") && h.prevShares ? <div className="num mt-0.5 text-xs text-muted-foreground">{d > 0 ? "+" : ""}{((d / h.prevShares) * 100).toFixed(0)}% shares</div> : null}</div>
    );
  } },
];

export function InvestorView({ cik, initial }: { cik: string; initial: Investor | null }) {
  const d = useDataset();
  const [chg, setChg] = useState("");
  const v = d.investors?.investors.find(x => x.cik === cik) ?? initial;
  const rows = useMemo(() => (v?.holdings ?? []).map((h, i) => ({ ...h, i })).filter(h => !chg || h.chg === chg), [v, chg]);
  if (!v) return d.state === "error" ? <ErrorState message={d.error} onRetry={d.retry} /> : <LoadingState />;
  const c = counts(v);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={v.person} description={<>{v.fund} · 13F for the quarter ending {fmtDate(v.period)} (filed {fmtDate(v.filed)}){v.prevPeriod ? `, compared with ${fmtDate(v.prevPeriod)}` : ""} · <ExternalLink href={v.url} label={`13F filing of ${v.fund}`}>View filing</ExternalLink></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Portfolio value" value={money(v.total)} sub="reported in the 13F" />
        <KpiCard label="Positions" value={v.holdings.filter(h => h.chg !== "EXIT").length.toLocaleString("en-US")} />
        <KpiCard label="New or added" value={((c.NEW ?? 0) + (c.ADD ?? 0)).toLocaleString("en-US")} tone="up" />
        <KpiCard label="Trimmed or sold out" value={((c.TRIM ?? 0) + (c.EXIT ?? 0)).toLocaleString("en-US")} tone="down" />
      </div>
      <Widget id="holdings" title="Holdings">
        <FilterBar>
          <SelectField label="Change" value={chg} onChange={setChg} options={[{ value: "", label: "All holdings" }, { value: "NEW", label: "New" }, { value: "ADD", label: "Added" }, { value: "TRIM", label: "Trimmed" }, { value: "EXIT", label: "Sold out" }, { value: "SAME", label: "No change" }]} />
        </FilterBar>
        <DataTable rows={rows} columns={holdingColumns} caption={`13F holdings of ${v.fund}`} rowKey={h => `${h.cusip}-${h.put}-${h.i}`} initialSort={{ id: "value", dir: "desc" }} pageSize={50} empty="No holdings match." />
      </Widget>
    </div>
  );
}
