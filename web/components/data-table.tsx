"use client";
// Accessible sortable table: real <button>s in the headers, aria-sort on the sorted column,
// a caption for screen readers, and "Show more" paging instead of rendering thousands of rows.
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Present = sortable by this value. */
  sortValue?: (row: T) => string | number;
  align?: "left" | "right";
  className?: string;
  /** Hidden below the sm breakpoint to keep phone tables short. */
  hideOnMobile?: boolean;
}

export function DataTable<T>({
  rows, columns, caption, rowKey, initialSort, pageSize = 50, empty = "No rows match.",
}: {
  rows: T[];
  columns: Column<T>[];
  caption: string;
  rowKey: (row: T, i: number) => string;
  initialSort?: { id: string; dir: "asc" | "desc" };
  pageSize?: number;
  empty?: ReactNode;
}) {
  const [sort, setSort] = useState(initialSort ?? null);
  const [limit, setLimit] = useState(pageSize);
  const sorted = useMemo(() => {
    const col = sort && columns.find(c => c.id === sort.id);
    if (!col?.sortValue) return rows;
    const f = col.sortValue, d = sort!.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => { const x = f(a), y = f(b); return (x > y ? 1 : x < y ? -1 : 0) * d; });
  }, [rows, columns, sort]);
  const shown = sorted.slice(0, limit);

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-4 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{caption}{sort ? `, sorted by ${columns.find(c => c.id === sort.id)?.header} ${sort.dir === "asc" ? "ascending" : "descending"}` : ""}</caption>
          <thead>
            <tr>
              {columns.map(c => {
                const active = sort?.id === c.id;
                const ariaSort = active ? (sort!.dir === "asc" ? "ascending" : "descending") : c.sortValue ? "none" : undefined;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn("sticky top-0 border-b bg-card px-3 py-2 text-xs font-medium text-muted-foreground first:pl-4 last:pr-4 sm:first:pl-3 sm:last:pr-3", c.align === "right" ? "text-right" : "text-left", c.hideOnMobile && "hidden sm:table-cell")}
                  >
                    {c.sortValue ? (
                      <button
                        type="button"
                        onClick={() => setSort(active ? { id: c.id, dir: sort!.dir === "asc" ? "desc" : "asc" } : { id: c.id, dir: "desc" })}
                        className={cn("inline-flex min-h-6 items-center gap-1 rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", active && "text-foreground", c.align === "right" && "flex-row-reverse")}
                      >
                        {c.header}
                        {active ? (sort!.dir === "asc" ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />) : <ArrowUpDown className="size-3 opacity-50" aria-hidden />}
                      </button>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {shown.length ? shown.map((r, i) => (
              <tr key={rowKey(r, i)} className="group">
                {columns.map(c => (
                  <td key={c.id} className={cn("border-b px-3 py-2.5 align-top first:pl-4 last:pr-4 group-hover:bg-muted/50 sm:first:pl-3 sm:last:pr-3", c.align === "right" && "num text-right", c.hideOnMobile && "hidden sm:table-cell", c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            )) : (
              <tr><td colSpan={columns.length} className="px-3 py-10 text-center text-sm text-muted-foreground">{empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite">Showing {shown.length.toLocaleString("en-US")} of {sorted.length.toLocaleString("en-US")}</span>
        {sorted.length > limit && <Button variant="outline" size="sm" onClick={() => setLimit(l => l + pageSize * 2)}>Show more</Button>}
      </div>
    </div>
  );
}
