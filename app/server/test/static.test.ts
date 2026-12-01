import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/app";
import { makeTree, stubRunner } from "./fixture";

let root = "";
let dist = "";
let app: ReturnType<typeof createApp>;
beforeAll(async () => {
  root = await makeTree();
  dist = await mkdtemp(join(tmpdir(), "dist-"));
  await mkdir(join(dist, "assets"));
  await writeFile(join(dist, "index.html"), "<html>app</html>");
  await writeFile(join(dist, "assets", "a.js"), "console.log(1)");
  await writeFile(join(root, "secret.txt"), "nope");
  app = createApp({ root, runner: stubRunner({}).runner, staticDir: dist });
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(dist, { recursive: true, force: true });
});

const get = (p: string) => app.handle(new Request(`http://localhost${p}`));

describe("static (start mode)", () => {
  test("serves built assets", async () => {
    const r = await get("/assets/a.js");
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("console.log(1)");
  });
  test("SPA fallback for app routes", async () => {
    for (const p of ["/", "/my-account", "/my-account/my-video?lang=en"]) {
      const r = await get(p);
      expect(r.status).toBe(200);
      expect(await r.text()).toBe("<html>app</html>");
    }
  });
  test("API still answers; unknown API paths are 404, not index.html", async () => {
    expect((await get("/api/health")).status).toBe(200);
    expect((await get("/api/nope")).status).toBe(404);
    expect((await get("/media/acc/one/nope.mp4")).status).toBe(403);
  });
  test("no escape from dist", async () => {
    const r = await get("/assets/%2e%2e/%2e%2e/secret.txt");
    expect(await r.text()).not.toBe("nope");
  });
  test("missing asset → 404", async () => expect((await get("/assets/missing.js")).status).toBe(404));
});
