"use client";
import Link from "next/link";
import { useMemo } from "react";
import { DataTable } from "@/components/data-table";
import { ExternalLink } from "@/components/links";
import { MoveBadge } from "@/components/move-badge";
import { EmptyState, LoadingState } from "@/components/states";
import { KpiCard, PageHeader, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { fmtDate, money } from "@/lib/format";
import { memberSlugs, tickerActivity } from "@/lib/metrics";
import { tradeColumns } from "./congress-view";
import { insiderColumns } from "./insiders-view";

export function TickerView({ ticker, name }: { ticker: string; name: string }) {
  const d = useDataset();
  const a = useMemo(() => tickerActivity(d, ticker), [d, ticker]);
  const slugs = useMemo(() => memberSlugs(d.congress?.trades ?? []), [d.congress]);
  const congressRows = useMemo(() => a.congress.map((t, i) => ({ ...t, slug: slugs.get(t.member) ?? "", i })), [a.congress, slugs]);
  const insiderRows = useMemo(() => a.insiders.map((x, i) => ({ ...x, i })), [a.insiders]);
  const cCols = useMemo(() => tradeColumns(true), []);
  const loading = d.state === "loading" && !d.congress;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={ticker} description={a.name !== ticker ? a.name : name} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Congress buys" value={a.congress.filter(t => t.kind === "Buy").length} tone="up" sub="this year" />
        <KpiCard label="Congress sells" value={a.congress.filter(t => t.kind === "Sell").length} tone="down" sub="this year" />
        <KpiCard label="Insider trades" value={a.insiders.length} sub="latest Form 4s" />
        <KpiCard label="Famous funds holding" value={a.funds.filter(f => f.holding.chg !== "EXIT").length} sub="latest 13F" />
      </div>
      <Widget id="price" title="Price chart">
        <EmptyState>Price charts arrive once a licensed price feed is connected.</EmptyState>
      </Widget>
      <Widget id="congress" title="Congress trades">
        {loading ? <LoadingState /> : a.congress.length ? <DataTable rows={congressRows} columns={cCols} caption={`Congress trades in ${ticker}`} rowKey={r => String(r.i)} initialSort={{ id: "iso", dir: "desc" }} pageSize={25} /> : <EmptyState>No Congress trades in {ticker} this year.</EmptyState>}
      </Widget>
      <Widget id="funds" title="Famous investors">
        {!d.investors ? <LoadingState rows={3} /> : a.funds.length ? (
          <ul className="divide-y">
            {a.funds.map(({ investor: v, holding: h }) => (
              <li key={v.cik} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <Link href={`/investors/${v.cik}/`} className="font-medium underline-offset-4 hover:text-primary hover:underline">{v.person}<span className="ml-2 text-xs font-normal text-muted-foreground">{v.fund}</span></Link>
                <div className="flex items-center gap-3 text-sm">
                  <span className="num">{money(h.value || h.prevValue || 0)}</span>
                  <MoveBadge kind={h.chg === "NEW" || h.chg === "ADD" ? "Buy" : h.chg === "SAME" ? "Other" : "Sell"} label={{ NEW: "New", ADD: "Added", TRIM: "Trimmed", EXIT: "Sold out", SAME: "No change" }[h.chg]} />
                  <span className="text-xs text-muted-foreground">{fmtDate(v.period)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState>None of the tracked funds report {ticker}.</EmptyState>}
      </Widget>
      <Widget id="insiders" title="Insider trades">
        {!d.insiders ? <LoadingState rows={3} /> : a.insiders.length ? <DataTable rows={insiderRows} columns={insiderColumns} caption={`Insider trades in ${ticker}`} rowKey={r => String(r.i)} pageSize={25} /> : <EmptyState>No insider trades in {ticker} in the latest filings.</EmptyState>}
      </Widget>
      <p className="text-xs text-muted-foreground">Search the company on <ExternalLink href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company=&CIK=${encodeURIComponent(ticker)}`} label={`SEC EDGAR filings for ${ticker}`}>SEC EDGAR</ExternalLink>.</p>
    </div>
  );
}
