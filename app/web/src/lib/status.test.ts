import { expect, test } from "bun:test";
import { initialPosted, postNudge } from "./status";

test("a posted video keeps its stored Posted value", () => {
  expect(initialPosted("2026-11-01 tiktok.com/@x/1", "2026-11-10")).toBe("2026-11-01 tiktok.com/@x/1");
});
test("no stored value → today", () => {
  expect(initialPosted("-", "2026-11-10")).toBe("2026-11-10");
  expect(initialPosted("", "2026-11-10")).toBe("2026-11-10");
});

test("postNudge: approved and its last version is 2+ days old", () => {
  expect(postNudge({ group: "approved", updated: "2026-12-09" }, "2026-12-11")).toBe(true);
  expect(postNudge({ group: "approved", updated: "2026-12-10" }, "2026-12-11")).toBe(false);
  expect(postNudge({ group: "approved", updated: null }, "2026-12-11")).toBe(false);
  expect(postNudge({ group: "posted", updated: "2026-11-01" }, "2026-12-11")).toBe(false);
});
