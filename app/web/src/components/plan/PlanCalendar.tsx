import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { PlanView, Slot } from "@shorts/server/types";
import { Button } from "@/components/ui/button";
import { useMoveSlot } from "@/lib/api";
import {
  calendarWeeks,
  KIND_LABEL,
  PLATFORM_LABEL,
  slotsByDate,
  slotWhen,
  STATE_TONE,
  STATE_LABEL,
  WEEKDAYS,
} from "@/lib/plan";
import { cn } from "@/lib/utils";

const today = () => new Date().toLocaleDateString("sv-SE"); // local YYYY-MM-DD
/** an empty day this close is urgent; later gaps stay quiet */
const URGENT_DAYS = 3;
const addDays = (d: string, n: number) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const dayLabel = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" });

function SlotRow({ account, s, late, onDragStart }: { account: string; s: Slot; late: boolean; onDragStart: () => void }) {
  const movable = s.state !== "posted";
  const details = [s.note, s.test && `ทดสอบ: ${s.test}`, s.product && `สินค้า: ${s.product}`].filter(Boolean).join(" · ");
  return (
    <div
      draggable={movable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", slotWhen(s));
        onDragStart();
      }}
      className={cn("space-y-0.5 rounded-md bg-muted/60 px-2 py-1.5 text-[13px]", movable && "cursor-grab active:cursor-grabbing")}
      title={details || undefined}
    >
      <p className="flex items-baseline gap-1.5">
        <span className="font-semibold tabular-nums">{s.time || "--:--"}</span>
        <span className="text-muted-foreground">{KIND_LABEL[s.kind]}</span>
      </p>
      {s.slug ? (
        <Link to="/$account/$slug" params={{ account, slug: s.slug }} className="line-clamp-2 leading-snug hover:underline">
          {s.title || s.slug}
        </Link>
      ) : (
        <p className="line-clamp-2 leading-snug text-muted-foreground">{s.title || "ยังไม่ได้เลือกคลิป"}</p>
      )}
      <p className={late ? "text-warn" : STATE_TONE[s.state]}>
        {late ? "เลยวันแล้ว ยังไม่ได้ลง" : STATE_LABEL[s.state]}
        {s.platforms.length > 0 && <span className="text-muted-foreground"> · {s.platforms.map((p) => PLATFORM_LABEL[p] ?? p).join(" ")}</span>}
      </p>
    </div>
  );
}

export function PlanCalendar({
  account,
  view,
  from,
  onShift,
}: {
  account: string;
  view: PlanView;
  from: string;
  onShift: (weeks: number) => void;
}) {
  const move = useMoveSlot(account);
  const [dragging, setDragging] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const by = slotsByDate(view.calendar.slots);
  const now = today();
  const weeks = calendarWeeks(from, 28);

  const drop = (date: string, src: string) => {
    setOver(null);
    setDragging(false);
    if (!src || src.startsWith(date)) return;
    move.mutate(
      { from: src, to: date },
      {
        onSuccess: () => toast.success(`ย้ายไป ${date} แล้ว (ถ้าวันนั้นมีคลิปอยู่ จะสลับกัน)`),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  const urgentUntil = addDays(now, URGENT_DAYS);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1">
          <Button size="icon" variant="outline" aria-label="สัปดาห์ก่อน" onClick={() => onShift(-1)}>
            <ChevronLeftIcon />
          </Button>
          <Button size="icon" variant="outline" aria-label="สัปดาห์ถัดไป" onClick={() => onShift(1)}>
            <ChevronRightIcon />
          </Button>
        </div>
        <span className="text-[15px] font-medium">
          {dayLabel(weeks[0]![0]!)} – {dayLabel(weeks.at(-1)!.at(-1)!)}
        </span>
        <span className="text-[13px] text-muted-foreground">ลากคลิปไปวางวันอื่นเพื่อย้าย ถ้าวันนั้นมีคลิปอยู่จะสลับกัน</span>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[880px] grid-cols-7 overflow-hidden rounded-lg border bg-card">
          {WEEKDAYS.map((d) => (
            <div key={d} className="border-b px-2.5 py-2 text-[13px] text-muted-foreground">
              {d}
            </div>
          ))}
          {weeks.flat().map((date, i) => {
            const slots = by.get(date) ?? [];
            const past = date < now;
            const urgent = !slots.length && !past && date <= urgentUntil;
            return (
              <div
                key={date}
                onDragOver={(e) => {
                  if (!dragging || past) return;
                  e.preventDefault();
                  setOver(date);
                }}
                onDragLeave={() => setOver((o) => (o === date ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!past) drop(date, e.dataTransfer.getData("text/plain"));
                }}
                className={cn(
                  "min-h-32 space-y-1.5 p-2",
                  i % 7 !== 6 && "border-r",
                  i < 21 && "border-b",
                  past && "bg-muted/40",
                  over === date && "bg-selected",
                )}
              >
                <div className="flex items-baseline justify-between text-[13px]">
                  <span
                    className={cn(
                      "tabular-nums",
                      date === now ? "rounded bg-foreground px-1.5 font-semibold text-background" : past ? "text-muted-foreground" : "",
                    )}
                  >
                    {Number(date.slice(8))}
                  </span>
                  {!slots.length && !past && <span className={urgent ? "font-semibold text-foreground" : "text-muted-foreground"}>ว่าง</span>}
                </div>
                {slots.map((s) => (
                  <SlotRow
                    key={slotWhen(s) + s.slug}
                    account={account}
                    s={s}
                    late={past && s.state === "ready"}
                    onDragStart={() => setDragging(true)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
