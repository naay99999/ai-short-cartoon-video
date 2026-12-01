import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createApp } from "../src/app";
import { parseComments } from "../src/fs/comments";
import { makeTree, stubRunner } from "./fixture";

let root = "";
let app: ReturnType<typeof createApp>;
beforeEach(async () => {
  root = await makeTree();
  app = createApp({ root, runner: stubRunner({}).runner });
});
afterEach(() => rm(root, { recursive: true, force: true }));

const get = (p: string) => app.handle(new Request(`http://localhost${p}`));
const put = (p: string, body: unknown) =>
  app.handle(new Request(`http://localhost${p}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const file = () => join(root, "accounts/acc/one/publish/comments.json");

describe("pinned comments", () => {
  test("parseComments keeps valid options only", () => {
    expect(parseComments(null)).toBeNull();
    expect(parseComments("not json")).toBeNull();
    expect(parseComments(JSON.stringify({ options: [] }))).toBeNull();
    const c = parseComments(JSON.stringify({ options: [{ id: "a", text: "x" }, { id: "", text: "y" }, { id: "b" }, { id: "c", text: "z", why: 3 }], chosen: "zz" }));
    expect(c).toEqual({ options: [{ id: "a", text: "x", why: null, recommended: false }, { id: "c", text: "z", why: null, recommended: false }], chosen: null });
  });

  test("GET video carries the options", async () => {
    const v = await (await get("/api/videos/acc/one")).json();
    expect(v.comments).toEqual({
      options: [{ id: "a", text: "แฉ หรือ ยอม", why: "one word", recommended: true }, { id: "b", text: "เดาก่อน", why: null, recommended: false }],
      chosen: null,
    });
    expect((await (await get("/api/videos/acc/two")).json()).comments).toBeNull();
  });

  test("PUT chooses one and keeps the rest of the file", async () => {
    const r = await put("/api/videos/acc/one/comment", { id: "b" });
    expect(r.status).toBe(200);
    const saved = JSON.parse(await readFile(file(), "utf8"));
    expect(saved.chosen).toBe("b");
    expect(saved.options[0].why).toBe("one word");
    expect((await (await get("/api/videos/acc/one")).json()).comments.chosen).toBe("b");
  });

  test("PUT rejects unknown ids, bad ids and videos without options", async () => {
    const before = await readFile(file(), "utf8");
    expect((await put("/api/videos/acc/one/comment", { id: "zz" })).status).toBe(409);
    expect((await put("/api/videos/acc/one/comment", { id: "../x" })).status).toBe(400);
    expect((await put("/api/videos/acc/two/comment", { id: "a" })).status).toBe(409);
    expect((await put("/api/videos/acc/nope/comment", { id: "a" })).status).toBe(404);
    expect(await readFile(file(), "utf8")).toBe(before);
  });

  test("PUT with a broken file is a 409, the file stays", async () => {
    await writeFile(file(), "{broken");
    expect((await put("/api/videos/acc/one/comment", { id: "a" })).status).toBe(409);
    expect(await readFile(file(), "utf8")).toBe("{broken");
  });
});
