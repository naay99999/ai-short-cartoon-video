import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { ErrorBox } from "@/components/ErrorBox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useWeek } from "@/lib/api";
import { fmtNum, KIND_CLASS, KIND_LABEL, mondayOf, PLATFORM_LABEL, STATE_LABEL } from "@/lib/plan";
import { cn } from "@/lib/utils";

/** One week (Mon-Sun) from plan.py week: done vs plan, numbers per clip, best/lowest ER, tests, next week. */
export function WeekView({ account, monday, onMonday }: { account: string; monday: string; onMonday: (m: string) => void }) {
  const q = useWeek(account, monday);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" aria-label="สัปดาห์ก่อน" onClick={() => onMonday(mondayOf(monday, -1))}>
          <ChevronLeftIcon />
        </Button>
        <Button size="icon" variant="outline" aria-label="สัปดาห์ถัดไป" onClick={() => onMonday(mondayOf(monday, 1))}>
          <ChevronRightIcon />
        </Button>
        <span className="text-sm">{q.data?.week.replace("..", " – ") ?? monday}</span>
      </div>
      {q.error ? (
        <ErrorBox error={q.error} />
      ) : q.isPending ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card size="sm">
              <CardContent>
                <p className="text-xs text-muted-foreground">ลงแล้ว / ตามแผน</p>
                <p className="text-2xl font-semibold tabular-nums">
                  {q.data.posted} / {q.data.planned}
                </p>
                <p className="text-xs text-muted-foreground">
                  {Object.entries(q.data.posted_mix)
                    .filter(([, n]) => n)
                    .map(([k, n]) => `${KIND_LABEL[k as keyof typeof KIND_LABEL] ?? k} ${n}`)
                    .join(" · ") || "—"}
                </p>
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="space-y-1 text-sm">
                <p className="text-xs text-muted-foreground">ER สูงสุด / ต่ำสุด</p>
                <p>{q.data.best_er ? `${q.data.best_er[0]}% · ${q.data.best_er[1]} (${PLATFORM_LABEL[q.data.best_er[2]] ?? q.data.best_er[2]})` : "ยังไม่มีตัวเลข"}</p>
                {q.data.worst_er && q.data.worst_er !== q.data.best_er && (
                  <p className="text-muted-foreground">
                    {q.data.worst_er[0]}% · {q.data.worst_er[1]} ({PLATFORM_LABEL[q.data.worst_er[2]] ?? q.data.worst_er[2]})
                  </p>
                )}
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="text-sm">
                <p className="text-xs text-muted-foreground">สัปดาห์ถัดไป</p>
                <p>
                  {q.data.next_week.slots} ช่อง · พร้อมลง {q.data.next_week.ready}
                </p>
                {!!q.data.next_week.empty_days.length && (
                  <p className="text-red-600">ว่าง: {q.data.next_week.empty_days.map((d) => d.slice(5)).join(", ")}</p>
                )}
              </CardContent>
            </Card>
          </div>
          <div className="space-y-1.5">
            {q.data.clips.map((c) => (
              <div key={c.slug} className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm">
                <span className="tabular-nums text-muted-foreground">{c.date.slice(5)}</span>
                <Badge variant="secondary" className={cn("border-transparent", KIND_CLASS[c.kind])}>
                  {KIND_LABEL[c.kind]}
                </Badge>
                <Link to="/$account/$slug" params={{ account, slug: c.slug }} className="font-medium hover:underline">
                  {c.title || c.slug}
                </Link>
                <span className="text-xs text-muted-foreground">{STATE_LABEL[c.state]}</span>
                <span className="ml-auto text-xs tabular-nums">
                  {Object.entries(c.platforms)
                    .map(([p, n]) => `${PLATFORM_LABEL[p] ?? p} ${fmtNum(n.views)} วิว · ER ${fmtNum(n.er, 1)}`)
                    .join("  |  ") || "ยังไม่มีตัวเลข"}
                </span>
                {c.test && <p className="w-full text-xs text-muted-foreground">ทดสอบ: {c.test}</p>}
              </div>
            ))}
            {!q.data.clips.length && <p className="py-6 text-center text-sm text-muted-foreground">สัปดาห์นี้ไม่มีคลิปในแผน</p>}
          </div>
        </>
      )}
    </div>
  );
}
