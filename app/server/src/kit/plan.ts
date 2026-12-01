import { PYTHON } from "../config";
import type { Runner } from "./run";

/** Posting plan and engagement numbers: the server only runs kit/tools/plan.py and metrics.py (`--json`) and passes
 *  their output on; the files (plan.csv, metrics.csv, VIDEO.md) stay the single source. */

export const PLAN_TIMEOUT_MS = 30_000;

export type SlotState = "posted" | "ready" | "in production" | "missing" | "open";
export type SlotKind = "series" | "standalone" | "sponsor" | "basket";
export type Slot = {
  date: string;
  time: string;
  platforms: string[];
  slug: string;
  kind: SlotKind;
  series: string;
  title: string;
  product: string;
  test: string;
  note: string;
  state: SlotState;
  clip: { stage: string; status: string; ready: boolean; posted: boolean; posted_at: string | null };
};
export type Calendar = { account: string; from: string | null; to: string | null; slots: Slot[]; empty_days: string[] };
export type PlanCheck = {
  today: string;
  settings: { time: string; platforms: string[]; mix: Record<string, number>; buffer: number; line: string };
  ready_days_ahead: number;
  ready_queued: number;
  next7_mix: Record<string, number>;
  unplanned_ready: string[];
  warnings: string[];
};
export type PlatformNumbers = {
  age_h: number | null;
  views: number | null;
  er: number | null;
  er_missing: string[];
  per1k: Record<string, number>;
  at3s: number | null;
  at10s: number | null;
  at1m: number | null;
  weakest_part: string | null;
};
export type Week = {
  week: string;
  planned: number;
  posted: number;
  posted_mix: Record<string, number>;
  clips: { date: string; slug: string; kind: SlotKind; state: SlotState; test: string; product: string; title: string; platforms: Record<string, PlatformNumbers> }[];
  best_er: [number, string, string] | null;
  worst_er: [number, string, string] | null;
  tests: { slug: string; test: string }[];
  next_week: { slots: number; ready: number; empty_days: string[] };
};
export type Engagement = {
  benchmark: { slug: string; platform: string; at3s: number; at10s: number | null; at1m: number | null } | null;
  videos: (PlatformNumbers & {
    slug: string;
    platform: string;
    series: string;
    checked: string;
    length_s: number | null;
    avg_watch_pct: number | null;
    skip_rate: number | null;
    likes: number | null;
    comments: number | null;
    shares: number | null;
    saves: number | null;
    follows: number | null;
    clicks: number | null;
    orders: number | null;
    vs_benchmark: Record<string, number>;
  })[];
};
export type PlanView = { calendar: Calendar; all: Calendar; check: PlanCheck };

export type Result<T> = { ok: true; data: T } | { ok: false; code: 409 | 500; reason: string };

export const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const WHEN = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/;

export function createPlanService(root: string, runner: Runner) {
  async function py<T>(args: string[], json = true): Promise<Result<T>> {
    let r;
    try {
      r = await runner([PYTHON, ...args], { cwd: root, timeoutMs: PLAN_TIMEOUT_MS });
    } catch (e) {
      return { ok: false, code: 500, reason: String(e).slice(0, 300) };
    }
    if (r.timedOut) return { ok: false, code: 500, reason: "timeout" };
    // plan.py exits 1 with its message on stderr for a refused edit (a clash, no such slot)
    if (r.code !== 0) return { ok: false, code: 409, reason: (r.stderr.trim().split("\n").pop() || `exit ${r.code}`).slice(0, 300) };
    if (!json) return { ok: true, data: r.stdout.trim() as T };
    try {
      return { ok: true, data: JSON.parse(r.stdout) as T };
    } catch {
      return { ok: false, code: 500, reason: "bad json" };
    }
  }
  const plan = (cmd: string, account: string, ...rest: string[]) => ["kit/tools/plan.py", cmd, account, ...rest];

  return {
    async view(account: string, from: string, days: number): Promise<Result<PlanView>> {
      const [calendar, all, check] = await Promise.all([
        py<Calendar>(plan("show", account, "--from", from, "--days", String(days), "--json")),
        py<Calendar>(plan("show", account, "--all", "--json")),
        py<PlanCheck>(plan("check", account, "--json")),
      ]);
      if (!calendar.ok) return calendar;
      if (!all.ok) return all;
      if (!check.ok) return check;
      return { ok: true, data: { calendar: calendar.data, all: all.data, check: check.data } };
    },
    week: (account: string, date: string | undefined, last: boolean) =>
      py<Week>(plan("week", account, ...(date ? ["--date", date] : []), ...(last ? ["--last"] : []), "--json")),
    engagement: (account: string) => py<Engagement>(["kit/tools/metrics.py", "compare", account, "--json"]),
    move: (account: string, from: string, to: string) => py<string>(plan("move", account, from, to, "--swap"), false),
  };
}
export type PlanService = ReturnType<typeof createPlanService>;
