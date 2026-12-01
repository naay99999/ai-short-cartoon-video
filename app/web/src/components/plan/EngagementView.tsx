import { Link } from "@tanstack/react-router";
import type { Engagement } from "@shorts/server/types";
import { barPct, fmtNum, PLATFORM_LABEL } from "@/lib/plan";

const PART_LABEL: Record<string, string> = { "hook 0-3s": "ฮุก 0-3 วิ", "hook 3-10s": "ฮุก 3-10 วิ", "ladder 10s-1m": "ช่วงกลาง 10 วิ-1 นาที" };

/** One row per clip × platform from metrics.py compare: ER bar, actions per 1 000 views, retention vs the benchmark. */
export function EngagementView({ account, data }: { account: string; data: Engagement }) {
  const rows = [...data.videos].reverse();
  const maxEr = Math.max(0, ...rows.map((v) => v.er ?? 0));
  const b = data.benchmark;
  if (!rows.length)
    return <p className="py-16 text-center text-[15px] text-muted-foreground">ยังไม่มีตัวเลข ส่ง screenshot insights ให้ agent อ่านและบันทึก</p>;
  return (
    <div className="space-y-2">
      <p className="max-w-[90ch] text-[13px] text-muted-foreground">
        ER = (ไลก์ + คอมเมนต์ + แชร์ + เซฟ) ÷ วิว · * = ไม่มีตัวเลขแชร์หรือเซฟ (เทียบได้ไม่เต็ม) · คอมเมนต์/แชร์/เซฟ/ฟอลโลว์ ต่อ 1,000 วิว
        {b && ` · เกณฑ์ retention: ${b.slug} ${PLATFORM_LABEL[b.platform] ?? b.platform} ${b.at3s}/${b.at10s ?? "—"}/${b.at1m ?? "—"} %`}
      </p>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[960px] text-[15px]">
          <thead className="border-b text-[13px] text-muted-foreground">
            <tr className="[&>th]:px-3 [&>th]:py-2.5 [&>th]:font-normal [&>th]:text-right [&>th:first-child]:text-left">
              <th>คลิป</th>
              <th>แพลตฟอร์ม</th>
              <th>อายุ (ชม.)</th>
              <th>วิว</th>
              <th className="w-40">ER %</th>
              <th>คอมเมนต์</th>
              <th>แชร์</th>
              <th>เซฟ</th>
              <th>ฟอลโลว์</th>
              <th>คลิก</th>
              <th>3 วิ / 10 วิ / 1 นาที</th>
              <th>หลุดมากสุด</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => (
              <tr key={`${v.slug}-${v.platform}`} className="border-t [&>td]:px-3 [&>td]:py-2 [&>td]:text-right [&>td]:tabular-nums">
                <td className="text-left!">
                  <Link to="/$account/$slug" params={{ account, slug: v.slug }} className="hover:underline">
                    {v.slug}
                  </Link>
                </td>
                <td>{PLATFORM_LABEL[v.platform] ?? v.platform}</td>
                <td>{fmtNum(v.age_h)}</td>
                <td>{fmtNum(v.views)}</td>
                <td>
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-foreground/70" style={{ width: `${barPct(v.er, maxEr)}%` }} />
                    </div>
                    <span className="w-12">
                      {fmtNum(v.er, 1)}
                      {v.er !== null && v.er_missing.length ? "*" : ""}
                    </span>
                  </div>
                </td>
                <td>{fmtNum(v.per1k.comments, 1)}</td>
                <td>{fmtNum(v.per1k.shares, 1)}</td>
                <td>{fmtNum(v.per1k.saves, 1)}</td>
                <td>{fmtNum(v.per1k.follows, 1)}</td>
                <td>{fmtNum(v.per1k.clicks, 1)}</td>
                <td>
                  {fmtNum(v.at3s)} / {fmtNum(v.at10s)} / {fmtNum(v.at1m)}
                </td>
                <td className="text-[13px]">
                  {v.weakest_part
                    ? `${PART_LABEL[v.weakest_part] ?? v.weakest_part} (${fmtNum(v.vs_benchmark[v.weakest_part], 0)} pt)`
                    : Object.keys(v.vs_benchmark).length
                      ? "ไม่ต่ำกว่าเกณฑ์"
                      : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
