import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { rm, symlink, writeFile } from "node:fs/promises";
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

const get = (p: string, headers: Record<string, string> = {}) => app.handle(new Request(`http://localhost${p}`, { headers }));

describe("media", () => {
  test("full file", async () => {
    const r = await get("/media/acc/one/publish/cover.jpg");
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("jpgdata");
    expect(r.headers.get("accept-ranges")).toBe("bytes");
  });
  test("range a-b", async () => {
    const r = await get("/media/acc/one/versions/v2.mp4", { range: "bytes=0-3" });
    expect(r.status).toBe(206);
    expect(await r.text()).toBe("0123");
    expect(r.headers.get("content-range")).toBe("bytes 0-3/10");
  });
  test("range a- and suffix", async () => {
    expect(await (await get("/media/acc/one/versions/v2.mp4", { range: "bytes=7-" })).text()).toBe("789");
    const r = await get("/media/acc/one/versions/v2.mp4", { range: "bytes=-2" });
    expect(await r.text()).toBe("89");
    expect(r.headers.get("content-range")).toBe("bytes 8-9/10");
  });
  test("unsatisfiable → 416", async () => {
    const r = await get("/media/acc/one/versions/v2.mp4", { range: "bytes=999999-" });
    expect(r.status).toBe(416);
    expect(r.headers.get("content-range")).toBe("bytes */10");
  });
  test("lang variant path", async () => {
    await writeFile(join(root, "accounts/acc/one/lang/en/cover.txt"), "no");
    expect((await get("/media/acc/one/cover.txt?lang=en")).status).toBe(403);
  });
  test("outside versions/publish → 403", async () => {
    expect((await get("/media/acc/one/VIDEO.md")).status).toBe(403);
    expect((await get("/media/acc/one/SCRIPT.md")).status).toBe(403);
  });
  test("refuses encoded traversal and symlink escape", async () => {
    await writeFile(join(root, "outside.txt"), "secret");
    await symlink(join(root, "outside.txt"), join(root, "accounts/acc/one/versions/evil.mp4"));
    expect((await get("/media/acc/one/versions/%2e%2e/VIDEO.md")).status).toBe(403);
    expect((await get("/media/acc/one/versions/%2e%2e%2f%2e%2e%2f%2e%2e%2foutside.txt")).status).toBe(403);
    expect((await get("/media/acc/one/versions/evil.mp4")).status).toBe(403);
  });
  test("bad id → 400", async () => expect((await get("/media/Acc/one/publish/cover.jpg")).status).toBe(400));
});
