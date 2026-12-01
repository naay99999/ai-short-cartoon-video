import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createApp } from "../src/app";
import { createBus } from "../src/live/bus";
import { createWatcher } from "../src/live/watch";
import type { LiveEvent } from "../src/types";
import { makeTree, stubRunner } from "./fixture";

let root = "";
beforeEach(async () => (root = await makeTree()));
afterEach(() => rm(root, { recursive: true, force: true }));

const settle = () => Bun.sleep(250);

/** Start a watcher, let FSEvents flush the fixture's own creation events, then start recording. */
async function startWatch(debounceMs: number) {
  const got: LiveEvent[] = [];
  let rec = false;
  const w = createWatcher(root, (e) => rec && got.push(e), debounceMs);
  await Bun.sleep(400 + debounceMs);
  rec = true;
  return { got, w };
}

describe("bus", () => {
  test("subscribe and unsubscribe", () => {
    const bus = createBus();
    const got: LiveEvent[] = [];
    const off = bus.subscribe((e) => got.push(e));
    bus.emit({ type: "account.changed", account: "a" });
    off();
    bus.emit({ type: "account.changed", account: "b" });
    expect(got).toEqual([{ type: "account.changed", account: "a" }]);
  });
});

describe("watcher", () => {
  test("a burst of frame writes → one event", async () => {
    const { got, w } = await startWatch(300);
    const frames = join(root, "accounts/acc/one/frames");
    await mkdir(frames, { recursive: true });
    await Promise.all(Array.from({ length: 200 }, (_, i) => writeFile(join(frames, `f${i}.jpg`), "x")));
    await Bun.sleep(900);
    w.close();
    expect(got).toEqual([{ type: "video.changed", id: "acc/one" }]);
  });

  test("ACCOUNT.md edit → account.changed", async () => {
    const { got, w } = await startWatch(50);
    await writeFile(join(root, "accounts/acc/ACCOUNT.md"), "# acc\n");
    await settle();
    w.close();
    expect(got).toContainEqual({ type: "account.changed", account: "acc" });
  });

  test("coalesces bursts and survives deletes", async () => {
    const { got, w } = await startWatch(50);
    await rm(join(root, "accounts/acc/one/lang"), { recursive: true, force: true });
    await settle();
    expect(got.some((e) => e.type === "video.changed" && e.id.startsWith("acc/one"))).toBe(true);
    got.length = 0;
    await writeFile(join(root, "accounts/acc/two/SCRIPT.md"), "Status: approved\n");
    await settle();
    w.close();
    expect(got).toEqual([{ type: "video.changed", id: "acc/two" }]);
  });
});

describe("SSE", () => {
  test("bus events reach /api/events", async () => {
    const bus = createBus();
    const app = createApp({ root, runner: stubRunner({}).runner, bus });
    const res = await app.handle(new Request("http://localhost/api/events"));
    expect(res.headers.get("content-type")).toStartWith("text/event-stream");
    const reader = res.body!.getReader();
    setTimeout(() => bus.emit({ type: "video.changed", id: "acc/one" }), 20);
    let text = "";
    while (!text.includes("data:")) text += new TextDecoder().decode((await reader.read()).value);
    await reader.cancel();
    expect(text).toContain('data: {"type":"video.changed","id":"acc/one"}\n\n');
  });

  test("watch option wires watcher → cache invalidation → bus", async () => {
    const bus = createBus();
    const stub = stubRunner({});
    const app = createApp({ root, runner: stub.runner, bus, watch: true, debounceMs: 50 });
    const got: LiveEvent[] = [];
    await app.handle(new Request("http://localhost/api/videos/acc/one"));
    await Bun.sleep(450);
    bus.subscribe((e) => got.push(e));
    await writeFile(join(root, "accounts/acc/one/VIDEO.md"), "Status: review\n");
    await settle();
    await app.handle(new Request("http://localhost/api/videos/acc/one"));
    app.stopWatch?.();
    expect(got).toContainEqual({ type: "video.changed", id: "acc/one" });
    expect(stub.calls.filter((c) => c.at(-1) === "accounts/acc/one").length).toBe(2);
  });
});
