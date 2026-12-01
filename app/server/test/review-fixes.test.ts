import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { createApp } from "../src/app";
import { createCatalog } from "../src/catalog";
import { bunRunner, type RunResult, type Runner } from "../src/kit/run";
import { createStatusService } from "../src/kit/status";
import { makeTree, okResult, stubRunner } from "./fixture";

let root = "";
beforeEach(async () => (root = await makeTree()));
afterEach(() => rm(root, { recursive: true, force: true }));
const one = { account: "acc", slug: "one" };

describe("review fixes", () => {
  test("runner that throws (python missing) → pipeline error, account still loads", async () => {
    const runner: Runner = async () => {
      throw new Error("ENOENT: no such file .venv/bin/python");
    };
    const a = await createCatalog(root, createStatusService(root, runner)).account("acc");
    expect(a!.videos[0]!.pipeline).toEqual({ error: "Error: ENOENT: no such file .venv/bin/python" });
  });

  test("wrong-shape JSON → bad json, not cached", async () => {
    const res = (stdout: string): RunResult => ({ code: 0, stdout, stderr: "", timedOut: false });
    const { runner, calls } = stubRunner({ "accounts/acc/one": res("null"), "accounts/acc/two": res("{}") });
    const s = createStatusService(root, runner);
    expect(await s.get(one)).toEqual({ error: "bad json" });
    expect(await s.get({ account: "acc", slug: "two" })).toEqual({ error: "bad json" });
    await s.get(one);
    expect(calls.length).toBe(3);
  });

  test("result that finishes after invalidate() is not cached", async () => {
    let release!: () => void;
    let n = 0;
    const runner: Runner = async () => {
      n++;
      if (n === 1) await new Promise<void>((r) => (release = r));
      return okResult(n === 1 ? "old" : "new");
    };
    const s = createStatusService(root, runner);
    const first = s.get(one);
    await Bun.sleep(5);
    s.invalidate("acc/one");
    release();
    expect(await first).toMatchObject({ stage: "old" });
    expect(await s.get(one)).toMatchObject({ stage: "new" });
  });

  test("concurrent gets for one video share one spawn", async () => {
    const { runner, calls } = stubRunner({});
    const s = createStatusService(root, runner);
    await Promise.all([s.get(one), s.get(one), s.get(one)]);
    expect(calls.length).toBe(1);
  });

  test("at most 4 status.py processes at once", async () => {
    let live = 0, peak = 0;
    const runner: Runner = async () => {
      peak = Math.max(peak, ++live);
      await Bun.sleep(20);
      live--;
      return okResult("4 voice");
    };
    const s = createStatusService(root, runner);
    await Promise.all(Array.from({ length: 10 }, (_, i) => s.get({ account: "acc", slug: `v${i}` })));
    expect(peak).toBe(4);
  });

  test("timeout kills a child that ignores SIGTERM", async () => {
    const t0 = performance.now();
    const r = await bunRunner(["sh", "-c", "trap '' TERM; sleep 5"], { cwd: root, timeoutMs: 200 });
    expect(r.timedOut).toBe(true);
    expect(performance.now() - t0).toBeLessThan(1500);
  });

  test("media URLs carry the file mtime and the media route accepts it", async () => {
    const c = createCatalog(root, createStatusService(root, stubRunner({}).runner));
    const v = (await c.video(one))!;
    expect(v.cover).toMatch(/^\/media\/acc\/one\/publish\/cover\.jpg\?t=\d+$/);
    expect(v.versions[0]!.url).toMatch(/^\/media\/acc\/one\/versions\/v2\.mp4\?t=\d+$/);
    const en = (await c.video({ ...one, lang: "en" }))!;
    expect(en.cover).toBeNull();
    const app = createApp({ root, runner: stubRunner({}).runner });
    const r = await app.handle(new Request(`http://localhost${v.cover}`));
    expect(r.status).toBe(200);
  });
});
