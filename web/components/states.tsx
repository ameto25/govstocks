"use client";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState({ rows = 6, label = "Loading data" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string | null; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/40 bg-down-soft p-5">
      <div className="flex items-center gap-2 font-medium text-down">
        <AlertTriangle className="size-4" aria-hidden /> The data did not load.
      </div>
      {message && <p className="font-mono text-xs text-muted-foreground">{message}</p>}
      <Button variant="outline" onClick={onRetry}><RefreshCw className="size-4" aria-hidden /> Retry</Button>
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      <Inbox className="size-5" aria-hidden />
      {children}
    </div>
  );
}
