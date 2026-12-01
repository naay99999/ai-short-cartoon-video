import { describe, expect, test } from "bun:test";
import type { Slot } from "@shorts/server/types";
import { barPct, calendarWeeks, fmtNum, mondayOf, plannedDates, slotWhen, slotsByDate } from "./plan";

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
