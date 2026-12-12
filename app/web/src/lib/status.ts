export type Group = "progress" | "review" | "approved" | "posted" | "shelved";

export const GROUPS: Group[] = ["progress", "review", "approved", "posted", "shelved"];

export const GROUP_LABEL: Record<Group, string> = {
  progress: "กำลังทำ",
  review: "รอตรวจ",
  approved: "พร้อมโพสต์",
  posted: "โพสต์แล้ว",
  shelved: "พักไว้",
};

/** Status is typographic, not a coloured pill: only "ready" carries a hue; review reads as the strongest text. */
export const GROUP_TEXT: Record<Group, string> = {
  progress: "text-muted-foreground",
  review: "font-semibold text-foreground",
  approved: "font-medium text-ok",
  posted: "text-muted-foreground",
  shelved: "text-muted-foreground",
};

export const STATUS_OF_GROUP: Record<Group, "script" | "review" | "approved" | "posted" | "shelved"> = {
  progress: "script",
  review: "review",
  approved: "approved",
  posted: "posted",
  shelved: "shelved",
};

/** The Posted input starts from the stored value (keeps dates and links); `-` or empty → today. */
export function initialPosted(stored: string, today: string): string {
  const s = stored.trim();
  return s && s !== "-" ? s : today;
}

/** Days an approved clip may wait before the app asks whether it went up (the creator posts by hand). */
export const POST_NUDGE_DAYS = 2;

/** An approved clip whose last version is POST_NUDGE_DAYS or more old: probably posted, Status not updated yet. */
export function postNudge(v: { group: Group; updated: string | null }, today: string): boolean {
  if (v.group !== "approved" || !v.updated) return false;
  const days = (Date.parse(`${today}T00:00Z`) - Date.parse(`${v.updated}T00:00Z`)) / 86_400_000;
  return days >= POST_NUDGE_DAYS;
}
