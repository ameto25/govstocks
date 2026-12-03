"use client";
import { useMemo } from "react";
import { DataTable, type Column } from "@/components/data-table";
import { ExternalLink, TickerLink } from "@/components/links";
import { ErrorState, LoadingState } from "@/components/states";
import { KpiCard, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { fmtDate, initials, money } from "@/lib/format";
import { memberPositions, memberSlugs, memberSummaries, type Position } from "@/lib/metrics";
import type { Trade } from "@/lib/types";
import { tradeColumns } from "./congress-view";

const posColumns: Column<Position>[] = [
  { id: "asset", header: "Asset", sortValue: r => r.ticker || r.asset, cell: r => (
    <div className="flex min-w-48 items-baseline gap-2"><TickerLink ticker={r.ticker} /><span className="text-xs text-muted-foreground">{r.asset}</span></div>
  ) },
  { id: "status", header: "Status", sortValue: r => r.status, cell: r => <span className="text-xs whitespace-nowrap">{r.status}</span> },
  { id: "net", header: "Net bought (est.)", align: "right", sortValue: r => r.net, cell: r => <span className={r.net > 0 ? "text-up" : r.net < 0 ? "text-down" : ""}>{r.net > 0 ? "+" : ""}{money(r.net)}</span> },
  { id: "trades", header: "Buys / sells", align: "right", sortValue: r => r.buys + r.sells, cell: r => <span className="text-xs">{r.buys} / {r.sells}</span> },
  { id: "owners", header: "Owner", hideOnMobile: true, cell: r => <span className="text-xs text-muted-foreground">{r.owners.join(", ")}</span> },
  { id: "last", header: "Last trade", sortValue: r => r.last, hideOnMobile: true, cell: r => <span className="text-xs whitespace-nowrap text-muted-foreground">{fmtDate(r.last)}</span> },
];

/** A member's profile. `initial` comes from the build so the page has real content before the data loads. */
export function MemberView({ slug, name, initial }: { slug: string; name: string; initial: Trade[] }) {
  const d = useDataset();
  const trades = useMemo(() => {
    if (!d.congress) return initial;
    const slugs = memberSlugs(d.congress.trades);
    const member = [...slugs].find(([, s]) => s === slug)?.[0] ?? name;
    return d.congress.trades.filter(t => t.member === member);
  }, [d.congress, initial, slug, name]);
  const summary = useMemo(() => memberSummaries(trades)[0], [trades]);
  const positions = useMemo(() => memberPositions(trades), [trades]);
  const rows = useMemo(() => trades.map((t, i) => ({ ...t, slug, i })), [trades, slug]);
  const columns = useMemo(() => tradeColumns(false), []);
  const annual = d.congress?.houseAnnual?.[summary?.member ?? name];

  if (d.state === "error" && !trades.length) return <ErrorState message={d.error} onRetry={d.retry} />;
  if (!summary) return d.state === "loading" ? <LoadingState /> : <p className="text-muted-foreground">No trades found for this member in the current data.</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <div aria-hidden className="grid size-14 place-items-center rounded-2xl bg-accent text-lg font-semibold text-accent-foreground">{initials(summary.member)}</div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{summary.member}</h1>
          <p className="text-sm text-muted-foreground">
            {summary.chamber} · {summary.state} · last filing {fmtDate(summary.lastFiled)}
            {annual && <> · <ExternalLink href={annual.url} label={`${annual.year} annual financial disclosure`}>{annual.year} annual report</ExternalLink></>}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Trades disclosed" value={summary.trades.toLocaleString("en-US")} sub="this year" />
        <KpiCard label="Buys" value={summary.buys.toLocaleString("en-US")} tone="up" />
        <KpiCard label="Sells" value={summary.sells.toLocaleString("en-US")} tone="down" />
        <KpiCard label="Est. volume" value={money(summary.volume)} sub="midpoint of the disclosed ranges" />
      </div>
      <Widget id="positions" title="Estimated positions">
        <p className="mb-3 text-xs text-muted-foreground">Members only disclose trades, with dollar ranges. Positions are estimated from this year&apos;s trades and may miss holdings bought earlier.</p>
        <DataTable rows={positions} columns={posColumns} caption={`Estimated positions of ${summary.member}`} rowKey={r => r.key} initialSort={{ id: "net", dir: "desc" }} pageSize={25} />
      </Widget>
      <Widget id="trades" title="All trades">
        <DataTable rows={rows} columns={columns} caption={`Trades disclosed by ${summary.member}`} rowKey={r => String(r.i)} initialSort={{ id: "iso", dir: "desc" }} pageSize={50} />
      </Widget>
    </div>
  );
}
