"use client";
import { ExternalLink as ExternalIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { safeUrl } from "@/lib/format";
import { tickerSlug } from "@/lib/metrics";
import { useHasTickerPage } from "@/components/ticker-index";
import { cn } from "@/lib/utils";

/** Link to a source document. Only https URLs are rendered as links; opens in a new tab safely. */
export function ExternalLink({ href, children, className, label }: { href: string; children: ReactNode; className?: string; label?: string }) {
  const url = safeUrl(href);
  if (!url) return <span className={className}>{children}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring", className)}
    >
      {children}
      {/* the accessible name starts with the visible text (WCAG 2.5.3), then adds context */}
      <span className="sr-only">{label ? `: ${label}` : ""} (opens in a new tab)</span>
      <ExternalIcon className="size-3" aria-hidden />
    </a>
  );
}

export function TickerLink({ ticker, className }: { ticker: string; className?: string }) {
  const hasPage = useHasTickerPage(ticker);
  if (!ticker) return null;
  const cls = "font-mono text-[0.8rem] font-semibold tracking-tight";
  if (!hasPage) return <span className={cn(cls, className)}>{ticker}</span>;
  return (
    <Link
      href={`/ticker/${tickerSlug(ticker)}/`}
      className={cn("rounded font-mono text-[0.8rem] font-semibold tracking-tight text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring", className)}
    >
      {ticker}
    </Link>
  );
}

export function PersonLink({ href, children, className }: { href: string | null; children: ReactNode; className?: string }) {
  if (!href) return <span className={cn("font-medium", className)}>{children}</span>;
  return (
    <Link href={href} className={cn("font-medium underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring", className)}>
      {children}
    </Link>
  );
}
