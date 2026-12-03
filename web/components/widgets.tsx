import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Robinhood-style widget shell: rounded card, small caps title, optional action on the right. */
export function Widget({ title, action, children, className, id }: { title: string; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={headingId} className={cn("rounded-2xl border bg-card p-4 text-card-foreground shadow-sm sm:p-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={headingId} className="text-sm font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function KpiCard({ label, value, sub, tone, children }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "up" | "down"; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border bg-card p-4 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("num font-mono text-xl font-semibold tracking-tight sm:text-2xl", tone === "up" && "text-up", tone === "down" && "text-down")}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      {children}
    </div>
  );
}

export function PageHeader({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
