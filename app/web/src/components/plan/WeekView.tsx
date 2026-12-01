import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { ErrorBox } from "@/components/ErrorBox";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useWeek } from "@/lib/api";
import { fmtNum, KIND_LABEL, mondayOf, PLATFORM_LABEL, STATE_LABEL } from "@/lib/plan";

/** One week (Mon-Sun) from plan.py week: done vs plan, numbers per clip, best/lowest ER, tests, next week. */
export function WeekView({ account, monday, onMonday }: { account: string; monday: string; onMonday: (m: string) => void }) {
  const q = useWeek(account, monday);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" aria-label="สัปดาห์ก่อน" onClick={() => onMonday(mondayOf(monday, -1))}>
          <ChevronLeftIcon />
        </Button>
        <Button size="icon" variant="outline" aria-label="สัปดาห์ถัดไป" onClick={() => onMonday(mondayOf(monday, 1))}>
          <ChevronRightIcon />
        </Button>
        <span className="text-[15px] font-medium">{q.data?.week.replace("..", " – ") ?? monday}</span>
      </div>
      {q.error ? (
        <ErrorBox error={q.error} />
      ) : q.isPending ? (
        <Skeleton className="h-48 rounded-lg" />
      ) : (
        <>
          <div className="grid divide-y rounded-lg border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="space-y-1 p-5">
              <p className="text-[13px] text-muted-foreground">ลงแล้ว / ตามแผน</p>
              <p className="text-[28px] font-semibold leading-tight tabular-nums">
                {q.data.posted}
                <span className="text-[15px] font-normal text-muted-foreground"> / {q.data.planned}</span>
              </p>
              <p className="text-[13px] text-muted-foreground">
                {Object.entries(q.data.posted_mix)
                  .filter(([, n]) => n)
                  .map(([k, n]) => `${KIND_LABEL[k as keyof typeof KIND_LABEL] ?? k} ${n}`)
                  .join(" · ") || "—"}
              </p>
            </div>
            <div className="space-y-1 p-5 text-[15px]">
              <p className="text-[13px] text-muted-foreground">ER สูงสุด / ต่ำสุด</p>
              <p>{q.data.best_er ? `${q.data.best_er[0]}% · ${q.data.best_er[1]} (${PLATFORM_LABEL[q.data.best_er[2]] ?? q.data.best_er[2]})` : "ยังไม่มีตัวเลข"}</p>
              {q.data.worst_er && q.data.worst_er !== q.data.best_er && (
                <p className="text-muted-foreground">
                  {q.data.worst_er[0]}% · {q.data.worst_er[1]} ({PLATFORM_LABEL[q.data.worst_er[2]] ?? q.data.worst_er[2]})
                </p>
              )}
            </div>
            <div className="space-y-1 p-5 text-[15px]">
              <p className="text-[13px] text-muted-foreground">สัปดาห์ถัดไป</p>
              <p>
                {q.data.next_week.slots} คลิปในแผน · พร้อมลง {q.data.next_week.ready}
              </p>
              {!!q.data.next_week.empty_days.length && <p className="font-semibold">ว่าง {q.data.next_week.empty_days.length} วัน</p>}
            </div>
          </div>
          <ul className="divide-y rounded-lg border bg-card">
            {q.data.clips.map((c) => (
              <li key={c.slug} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-[15px]">
                <span className="w-14 shrink-0 text-[13px] tabular-nums text-muted-foreground">{c.date.slice(5)}</span>
                <Link to="/$account/$slug" params={{ account, slug: c.slug }} className="font-medium hover:underline">
                  {c.title || c.slug}
                </Link>
                <span className="text-[13px] text-muted-foreground">
                  {KIND_LABEL[c.kind]} · {STATE_LABEL[c.state]}
                </span>
                <span className="ml-auto text-[13px] tabular-nums text-muted-foreground">
                  {Object.entries(c.platforms)
                    .map(([p, n]) => `${PLATFORM_LABEL[p] ?? p} ${fmtNum(n.views)} วิว · ER ${n.er === null ? "—" : `${fmtNum(n.er, 1)}%`}`)
                    .join("   ") || "ยังไม่มีตัวเลข"}
                </span>
                {c.test && <p className="w-full pl-[4.25rem] text-[13px] text-muted-foreground">ทดสอบ: {c.test}</p>}
              </li>
            ))}
            {!q.data.clips.length && <li className="py-8 text-center text-[15px] text-muted-foreground">สัปดาห์นี้ไม่มีคลิปในแผน</li>}
          </ul>
        </>
      )}
    </div>
  );
}
