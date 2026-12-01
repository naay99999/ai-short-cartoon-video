import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ErrorBox } from "@/components/ErrorBox";
import { EngagementView } from "@/components/plan/EngagementView";
import { PipelineBoard } from "@/components/plan/PipelineBoard";
import { PlanCalendar } from "@/components/plan/PlanCalendar";
import { PlanHealth } from "@/components/plan/PlanHealth";
import { WeekView } from "@/components/plan/WeekView";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAccount, useEngagement, usePlan } from "@/lib/api";
import { mondayOf } from "@/lib/plan";

const SEG = /^[a-z0-9-]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TABS = { calendar: "ปฏิทิน", pipeline: "ไลน์ผลิต", engagement: "Engagement", week: "สรุปสัปดาห์" } as const;
type Tab = keyof typeof TABS;
type Search = { tab?: Tab; from?: string; week?: string };

export const Route = createFileRoute("/$account/plan")({
  beforeLoad: ({ params }) => {
    if (!SEG.test(params.account)) throw notFound();
  },
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s.tab === "string" && s.tab in TABS ? { tab: s.tab as Tab } : {}),
    ...(typeof s.from === "string" && DATE.test(s.from) ? { from: s.from } : {}),
    ...(typeof s.week === "string" && DATE.test(s.week) ? { week: s.week } : {}),
  }),
  component: PlanPage,
});

const todayIso = () => new Date().toLocaleDateString("sv-SE");

function PlanPage() {
  const { account } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: Tab = search.tab ?? "calendar";
  const from = search.from ?? mondayOf(todayIso(), -1);
  const plan = usePlan(account, from);
  const acc = useAccount(account);
  const eng = useEngagement(account);
  const set = (s: Search) => navigate({ search: (prev) => ({ ...prev, ...s }) });

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-semibold">แผนลงคลิป</h1>
        <Link to="/$account" params={{ account }} className="text-sm text-muted-foreground hover:underline">
          ← {account}
        </Link>
        {plan.data?.check.settings.line && <span className="text-xs text-muted-foreground">Plan: {plan.data.check.settings.line}</span>}
      </div>

      {plan.error ? <ErrorBox error={plan.error} /> : plan.isPending ? <Skeleton className="h-24 rounded-xl" /> : <PlanHealth check={plan.data.check} />}

      <ToggleGroup value={[tab]} onValueChange={(v) => v[0] && set({ tab: v[0] as Tab })} variant="outline" size="sm" className="flex-wrap">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <ToggleGroupItem key={t} value={t}>
            {TABS[t]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {tab === "calendar" &&
        (plan.data ? (
          <PlanCalendar account={account} view={plan.data} from={from} onShift={(w) => set({ from: mondayOf(from, w) })} />
        ) : (
          !plan.error && <Skeleton className="h-96 rounded-xl" />
        ))}
      {tab === "pipeline" &&
        (acc.error ? (
          <ErrorBox error={acc.error} />
        ) : acc.data && plan.data ? (
          <PipelineBoard account={account} videos={acc.data.videos} slots={plan.data.all.slots} />
        ) : (
          <Skeleton className="h-96 rounded-xl" />
        ))}
      {tab === "engagement" &&
        (eng.error ? <ErrorBox error={eng.error} /> : eng.data ? <EngagementView account={account} data={eng.data} /> : <Skeleton className="h-64 rounded-xl" />)}
      {tab === "week" && <WeekView account={account} monday={search.week ?? mondayOf(todayIso(), -1)} onMonday={(m) => set({ week: m })} />}
    </section>
  );
}
