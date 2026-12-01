import type { PlanCheck } from "@shorts/server/types";
import { Card, CardContent } from "@/components/ui/card";
import { KIND_LABEL } from "@/lib/plan";
import { cn } from "@/lib/utils";

/** Buffer, next-7-days mix vs the ACCOUNT.md `Plan:` target, and plan.py's warnings. */
export function PlanHealth({ check }: { check: PlanCheck }) {
  const low = check.ready_queued < check.settings.buffer;
  const mix = check.settings.mix;
  const rows: [string, number, number | undefined][] = [
    [KIND_LABEL.series, check.next7_mix.series ?? 0, mix.series],
    [KIND_LABEL.standalone, check.next7_mix.standalone ?? 0, mix.standalone],
    ["ขายของ (สปอนเซอร์ + ตะกร้า)", check.next7_mix.sale ?? 0, mix.sale],
  ];
  return (
    <div className="grid gap-3 md:grid-cols-[1fr_1fr_2fr]">
      <Card size="sm">
        <CardContent className="space-y-1">
          <p className="text-xs text-muted-foreground">คลิปพร้อมลงที่รอคิว</p>
          <p className={cn("text-2xl font-semibold tabular-nums", low ? "text-red-600" : "text-emerald-600")}>
            {check.ready_queued} <span className="text-base font-normal text-muted-foreground">/ {check.settings.buffer}</span>
          </p>
          <p className="text-xs text-muted-foreground">มีคลิปพร้อมต่อเนื่อง {check.ready_days_ahead} วันนับจากวันนี้</p>
        </CardContent>
      </Card>
      <Card size="sm">
        <CardContent className="space-y-1">
          <p className="text-xs text-muted-foreground">7 วันข้างหน้า (แผน / เป้าต่อสัปดาห์)</p>
          {rows.map(([label, n, target]) => (
            <p key={label} className="flex justify-between text-sm">
              <span>{label}</span>
              <span className={cn("tabular-nums", target !== undefined && n > target && "text-red-600")}>
                {n} / {target ?? "—"}
              </span>
            </p>
          ))}
        </CardContent>
      </Card>
      <Card size="sm">
        <CardContent className="space-y-1">
          <p className="text-xs text-muted-foreground">ต้องจัดการ</p>
          {check.warnings.length ? (
            <ul className="max-h-32 space-y-0.5 overflow-y-auto text-sm">
              {check.warnings.map((w) => (
                <li key={w} className="text-amber-700 dark:text-amber-300">
                  • {w}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-600">ไม่มีอะไรค้าง</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
