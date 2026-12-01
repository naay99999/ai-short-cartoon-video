import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ErrorBox } from "@/components/ErrorBox";
import { FoldGroup } from "@/components/FoldGroup";
import { Markdown } from "@/components/Markdown";
import { VideoCard } from "@/components/VideoCard";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAccount } from "@/lib/api";
import { bySeries } from "@/lib/series";
import { GROUP_LABEL, GROUPS, type Group } from "@/lib/status";

type Filter = Group | "all";
const SEG = /^[a-z0-9-]+$/;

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
  const navigate = Route.useNavigate();
  const q = useAccount(account);
  const filter: Filter = g ?? "all";

  if (q.error) return q.error.message === "not found" ? <NotFoundAccount /> : <ErrorBox error={q.error} />;
  if (q.isPending) return <Skeleton className="h-64 rounded-xl" />;
  const a = q.data;
  const videos = a.videos.filter((v) => filter === "all" || v.group === filter);

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{a.title}</h1>
          {"Plan" in a.fields && (
            <Link to="/$account/plan" params={{ account }} className={buttonVariants({ size: "sm" })}>
              แผนลงคลิป
            </Link>
          )}
        </div>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {Object.entries(a.fields).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="break-words">{v}</dd>
            </div>
          ))}
        </dl>
        {a.notes && (
          <details className="rounded-lg border px-4 py-2">
            <summary className="cursor-pointer text-sm font-medium">Notes</summary>
            <Markdown>{a.notes.replace(/^## Notes\s*/, "")}</Markdown>
          </details>
        )}
      </div>

      <ToggleGroup
        value={[filter]}
        onValueChange={(v) => {
          const next = (v[0] ?? "all") as Filter;
          navigate({ search: next === "all" ? {} : { g: next } });
        }}
        variant="outline"
        size="sm"
        className="flex-wrap"
      >
        <ToggleGroupItem value="all">ทั้งหมด</ToggleGroupItem>
        {GROUPS.map((gr) => (
          <ToggleGroupItem key={gr} value={gr}>
            {GROUP_LABEL[gr]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {videos.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">ไม่มีคลิปในกลุ่มนี้</p>
      ) : (
        <div className="space-y-8">
          {bySeries(videos).map((grp, _i, all) => {
            const grid = (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {grp.videos.map((v) => (
                  <VideoCard key={v.slug} v={v} />
                ))}
              </div>
            );
            if (!grp.series && all.length === 1) return <div key="">{grid}</div>;
            return (
              <FoldGroup
                key={grp.series ?? ""}
                id={`${account}/${grp.series ?? ""}`}
                title={grp.series ?? "คลิปเดี่ยว"}
                count={`${grp.videos.length} ${grp.series ? "ตอน" : "คลิป"}`}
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

function NotFoundAccount() {
  return <p className="py-20 text-center text-lg font-medium">ไม่พบหน้านี้</p>;
}
