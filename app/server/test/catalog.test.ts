import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { createCatalog } from "../src/catalog";
import { createStatusService } from "../src/kit/status";
import { makeTree, okResult, stubRunner } from "./fixture";

let root = "";
beforeEach(async () => (root = await makeTree()));
afterEach(() => rm(root, { recursive: true, force: true }));

function setup(map = {}) {
  const stub = stubRunner(map);
  const status = createStatusService(root, stub.runner);
  return { stub, status, catalog: createCatalog(root, status) };
}

describe("catalog", () => {
  test("accounts() summarises from VIDEO.md", async () => {
    const { catalog, stub } = setup();
    expect(await catalog.accounts()).toEqual([
      { name: "acc", look: "3d", language: "th", niche: "science", videoCount: 2, groups: { progress: 1, review: 0, approved: 1, posted: 0 } },
    ]);
    expect(stub.calls.length).toBe(0);
  });

  test("account() lists cards sorted by slug", async () => {
    const { catalog } = setup({ "accounts/acc/one": okResult("done (cleared)", "หนึ่ง") });
    const a = (await catalog.account("acc"))!;
    expect(a.title).toBe("acc");
    expect(a.notes).toStartWith("## Notes");
    expect(a.videos.map((v) => v.slug)).toEqual(["one", "two"]);
    const [one, two] = a.videos;
    expect(one).toMatchObject({ title: "หนึ่ง", series: "ซีรีส์หนึ่ง", status: "approved", group: "approved", current: "v2", langs: ["en"], cover: expect.stringMatching(/^\/media\/acc\/one\/publish\/cover\.jpg\?t=\d+$/) });
    expect(two).toMatchObject({ series: null, status: "-", group: "progress", cover: null, langs: [] });
    expect(await catalog.account("nope")).toBeNull();
  });

  test("video() detail", async () => {
    const { catalog } = setup();
    const v = (await catalog.video({ account: "acc", slug: "one" }))!;
    expect(v.versions.map((x) => [x.n, x.url?.replace(/\?t=\d+$/, "")])).toEqual([
      [2, "/media/acc/one/versions/v2.mp4"],
      [1, undefined],
    ]);
    expect(v.publishVideo).toMatch(/^\/media\/acc\/one\/publish\/one\.mp4\?t=\d+$/);
    expect(v.caption).toBe("caption #tag\n");
    expect(v.postTitle).toBe("Post title");
    expect(v.cover).toMatch(/^\/media\/acc\/one\/publish\/cover\.jpg\?t=\d+$/);
    expect(v.script).toContain("บทพูด");
    expect(v.fields.Sponsor).toBe("Brand");
    expect(v.lang).toBeNull();
    expect(await catalog.video({ account: "acc", slug: "zzz" })).toBeNull();
  });

  test("video() lang variant", async () => {
    const { catalog } = setup();
    const v = (await catalog.video({ account: "acc", slug: "one", lang: "en" }))!;
    expect(v).toMatchObject({ lang: "en", status: "review", current: "v1", cover: null, publishVideo: null });
  });

  test("pipeline error does not break the account", async () => {
    const { catalog } = setup({ "accounts/acc/two": { code: 1, stdout: "", stderr: "Traceback: boom", timedOut: false } });
    const a = (await catalog.account("acc"))!;
    expect(a.videos[1]!.pipeline).toEqual({ error: "Traceback: boom" });
    expect(a.videos[0]!.pipeline).toMatchObject({ stage: "4 voice" });
  });

  test("bad json and timeout become errors", async () => {
    const { status } = setup({ "accounts/acc/one": { code: 0, stdout: "nope", stderr: "", timedOut: false }, "accounts/acc/two": "hang" });
    expect(await status.get({ account: "acc", slug: "one" })).toEqual({ error: "bad json" });
    expect(await status.get({ account: "acc", slug: "two" }, 50)).toEqual({ error: "timeout" });
  });

  test("status cache and invalidate", async () => {
    const { status, stub } = setup();
    const id = { account: "acc", slug: "one" };
    await status.get(id);
    await status.get(id);
    expect(stub.calls.length).toBe(1);
    expect(stub.calls[0]!.slice(1)).toEqual(["kit/tools/status.py", "--json", "accounts/acc/one"]);
    status.invalidate("acc/one");
    await status.get(id);
    expect(stub.calls.length).toBe(2);
  });

  test("setStatus rules and write", async () => {
    const { catalog } = setup();
    expect(await catalog.setStatus({ account: "acc", slug: "two" }, "approved")).toEqual({ ok: false, code: 409, reason: "เตรียม publish/ กับ Claude ก่อน" });
    expect(await catalog.setStatus({ account: "acc", slug: "zzz" }, "review")).toMatchObject({ ok: false, code: 404 });
    expect(await catalog.setStatus({ account: "acc", slug: "one" }, "posted", "2026-11-11 x.com/1")).toEqual({ ok: true });
    const md = await readFile(join(root, "accounts/acc/one/VIDEO.md"), "utf8");
    expect(md).toStartWith("Status: posted\nCurrent: v2\nPosted: 2026-11-11 x.com/1\nSponsor: Brand\n");
  });

  test("setStatus invalidates the pipeline cache", async () => {
    const { catalog, status, stub } = setup();
    const id = { account: "acc", slug: "one" };
    await status.get(id);
    await catalog.setStatus(id, "review");
    await status.get(id);
    expect(stub.calls.length).toBe(2);
  });

  test("setStatus creates VIDEO.md when missing", async () => {
    const { catalog } = setup();
    expect(await catalog.setStatus({ account: "acc", slug: "two" }, "review")).toEqual({ ok: true });
    expect(await readFile(join(root, "accounts/acc/two/VIDEO.md"), "utf8")).toBe("Status: review\nPosted: -\n");
  });
});
