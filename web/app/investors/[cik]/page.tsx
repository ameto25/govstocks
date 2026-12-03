import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvestorView } from "@/components/views/investors-view";
import { buildDataset } from "@/lib/server-data";

export const dynamicParams = false;

const investors = () => buildDataset().investors?.investors ?? [];

export function generateStaticParams() {
  const params = investors().map(v => ({ cik: v.cik }));
  return params.length ? params : [{ cik: "_none" }];
}

export async function generateMetadata({ params }: { params: Promise<{ cik: string }> }): Promise<Metadata> {
  const { cik } = await params;
  const v = investors().find(x => x.cik === cik);
  return v ? { title: `${v.person} (${v.fund}) portfolio`, description: `13F holdings of ${v.fund} for the quarter ending ${v.period}.` } : { title: "Investor not found" };
}

export default async function Page({ params }: { params: Promise<{ cik: string }> }) {
  const { cik } = await params;
  const v = investors().find(x => x.cik === cik);
  if (!v) notFound();
  // only the header fields: the holdings list is loaded fresh in the browser
  return <InvestorView cik={cik} initial={{ ...v, holdings: v.holdings.slice(0, 50) }} />;
}
