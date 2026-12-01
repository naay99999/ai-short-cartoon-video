import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { realpath, rm, symlink } from "node:fs/promises";
import { join } from "node:path";
import { createApp } from "../src/app";
import { revealCommand } from "../src/kit/reveal";
import { makeTree, stubRunner } from "./fixture";

let root = "";
let calls: string[][] = [];
let app: ReturnType<typeof createApp>;
beforeEach(async () => {
  root = await realpath(await makeTree());
  const s = stubRunner({});
  calls = s.calls;
  app = createApp({ root, runner: s.runner });
});
afterEach(() => rm(root, { recursive: true, force: true }));

const post = (p: string, body: unknown) =>
  app.handle(new Request(`http://localhost${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const opens = () => calls.filter((c) => !c.includes("kit/tools/status.py"));

describe("reveal", () => {
  test("opens the video folder, a subfolder, or selects a file", async () => {
    const one = join(root, "accounts/acc/one");
    expect((await post("/api/videos/acc/one/reveal", { path: "" })).status).toBe(200);
    expect((await post("/api/videos/acc/one/reveal", { path: "publish" })).status).toBe(200);
    expect((await post("/api/videos/acc/one/reveal", { path: "versions/v2.mp4" })).status).toBe(200);
    expect(opens()).toEqual([
      revealCommand(one, true),
      revealCommand(join(one, "publish"), true),
      revealCommand(join(one, "versions/v2.mp4"), false),
    ]);
  });

  test("lang variant folder", async () => {
    expect((await post("/api/videos/acc/one/reveal?lang=en", { path: "" })).status).toBe(200);
    expect(opens()).toEqual([revealCommand(join(root, "accounts/acc/one/lang/en"), true)]);
  });

  test("refuses missing files, traversal and symlink escape", async () => {
    await symlink(root, join(root, "accounts/acc/one/out"));
    expect((await post("/api/videos/acc/one/reveal", { path: "versions/v9.mp4" })).status).toBe(404);
    expect((await post("/api/videos/acc/one/reveal", { path: "../two" })).status).toBe(404);
    expect((await post("/api/videos/acc/one/reveal", { path: "out" })).status).toBe(404);
    expect((await post("/api/videos/acc/nope/reveal", { path: "" })).status).toBe(404);
    expect((await post("/api/videos/acc/one/reveal", { path: "a b" })).status).toBe(400);
    expect(opens()).toEqual([]);
  });

  test("platform commands", () => {
    expect(revealCommand("/a/f.mp4", false, "darwin")).toEqual(["open", "-R", "/a/f.mp4"]);
    expect(revealCommand("/a", true, "darwin")).toEqual(["open", "/a"]);
    expect(revealCommand("/a/f.mp4", false, "linux")).toEqual(["xdg-open", "/a"]);
  });
});
