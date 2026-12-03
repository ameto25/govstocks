import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TickerView } from "@/components/views/ticker-view";
import { pageTickers, tickerActivity, tickerSlug } from "@/lib/metrics";
import { buildDataset } from "@/lib/server-data";

export const dynamicParams = false;

function lookup(symbol: string) {
  const d = buildDataset();
  const ticker = pageTickers(d).find(t => tickerSlug(t) === symbol);
  return ticker ? { ticker, name: tickerActivity(d, ticker).name } : null;
}

export function generateStaticParams() {
  const params = pageTickers(buildDataset()).map(t => ({ symbol: tickerSlug(t) }));
  return params.length ? params : [{ symbol: "_none" }];
}

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const t = lookup((await params).symbol);
  return t ? { title: `${t.ticker} trades by Congress, insiders and funds`, description: `Who in Congress, which insiders and which famous investors traded ${t.name} (${t.ticker}).` } : { title: "Ticker not found" };
}

export default async function Page({ params }: { params: Promise<{ symbol: string }> }) {
  const t = lookup((await params).symbol);
  if (!t) notFound();
  return <TickerView ticker={t.ticker} name={t.name} />;
}
