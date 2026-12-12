import { describe, expect, test } from "bun:test";
import { bySeries, bySeriesFiltered, seriesName, slugBase } from "./series";

const v = (slug: string, series: string | null, updated: string | null = null) => ({ slug, series, updated });
const shape = <T extends { slug: string }>(out: { series: string | null; videos: T[] }[]) =>
  out.map((g) => [g.series, g.videos.map((x) => x.slug)]);

describe("seriesName", () => {
  test("drops part notes", () => {
    expect(seriesName("บ้านมรดก (house) EP2 of 6, follows EP1 vote")).toBe("บ้านมรดก (house)");
    expect(seriesName("พนักงานใหม่ (new-hire), finale")).toBe("พนักงานใหม่ (new-hire)");
    expect(seriesName("ร้านลับ")).toBe("ร้านลับ");
  });
  test("empty → null", () => {
    expect(seriesName(null)).toBeNull();
    expect(seriesName("  ")).toBeNull();
  });
});

test("slugBase", () => {
  expect(slugBase("gift-ep2b")).toBe("gift");
  expect(slugBase("night-shift-ep2")).toBe("night-shift");
  expect(slugBase("solo")).toBe("solo");
});

describe("bySeries", () => {
  test("newest story first, parts in number order, then the standalone clips", () => {
    const out = bySeries([
      v("a-ep2", "A", "2026-11-02"),
      v("solo", null, "2026-12-01"),
      v("a-ep10", "A", "2026-11-03"),
      v("a-ep1", "A", "2026-11-01"),
      v("b-ep1", "B", "2026-12-05"),
    ]);
    expect(shape(out)).toEqual([
      ["B", ["b-ep1"]],
      ["A", ["a-ep1", "a-ep2", "a-ep10"]],
      [null, ["solo"]],
    ]);
  });
  test("parts whose Series text drifts stay one story", () => {
    const out = bySeries([v("h-ep1", "H (h) EP1 of 6, idea X1"), v("h-ep2", "H (h) EP2 of 6, follows"), v("h-ep3", "H (h), finale")]);
    expect(shape(out)).toEqual([["H (h)", ["h-ep1", "h-ep2", "h-ep3"]]]);
  });
  test("a part without Series joins its siblings; slug-only stories group by slug base", () => {
    const out = bySeries([v("h-ep1", "H"), v("h-ep2", null), v("x", null), v("x-ep2", null), v("solo", null)]);
    expect(shape(out)).toEqual([
      ["H", ["h-ep1", "h-ep2"]],
      ["x", ["x", "x-ep2"]],
      [null, ["solo"]],
    ]);
  });
  test("no series at all: one plain group", () => {
    expect(shape(bySeries([v("x", null), v("y", null)]))).toEqual([[null, ["x", "y"]]]);
  });
  test("empty", () => expect(bySeries([])).toEqual([]));
});

describe("bySeriesFiltered", () => {
  test("a story keeps all its parts when one part matches; standalone clips only when they match", () => {
    const vids = [
      { ...v("a-ep1", "A", "2026-11-01"), group: "posted" },
      { ...v("a-ep2", "A", "2026-11-02"), group: "review" },
      { ...v("b-ep1", "B", "2026-11-03"), group: "posted" },
      { ...v("solo", null, "2026-11-04"), group: "review" },
      { ...v("solo2", null, "2026-11-05"), group: "posted" },
    ];
    const out = bySeriesFiltered(vids, (x) => x.group === "review");
    expect(shape(out)).toEqual([
      ["A", ["a-ep1", "a-ep2"]],
      [null, ["solo"]],
    ]);
  });
});
