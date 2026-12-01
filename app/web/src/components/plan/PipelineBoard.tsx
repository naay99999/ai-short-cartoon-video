import { Link } from "@tanstack/react-router";
import type { Slot, VideoCard } from "@shorts/server/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { KIND_CLASS, KIND_LABEL } from "@/lib/plan";
import { GROUPS } from "@/lib/status";
import { cn } from "@/lib/utils";

const POSTED_SHOWN = 8;

/** Every clip of the account by production group, with its planned day and kind from plan.csv. */
export function PipelineBoard({ account, videos, slots }: { account: string; videos: VideoCard[]; slots: Slot[] }) {
  const slotOf = new Map<string, Slot>();
  for (const s of slots) if (s.slug && (!slotOf.has(s.slug) || s.date > slotOf.get(s.slug)!.date)) slotOf.set(s.slug, s);
  const key = (v: VideoCard) => slotOf.get(v.slug)?.date ?? "9999";
  return (
    <div className="grid gap-3 md:grid-cols-4">
      {GROUPS.map((g) => {
        let list = videos.filter((v) => v.group === g).sort((a, b) => key(a).localeCompare(key(b)));
        if (g === "posted") list = list.reverse().slice(0, POSTED_SHOWN);
        const total = videos.filter((v) => v.group === g).length;
        return (
          <div key={g} className="space-y-2 rounded-xl bg-muted/40 p-2">
            <div className="flex items-center justify-between">
              <StatusBadge group={g} count={total} />
              {g === "posted" && total > POSTED_SHOWN && <span className="text-xs text-muted-foreground">ล่าสุด {POSTED_SHOWN}</span>}
            </div>
            {list.map((v) => {
              const s = slotOf.get(v.slug);
              const unplanned = !s && (g === "approved" || g === "review");
              return (
                <Link
                  key={v.slug}
                  to="/$account/$slug"
                  params={{ account, slug: v.slug }}
                  className={cn("block space-y-1 rounded-lg border bg-card p-2 text-sm hover:bg-accent", unplanned && "border-amber-400")}
                >
                  <p className="line-clamp-2 font-medium">{v.title}</p>
                  <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    {s ? (
                      <>
                        <span className="tabular-nums">{s.date.slice(5)}</span>
                        <Badge variant="secondary" className={cn("h-4 border-transparent px-1.5 text-[10px]", KIND_CLASS[s.kind])}>
                          {KIND_LABEL[s.kind]}
                        </Badge>
                      </>
                    ) : (
                      <span className={cn(unplanned && "text-amber-700 dark:text-amber-300")}>ยังไม่ลงแผน</span>
                    )}
                    {g === "progress" && "stage" in v.pipeline && <span>· {v.pipeline.stage}</span>}
                  </div>
                </Link>
              );
            })}
            {!list.length && <p className="py-4 text-center text-xs text-muted-foreground">ว่าง</p>}
          </div>
        );
      })}
    </div>
  );
}
