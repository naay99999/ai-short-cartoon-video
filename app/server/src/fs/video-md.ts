import { rename, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import type { VersionEntry } from "../types";
import { CONTINUATION, leadingFields, splitLines } from "./md-fields";

export type VideoMd = {
  fields: Record<string, string>;
  status: string;
  current: string;
  posted: string;
  versions: VersionEntry[];
};

const VERSION = /^- v(\d+)\s+(\d{4}-\d{2}-\d{2})\s+(.*)$/;

export function parseVideoMd(text: string): VideoMd {
  const { fields } = leadingFields(text);
  const get = (k: string) => fields[k] || "-";
  const versions: VersionEntry[] = [];
  let inVersions = false;
  for (const line of splitLines(text).lines) {
    if (/^##\s/.test(line)) inVersions = /^##\s+Versions\s*$/.test(line);
    else if (inVersions) {
      const m = line.match(VERSION);
      if (m) versions.push({ n: Number(m[1]), date: m[2]!, note: m[3]!.trim() });
    }
  }
  versions.sort((a, b) => b.n - a.n);
  return { fields, status: get("Status"), current: get("Current"), posted: get("Posted"), versions };
}

/** Set (string) or remove (null) `Key: value` lines in the leading field block only; missing keys are inserted at its end. */
export function setFieldLines(text: string, set: [key: string, value: string | null][]): string {
  const { end: blockEnd } = leadingFields(text);
  const { lines, eol } = splitLines(text);
  let end = blockEnd;
  for (const [key, value] of set) {
    const idx = lines.slice(0, end).findIndex((l) => l.startsWith(`${key}:`));
    // the field's own line plus its indented continuation lines
    let span = 1;
    while (idx >= 0 && idx + span < end && CONTINUATION.test(lines[idx + span]!)) span++;
    if (value === null) {
      if (idx >= 0) {
        lines.splice(idx, span);
        end -= span;
      }
    } else if (idx >= 0) {
      lines.splice(idx, span, `${key}: ${value}`);
      end -= span - 1;
    } else lines.splice(end++, 0, `${key}: ${value}`);
  }
  return lines.join(eol);
}

/** Rewrite only the Status: and Posted: lines of the leading field block (inserted after it when missing). */
export function setStatusLines(text: string, status: string, posted: string): string {
  return setFieldLines(text, [["Status", status], ["Posted", posted]]);
}

export async function writeAtomic(path: string, text: string): Promise<void> {
  const tmp = join(dirname(path), `.${basename(path)}.tmp`);
  await writeFile(tmp, text, "utf8");
  await rename(tmp, path);
}

/** The gallery's review decision on the current version, kept as one `Review:` line in VIDEO.md. */
export type Review = { decision: "passed" | "returned"; version: string; date: string; note: string };

const REVIEW = /^(passed|returned)\s+(v\d+)\s+(\d{4}-\d{2}-\d{2})(?:\s+[—-]\s+(.*))?$/;

export function parseReview(raw: string | undefined): Review | null {
  const m = raw?.trim().match(REVIEW);
  return m ? { decision: m[1] as Review["decision"], version: m[2]!, date: m[3]!, note: (m[4] ?? "").trim() } : null;
}

export function formatReview(r: Review): string {
  const note = r.note.replace(/[\r\n]+/g, " ").trim();
  return `${r.decision} ${r.version} ${r.date}${note ? ` — ${note}` : ""}`;
}
