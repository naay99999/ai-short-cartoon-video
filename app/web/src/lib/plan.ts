import type { Slot, SlotKind, SlotState } from "@shorts/server/types";

export const KIND_LABEL: Record<SlotKind, string> = {
  series: "ซีรีส์",
  standalone: "เรื่องเดี่ยว",
  sponsor: "สปอนเซอร์",
  basket: "ตะกร้า",
};
export const KIND_CLASS: Record<SlotKind, string> = {
  series: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
  standalone: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200",
  sponsor: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  basket: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
};
export const STATE_LABEL: Record<SlotState, string> = {
  posted: "ลงแล้ว",
  ready: "พร้อมลง",
  "in production": "กำลังทำ",
  missing: "ไม่พบโฟลเดอร์",
  open: "ยังไม่มีคลิป",
};
export const STATE_CLASS: Record<SlotState, string> = {
  posted: "border-l-sky-500",
  ready: "border-l-emerald-500",
  "in production": "border-l-amber-500",
  missing: "border-l-red-500",
  open: "border-l-red-500 border-dashed",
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
