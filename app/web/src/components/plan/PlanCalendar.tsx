import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { PlanView, Slot } from "@shorts/server/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMoveSlot } from "@/lib/api";
import {
  calendarWeeks,
  KIND_CLASS,
  KIND_LABEL,
  PLATFORM_LABEL,
  slotsByDate,
  slotWhen,
  STATE_CLASS,
  STATE_LABEL,
  WEEKDAYS,
} from "@/lib/plan";
import { cn } from "@/lib/utils";

const today = () => new Date().toLocaleDateString("sv-SE"); // local YYYY-MM-DD

function SlotCard({ account, s, onDragStart }: { account: string; s: Slot; onDragStart: () => void }) {
  return (
    <div
      draggable={s.state !== "posted"}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", slotWhen(s));
        onDragStart();
      }}
      className={cn(
        "space-y-1 rounded-md border border-l-4 bg-card p-1.5 text-xs shadow-xs",
        STATE_CLASS[s.state],
        s.state !== "posted" && "cursor-grab active:cursor-grabbing",
      )}
      title={[s.note, s.test && `ทดสอบ: ${s.test}`, s.product && `สินค้า: ${s.product}`].filter(Boolean).join("\n")}
    >
      <div className="flex items-center gap-1">
        <span className="font-medium tabular-nums">{s.time || "--:--"}</span>
        <Badge variant="secondary" className={cn("h-4 border-transparent px-1.5 text-[10px]", KIND_CLASS[s.kind])}>
          {KIND_LABEL[s.kind]}
        </Badge>
      </div>
      {s.slug ? (
        <Link to="/$account/$slug" params={{ account, slug: s.slug }} className="line-clamp-2 hover:underline">
          {s.title || s.slug}
        </Link>
      ) : (
        <p className="line-clamp-2 text-muted-foreground">{s.title || "ยังไม่ได้เลือกคลิป"}</p>
      )}
      <p className="text-[10px] text-muted-foreground">
        {STATE_LABEL[s.state]}
        {s.state === "in production" && s.clip.stage ? ` · ${s.clip.stage}` : ""}
        {s.platforms.length ? ` · ${s.platforms.map((p) => PLATFORM_LABEL[p] ?? p).join(" ")}` : ""}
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

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" aria-label="สัปดาห์ก่อน" onClick={() => onShift(-1)}>
          <ChevronLeftIcon />
        </Button>
        <Button size="icon" variant="outline" aria-label="สัปดาห์ถัดไป" onClick={() => onShift(1)}>
          <ChevronRightIcon />
        </Button>
        <span className="text-sm text-muted-foreground">
          {weeks[0]![0]} – {weeks.at(-1)!.at(-1)} · ลากการ์ดไปวางวันอื่นเพื่อย้าย (คลิปที่ลงแล้วย้ายไม่ได้)
        </span>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[840px] grid-cols-7 gap-1.5">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-1 text-xs font-medium text-muted-foreground">
              {d}
            </div>
          ))}
          {weeks.flat().map((date) => {
            const slots = by.get(date) ?? [];
            const past = date < now;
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
                  "min-h-28 space-y-1 rounded-lg border p-1.5",
                  past && "bg-muted/40",
                  date === now && "ring-2 ring-primary",
                  over === date && "bg-primary/10",
                  !slots.length && !past && "border-dashed border-red-300 dark:border-red-900",
                )}
              >
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span className={cn(date === now && "font-semibold text-foreground")}>{date.slice(5)}</span>
                  {!slots.length && !past && <span className="text-red-500">ว่าง</span>}
                </div>
                {slots.map((s) => (
                  <SlotCard key={slotWhen(s) + s.slug} account={account} s={s} onDragStart={() => setDragging(true)} />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
