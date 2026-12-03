"use client";
import { Info } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { PersonLink, TickerLink } from "@/components/links";
import { ErrorState, LoadingState } from "@/components/states";
import { PageHeader, Widget } from "@/components/widgets";
import { useDataset } from "@/lib/data";
import { fmtDate, money, titleCase } from "@/lib/format";
import { memberSummaries, mostBought } from "@/lib/metrics";
import { useToday } from "./use-today";

function Rank({ n }: { n: number }) {
  return <span className="num w-5 shrink-0 text-xs text-muted-foreground">{n}</span>;
}

export function LeadersView() {
  const d = useDataset();
  const { today, year } = useToday();
  const active = useMemo(() => memberSummaries((d.congress?.trades ?? []).filter(t => t.iso.startsWith(String(year)))).sort((a, b) => b.volume - a.volume).slice(0, 10), [d.congress, year]);
  const hot = useMemo(() => mostBought(d.congress?.trades ?? [], year, today, 10), [d.congress, year, today]);
  const insBuys = useMemo(() => (d.insiders?.insiders ?? []).filter(i => i.kind === "Buy").sort((a, b) => b.value - a.value).slice(0, 10), [d.insiders]);
  const newPos = useMemo(() => (d.investors?.investors ?? []).flatMap(v => v.holdings.filter(h => h.chg === "NEW" && !h.put).map(h => ({ v, h }))).sort((a, b) => b.h.value - a.h.value).slice(0, 10), [d.investors]);

  return (
    <>
      <PageHeader title="Leaders" description={`The biggest movers of ${year} from public filings.`} />
      <div role="note" className="mb-6 flex items-start gap-2 rounded-2xl border bg-accent p-4 text-sm text-accent-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>Returns and &ldquo;vs S&amp;P 500&rdquo; rankings need a licensed price feed, which isn&apos;t connected yet. Until then these lists rank by disclosed amounts and counts.</p>
      </div>
      {d.state === "error" ? <ErrorState message={d.error} onRetry={d.retry} /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Widget id="active" title="Most active members (est. volume)">
            {!d.congress ? <LoadingState rows={5} /> : (
              <ol className="divide-y">{active.map((m, i) => (
                <li key={m.slug} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3"><Rank n={i + 1} /><div><PersonLink href={`/congress/${m.slug}/`}>{m.member}</PersonLink><div className="text-xs text-muted-foreground">{m.state} · {m.buys} buys, {m.sells} sells</div></div></div>
                  <span className="num font-mono text-sm font-semibold">{money(m.volume)}</span>
                </li>
              ))}</ol>
            )}
          </Widget>
          <Widget id="hot" title="Most bought by Congress">
            {!d.congress ? <LoadingState rows={5} /> : (
              <ol className="divide-y">{hot.map((t, i) => (
                <li key={t.ticker} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3"><Rank n={i + 1} /><TickerLink ticker={t.ticker} className="text-sm" /></div>
                  <span className="text-right text-xs"><span className="font-medium">{t.members} members</span><span className="block text-muted-foreground">{t.buys} buys · {money(t.volume)}</span></span>
                </li>
              ))}</ol>
            )}
          </Widget>
          <Widget id="insider-buys" title="Biggest insider buys">
            {!d.insiders ? <LoadingState rows={5} /> : insBuys.length ? (
              <ol className="divide-y">{insBuys.map((x, i) => (
                <li key={`${x.url}-${i}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3"><Rank n={i + 1} /><div><span className="font-medium">{x.owner}</span><div className="text-xs text-muted-foreground"><TickerLink ticker={x.ticker} /> · {x.issuer} · {fmtDate(x.iso)}</div></div></div>
                  <span className="num font-mono text-sm font-semibold text-up">{money(x.value)}</span>
                </li>
              ))}</ol>
            ) : <p className="text-sm text-muted-foreground">No open-market buys in the latest filings.</p>}
          </Widget>
          <Widget id="new-positions" title="Biggest new fund positions">
            {!d.investors ? <LoadingState rows={5} /> : (
              <ol className="divide-y">{newPos.map(({ v, h }, i) => (
                <li key={`${v.cik}-${h.cusip}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3"><Rank n={i + 1} /><div><Link href={`/investors/${v.cik}/`} className="font-medium underline-offset-4 hover:text-primary hover:underline">{v.person}</Link><div className="text-xs text-muted-foreground"><TickerLink ticker={h.ticker} /> {titleCase(h.issuer)}</div></div></div>
                  <span className="text-right"><span className="num block font-mono text-sm font-semibold">{money(h.value)}</span><span className="text-xs text-muted-foreground">{(h.weight * 100).toFixed(1)}% of fund</span></span>
                </li>
              ))}</ol>
            )}
          </Widget>
        </div>
      )}
    </>
  );
}
