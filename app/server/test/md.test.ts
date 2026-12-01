import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAccountMd } from "../src/fs/account-md";
import { leadingFields } from "../src/fs/md-fields";
import { parseVideoMd, setFieldLines, setStatusLines } from "../src/fs/video-md";

const VIDEO = readFileSync(join(import.meta.dir, "data/VIDEO.md"), "utf8");
const ACCOUNT = readFileSync(join(import.meta.dir, "data/ACCOUNT.md"), "utf8");

describe("parseVideoMd", () => {
  test("real sample-clip file", () => {
    const v = parseVideoMd(VIDEO);
    expect(v.status).toBe("approved");
    expect(v.current).toBe("v3");
    expect(v.posted).toBe("-");
    expect(v.fields.Sponsor).toStartWith("Acme");
    expect(v.versions.map((x) => x.n)).toEqual([3, 2, 1]);
    expect(v.versions.every((x) => x.date === "2026-11-10")).toBe(true);
    expect(v.versions[0]!.note).toStartWith("subs moved");
  });
  test("garbage never throws, fields are -", () => {
    const v = parseVideoMd("\u0000\n:::\n");
    expect([v.status, v.current, v.posted]).toEqual(["-", "-", "-"]);
    expect(v.versions).toEqual([]);
  });
});

describe("parseAccountMd", () => {
  test("real demo-explain file", () => {
    const a = parseAccountMd(ACCOUNT);
    expect(a.title).toBe("demo-explain");
    expect(a.fields.Look).toStartWith("3d");
    expect(a.fields.Platform).toStartWith("TikTok");
    expect(a.notes).toStartWith("## Notes");
  });
});

describe("leadingFields", () => {
  test("end is the line after the last field", () => {
    const r = leadingFields("# T\n\nA: 1\nB: 2\n\nC: 3\n");
    expect(r).toEqual({ heading: "T", fields: { A: "1", B: "2" }, end: 4 });
  });
});

describe("setStatusLines", () => {
  test("changes exactly the Status and Posted lines", () => {
    const out = setStatusLines(VIDEO, "posted", "2026-11-11 tiktok.com/x");
    const a = VIDEO.split("\n"), b = out.split("\n");
    expect(b.length).toBe(a.length);
    const diff = a.map((l, i) => (l === b[i] ? -1 : i)).filter((i) => i >= 0);
    expect(diff).toEqual([0, 2]);
    expect(b[0]).toBe("Status: posted");
    expect(b[2]).toBe("Posted: 2026-11-11 tiktok.com/x");
  });
  test("keeps CRLF and no trailing newline", () => {
    const out = setStatusLines("Status: review\r\nCurrent: v1\r\nPosted: -", "approved", "-");
    expect(out).toBe("Status: approved\r\nCurrent: v1\r\nPosted: -");
  });
  test("creates lines in empty text", () => {
    expect(setStatusLines("", "review", "-")).toBe("Status: review\nPosted: -\n");
  });
  test("inserts a missing Posted line after the last field line", () => {
    expect(setStatusLines("Status: script\nCurrent: -\n\n## Versions\n", "review", "-")).toBe(
      "Status: review\nCurrent: -\nPosted: -\n\n## Versions\n",
    );
  });
});

describe("setFieldLines", () => {
  const base = "Status: posted\nPosted: 2026-11-12\n\n## Versions\n- v1 2026-11-12  a\n";
  test("adds a field after the block", () => {
    expect(setFieldLines(base, [["Sponsor", "acme"]])).toBe(
      "Status: posted\nPosted: 2026-11-12\nSponsor: acme\n\n## Versions\n- v1 2026-11-12  a\n",
    );
  });
  test("replaces in place", () => {
    const t = "Status: posted\nSponsor: old\nPosted: 2026-11-12\n";
    expect(setFieldLines(t, [["Sponsor", "new"]])).toBe("Status: posted\nSponsor: new\nPosted: 2026-11-12\n");
  });
  test("null removes the line only", () => {
    const t = "Status: posted\nSponsor: old\nPosted: 2026-11-12\n\nbody\n";
    expect(setFieldLines(t, [["Sponsor", null]])).toBe("Status: posted\nPosted: 2026-11-12\n\nbody\n");
  });
  test("removing then adding keeps positions right", () => {
    const t = "Status: posted\nSponsor: old\n\nbody\n";
    expect(setFieldLines(t, [["Sponsor", null], ["Posted", "x"]])).toBe("Status: posted\nPosted: x\n\nbody\n");
  });
  test("keeps CRLF", () => {
    expect(setFieldLines(base.replaceAll("\n", "\r\n"), [["Sponsor", "acme"]])).toBe(
      "Status: posted\r\nPosted: 2026-11-12\r\nSponsor: acme\r\n\r\n## Versions\r\n- v1 2026-11-12  a\r\n",
    );
  });
});
