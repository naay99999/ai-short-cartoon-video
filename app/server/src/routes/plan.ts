import { existsSync } from "node:fs";
import { join } from "node:path";
import { Elysia, t } from "elysia";
import type { PlanService } from "../kit/plan";
import { DATE, WHEN } from "../kit/plan";
import { accountParams } from "./params";

const viewQuery = t.Object({
  from: t.Optional(t.String({ pattern: DATE.source })),
  days: t.Optional(t.Numeric({ minimum: 1, maximum: 92 })),
});
const weekQuery = t.Object({ date: t.Optional(t.String({ pattern: DATE.source })), last: t.Optional(t.BooleanString()) });
const moveBody = t.Object({ from: t.String({ pattern: WHEN.source }), to: t.String({ pattern: WHEN.source }) });

/** Monday of the week before today: the calendar shows last week, this week and the next ones. */
export function defaultFrom(today = new Date()): string {
  const d = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - 7);
  return d.toISOString().slice(0, 10);
}

export const planRoutes = (root: string, svc: PlanService) => {
  const known = (a: string) => existsSync(join(root, "accounts", a, "ACCOUNT.md"));
  return new Elysia()
    .get(
      "/api/plan/:account",
      async ({ params, query, status }) => {
        if (!known(params.account)) return status(404, { error: "not found" });
        const r = await svc.view(params.account, query.from ?? defaultFrom(), query.days ?? 28);
        return r.ok ? r.data : status(r.code, { error: r.reason });
      },
      { params: accountParams, query: viewQuery },
    )
    .get(
      "/api/plan/:account/week",
      async ({ params, query, status }) => {
        if (!known(params.account)) return status(404, { error: "not found" });
        const r = await svc.week(params.account, query.date, !!query.last);
        return r.ok ? r.data : status(r.code, { error: r.reason });
      },
      { params: accountParams, query: weekQuery },
    )
    .post(
      "/api/plan/:account/move",
      async ({ params, body, status }) => {
        if (!known(params.account)) return status(404, { error: "not found" });
        const r = await svc.move(params.account, body.from, body.to);
        return r.ok ? { ok: true as const, message: r.data } : status(r.code, { error: r.reason });
      },
      { params: accountParams, body: moveBody },
    )
    .get(
      "/api/engagement/:account",
      async ({ params, status }) => {
        if (!known(params.account)) return status(404, { error: "not found" });
        const r = await svc.engagement(params.account);
        return r.ok ? r.data : status(r.code, { error: r.reason });
      },
      { params: accountParams },
    );
};
