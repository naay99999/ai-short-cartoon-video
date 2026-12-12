import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CalendarDaysIcon } from "lucide-react";
import { ErrorBox } from "@/components/ErrorBox";
import { FoldGroup } from "@/components/FoldGroup";
import { Markdown } from "@/components/Markdown";
import { VideoCard } from "@/components/VideoCard";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount } from "@/lib/api";
import { bySeries, bySeriesFiltered } from "@/lib/series";
import { GROUP_LABEL, GROUPS, type Group } from "@/lib/status";

type Filter = Group | "all";
const SEG = /^[a-z0-9-]+$/;
/** ACCOUNT.md fields shown up front; the rest live under ข้อมูลช่อง. */
const LEAD = ["Niche"];

export const Route = createFileRoute("/$account/")({
  beforeLoad: ({ params }) => {
    if (!SEG.test(params.account)) throw notFound();
  },
  validateSearch: (s: Record<string, unknown>): { g?: Group } =>
    GROUPS.includes(s.g as Group) ? { g: s.g as Group } : {},
  component: AccountPage,
});

function AccountPage() {
  const { account } = Route.useParams();
  const { g } = Route.useSearch();
  const q = useAccount(account);
  const filter: Filter = g ?? "all";

  if (q.error)
    return q.error.message === "not found" ? <p className="py-24 text-center text-xl font-semibold">ไม่พบช่องนี้</p> : <ErrorBox error={q.error} />;
  if (q.isPending)
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-5 gap-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="aspect-[9/16] rounded-lg" />
          ))}
        </div>
      </div>
    );
  const a = q.data;
  const counts = Object.fromEntries(GROUPS.map((gr) => [gr, a.videos.filter((v) => v.group === gr).length])) as Record<Group, number>;
  const match = (v: (typeof a.videos)[number]) => filter === "all" || v.group === filter;
  const videos = a.videos.filter(match);
  // a status tab still shows every part of a story that has a part in it; the parts outside the tab are dimmed
  const groups = filter === "all" ? bySeries(videos) : bySeriesFiltered(a.videos, match);
  const rest = Object.entries(a.fields).filter(([k]) => !LEAD.includes(k));

  return (
    <section className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-[28px] font-semibold leading-tight">{a.title}</h1>
          {"Plan" in a.fields && (
            <Link to="/$account/plan" params={{ account }} className={`${buttonVariants({ variant: "outline" })} ml-auto`}>
              <CalendarDaysIcon />
              แผนลงคลิป
            </Link>
          )}
        </div>
        {a.fields.Niche && <p className="line-clamp-2 max-w-[72ch] text-[15px] text-muted-foreground">{a.fields.Niche.replace(/\*\*|__|`/g, "")}</p>}
        {(rest.length > 0 || a.notes) && (
          <details className="group max-w-[90ch]">
            <summary className="inline-flex cursor-pointer list-none text-[13px] text-muted-foreground underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">ข้อมูลช่องทั้งหมด</span>
              <span className="hidden group-open:inline">ซ่อนข้อมูลช่อง</span>
            </summary>
            <dl className="mt-4 grid gap-x-8 gap-y-2 text-[15px] sm:grid-cols-[minmax(7rem,auto)_1fr]">
              {rest.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {a.notes && (
              <div className="mt-4 border-t pt-4">
                <Markdown>{a.notes.replace(/^## Notes\s*/, "")}</Markdown>
              </div>
            )}
          </details>
        )}
      </header>

      <nav className="flex gap-6 border-b" aria-label="กรองตามสถานะ">
        {(["all", ...GROUPS] as Filter[]).map((f) => {
          const on = f === filter;
          return (
            <Link
              key={f}
              from="/$account/"
              search={f === "all" ? {} : { g: f }}
              aria-current={on ? "page" : undefined}
              className={`-mb-px border-b-2 pb-2.5 text-[15px] transition-colors ${
                on ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {f === "all" ? "ทั้งหมด" : GROUP_LABEL[f]}
              <span className="ml-1.5 text-[13px] font-normal tabular-nums text-muted-foreground">
                {f === "all" ? a.videos.length : counts[f]}
              </span>
            </Link>
          );
        })}
      </nav>

      {videos.length === 0 ? (
        <p className="py-16 text-center text-[15px] text-muted-foreground">
          {a.videos.length === 0 ? "ช่องนี้ยังไม่มีคลิป บอก agent ว่า “ขอไอเดีย” เพื่อเริ่ม" : "ไม่มีคลิปในกลุ่มนี้"}
        </p>
      ) : (
        <div className="space-y-10">
          {groups.map((grp) => {
            const grid = (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-7">
                {grp.videos.map((v) =>
                  match(v) ? (
                    <VideoCard key={v.slug} v={v} />
                  ) : (
                    <div key={v.slug} className="opacity-45 transition-opacity hover:opacity-100" title={`อยู่ในแท็บ${GROUP_LABEL[v.group]}`}>
                      <VideoCard v={v} />
                    </div>
                  ),
                )}
              </div>
            );
            if (!grp.series && groups.length === 1) return <div key="">{grid}</div>;
            return (
              <FoldGroup
                key={grp.series ?? ""}
                id={`${account}/${grp.series ?? ""}`}
                title={grp.series ?? "คลิปเดี่ยว"}
                count={
                  grp.series && grp.videos.some((v) => !match(v))
                    ? `${grp.videos.filter(match).length} จาก ${grp.videos.length} ตอน`
                    : `${grp.videos.length} ${grp.series ? "ตอน" : "คลิป"}`
                }
              >
                {grid}
              </FoldGroup>
            );
          })}
        </div>
      )}
    </section>
  );
}
