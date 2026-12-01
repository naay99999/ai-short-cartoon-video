import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { idFromPath, isSegment, resolveMedia, videoDir, videoKey } from "../src/fs/paths";

let root = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "paths-"));
  const v = join(root, "accounts", "a", "s");
  await mkdir(join(v, "versions"), { recursive: true });
  await mkdir(join(v, "work"), { recursive: true });
  await writeFile(join(v, "versions", "v3.mp4"), "mp4");
  await writeFile(join(v, "work", "x.json"), "{}");
  await writeFile(join(v, "VIDEO.md"), "Status: review\n");
});
afterAll(() => rm(root, { recursive: true, force: true }));

describe("isSegment", () => {
  test("accepts kebab-case", () => expect(isSegment("sample-clip")).toBe(true));
  test.each(["Can", "a/b", "..", "", "ก"])("rejects %p", (s) => expect(isSegment(s)).toBe(false));
});

describe("videoKey / videoDir", () => {
  test("plain and lang forms", () => {
    expect(videoKey({ account: "a", slug: "s" })).toBe("a/s");
    expect(videoKey({ account: "a", slug: "s", lang: "en" })).toBe("a/s/lang/en");
    expect(videoDir("/r", { account: "a", slug: "s", lang: "en" })).toBe("/r/accounts/a/s/lang/en");
  });
});

describe("idFromPath", () => {
  test("ACCOUNT.md → account.changed", () =>
    expect(idFromPath("/r", "/r/accounts/a/ACCOUNT.md")).toEqual({ type: "account.changed", account: "a" }));
  test("plan.csv / metrics.csv → account.changed; other account files ignored", () => {
    expect(idFromPath("/r", "/r/accounts/a/plan.csv")).toEqual({ type: "account.changed", account: "a" });
    expect(idFromPath("/r", "/r/accounts/a/metrics.csv")).toEqual({ type: "account.changed", account: "a" });
    expect(idFromPath("/r", "/r/accounts/a/plan.csv.tmp")).toEqual({ type: "account.changed", account: "a" });
    expect(idFromPath("/r", "/r/accounts/a/ideas.csv")).toBeNull();
  });
  test("file in a video → video.changed", () =>
    expect(idFromPath("/r", "/r/accounts/a/s/VIDEO.md")).toEqual({ type: "video.changed", id: "a/s" }));
  test("frame file → its video", () =>
    expect(idFromPath("/r", "/r/accounts/a/s/frames/f0001.jpg")).toEqual({ type: "video.changed", id: "a/s" }));
  test("lang variant", () =>
    expect(idFromPath("/r", "/r/accounts/a/s/lang/en/voice.mp3")).toEqual({ type: "video.changed", id: "a/s/lang/en" }));
  test("outside accounts → null", () => {
    expect(idFromPath("/r", "/r/kit/tools/status.py")).toBeNull();
    expect(idFromPath("/r", "/r/accounts/.DS_Store")).toBeNull();
  });
});

describe("resolveMedia", () => {
  const id = { account: "a", slug: "s" };
  test("file under versions/", async () =>
    expect(await resolveMedia(root, id, "versions/v3.mp4")).toEndWith("/accounts/a/s/versions/v3.mp4"));
  test.each(["work/x.json", "../VIDEO.md", "versions/../VIDEO.md", "versions/none.mp4", "versions"])(
    "refuses %p",
    async (rel) => expect(await resolveMedia(root, id, rel)).toBeNull(),
  );
});
