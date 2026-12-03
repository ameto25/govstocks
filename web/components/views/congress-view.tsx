"use client";
import { useMemo, useState } from "react";
import { DataTable, type Column } from "@/components/data-table";
import { FilterBar, SearchField, SelectField } from "@/components/filters";
import { ExternalLink, PersonLink, TickerLink } from "@/components/links";
import { MoveBadge } from "@/components/move-badge";
import { ErrorState, LoadingState } from "@/components/states";
import { PageHeader, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { cleanAsset, fmtDate, ownerLabel, reportLabel } from "@/lib/format";
import { memberSlugs, mid, moveKind } from "@/lib/metrics";
import type { Trade } from "@/lib/types";

type Row = Trade & { slug: string; i: number };

export const tradeColumns = (withMember: boolean): Column<Row>[] => [
  { id: "iso", header: "Traded", sortValue: r => r.iso, cell: r => (
    <span className="text-xs whitespace-nowrap">
      {fmtDate(r.iso)}
      {/* filers sometimes type the wrong year: show the date as filed, but flag it */}
      {r.iso > new Date().toISOString().slice(0, 10) && <span className="block text-warn">future date, as filed</span>}
    </span>
  ) },
  ...(withMember ? [{ id: "member", header: "Member", sortValue: (r: Row) => r.member, cell: (r: Row) => (
    <div className="min-w-40">
      <PersonLink href={`/congress/${r.slug}/`}>{r.member}</PersonLink>
      <div className="text-xs text-muted-foreground">{r.chamber} · {r.state}{r.owner ? ` · ${ownerLabel(r.owner)}` : ""}</div>
    </div>
  ) }] : [{ id: "owner", header: "Owner", cell: (r: Row) => <span className="text-xs">{ownerLabel(r.owner)}</span> }]),
  { id: "asset", header: "Asset", cell: r => (
    <div className="flex min-w-48 items-baseline gap-2"><TickerLink ticker={r.ticker} /><span className="text-xs text-muted-foreground">{cleanAsset(r.asset)}</span></div>
  ) },
  { id: "kind", header: "Type", sortValue: r => r.kind, cell: r => <MoveBadge kind={moveKind(r.kind)} label={r.kind + (r.partial ? " (partial)" : "")} /> },
  { id: "amt", header: "Amount", align: "right", sortValue: r => mid(r), cell: r => <span className="text-xs whitespace-nowrap">{r.amountText}</span> },
  { id: "filed", header: "Filed", sortValue: r => r.filed, hideOnMobile: true, cell: r => <span className="text-xs whitespace-nowrap text-muted-foreground">{fmtDate(r.filed)}</span> },
  { id: "doc", header: "Report", hideOnMobile: true, cell: r => <ExternalLink href={r.url} className="text-xs" label={`${reportLabel(r.url)} filed by ${r.member}`}>{reportLabel(r.url)}</ExternalLink> },
];

const ASSET_TYPES = [
  { value: "", label: "All assets" }, { value: "ST", label: "Stocks" }, { value: "OP", label: "Options" },
  { value: "CS", label: "Corporate bonds" }, { value: "GS", label: "Government bonds" }, { value: "OT", label: "Other" },
];

export function CongressView() {
  const d = useDataset();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [asset, setAsset] = useState("");
  const [owner, setOwner] = useState("");
  const all = useMemo<Row[]>(() => {
    const trades = d.congress?.trades ?? [];
    const slugs = memberSlugs(trades);
    return trades.map((t, i) => ({ ...t, slug: slugs.get(t.member)!, i }));
  }, [d.congress]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter(t => (!kind || t.kind === kind) && (!asset || t.assetType === asset) && (!owner || (owner === "self" ? !t.owner : t.owner === owner))
      && (!s || `${t.member} ${t.ticker} ${t.asset} ${t.state}`.toLowerCase().includes(s)));
  }, [all, q, kind, asset, owner]);
  const columns = useMemo(() => tradeColumns(true), []);
  const c = d.congress;

  return (
    <>
      <PageHeader
        title="Congress trades"
        description={c ? `${c.trades.length.toLocaleString("en-US")} trades from ${c.filings} House filings this year${c.paper ? ` · ${c.paper} scanned paper filings can't be read` : ""}${c.failed ? ` · ${c.failed} failed to load` : ""}.` : "Periodic Transaction Reports filed under the STOCK Act."}
      />
      {d.state === "error" ? <ErrorState message={d.error} onRetry={d.retry} /> : (
        <Widget id="congress" title="All trades">
          <FilterBar>
            <SearchField label="Search" value={q} onChange={setQ} placeholder="Member, ticker, company or state" />
            <SelectField label="Type" value={kind} onChange={setKind} options={[{ value: "", label: "All types" }, { value: "Buy", label: "Buys" }, { value: "Sell", label: "Sells" }, { value: "Exchange", label: "Exchanges" }]} />
            <SelectField label="Asset" value={asset} onChange={setAsset} options={ASSET_TYPES} />
            <SelectField label="Owner" value={owner} onChange={setOwner} options={[{ value: "", label: "Anyone" }, { value: "self", label: "Member" }, { value: "SP", label: "Spouse" }, { value: "JT", label: "Joint" }, { value: "DC", label: "Child" }]} />
          </FilterBar>
          {!c ? <LoadingState /> : (
            <DataTable rows={rows} columns={columns} caption="Congress trades" rowKey={r => String(r.i)} initialSort={{ id: "filed", dir: "desc" }} pageSize={100} empty="No trades match these filters." />
          )}
        </Widget>
      )}
    </>
  );
}
