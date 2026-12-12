export const STATUSES = ["script", "review", "approved", "posted", "shelved"] as const;
export type Status = (typeof STATUSES)[number];
export type Group = "progress" | "review" | "approved" | "posted" | "shelved";

/** The status word of a `Status:` value: the first word, so "shelved (vote 1 = B won)" reads as shelved. */
export function statusWord(raw: string): string {
  return (raw.trim().split(/\s+/)[0] ?? "").toLowerCase();
}

/** A Status value the app and kit/ops tools know, or none yet (anything else shows as กำลังทำ with a warning). */
export function knownStatus(raw: string): boolean {
  const w = statusWord(raw);
  return w === "" || w === "-" || (STATUSES as readonly string[]).includes(w); // none yet: a new clip, not a typo
}

export function statusGroup(raw: string): Group {
  const s = statusWord(raw);
  return s === "review" || s === "approved" || s === "posted" || s === "shelved" ? s : "progress";
}

export function checkTransition(
  to: Status,
  ctx: { hasPublishMp4: boolean; posted?: string },
): { ok: true; posted: string } | { ok: false; reason: string } {
  if (to === "approved" && !ctx.hasPublishMp4) return { ok: false, reason: "เตรียม publish/ กับ Claude ก่อน" };
  if (to === "posted") {
    const v = ctx.posted?.trim();
    return v ? { ok: true, posted: v } : { ok: false, reason: "ใส่วันที่หรือลิงก์ที่โพสต์" };
  }
  return { ok: true, posted: "-" };
}
