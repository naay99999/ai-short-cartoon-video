import type { Slot, SlotKind, SlotState } from "@shorts/server/types";
import { stageInfo } from "./stage";

export const KIND_LABEL: Record<SlotKind, string> = {
  series: "ซีรีส์",
  standalone: "เรื่องเดี่ยว",
  sponsor: "สปอนเซอร์",
  basket: "ตะกร้า",
};
export const STATE_LABEL: Record<SlotState, string> = {
  posted: "ลงแล้ว",
  ready: "พร้อมลง",
  "in production": "กำลังทำ",
  missing: "ไม่พบโฟลเดอร์",
  open: "ยังไม่มีคลิป",
};
/** Slot state as text tone (no coloured stripes): ready reads as done-ish, gaps and missing folders as problems. */
export const STATE_TONE: Record<SlotState, string> = {
  posted: "text-muted-foreground",
  ready: "text-ok",
  "in production": "text-muted-foreground",
  missing: "text-foreground",
  open: "text-foreground",
};
export const PLATFORM_LABEL: Record<string, string> = { ig: "IG", tiktok: "TikTok", facebook: "FB", youtube: "YT" };
export const WEEKDAYS = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};

/** Weeks (Mon-Sun rows of ISO dates) covering `days` days from `from` (a Monday). */
export function calendarWeeks(from: string, days: number): string[][] {
  const weeks: string[][] = [];
  for (let i = 0; i < days; i += 7) weeks.push(Array.from({ length: 7 }, (_, k) => addDays(from, i + k)));
  return weeks;
}

/** Monday of the week that holds `date`, moved by `weeks`. */
export function mondayOf(date: string, weeks = 0): string {
  const d = new Date(`${date}T00:00:00Z`);
  return addDays(date, -((d.getUTCDay() + 6) % 7) + weeks * 7);
}

export function slotsByDate(slots: Slot[]): Map<string, Slot[]> {
  const m = new Map<string, Slot[]>();
  for (const s of slots) m.set(s.date, [...(m.get(s.date) ?? []), s]);
  return m;
}

/** "YYYY-MM-DD HH:MM" (or the date alone) that plan.py move takes for a slot. */
export const slotWhen = (s: Pick<Slot, "date" | "time">) => (s.time ? `${s.date} ${s.time}` : s.date);

/** The planned date of each clip (the latest slot when a clip is planned twice). */
export function plannedDates(slots: Slot[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of slots) if (s.slug && (!out[s.slug] || s.date > out[s.slug]!)) out[s.slug] = s.date;
  return out;
}

/** Bar width in % of the largest value (null → 0). */
export function barPct(v: number | null, max: number): number {
  if (v === null || !(max > 0)) return 0;
  return Math.max(2, Math.round((100 * v) / max));
}

export const fmtNum = (v: number | null | undefined, digits = 0) =>
  v === null || v === undefined ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

const KIND_EN: Record<string, string> = { series: "ซีรีส์", standalone: "เรื่องเดี่ยว", sponsor: "สปอนเซอร์", basket: "ตะกร้า", sale: "ขายของ" };

/** The other plan.py check lines (kit/ops/plan.py), in Thai; an unknown line passes through as is. */
function thaiWarning(w: string): string {
  let m = w.match(/^(\d{4}-\d{2}-\d{2}): (\S+) is not ready \((.+)\)$/);
  if (m) {
    const s = stageInfo({ title: "", stage: m[3]!, done: false, next: null, checks: [] });
    return `${shortDate(m[1]!)}: ${m[2]} ยังไม่พร้อม (ขั้น${s.label})`;
  }
  if ((m = w.match(/^(\d{4}-\d{2}-\d{2}): slot has no clip yet \((\w+)\)$/))) return `${shortDate(m[1]!)}: มีช่องในแผนแต่ยังไม่ได้เลือกคลิป (${KIND_EN[m[2]!] ?? m[2]})`;
  if ((m = w.match(/^(\d{4}-\d{2}-\d{2}): sponsor slot without a product$/))) return `${shortDate(m[1]!)}: ช่องสปอนเซอร์ยังไม่ระบุสินค้า`;
  if ((m = w.match(/^(\d{4}-\d{2}-\d{2}) and (\d{4}-\d{2}-\d{2}): two sale clips on consecutive days$/)))
    return `${shortDate(m[1]!)} และ ${shortDate(m[2]!)}: คลิปขายของติดกันสองวัน`;
  if ((m = w.match(/^next 7 days: (\d+) (\w+) clips, target (\d+)$/))) return `7 วันข้างหน้ามี${KIND_EN[m[2]!] ?? m[2]} ${m[1]} คลิป เกินเป้า ${m[3]}`;
  return w;
}

const shortDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" });

/**
 * plan.py check warnings in Thai, with the per-day "no slot" lines folded into one. The buffer and
 * "ready but not scheduled" lines are dropped: the page shows both as their own blocks.
 */
export function planWarnings(warnings: string[]): string[] {
  const empty: string[] = [];
  const out: string[] = [];
  for (const w of warnings) {
    const day = w.match(/^(\d{4}-\d{2}-\d{2}): no slot$/);
    if (day) empty.push(day[1]!);
    else if (/^buffer:/.test(w) || /^ready but not scheduled:/.test(w)) continue;
    else out.push(thaiWarning(w));
  }
  if (empty.length) {
    const range = empty.length === 1 ? shortDate(empty[0]!) : `${shortDate(empty[0]!)} – ${shortDate(empty.at(-1)!)}`;
    out.unshift(`ยังไม่มีคลิปลง ${empty.length} วัน (${range})`);
  }
  return out;
}
