"use client";
// Loads data/*.json in the browser and keeps it fresh: meta.json is checked every minute and a data
// file is downloaded again only when its source's lastOkAt changes (same logic as the old app/index.html).
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { dataUrl } from "./paths";
import type { CongressFile, Dataset, InsidersFile, InvestorsFile, Meta, SourceName } from "./types";

async function getJson<T>(file: string, version: string): Promise<T> {
  const r = await fetch(`${dataUrl(file)}?v=${encodeURIComponent(version)}`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
  return (await r.json()) as T;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: 2, refetchOnWindowFocus: false } } }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function useMeta() {
  return useQuery({
    queryKey: ["meta"],
    queryFn: () => getJson<Meta>("meta.json", String(Date.now())),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 0,
  });
}

function useSource<T>(source: SourceName, file: string, meta: Meta | undefined) {
  const version = meta?.sources[source]?.lastOkAt ?? null;
  return useQuery({
    queryKey: ["data", file, version],
    queryFn: () => getJson<T>(file, version ?? "none"),
    enabled: !!version,
    placeholderData: prev => prev,
  });
}

export type LoadState = "loading" | "ready" | "error" | "empty";

export interface DatasetState extends Dataset {
  state: LoadState;
  error: string | null;
  retry: () => void;
}

/** The whole dataset; each file is null until it loads. */
export function useDataset(): DatasetState {
  const meta = useMeta();
  const congress = useSource<CongressFile>("house", "congress.json", meta.data);
  const insiders = useSource<InsidersFile>("insiders", "insiders.json", meta.data);
  const investors = useSource<InvestorsFile>("investors", "investors.json", meta.data);
  const parts = [congress, insiders, investors];
  const failed = [meta, ...parts].find(q => q.isError);
  const anyData = parts.some(q => q.data);
  const state: LoadState = failed && !anyData ? "error" : meta.data && !Object.keys(meta.data.sources).length ? "empty"
    : parts.every(q => q.data || !q.isEnabled) && meta.data ? "ready" : anyData ? "ready" : "loading";
  return {
    meta: meta.data ?? null,
    congress: congress.data ?? null,
    insiders: insiders.data ?? null,
    investors: investors.data ?? null,
    state,
    error: failed ? (failed.error as Error).message : null,
    retry: () => { void meta.refetch(); parts.forEach(q => q.isError && void q.refetch()); },
  };
}
