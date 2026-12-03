"use client";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { WeekPoint } from "@/lib/metrics";

const config = {
  buys: { label: "Buys", color: "var(--up)" },
  sells: { label: "Sells", color: "var(--down)" },
} satisfies ChartConfig;

const label = (w: string) => new Date(`${w}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Weekly Congress stock buys vs sells. The same numbers are listed in a visually hidden table for screen readers. */
export function ActivityChart({ data }: { data: WeekPoint[] }) {
  const recent = data.slice(-26);
  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto h-56 w-full" aria-hidden>
        <BarChart accessibilityLayer={false} data={recent} margin={{ left: 0, right: 4, top: 4 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={label} />
          <YAxis tickLine={false} axisLine={false} width={40} allowDecimals={false} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={v => `Week of ${label(String(v))}`} />} />
          <Bar dataKey="buys" stackId="a" fill="var(--color-buys)" radius={[0, 0, 4, 4]} />
          <Bar dataKey="sells" stackId="a" fill="var(--color-sells)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
      <figcaption className="mt-2 flex gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-up" aria-hidden />Buys</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-down" aria-hidden />Sells</span>
        <span>Last {recent.length} weeks, by trade date. Recent weeks fill in as disclosures arrive (up to 45 days late).</span>
      </figcaption>
      <table className="sr-only">
        <caption>Congress stock trades per week</caption>
        <thead><tr><th scope="col">Week of</th><th scope="col">Buys</th><th scope="col">Sells</th></tr></thead>
        <tbody>{recent.map(w => <tr key={w.week}><td>{label(w.week)}</td><td>{w.buys}</td><td>{w.sells}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

/** Tiny trend line for KPI cards (decorative: the KPI value carries the meaning). */
export function Sparkline({ values, tone = "up" }: { values: number[]; tone?: "up" | "down" }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1), w = 120, h = 28;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - (v / max) * (h - 2) - 1}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 h-7 w-full" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke={tone === "up" ? "var(--up)" : "var(--down)"} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
