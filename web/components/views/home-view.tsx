"use client";
import { useMemo, useState } from "react";
import { ActivityChart, Sparkline } from "@/components/activity-chart";
import { DataTable, type Column } from "@/components/data-table";
import { FilterBar, SearchField, SelectField } from "@/components/filters";
import { ExternalLink, PersonLink, TickerLink } from "@/components/links";
import { LiveStatus } from "@/components/live-status";
import { MoveBadge } from "@/components/move-badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { KpiCard, PageHeader, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { fmtDate, money, relativeTime } from "@/lib/format";
import { feedItems, headline, mostBought, weeklyActivity, type FeedItem } from "@/lib/metrics";
import { useToday } from "./use-today";

const columns: Column<FeedItem>[] = [
  { id: "ts", header: "Disclosed", sortValue: r => r.ts, cell: r => <span className="num text-xs whitespace-nowrap text-muted-foreground">{relativeTime(r.ts)}</span> },
  { id: "who", header: "Who", sortValue: r => r.who, cell: r => (
    <div className="min-w-40">
      <PersonLink href={r.href}>{r.who}</PersonLink>
      <div className="text-xs text-muted-foreground"><span className="font-medium">{r.src}</span> · {r.sub}</div>
    </div>
  ) },
  { id: "move", header: "Move", cell: r => <MoveBadge kind={r.kind} label={r.label} /> },
  { id: "asset", header: "Asset", cell: r => (
    <div className="flex min-w-48 items-baseline gap-2"><TickerLink ticker={r.ticker} /><span className="text-xs text-muted-foreground">{r.what}</span></div>
  ) },
  { id: "amount", header: "Amount", align: "right", cell: r => <span className="text-xs whitespace-nowrap">{r.amount}</span> },
  { id: "traded", header: "Traded", sortValue: r => r.traded, hideOnMobile: true, cell: r => <span className="text-xs whitespace-nowrap text-muted-foreground">{fmtDate(r.traded)}</span> },
  { id: "src", header: "Source", hideOnMobile: true, cell: r => <ExternalLink href={r.url} className="text-xs" label={`Filing for ${r.who}`}>Filing</ExternalLink> },
];

export function HomeView() {
  const d = useDataset();
  const { today, year } = useToday();
  const [q, setQ] = useState("");
  const [src, setSrc] = useState("");
  const [kind, setKind] = useState("");

  const feed = useMemo(() => feedItems(d), [d]);
  const h = useMemo(() => headline(d, year), [d, year]);
  const weeks = useMemo(() => weeklyActivity(d.congress?.trades ?? [], year, today), [d.congress, year, today]);
  const hot = useMemo(() => mostBought(d.congress?.trades ?? [], year, today, 6), [d.congress, year, today]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return feed.filter(x => (!src || x.src === src) && (!kind || x.kind === kind) && (!s || `${x.who} ${x.ticker} ${x.what}`.toLowerCase().includes(s)));
  }, [feed, q, src, kind]);

  return (
    <>
      <PageHeader title="Live trades" description="Stock moves disclosed by members of Congress, famous investors and company insiders, newest first.">
        <div className="md:hidden"><LiveStatus /></div>
      </PageHeader>

      {d.state === "error" ? <ErrorState message={d.error} onRetry={d.retry} /> : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label={`Congress trades in ${year}`} value={d.congress ? h.congressTrades.toLocaleString("en-US") : "…"} sub={`${h.members} members · ${h.filings} filings`}>
              <Sparkline values={weeks.slice(-16).map(w => w.buys + w.sells)} />
            </KpiCard>
            <KpiCard label="Buys / sells" value={d.congress ? `${h.buys.toLocaleString("en-US")} / ${h.sells.toLocaleString("en-US")}` : "…"} sub="U.S. House, this year">
              <Sparkline values={weeks.slice(-16).map(w => w.buys)} />
            </KpiCard>
            <KpiCard label="Insider open-market buys" value={d.insiders ? h.insiderBuys.toLocaleString("en-US") : "…"} sub={`${money(h.insiderBuyValue)} in the latest Form 4s`} tone={h.insiderBuys ? "up" : undefined} />
            <KpiCard label="New fund positions" value={d.investors ? h.newFundPositions.toLocaleString("en-US") : "…"} sub={`across ${h.fundsTracked} famous investors (13F)`} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Widget id="activity" title="Congress activity per week" className="lg:col-span-2">
              {d.congress ? <ActivityChart data={weeks} /> : <LoadingState rows={4} />}
            </Widget>
            <Widget id="hot" title="Most bought by Congress">
              {!d.congress ? <LoadingState rows={6} /> : hot.length ? (
                <ol className="flex flex-col divide-y">
                  {hot.map((t, i) => (
                    <li key={t.ticker} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="num w-4 text-xs text-muted-foreground">{i + 1}</span>
                        <TickerLink ticker={t.ticker} className="text-sm" />
                      </div>
                      <div className="text-right text-xs">
                        <div className="font-medium">{t.members} {t.members === 1 ? "member" : "members"}</div>
                        <div className="num text-muted-foreground">{t.buys} buys · {money(t.volume)}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : <EmptyState>No stock buys disclosed yet this year.</EmptyState>}
            </Widget>
          </div>

          <Widget id="feed" title="All movements">
            <FilterBar>
              <SearchField label="Search" value={q} onChange={setQ} placeholder="Name, ticker or company" />
              <SelectField label="Source" value={src} onChange={setSrc} options={[{ value: "", label: "All sources" }, { value: "Congress", label: "Congress" }, { value: "Insider", label: "Insiders" }, { value: "Fund", label: "Funds (13F)" }]} />
              <SelectField label="Move" value={kind} onChange={setKind} options={[{ value: "", label: "Buys and sells" }, { value: "Buy", label: "Buys" }, { value: "Sell", label: "Sells" }, { value: "Other", label: "Other" }]} />
            </FilterBar>
            {d.state === "loading" && !feed.length ? <LoadingState /> : (
              <DataTable rows={rows} columns={columns} caption="Latest disclosed trades" rowKey={r => r.id} pageSize={50} empty="No movements match these filters." />
            )}
          </Widget>
        </div>
      )}
    </>
  );
}
