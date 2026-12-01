import { describe, expect, test } from "bun:test";
import type { Slot } from "@shorts/server/types";
import { barPct, calendarWeeks, fmtNum, mondayOf, plannedDates, planWarnings, slotWhen, slotsByDate } from "./plan";

const slot = (date: string, slug: string, time = "18:00") => ({ date, time, slug }) as Slot;

describe("plan helpers", () => {
  test("calendarWeeks: Mon-Sun rows", () => {
    const w = calendarWeeks("2026-11-16", 14);
    expect(w.length).toBe(2);
    expect(w[0]![0]).toBe("2026-11-16");
    expect(w[0]![6]).toBe("2026-11-22");
    expect(w[1]![6]).toBe("2026-11-29");
  });
  test("mondayOf", () => {
    expect(mondayOf("2026-11-25")).toBe("2026-11-23");
    expect(mondayOf("2026-11-23")).toBe("2026-11-23");
    expect(mondayOf("2026-11-29", -1)).toBe("2026-11-16");
    expect(mondayOf("2026-12-31", 1)).toBe("2027-01-04");
  });
  test("slotsByDate, plannedDates, slotWhen", () => {
    const s = [slot("2026-11-26", "a"), slot("2026-11-26", "", "20:00"), slot("2026-11-28", "a", "")];
    expect(slotsByDate(s).get("2026-11-26")?.length).toBe(2);
    expect(plannedDates(s)).toEqual({ a: "2026-11-28" });
    expect(slotWhen(s[0]!)).toBe("2026-11-26 18:00");
    expect(slotWhen(s[2]!)).toBe("2026-11-28");
  });
  test("barPct and fmtNum", () => {
    expect(barPct(5, 10)).toBe(50);
    expect(barPct(0.01, 10)).toBe(2);
    expect(barPct(null, 10)).toBe(0);
    expect(barPct(3, 0)).toBe(0);
    expect(fmtNum(null)).toBe("—");
    expect(fmtNum(489000)).toBe("489,000");
    expect(fmtNum(3.456, 1)).toBe("3.5");
  });
});

describe("planWarnings", () => {
  test("folds per-day gaps, drops lines the page shows elsewhere, keeps the rest", () => {
    const w = planWarnings([
      "buffer: 0 ready clip(s) scheduled ahead, target 3",
      "2026-12-01: no slot",
      "2026-12-02: no slot",
      "2026-12-07: no slot",
      "ready but not scheduled: a, b",
      "mix: 2 sale clips, target 1",
    ]);
    expect(w).toHaveLength(2);
    expect(w[0]).toStartWith("ยังไม่มีคลิปลง 3 วัน (");
    expect(w[1]).toBe("mix: 2 sale clips, target 1"); // unknown lines pass through
    expect(planWarnings([])).toEqual([]);
    expect(planWarnings(["2026-12-03: story-ep2 is not ready (4 voice)"])[0]).toEndWith("story-ep2 ยังไม่พร้อม (ขั้นเสียงพากย์)");
    expect(planWarnings(["next 7 days: 2 sale clips, target 1"])[0]).toBe("7 วันข้างหน้ามีขายของ 2 คลิป เกินเป้า 1");
  });
});
