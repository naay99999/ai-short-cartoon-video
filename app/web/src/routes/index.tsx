import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ErrorBox } from "@/components/ErrorBox";
import { ReviewPane } from "@/components/today/ReviewPane";
import { TodayList } from "@/components/today/TodayList";
import { Skeleton } from "@/components/ui/skeleton";
import { localToday, useAccounts, useAllAccounts, usePlans } from "@/lib/api";
import { itemKey, todaySections, type SectionId } from "@/lib/today";

const KEY = /^(review|publish|progress|posting):[a-z0-9-]+\/[a-z0-9-]+$/;

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { v?: string } => (typeof s.v === "string" && KEY.test(s.v) ? { v: s.v } : {}),
  component: Today,
});

const dateLabel = () => new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long" });

function isTyping(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
}

function Today() {
  const { v } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const accounts = useAccounts();
  const names = accounts.data?.map((a) => a.name) ?? [];
  const details = useAllAccounts(names);
  const plans = usePlans(accounts.data?.filter((a) => a.hasPlan).map((a) => a.name) ?? []);

  const loading = accounts.isPending || details.some((d) => d.isPending);
  const error = accounts.error ?? details.find((d) => d.error)?.error ?? null;
  const today = localToday();

  const videos = details.flatMap((d) => d.data?.videos ?? []);
  const slots = plans.flatMap((p) => (p.data ? p.data.calendar.slots.map((slot) => ({ account: p.data.calendar.account, slot })) : []));
  const sections = todaySections(videos, slots, today);
  const flat = sections.flatMap((s) => s.items.map((item) => ({ section: s.id, item, key: `${s.id}:${itemKey(item)}` })));
  const selected = flat.find((x) => x.key === v) ?? flat[0] ?? null;
  const reviewCount = sections.find((s) => s.id === "review")!.items.length;

  const noteRef = useRef<HTMLTextAreaElement | null>(null);
  const passRef = useRef<(() => void) | null>(null);

  const select = (key: string | undefined) => key && navigate({ search: { v: key }, replace: true });
  const step = (d: 1 | -1) => {
    const i = flat.findIndex((x) => x.key === selected?.key);
    select(flat[Math.min(flat.length - 1, Math.max(0, i + d))]?.key);
  };

  /** After a decision the clip leaves the review list; move to the next clip still waiting. */
  const afterDecision = () => {
    const queue = flat.filter((x) => x.section === "review");
    const i = queue.findIndex((x) => x.key === selected?.key);
    select((queue[i + 1] ?? queue[i - 1])?.key ?? flat.find((x) => x.section !== "review")?.key);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "j" || e.key === "ArrowDown") step(1);
      else if (k === "k" || e.key === "ArrowUp") step(-1);
      else if (k === "a") passRef.current?.();
      else if (k === "r" && selected?.section === "review") noteRef.current?.focus();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="grid h-svh grid-cols-[clamp(340px,34vw,520px)_minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col border-r bg-card">
        <header className="flex h-14 shrink-0 items-baseline gap-3 border-b px-5 pt-4">
          <h1 className="text-xl font-semibold">วันนี้</h1>
          <p className="text-[13px] text-muted-foreground">{dateLabel()}</p>
          {!loading && (
            <p className="ml-auto text-[13px] text-muted-foreground">
              {reviewCount > 0 ? `รอตรวจ ${reviewCount} คลิป` : "ไม่มีคลิปรอตรวจ"}
            </p>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {error && (
            <div className="p-5">
              <ErrorBox error={error} />
            </div>
          )}
          {loading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="aspect-[9/16] w-9 rounded-[4px]" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : names.length === 0 ? (
            <FirstRun />
          ) : (
            <TodayList sections={sections} selected={selected?.key ?? null} />
          )}
        </div>
      </div>

      <div className="min-h-0">
        {selected ? (
          <ReviewPane
            key={selected.key}
            item={selected.item}
            section={selected.section as SectionId}
            onDecided={afterDecision}
            noteRef={noteRef}
            passRef={passRef}
          />
        ) : (
          !loading &&
          names.length > 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
              <p className="text-xl font-semibold">ไม่มีงานค้างวันนี้</p>
              <p className="text-[15px] text-muted-foreground">คลิปใหม่จะขึ้นที่นี่ทันทีที่ agent เรนเดอร์เสร็จ</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}

function FirstRun() {
  return (
    <div className="space-y-3 p-6">
      <p className="text-xl font-semibold">ยังไม่มีช่อง</p>
      <p className="max-w-[46ch] text-[15px] text-muted-foreground">
        แต่ละช่องคือโฟลเดอร์ใน <code className="rounded bg-muted px-1 text-[13px]">accounts/</code> เปิด agent ที่ root ของ repo แล้วพิมพ์:
      </p>
      <p className="rounded-md border bg-background px-3 py-2 text-[15px]">สร้าง account ใหม่สำหรับช่อง…</p>
      <p className="text-[13px] text-muted-foreground">
        หน้านี้จะอัปเดตเองเมื่อมีไฟล์ใหม่ ·{" "}
        <Link to="/docs" className="underline decoration-border underline-offset-4 hover:decoration-foreground">
          อ่านคู่มือการใช้งาน
        </Link>
      </p>
    </div>
  );
}
