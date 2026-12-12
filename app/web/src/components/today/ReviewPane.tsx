import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { localToday, useReview, useVideo } from "@/lib/api";
import { PLATFORM_LABEL } from "@/lib/plan";
import { agentPrompt, stageInfo } from "@/lib/stage";
import type { SectionId, TodayItem } from "@/lib/today";
import { CopyPrompt } from "../CopyPrompt";
import { RevealButton } from "../RevealButton";
import { seriesName } from "@/lib/series";

const Kbd = ({ children }: { children: string }) => (
  <kbd className="ml-1.5 rounded border border-current/25 px-1 font-sans text-[11px] leading-4 opacity-70">{children}</kbd>
);

type Props = { item: TodayItem; section: SectionId; onDecided: () => void; noteRef: React.RefObject<HTMLTextAreaElement | null>; passRef: React.RefObject<(() => void) | null> };

/** The right-hand pane: watch the clip, then decide (review) or see what the agent needs next (other sections). */
export function ReviewPane({ item, section, onDecided, noteRef, passRef }: Props) {
  const id = { account: item.account, slug: item.slug };
  const q = useVideo(id);
  const review = useReview();
  const [note, setNote] = useState("");
  const versions = q.data?.versions.filter((v) => v.url) ?? [];
  const [shown, setShown] = useState<number | null>(null);

  const current = versions.find((v) => `v${v.n}` === item.current) ?? versions[0];
  const playing = versions.find((v) => v.n === shown) ?? current;
  const src = playing?.url ?? q.data?.publishVideo ?? null;
  const stage = stageInfo(item.pipeline);
  const canDecide = section === "review" && !!current;

  async function decide(decision: "passed" | "returned") {
    if (!canDecide || review.isPending) return;
    if (decision === "returned" && !note.trim()) {
      noteRef.current?.focus();
      toast.error("เขียนโน้ตบอก agent ก่อนว่าต้องแก้อะไร");
      return;
    }
    try {
      await review.mutateAsync({ id, decision, note: decision === "returned" ? note.trim() : undefined });
      toast.success(decision === "passed" ? `ผ่าน ${item.current} แล้ว` : "ส่งกลับให้ agent แล้ว");
      onDecided();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  }
  // the page's A key calls the latest decide; the pane is keyed per clip, so note/shown start fresh for each one
  useEffect(() => {
    passRef.current = canDecide ? () => void decide("passed") : null;
    return () => {
      passRef.current = null;
    };
  });

  return (
    <div className="@container h-full">
    <div className="grid h-full grid-cols-[auto_minmax(260px,1fr)] gap-8 p-8">
      {/* tallest 9:16 frame that leaves the info column its 260px: height ≤ (pane − padding − gap − 260) × 16/9 */}
      <div className="h-[min(720px,calc(100svh-4rem),calc((100cqw-356px)*1.7778))]">
        {q.isPending ? (
          <Skeleton className="aspect-[9/16] h-full rounded-lg" />
        ) : src ? (
          <video
            key={src}
            src={src}
            controls
            playsInline
            preload="metadata"
            className="aspect-[9/16] h-full rounded-lg bg-stage"
          />
        ) : (
          <div className="flex aspect-[9/16] h-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-6 text-center">
            <p className="text-[15px] font-medium">ยังไม่มีวิดีโอ</p>
            <p className="text-[13px] text-muted-foreground">คลิปนี้อยู่ขั้น{stage.label}</p>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-col gap-6 overflow-y-auto">
        <div className="space-y-1">
          <h2 className="text-balance text-xl font-semibold leading-snug">{item.title}</h2>
          <p className="text-[13px] text-muted-foreground">
            {item.account} · {item.slug}
          </p>
          {seriesName(item.series) && seriesName(item.series) !== item.title && <p className="text-[13px] text-muted-foreground">ซีรีส์ {seriesName(item.series)}</p>}
        </div>

        {versions.length > 1 && (
          <div className="space-y-2">
            <p className="text-[13px] text-muted-foreground">เวอร์ชัน</p>
            <div className="inline-flex flex-wrap gap-0.5 rounded-md border p-0.5" role="group" aria-label="เลือกเวอร์ชันที่จะดู">
              {versions.map((v) => {
                const on = v.n === playing?.n;
                return (
                  <button
                    key={v.n}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setShown(v.n)}
                    className={`h-7 rounded-[5px] px-3 text-[13px] tabular-nums transition-colors ${on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    v{v.n}
                  </button>
                );
              })}
            </div>
            {playing && <p className="text-[13px] text-muted-foreground">{[playing.date, playing.note].filter(Boolean).join(" · ")}</p>}
          </div>
        )}

        {section === "review" && item.review?.decision === "returned" && (
          <p className="rounded-md bg-muted px-3 py-2 text-[15px]">
            ส่งกลับ {item.review.version} เมื่อ {item.review.date}: {item.review.note}
            <span className="block text-[13px] text-muted-foreground">ดูว่า {item.current} แก้ตามนี้แล้วหรือยัง</span>
          </p>
        )}

        {section === "review" &&
          (current ? (
            <div className="space-y-3">
              {playing && current && playing.n !== current.n && (
                <p className="text-[13px] text-warn">กำลังดู v{playing.n} แต่ปุ่มจะตัดสิน {item.current} (เวอร์ชันล่าสุด)</p>
              )}
              <div className="flex gap-2">
                <Button size="lg" className="h-10 flex-1 text-[15px]" disabled={review.isPending} onClick={() => decide("passed")}>
                  ผ่าน {item.current}
                  <Kbd>A</Kbd>
                </Button>
                <Button size="lg" variant="outline" className="h-10 flex-1 text-[15px]" disabled={review.isPending} onClick={() => decide("returned")}>
                  ส่งกลับ
                  <Kbd>R</Kbd>
                </Button>
              </div>
              <label className="block space-y-1.5">
                <span className="text-[13px] text-muted-foreground">โน้ตถึง agent (ต้องมีเมื่อส่งกลับ)</span>
                <textarea
                  ref={noteRef}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void decide("returned");
                    if (e.key === "Escape") e.currentTarget.blur();
                  }}
                  rows={3}
                  maxLength={500}
                  placeholder="เช่น ช็อต 3 สั้นไป, เพลงท้ายดังไป"
                  className="w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </label>
              <p className="text-[13px] text-muted-foreground">ผ่านแล้ว agent จะทำชุด publish ต่อ · ส่งกลับจะเขียนโน้ตลง VIDEO.md · J/K เลื่อนคลิป</p>
            </div>
          ) : (
            <p className="text-[15px] text-muted-foreground">ยังไม่มีเวอร์ชันให้ตรวจ</p>
          ))}

        {section === "publish" && item.review && (
          <div className="space-y-2">
            <p className="text-[15px]">
              <span className="font-medium text-ok">ผ่าน {item.review.version}</span>
              <span className="text-muted-foreground"> เมื่อ {item.review.date} · รอ agent ทำชุด publish (mp4, แคปชั่น, ปก)</span>
            </p>
            <CopyPrompt text={`อนุมัติ ${item.account}/${item.slug} ${item.review.version}`} />
          </div>
        )}

        {section === "progress" && (
          <div className="space-y-2">
            <p className="text-[15px]">
              อยู่ขั้น <span className="font-medium">{stage.label}</span>
              {stage.hint && <span className="text-muted-foreground"> · {stage.hint}</span>}
            </p>
            {item.review?.decision === "returned" && (
              <p className="rounded-md bg-muted px-3 py-2 text-[15px]">
                ส่งกลับเมื่อ {item.review.date}: {item.review.note}
              </p>
            )}
            <CopyPrompt text={agentPrompt(item.account, item.slug)} />
          </div>
        )}

        {section === "posting" && item.slot && (
          <div className="space-y-1">
            <p className="text-[15px]">
              {item.slot.date === localToday() ? "ลงวันนี้" : `ลง ${new Date(`${item.slot.date}T00:00`).toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short" })}`}{" "}
              <span className="font-medium tabular-nums">{item.slot.time}</span> ·{" "}
              {item.slot.platforms.map((p) => PLATFORM_LABEL[p] ?? p).join(", ")}
            </p>
            {item.slot.note && <p className="text-[13px] text-muted-foreground">{item.slot.note}</p>}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Link
            to="/$account/$slug"
            params={{ account: item.account, slug: item.slug }}
            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            รายละเอียดคลิป
            <ArrowUpRightIcon className="size-3.5" />
          </Link>
          <RevealButton id={id} path="">
            โฟลเดอร์
          </RevealButton>
          {q.data?.publishVideo && (
            <RevealButton id={id} path="publish" label="เปิดใน Finder: publish/ (mp4, แคปชั่น, ปก, story)">
              โฟลเดอร์ publish
            </RevealButton>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
