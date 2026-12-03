import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberView } from "@/components/views/member-view";
import { memberSlugs } from "@/lib/metrics";
import { buildDataset } from "@/lib/server-data";

// One HTML page per member found in the data at build time (the site is rebuilt with every data update).
export const dynamicParams = false;

function members() {
  const trades = buildDataset().congress?.trades ?? [];
  return { trades, slugs: memberSlugs(trades) };
}

export function generateStaticParams() {
  const params = [...members().slugs.values()].map(slug => ({ slug }));
  return params.length ? params : [{ slug: "_none" }];
}

async function find(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const { trades, slugs } = members();
  const name = [...slugs].find(([, s]) => s === slug)?.[0];
  return { slug, name, trades: name ? trades.filter(t => t.member === name) : [] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { name, trades } = await find(params);
  if (!name) return { title: "Member not found" };
  return { title: `${name} stock trades`, description: `${trades.length} stock trades disclosed by ${name} (${trades[0]?.state}) this year, from STOCK Act filings.` };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug, name, trades } = await find(params);
  if (!name) notFound();
  return <MemberView slug={slug} name={name} initial={trades} />;
}
