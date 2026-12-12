import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createApp } from "../src/app";
import { makeTree, stubRunner } from "./fixture";

let root = "";
let app: ReturnType<typeof createApp>;
beforeEach(async () => {
  root = await makeTree();
  app = createApp({ root, runner: stubRunner({}).runner });
});
afterEach(() => rm(root, { recursive: true, force: true }));

const get = (p: string) => app.handle(new Request(`http://localhost${p}`));
const patch = (p: string, body: unknown) =>
  app.handle(new Request(`http://localhost${p}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

describe("routes", () => {
  test("GET /api/samples serves a tracked look sample, rejects other paths", async () => {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(join(root, "kit/animate/styles/flat"), { recursive: true });
    await writeFile(join(root, "kit/animate/styles/flat/sample.png"), "png");
    const r = await get("/api/samples/2d/flat");
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("png");
    expect((await get("/api/samples/3d/flat")).status).toBe(404);
    expect((await get("/api/samples/2d/..%2Fx")).status).toBe(400);
    expect((await get("/api/samples/4d/flat")).status).toBe(400);
  });

  test("GET /api/accounts", async () => {
    const r = await get("/api/accounts");
    expect(r.status).toBe(200);
    expect((await r.json())[0]).toMatchObject({ name: "acc", videoCount: 2 });
  });

  test("bad id → 400, unknown → 404", async () => {
    expect((await get("/api/accounts/Acc")).status).toBe(400);
    expect(await (await get("/api/accounts/Acc")).json()).toEqual({ error: "bad id" });
    expect((await get("/api/accounts/nope")).status).toBe(404);
    expect((await get("/api/videos/acc/nope")).status).toBe(404);
    expect((await get("/api/videos/acc/one?lang=EN")).status).toBe(400);
  });

  test("GET account and video", async () => {
    expect((await (await get("/api/accounts/acc")).json()).videos.length).toBe(2);
    const v = await (await get("/api/videos/acc/one")).json();
    expect(v).toMatchObject({ slug: "one", lang: null, current: "v2" });
    const en = await (await get("/api/videos/acc/one?lang=en")).json();
    expect(en).toMatchObject({ lang: "en", status: "review" });
  });

  test("PATCH status rules", async () => {
    const r = await patch("/api/videos/acc/two/status", { status: "approved" });
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual({ error: "เตรียม publish/ กับ Claude ก่อน" });
    const ok = await patch("/api/videos/acc/one/status", { status: "posted", posted: "2026-11-11" });
    expect(ok.status).toBe(200);
    expect((await (await get("/api/videos/acc/one")).json()).status).toBe("posted");
    expect((await patch("/api/videos/acc/one/status", { status: "nope" })).status).toBe(400);
  });

  test("rejects multi-line posted", async () => {
    const path = join(root, "accounts/acc/one/VIDEO.md");
    const before = await readFile(path, "utf8");
    const r = await patch("/api/videos/acc/one/status", { status: "posted", posted: "2026-11-11\nStatus: review" });
    expect(r.status).toBe(400);
    expect(await readFile(path, "utf8")).toBe(before);
  });

  test("POST review: pass keeps Status (publish/ not this version), send back needs a note and sets script", async () => {
    const path = join(root, "accounts/acc/one/VIDEO.md");
    const post = (body: unknown) =>
      app.handle(
        new Request("http://localhost/api/videos/acc/one/review", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
      );
    // one is approved, not in review
    expect((await post({ decision: "passed", today: "2026-12-01" })).status).toBe(409);
    await patch("/api/videos/acc/one/status", { status: "review" });
    await writeFile(join(root, "accounts/acc/one/publish/one.mp4"), "older render");

    expect((await post({ decision: "passed", today: "2026-12-01" })).status).toBe(200);
    let md = await readFile(path, "utf8");
    expect(md).toContain("Status: review\n");
    expect(md).toContain("Review: passed v2 2026-12-01\n");
    expect((await (await get("/api/videos/acc/one")).json()).review).toEqual({ decision: "passed", version: "v2", date: "2026-12-01", note: "" });

    expect((await post({ decision: "returned", today: "2026-12-02" })).status).toBe(409);
    expect((await post({ decision: "returned", note: "แก้ช็อต 3", today: "2026-12-02" })).status).toBe(200);
    md = await readFile(path, "utf8");
    expect(md).toContain("Status: script\n");
    expect(md).toContain("Review: returned v2 2026-12-02 — แก้ช็อต 3\n");
    expect(md.match(/^Review:/gm)).toHaveLength(1);
    expect((await post({ decision: "passed", today: "bad" })).status).toBe(400);
  });
});
