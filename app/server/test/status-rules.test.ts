import { describe, expect, test } from "bun:test";
import { checkTransition, knownStatus, statusGroup } from "../src/status-rules";

describe("checkTransition", () => {
  test("approved needs publish mp4", () => {
    expect(checkTransition("approved", { hasPublishMp4: false })).toEqual({ ok: false, reason: "เตรียม publish/ กับ Claude ก่อน" });
    expect(checkTransition("approved", { hasPublishMp4: true })).toEqual({ ok: true, posted: "-" });
  });
  test("posted needs a value", () => {
    expect(checkTransition("posted", { hasPublishMp4: true }).ok).toBe(false);
    expect(checkTransition("posted", { hasPublishMp4: true, posted: "  " }).ok).toBe(false);
    expect(checkTransition("posted", { hasPublishMp4: true, posted: "2026-11-11" })).toEqual({ ok: true, posted: "2026-11-11" });
  });
  test("leaving posted resets Posted", () => {
    expect(checkTransition("review", { hasPublishMp4: false, posted: "x" })).toEqual({ ok: true, posted: "-" });
  });
});

describe("statusGroup", () => {
  test.each(["script", "draft", "-", "weird", ""])("%p → progress", (s) => expect(statusGroup(s)).toBe("progress"));
  test("known groups, case-insensitive", () => {
    expect(statusGroup("Review")).toBe("review");
    expect(statusGroup("approved")).toBe("approved");
    expect(statusGroup("posted")).toBe("posted");
    expect(statusGroup("shelved")).toBe("shelved");
  });
  test("the first word decides, notes after it are kept out", () => {
    expect(statusGroup("shelved (vote 1 = B won; kept)")).toBe("shelved");
    expect(statusGroup("posted 2026-12-01")).toBe("posted");
  });
});

describe("knownStatus", () => {
  test.each(["script", "Review", "approved", "posted", "shelved (x)", "-", ""])("%p known", (s) => expect(knownStatus(s)).toBe(true));
  test.each(["draft", "done", "ready"])("%p unknown", (s) => expect(knownStatus(s)).toBe(false));
});
