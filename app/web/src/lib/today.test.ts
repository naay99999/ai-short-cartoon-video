import { describe, expect, test } from "bun:test";
import type { Slot, VideoCard } from "@shorts/server/types";
import { stageInfo } from "./stage";
import { todaySections } from "./today";

const card = (slug: string, over: Partial<VideoCard> = {}): VideoCard => ({
  account: "acc",
  slug,
  title: slug,
  series: null,
  status: "review",
  group: "review",
  statusKnown: true,
  current: "v2",
  pipeline: { title: slug, stage: "done", done: true, next: null, checks: [] },
  cover: null,
  langs: [],
  review: null,
  updated: "2026-11-30",
  touched: "2026-11-30",
  ...over,
});
const slot = (slug: string, date: string, time = "19:00", state = "ready") => ({ slug, date, time, state }) as Slot;

describe("todaySections", () => {
  test("a pass on the current version leaves the queue; a pass on an older version does not", () => {
    const s = todaySections(
      [
        card("a", { review: { decision: "passed", version: "v2", date: "2026-12-01", note: "" } }),
        card("b", { review: { decision: "passed", version: "v1", date: "2026-11-29", note: "" } }),
        card("c", { group: "progress", status: "script" }),
        card("d", { group: "posted", status: "posted" }),
      ],
      [],
      "2026-12-01",
    );
    const ids = Object.fromEntries(s.map((x) => [x.id, x.items.map((i) => i.slug)]));
    expect(ids).toEqual({ review: ["b"], publish: ["a"], progress: ["c"], posting: [] });
  });

  test("today's posts match the slot's own account, sorted by time", () => {
    const s = todaySections(
      [card("x", { group: "approved" }), card("x", { account: "other", group: "approved" }), card("y", { group: "approved" })],
      [
        { account: "acc", slot: slot("y", "2026-12-01", "20:00") },
        { account: "other", slot: slot("x", "2026-12-01", "18:00") },
        { account: "acc", slot: slot("x", "2026-12-02") },
      ],
      "2026-12-01",
    );
    expect(s.find((x) => x.id === "posting")!.items.map((i) => `${i.account}/${i.slug}`)).toEqual(["other/x", "acc/y"]);
  });

  test("with nothing to post today, shows the next day that has posts", () => {
    const s = todaySections(
      [card("x", { group: "approved" }), card("y", { group: "approved" })],
      [
        { account: "acc", slot: slot("x", "2026-12-01", "18:00", "posted") },
        { account: "acc", slot: slot("y", "2026-12-03") },
        { account: "acc", slot: slot("x", "2026-12-05") },
      ],
      "2026-12-01",
    );
    const p = s.find((x) => x.id === "posting")!;
    expect(p.title).toBe("ลงครั้งถัดไป");
    expect(p.items.map((i) => i.slug)).toEqual(["y"]);
  });
});

describe("stageInfo", () => {
  const p = (stage: string) => ({ title: "", stage, done: stage.startsWith("done"), next: null, checks: [] });
  test("maps status.py stages to Thai", () => {
    expect(stageInfo(p("3 script (write it, or wait for the user's approval)")).label).toBe("บท");
    expect(stageInfo(p("5.1 shot plan")).label).toBe("แผนช็อต");
    expect(stageInfo(p("7 render (use RESUME=1)")).label).toBe("เรนเดอร์");
    expect(stageInfo(p("2D 3 build")).label).toBe("สร้างภาพ");
    expect(stageInfo(p("done (cleared)"))).toMatchObject({ label: "เสร็จ", done: true });
  });
  test("unknown stage falls back to the raw text; error is flagged", () => {
    expect(stageInfo(p("9 something")).label).toBe("9 something");
    expect(stageInfo({ error: "boom" })).toMatchObject({ error: true });
  });
});
