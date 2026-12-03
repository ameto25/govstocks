"use client";
import { useEffect, useState } from "react";
import { useMeta } from "@/lib/data";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Updated 4 min ago" pill. The details are in visible text (not only a tooltip) for touch and keyboard users. */
export function LiveStatus() {
  const meta = useMeta();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const sources = meta.data ? Object.entries(meta.data.sources) : [];
  const failed = sources.filter(([, s]) => s?.status !== "ok").map(([k]) => k);
  const state = meta.isError ? "down" : !meta.data ? "loading" : failed.length ? "partial" : "ok";
  const text = state === "down" ? "Data unavailable" : state === "loading" ? "Connecting…"
    : `Updated ${relativeTime(meta.data!.generatedAt, now)}` + (failed.length ? ` · ${failed.join(", ")} delayed` : "");
  return (
    <p role="status" aria-live="polite" className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
      <span aria-hidden className={cn("size-2 rounded-full", state === "ok" && "bg-up motion-safe:animate-pulse", state === "partial" && "bg-warn", state === "down" && "bg-down", state === "loading" && "bg-muted-foreground")} />
      <span className="num">{text}</span>
    </p>
  );
}
