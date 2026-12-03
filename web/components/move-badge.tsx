import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { MoveKind } from "@/lib/metrics";
import { cn } from "@/lib/utils";

/** Buy / sell / other. Never color alone: an arrow icon and the text say the same thing. */
export function MoveBadge({ kind, label, className }: { kind: MoveKind; label?: string; className?: string }) {
  const Icon = kind === "Buy" ? ArrowUpRight : kind === "Sell" ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
        kind === "Buy" && "bg-up-soft text-up",
        kind === "Sell" && "bg-down-soft text-down",
        kind === "Other" && "bg-secondary text-secondary-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label ?? kind}
    </span>
  );
}
