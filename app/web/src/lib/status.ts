export type Group = "progress" | "review" | "approved" | "posted";

export const GROUPS: Group[] = ["progress", "review", "approved", "posted"];

export const GROUP_LABEL: Record<Group, string> = {
  progress: "กำลังทำ",
  review: "รอตรวจ",
  approved: "พร้อมโพสต์",
  posted: "โพสต์แล้ว",
};

/** Status is typographic, not a coloured pill: only "ready" carries a hue; review reads as the strongest text. */
export const GROUP_TEXT: Record<Group, string> = {
  progress: "text-muted-foreground",
  review: "font-semibold text-foreground",
  approved: "font-medium text-ok",
  posted: "text-muted-foreground",
};

export const STATUS_OF_GROUP: Record<Group, "script" | "review" | "approved" | "posted"> = {
  progress: "script",
  review: "review",
  approved: "approved",
  posted: "posted",
};

/** The Posted input starts from the stored value (keeps dates and links); `-` or empty → today. */
export function initialPosted(stored: string, today: string): string {
  const s = stored.trim();
  return s && s !== "-" ? s : today;
}
