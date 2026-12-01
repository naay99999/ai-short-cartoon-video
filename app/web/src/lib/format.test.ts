import { expect, test } from "bun:test";
import { formatCount, formatPercent } from "./format";

test("formatCount abbreviates thousands and millions", () => {
  expect(formatCount(0)).toBe("0");
  expect(formatCount(999)).toBe("999");
  expect(formatCount(1000)).toBe("1K");
  expect(formatCount(12345)).toBe("12.3K");
  expect(formatCount(1_250_000)).toBe("1.3M");
});
test("formatPercent rounds to a whole percent", () => {
  expect(formatPercent(67.6)).toBe("68%");
  expect(formatPercent(0)).toBe("0%");
});
