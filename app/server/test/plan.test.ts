import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { createApp } from "../src/app";
import type { RunResult, Runner } from "../src/kit/run";
import { defaultFrom } from "../src/routes/plan";
import { makeTree } from "./fixture";

const ok = (o: unknown): RunResult => ({ code: 0, stdout: typeof o === "string" ? o : JSON.stringify(o), stderr: "", timedOut: false });
const CAL = { account: "acc", from: "2026-11-16", to: "2026-12-13", slots: [], empty_days: ["2026-11-16"] };
const CHECK = { today: "2026-11-25", settings: { time: "18:00", platforms: ["ig"], mix: {}, buffer: 3, line: "" }, ready_days_ahead: 0, ready_queued: 0, next7_mix: {}, unplanned_ready: [], warnings: ["buffer"] };

let root = "";
let calls: string[][] = [];
let reply: (cmd: string[]) => RunResult = () => ok({});
const runner: Runner = async (cmd) => {
  calls.push(cmd);
  return reply(cmd);
};
let app: ReturnType<typeof createApp>;
beforeEach(async () => {
  root = await makeTree();
  calls = [];
  reply = (cmd) => (cmd.includes("check") ? ok(CHECK) : cmd.includes("show") ? ok(CAL) : ok({ benchmark: null, videos: [] }));
  app = createApp({ root, runner });
});
afterEach(() => rm(root, { recursive: true, force: true }));

const get = (p: string) => app.handle(new Request(`http://localhost${p}`));
const post = (p: string, body: unknown) =>
  app.handle(new Request(`http://localhost${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const args = (c: string[]) => c.slice(1).join(" ");

describe("plan routes", () => {
  test("GET /api/plan/:account runs show (window + all) and check", async () => {
    const r = await get("/api/plan/acc?from=2026-11-16&days=28");
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ calendar: CAL, all: CAL, check: CHECK });
    expect(calls.map(args).sort()).toEqual([
      "kit/tools/plan.py check acc --json",
      "kit/tools/plan.py show acc --all --json",
      "kit/tools/plan.py show acc --from 2026-11-16 --days 28 --json",
    ]);
  });

  test("bad input and unknown account", async () => {
    expect((await get("/api/plan/nope")).status).toBe(404);
    expect((await get("/api/plan/acc?from=26-11-16")).status).toBe(400);
    expect((await get("/api/plan/acc?days=500")).status).toBe(400);
    expect((await post("/api/plan/acc/move", { from: "2026-11-26; rm", to: "2026-11-27" })).status).toBe(400);
    expect(calls.length).toBe(0);
  });

  test("move: --swap, and plan.py's refusal becomes 409 with its last stderr line", async () => {
    const r = await post("/api/plan/acc/move", { from: "2026-11-26 18:00", to: "2026-11-27" });
    expect(r.status).toBe(200);
    expect(args(calls[0]!)).toBe("kit/tools/plan.py move acc 2026-11-26 18:00 2026-11-27 --swap");
    reply = () => ({ code: 1, stdout: "", stderr: "Traceback...\nno slot on 2026-11-30", timedOut: false });
    const bad = await post("/api/plan/acc/move", { from: "2026-11-30", to: "2026-12-01" });
    expect(bad.status).toBe(409);
    expect(await bad.json()).toEqual({ error: "no slot on 2026-11-30" });
  });

  test("week and engagement", async () => {
    await get("/api/plan/acc/week?last=true");
    await get("/api/plan/acc/week?date=2026-11-20");
    expect((await get("/api/engagement/acc")).status).toBe(200);
    expect(calls.map(args)).toEqual([
      "kit/tools/plan.py week acc --last --json",
      "kit/tools/plan.py week acc --date 2026-11-20 --json",
      "kit/tools/metrics.py compare acc --json",
    ]);
  });

  test("defaultFrom = Monday of last week", () => {
    expect(defaultFrom(new Date(2026, 10, 25))).toBe("2026-11-16"); // Wed 25 Nov → Mon 16 Nov
    expect(defaultFrom(new Date(2026, 10, 23))).toBe("2026-11-16"); // Mon 23 Nov → Mon 16 Nov
    expect(defaultFrom(new Date(2026, 10, 29))).toBe("2026-11-16"); // Sun 29 Nov → Mon 16 Nov
  });
});
