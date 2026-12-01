import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import { ErrorBox } from "@/components/ErrorBox";
import { EngagementView } from "@/components/plan/EngagementView";
import { PipelineBoard } from "@/components/plan/PipelineBoard";
import { PlanCalendar } from "@/components/plan/PlanCalendar";
import { PlanHealth } from "@/components/plan/PlanHealth";
import { WeekView } from "@/components/plan/WeekView";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount, useEngagement, usePlan } from "@/lib/api";
import { mondayOf } from "@/lib/plan";

const SEG = /^[a-z0-9-]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TABS = { calendar: "ปฏิทิน", pipeline: "ไลน์ผลิต", engagement: "ยอดและ engagement", week: "สรุปสัปดาห์" } as const;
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
    <section className="space-y-6">
      <header className="space-y-2">
        <Link to="/$account" params={{ account }} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon className="size-3.5" aria-hidden />
          {account}
        </Link>
        <h1 className="text-[28px] font-semibold leading-tight">แผนลงคลิป</h1>
        {plan.data?.check.settings.line && <p className="max-w-[90ch] text-[13px] text-muted-foreground">{plan.data.check.settings.line}</p>}
      </header>

      {plan.error ? (
        <ErrorBox error={plan.error} />
      ) : plan.isPending ? (
        <Skeleton className="h-36 rounded-lg" />
      ) : (
        <PlanHealth account={account} check={plan.data.check} />
      )}

      <nav className="flex gap-6 border-b" aria-label="มุมมอง">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => set({ tab: t })}
            aria-current={t === tab ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2.5 text-[15px] transition-colors ${
              t === tab ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {TABS[t]}
          </button>
        ))}
      </nav>

      {tab === "calendar" &&
        (plan.data ? (
          <PlanCalendar account={account} view={plan.data} from={from} onShift={(w) => set({ from: mondayOf(from, w) })} />
        ) : (
          !plan.error && <Skeleton className="h-96 rounded-lg" />
        ))}
      {tab === "pipeline" &&
        (acc.error ? (
          <ErrorBox error={acc.error} />
        ) : acc.data && plan.data ? (
          <PipelineBoard account={account} videos={acc.data.videos} slots={plan.data.all.slots} />
        ) : (
          <Skeleton className="h-96 rounded-lg" />
        ))}
      {tab === "engagement" &&
        (eng.error ? <ErrorBox error={eng.error} /> : eng.data ? <EngagementView account={account} data={eng.data} /> : <Skeleton className="h-64 rounded-lg" />)}
      {tab === "week" && <WeekView account={account} monday={search.week ?? mondayOf(todayIso(), -1)} onMonday={(m) => set({ week: m })} />}
    </section>
  );
}
