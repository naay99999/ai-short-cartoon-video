import { Link } from "@tanstack/react-router";
import type { PlanCheck } from "@shorts/server/types";
import { KIND_LABEL, planWarnings } from "@/lib/plan";

/** One plain status sentence (queue vs buffer, next-7-days mix vs target), then what needs doing as a list. */
export function PlanHealth({ account, check }: { account: string; check: PlanCheck }) {
  const mix = check.settings.mix;
  const mixText = (
    [
      [KIND_LABEL.series, check.next7_mix.series ?? 0, mix.series],
      [KIND_LABEL.standalone, check.next7_mix.standalone ?? 0, mix.standalone],
      ["ขายของ", check.next7_mix.sale ?? 0, mix.sale],
    ] as [string, number, number | undefined][]
  )
    .filter(([, n, target]) => n > 0 || target !== undefined)
    .map(([label, n, target]) => `${label} ${n}${target !== undefined ? `/${target}` : ""}`)
    .join(" · ");
  const warnings = planWarnings(check.warnings);

  return (
    <div className="max-w-[90ch] space-y-3">
      <p className="text-[15px]">
        คลิปพร้อมลงในคิว{" "}
        <span className="font-semibold tabular-nums">
          {check.ready_queued} จากเป้า {check.settings.buffer}
        </span>
        {check.ready_days_ahead > 0 ? ` · พร้อมต่อเนื่อง ${check.ready_days_ahead} วัน` : " · พรุ่งนี้ยังไม่มีคลิปพร้อมลง"}
        <span className="text-muted-foreground"> · 7 วันข้างหน้า {mixText}</span>
      </p>
      {warnings.length === 0 && check.unplanned_ready.length === 0 ? (
        <p className="text-[15px] text-ok">ไม่มีอะไรต้องจัดการ</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-[15px] marker:text-muted-foreground">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
          {check.unplanned_ready.length > 0 && (
            <li>
              พร้อมลงแต่ยังไม่อยู่ในแผน {check.unplanned_ready.length} คลิป:{" "}
              {check.unplanned_ready.map((slug, i) => (
                <span key={slug}>
                  {i > 0 && ", "}
                  <Link to="/$account/$slug" params={{ account, slug }} className="underline decoration-border hover:decoration-foreground">
                    {slug}
                  </Link>
                </span>
              ))}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
