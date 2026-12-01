import { GROUP_LABEL, GROUP_TEXT, type Group } from "@/lib/status";
import { cn } from "@/lib/utils";

/** A status as a word in its tone (see GROUP_TEXT), with an optional count. */
export function StatusBadge({ group, count, className }: { group: Group; count?: number; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap", GROUP_TEXT[group], className)}>
      {GROUP_LABEL[group]}
      {count !== undefined && <span className="ml-1 tabular-nums">{count}</span>}
    </span>
  );
}
