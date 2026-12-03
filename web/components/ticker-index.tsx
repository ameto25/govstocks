"use client";
// Which tickers have a /ticker page, so TickerLink never links to a page that wasn't built.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useDataset } from "@/lib/data";
import { pageTickers } from "@/lib/metrics";

const TickerIndex = createContext<Set<string>>(new Set());

export function TickerIndexProvider({ children }: { children: ReactNode }) {
  const d = useDataset();
  const set = useMemo(() => new Set(pageTickers(d)), [d]);
  return <TickerIndex.Provider value={set}>{children}</TickerIndex.Provider>;
}

export const useHasTickerPage = (t: string) => useContext(TickerIndex).has(t);
