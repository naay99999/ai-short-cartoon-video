import { Badge } from "@/components/ui/badge";
import { GROUP_CLASS, GROUP_LABEL, type Group } from "@/lib/status";
import { cn } from "@/lib/utils";

export function StatusBadge({ group, count, className }: { group: Group; count?: number; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("border-transparent", GROUP_CLASS[group], className)}>
      {GROUP_LABEL[group]}
      {count !== undefined && ` ${count}`}
    </Badge>
  );
}
