import type { Slot, VideoCard } from "@shorts/server/types";

export type TodayItem = VideoCard & { slot?: Slot };
export type SectionId = "review" | "publish" | "progress" | "posting";
export type Section = { id: SectionId; title: string; empty: string; items: TodayItem[]; note?: string };

/** The review decision applies to the version on screen only; a new render goes back into the queue. */
export const passedCurrent = (v: VideoCard) => v.review?.decision === "passed" && v.review.version === v.current;

const newestFirst = (a: VideoCard, b: VideoCard) => (b.updated ?? "").localeCompare(a.updated ?? "");

/**
 * Today's work across every account, in the order the creator handles it:
 * clips to review, passed clips waiting for the agent's publish kit, clips still in production, and today's posts.
 */
export function todaySections(videos: VideoCard[], slots: { account: string; slot: Slot }[], today: string): Section[] {
  const review = videos.filter((v) => v.group === "review");
  const byKey = new Map(videos.map((v) => [itemKey(v), v]));
  // today's posts; on a day with none, the next day that has any (not yet posted), so "what do I post next" always has an answer
  const upcoming = slots.filter(
    ({ account, slot }) => slot.date >= today && slot.state !== "posted" && byKey.has(`${account}/${slot.slug}`),
  );
  const postDay = upcoming.some(({ slot }) => slot.date === today) ? today : upcoming.map(({ slot }) => slot.date).sort()[0];
  const posting = upcoming
    .filter(({ slot }) => slot.date === postDay)
    .sort((a, b) => a.slot.time.localeCompare(b.slot.time))
    .map(({ account, slot }) => ({ ...byKey.get(`${account}/${slot.slug}`)!, slot }));
  return [
    { id: "review", title: "รอตรวจ", empty: "ไม่มีคลิปรอตรวจ", items: review.filter((v) => !passedCurrent(v)).sort(newestFirst) },
    { id: "publish", title: "ผ่านแล้ว รอ publish", empty: "", items: review.filter(passedCurrent).sort(newestFirst) },
    { id: "progress", title: "กำลังทำ", empty: "", items: videos.filter((v) => v.group === "progress").sort(newestFirst) },
    {
      id: "posting",
      title: !postDay || postDay === today ? "ลงวันนี้" : "ลงครั้งถัดไป",
      empty: "วันนี้และวันถัดไปยังไม่มีคลิปในแผน ดูได้ที่หน้าแผนของแต่ละช่อง",
      note: postDay && postDay !== today ? "วันนี้ไม่มีคลิปลง" : undefined,
      items: posting,
    },
  ];
}

export const itemKey = (v: { account: string; slug: string }) => `${v.account}/${v.slug}`;
