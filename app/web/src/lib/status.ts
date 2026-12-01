export type Group = "progress" | "review" | "approved" | "posted";

export const GROUPS: Group[] = ["progress", "review", "approved", "posted"];

export const GROUP_LABEL: Record<Group, string> = {
  progress: "กำลังทำ",
  review: "รอตรวจ",
  approved: "พร้อมโพสต์",
  posted: "โพสต์แล้ว",
};

export const GROUP_CLASS: Record<Group, string> = {
  progress: "bg-secondary text-secondary-foreground",
  review: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  approved: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  posted: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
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
