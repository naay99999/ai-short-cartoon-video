import { ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";

const KEY = "fold:";

function readClosed(id: string): boolean {
  try {
    return localStorage.getItem(KEY + id) === "1";
  } catch {
    return false;
  }
}

function writeClosed(id: string, closed: boolean) {
  try {
    if (closed) localStorage.setItem(KEY + id, "1");
    else localStorage.removeItem(KEY + id);
  } catch {
    // storage blocked: the fold just isn't remembered
  }
}

/** A titled group of cards that folds; the folded state is remembered per `id` in this browser. */
export function FoldGroup({ id, title, count, children }: { id: string; title: string; count: string; children: ReactNode }) {
  const [open, setOpen] = useState(() => !readClosed(id));
  return (
    <details
      open={open}
      onToggle={(e) => {
        const next = e.currentTarget.open;
        if (next === open) return;
        setOpen(next);
        writeClosed(id, !next);
      }}
      className="group"
    >
      <summary className="flex cursor-pointer list-none items-baseline gap-2 py-1 text-[15px] font-semibold select-none [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 shrink-0 self-center text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
        {title}
        <span className="text-[13px] font-normal text-muted-foreground">{count}</span>
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  );
}
