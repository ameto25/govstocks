"use client";
import { Search } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const control = "h-9 rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";

export function FilterBar({ children }: { children: ReactNode }) {
  return <div role="search" className="mb-4 flex flex-wrap items-end gap-3">{children}</div>;
}

export function SearchField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const id = useId();
  return (
    <div className="flex min-w-56 flex-1 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input id={id} type="search" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} className={cn(control, "w-full pl-9")} />
      </div>
    </div>
  );
}

export function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">{label}</label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)} className={cn(control, "pr-8")}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
