import { Link } from "@tanstack/react-router";
import { localToday } from "@/lib/api";
import { PLATFORM_LABEL } from "@/lib/plan";
import { stageInfo } from "@/lib/stage";
import { itemKey, type Section, type TodayItem } from "@/lib/today";
import { Thumb } from "../Thumb";

const daysSince = (date: string) => Math.floor((Date.parse(`${localToday()}T00:00:00`) - Date.parse(`${date}T00:00:00`)) / 86_400_000);

function meta(item: TodayItem, section: Section["id"]): { text: string; warn?: boolean; side?: string } {
  if (section === "posting" && item.slot) {
    const where = item.slot.platforms.map((p) => PLATFORM_LABEL[p] ?? p).join(" ");
    const day = item.slot.date === localToday() ? "" : `${new Date(`${item.slot.date}T00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" })} `;
    return { text: `${item.account} · ${where}`, side: `${day}${item.slot.time}` };
  }
  if (section === "progress") {
    const s = stageInfo(item.pipeline);
    // status.py cannot tell "stuck" from "being worked on", so the group is กำลังทำ; amber marks only clips sent back
    // from review (the agent owes a fix) and clips whose stage could not be read
    // days since anything changed in the clip's folder (falls back to the review or version date)
    const since = item.touched ?? item.review?.date ?? item.updated;
    const age = since ? daysSince(since) : null;
    const side = age !== null && age > 0 ? `${age} วัน` : undefined;
    if (item.review?.decision === "returned") return { text: `${item.account} · ส่งกลับ: ${item.review.note}`, warn: true, side };
    return { text: `${item.account} · ${s.error ? s.label : `ขั้น${s.label}`}`, warn: s.error, side };
  }
  if (section === "publish") return { text: `${item.account} · ผ่าน ${item.review?.version} รอ agent ทำ publish`, side: item.current };
  return { text: item.account, side: item.current };
}

export function TodayList({ sections, selected }: { sections: Section[]; selected: string | null }) {
  return (
    <div className="divide-y divide-border">
      {sections.map((section) =>
        section.items.length === 0 && !section.empty ? null : (
          <section key={section.id} aria-labelledby={`sec-${section.id}`} className="py-3">
            <h2 id={`sec-${section.id}`} className="flex items-baseline gap-2 px-5 pb-1.5 pt-1 text-[13px] font-semibold">
              {section.title}
              <span className="font-normal tabular-nums text-muted-foreground">{section.items.length}</span>
            </h2>
            {section.note && <p className="px-5 pb-1 text-[13px] text-muted-foreground">{section.note}</p>}
            {section.items.length === 0 ? (
              <p className="px-5 py-2 text-[15px] text-muted-foreground">{section.empty}</p>
            ) : (
              <ul>
                {section.items.map((item) => {
                  const key = itemKey(item);
                  const m = meta(item, section.id);
                  const isSel = selected === `${section.id}:${key}`;
                  return (
                    <li key={key}>
                      <Link
                        ref={isSel ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                        to="/"
                        search={{ v: `${section.id}:${key}` }}
                        replace
                        aria-current={isSel ? "true" : undefined}
                        className={`mx-2 flex items-center gap-3 rounded-md px-3 py-2 transition-colors ${
                          isSel ? "bg-selected" : "hover:bg-accent"
                        }`}
                      >
                        <Thumb src={item.cover} />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-[15px] ${isSel ? "font-semibold" : ""}`}>{item.title}</span>
                          <span className={`block truncate text-[13px] ${m.warn ? "text-warn" : "text-muted-foreground"}`}>{m.text}</span>
                        </span>
                        {m.side && <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{m.side}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ),
      )}
    </div>
  );
}
