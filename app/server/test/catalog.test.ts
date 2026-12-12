import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFile, rm, writeFile } from "node:fs/promises";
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
      { name: "acc", look: "3d", language: "th", niche: "science", videoCount: 2, groups: { progress: 1, review: 0, approved: 1, posted: 0, shelved: 0 }, hasPlan: false },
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
    expect(stub.calls[0]!.slice(1)).toEqual(["kit/ops/status.py", "--json", "accounts/acc/one"]);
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

  test("passing a clip whose publish/ holds that version makes it approved", async () => {
    const { catalog } = setup();
    const vm = join(root, "accounts/acc/one/VIDEO.md");
    await writeFile(vm, (await readFile(vm, "utf8")).replace("Status: approved", "Status: review"));
    expect(await catalog.setReview({ account: "acc", slug: "one" }, { decision: "passed", today: "2026-12-11" })).toEqual({ ok: true });
    const text = await readFile(vm, "utf8");
    expect(text).toContain("Status: approved\n");
    expect(text).toContain("Review: passed v2 2026-12-11");
  });

  test("passing without a matching publish/ keeps review, but out of the review count", async () => {
    const { catalog } = setup();
    const vm = join(root, "accounts/acc/one/VIDEO.md");
    await writeFile(vm, (await readFile(vm, "utf8")).replace("Status: approved", "Status: review"));
    await writeFile(join(root, "accounts/acc/one/publish/one.mp4"), "older render");
    expect((await catalog.accounts())[0]!.groups.review).toBe(1);
    await catalog.setReview({ account: "acc", slug: "one" }, { decision: "passed", today: "2026-12-11" });
    expect(await readFile(vm, "utf8")).toContain("Status: review\n");
    expect((await catalog.accounts())[0]!.groups.review).toBe(0);
  });

  test("shelved with a note counts as shelved; an unknown word is flagged", async () => {
    const { catalog } = setup();
    const vm = join(root, "accounts/acc/one/VIDEO.md");
    await writeFile(vm, (await readFile(vm, "utf8")).replace("Status: approved", "Status: shelved (kept for later)"));
    const one = (await catalog.account("acc"))!.videos.find((v) => v.slug === "one")!;
    expect(one).toMatchObject({ group: "shelved", statusKnown: true });
    await writeFile(vm, (await readFile(vm, "utf8")).replace(/Status: .*/, "Status: draft"));
    expect((await catalog.account("acc"))!.videos.find((v) => v.slug === "one")).toMatchObject({ group: "progress", statusKnown: false });
  });
});

describe("lastTouched", () => {
  test("newest direct entry as a local date; null for a missing folder", async () => {
    const { mkdtemp, writeFile, utimes, mkdir } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { lastTouched } = await import("../src/catalog");
    const d = await mkdtemp(join(tmpdir(), "touched-"));
    await writeFile(join(d, "a.txt"), "x");
    await mkdir(join(d, "work"));
    const old = new Date(2026, 10, 20, 12);
    const newer = new Date(2026, 10, 28, 12);
    await utimes(join(d, "a.txt"), old, old);
    await utimes(join(d, "work"), newer, newer);
    expect(await lastTouched(d)).toBe("2026-11-28");
    expect(await lastTouched(join(d, "nope"))).toBeNull();
  });
});
