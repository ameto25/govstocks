"use client";
import { useMemo, useState } from "react";
import { DataTable, type Column } from "@/components/data-table";
import { FilterBar, SearchField, SelectField } from "@/components/filters";
import { ExternalLink, TickerLink } from "@/components/links";
import { MoveBadge } from "@/components/move-badge";
import { ErrorState, LoadingState } from "@/components/states";
import { PageHeader, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { fmtDate, money, num } from "@/lib/format";
import { moveKind } from "@/lib/metrics";
import type { InsiderTrade } from "@/lib/types";

type Row = InsiderTrade & { i: number };

export const insiderColumns: Column<Row>[] = [
  { id: "owner", header: "Insider", sortValue: r => r.owner, cell: r => <div className="min-w-40"><span className="font-medium">{r.owner}</span><div className="text-xs text-muted-foreground">{r.role}</div></div> },
  { id: "issuer", header: "Company", sortValue: r => r.ticker, cell: r => <div className="min-w-36"><TickerLink ticker={r.ticker} /><div className="text-xs text-muted-foreground">{r.issuer}</div></div> },
  { id: "kind", header: "Type", sortValue: r => r.kind, cell: r => <MoveBadge kind={moveKind(r.kind)} label={r.kind} /> },
  { id: "iso", header: "Date", sortValue: r => r.iso, cell: r => <span className="text-xs whitespace-nowrap">{fmtDate(r.iso)}</span> },
  { id: "shares", header: "Shares", align: "right", hideOnMobile: true, sortValue: r => r.shares, cell: r => num(r.shares) },
  { id: "price", header: "Avg price", align: "right", hideOnMobile: true, sortValue: r => r.price, cell: r => (r.price ? `$${r.price.toFixed(2)}` : "–") },
  { id: "value", header: "Value", align: "right", sortValue: r => r.value, cell: r => <span className="font-medium">{money(r.value)}</span> },
  { id: "doc", header: "Filing", hideOnMobile: true, cell: r => <ExternalLink href={r.url} className="text-xs" label={`Form 4 filed by ${r.owner}`}>Form 4</ExternalLink> },
];

export function InsidersView() {
  const d = useDataset();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const all = useMemo<Row[]>(() => (d.insiders?.insiders ?? []).map((x, i) => ({ ...x, i })), [d.insiders]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter(i => (!kind || i.kind === kind || (kind === "Other" && i.kind !== "Buy" && i.kind !== "Sell")) && (!s || `${i.owner} ${i.issuer} ${i.ticker}`.toLowerCase().includes(s)));
  }, [all, q, kind]);
  return (
    <>
      <PageHeader title="Company insiders" description="Officers, directors and large owners reporting trades on SEC Form 4, from the latest filings (about the last 30 days)." />
      {d.state === "error" ? <ErrorState message={d.error} onRetry={d.retry} /> : (
        <Widget id="insiders" title="Latest Form 4 trades">
          <FilterBar>
            <SearchField label="Search" value={q} onChange={setQ} placeholder="Insider, company or ticker" />
            <SelectField label="Type" value={kind} onChange={setKind} options={[{ value: "", label: "All types" }, { value: "Buy", label: "Open-market buys" }, { value: "Sell", label: "Sales" }, { value: "Other", label: "Awards, options and other" }]} />
          </FilterBar>
          {!d.insiders ? <LoadingState /> : <DataTable rows={rows} columns={insiderColumns} caption="Insider trades from Form 4" rowKey={r => String(r.i)} initialSort={{ id: "value", dir: "desc" }} pageSize={50} empty="No trades match." />}
        </Widget>
      )}
    </>
  );
}
