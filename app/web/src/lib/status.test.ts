import { expect, test } from "bun:test";
import { initialPosted } from "./status";

test("a posted video keeps its stored Posted value", () => {
  expect(initialPosted("2026-11-01 tiktok.com/@x/1", "2026-11-10")).toBe("2026-11-01 tiktok.com/@x/1");
});
test("no stored value → today", () => {
  expect(initialPosted("-", "2026-11-10")).toBe("2026-11-10");
  expect(initialPosted("", "2026-11-10")).toBe("2026-11-10");
});
