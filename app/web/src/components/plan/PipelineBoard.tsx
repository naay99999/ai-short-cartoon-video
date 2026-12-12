import { Link } from "@tanstack/react-router";
import type { Slot, VideoCard } from "@shorts/server/types";
import { StatusBadge } from "@/components/StatusBadge";
import { KIND_LABEL } from "@/lib/plan";
import { stageInfo } from "@/lib/stage";
import { GROUPS } from "@/lib/status";

const POSTED_SHOWN = 8;
const dayLabel = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" });

/** Every clip of the account by production group, with its planned day and kind from plan.csv. */
export function PipelineBoard({ account, videos, slots }: { account: string; videos: VideoCard[]; slots: Slot[] }) {
  const slotOf = new Map<string, Slot>();
  for (const s of slots) if (s.slug && (!slotOf.has(s.slug) || s.date > slotOf.get(s.slug)!.date)) slotOf.set(s.slug, s);
  const key = (v: VideoCard) => slotOf.get(v.slug)?.date ?? "9999";
  return (
    <div className="grid gap-x-8 gap-y-10 md:grid-cols-4">
      {GROUPS.filter((g) => g !== "shelved").map((g) => {
        let list = videos.filter((v) => v.group === g).sort((a, b) => key(a).localeCompare(key(b)));
        const total = list.length;
        if (g === "posted") list = list.reverse().slice(0, POSTED_SHOWN);
        return (
          <section key={g} className="min-w-0">
            <h3 className="flex items-baseline gap-2 border-b pb-2 text-[15px]">
              <StatusBadge group={g} count={total} />
              {g === "posted" && total > POSTED_SHOWN && <span className="ml-auto text-[13px] text-muted-foreground">ล่าสุด {POSTED_SHOWN}</span>}
            </h3>
            <ul className="divide-y">
              {list.map((v) => {
                const s = slotOf.get(v.slug);
                const unplanned = !s && (g === "approved" || g === "review");
                return (
                  <li key={v.slug}>
                    <Link to="/$account/$slug" params={{ account, slug: v.slug }} className="block space-y-0.5 py-2.5 hover:bg-accent">
                      <p className="line-clamp-2 text-[15px] leading-snug">{v.title}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {s ? `${dayLabel(s.date)} · ${KIND_LABEL[s.kind]}` : <span className={unplanned ? "font-semibold text-foreground" : ""}>ยังไม่อยู่ในแผน</span>}
                        {g === "progress" && ` · ขั้น${stageInfo(v.pipeline).label}`}
                      </p>
                    </Link>
                  </li>
                );
              })}
              {!list.length && <li className="py-4 text-[13px] text-muted-foreground">ไม่มี</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
