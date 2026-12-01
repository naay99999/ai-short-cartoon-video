/** publish/comments.json: the pinned-comment options Claude writes with the publish files, and the one the user chose.
 *  { "options": [{ "id": "a", "text": "...", "why": "...", "recommended": true }], "chosen": "a" | null } */
export type CommentOption = { id: string; text: string; why: string | null; recommended: boolean };
export type Comments = { options: CommentOption[]; chosen: string | null };

const ID = /^[a-z0-9-]{1,20}$/;

/** null when the file is missing, broken or has no usable option; options without an id or text are dropped */
export function parseComments(text: string | null): Comments | null {
  if (text === null) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null || !Array.isArray((raw as { options?: unknown }).options)) return null;
  const options: CommentOption[] = [];
  for (const o of (raw as { options: unknown[] }).options) {
    if (typeof o !== "object" || o === null) continue;
    const { id, text: t, why, recommended } = o as Record<string, unknown>;
    if (typeof id !== "string" || !ID.test(id) || typeof t !== "string" || !t.trim()) continue;
    if (options.some((x) => x.id === id)) continue;
    options.push({ id, text: t, why: typeof why === "string" && why.trim() ? why : null, recommended: recommended === true });
  }
  if (!options.length) return null;
  const chosen = (raw as { chosen?: unknown }).chosen;
  return { options, chosen: typeof chosen === "string" && options.some((x) => x.id === chosen) ? chosen : null };
}

/** the file text with `chosen` set; every other field is kept as written */
export function withChosen(text: string, id: string): string {
  const raw = JSON.parse(text) as Record<string, unknown>;
  return JSON.stringify({ ...raw, chosen: id }, null, 1) + "\n";
}
