import type { Pipeline } from "@shorts/server/types";

/**
 * Thai names for the stage strings `kit/ops/status.py` prints ("3 script (write it, ...)", "5.1 shot plan",
 * "2D 3 build", "done (cleared)"). The --json contract stays English; only the web layer translates.
 */
const RULES: [RegExp, string, string][] = [
  [/^done/, "เสร็จ", ""],
  [/^1 intake/, "เริ่มเรื่อง", "บอก agent ว่าคลิปนี้เกี่ยวกับอะไร"],
  [/^3 script/, "บท", "อ่านบทแล้วอนุมัติ หรือให้ agent เขียนบท"],
  [/^4 voice/, "เสียงพากย์", "ให้ agent ทำเสียงพากย์"],
  [/^5\.1/, "แผนช็อต", "ให้ agent วางแผนช็อต"],
  [/^5\.[2-4]/, "สร้างฉากและตัวละคร", "ให้ agent สร้างฉาก"],
  [/^5\.6/, "เช็กลุค", "ให้ agent ทำภาพเช็กลุค"],
  [/^6 sound/, "เพลงและเสียงประกอบ", "ให้ agent ทำเพลงและเสียงประกอบ"],
  [/^7 render/, "เรนเดอร์", "ให้ agent เรนเดอร์ต่อ"],
  [/^subs/, "ซับไตเติล", "ให้ agent ทำซับ"],
  [/^7 finish/, "รวมไฟล์สุดท้าย", "ให้ agent รัน finish"],
  [/^2D 1/, "แผนจังหวะ", "ให้ agent วางแผนจังหวะ"],
  [/^2D 2/, "เชื่อมเสียง", "ให้ agent เชื่อมเสียงกับภาพ"],
  [/^2D 3/, "สร้างภาพ", "ให้ agent สร้างภาพ"],
  [/^2D 4/, "เช็กลุค", "ให้ agent ทำภาพเช็กลุค"],
  [/^2D 5/, "export เฟรม", "ให้ agent export เฟรม"],
  [/^2D 6/, "เพลงและเสียงประกอบ", "ให้ agent ทำเพลงและเสียงประกอบ"],
  [/^2D 7/, "รวมไฟล์สุดท้าย", "ให้ agent รัน finish"],
  [/^picture test/, "ทดสอบภาพ", ""],
];

export type StageInfo = { label: string; hint: string; done: boolean; error: boolean };

export function stageInfo(p: Pipeline): StageInfo {
  if ("error" in p) return { label: "ตรวจ stage ไม่ได้", hint: "", done: false, error: true };
  const hit = RULES.find(([re]) => re.test(p.stage));
  return { label: hit?.[1] ?? p.stage, hint: hit?.[2] ?? "", done: p.done, error: false };
}

/** The sentence to type to the agent to move this clip on. */
export function agentPrompt(account: string, slug: string): string {
  return `ทำคลิป ${account}/${slug} ต่อ`;
}
