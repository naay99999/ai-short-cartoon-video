export const STATUSES = ["script", "review", "approved", "posted"] as const;
export type Status = (typeof STATUSES)[number];
export type Group = "progress" | "review" | "approved" | "posted";

export function statusGroup(raw: string): Group {
  const s = raw.trim().toLowerCase();
  return s === "review" || s === "approved" || s === "posted" ? s : "progress";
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
