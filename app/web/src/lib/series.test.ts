import { describe, expect, test } from "bun:test";
import { bySeries } from "./series";

const v = (slug: string, series: string | null) => ({ slug, series });

describe("bySeries", () => {
  test("series first (in order of first slug), parts sorted, then the standalone clips", () => {
    const out = bySeries([v("a-ep2", "A"), v("solo", null), v("a-ep1", "A"), v("b-ep1", "B")]);
    expect(out.map((g) => [g.series, g.videos.map((x) => x.slug)])).toEqual([
      ["A", ["a-ep1", "a-ep2"]],
      ["B", ["b-ep1"]],
      [null, ["solo"]],
    ]);
  });
  test("no series at all: one plain group", () => {
    expect(bySeries([v("x", null), v("y", null)])).toEqual([{ series: null, videos: [v("x", null), v("y", null)] }]);
  });
  test("empty", () => expect(bySeries([])).toEqual([]));
});
