import { realpath, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import type { LiveEvent, VideoId } from "../types";

export const SEGMENT = /^[a-z0-9-]+$/;
const ACCOUNT_FILES = /^(ACCOUNT\.md|plan\.csv|metrics\.csv)(\.tmp)?$/;

export function isSegment(s: string): boolean {
  return SEGMENT.test(s);
}

export function videoKey(id: VideoId): string {
  return id.lang ? `${id.account}/${id.slug}/lang/${id.lang}` : `${id.account}/${id.slug}`;
}

export function videoDir(root: string, id: VideoId): string {
  return join(root, "accounts", ...videoKey(id).split("/"));
}

/** Absolute path of a media file inside <video>/versions/ or <video>/publish/, or null. */
export async function resolveMedia(root: string, id: VideoId, rel: string): Promise<string | null> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rel);
  } catch {
    return null;
  }
  try {
    const base = await realpath(videoDir(root, id));
    const real = await realpath(join(base, decoded));
    const inside = ["versions", "publish"].some((d) => real.startsWith(join(base, d) + sep));
    if (!inside) return null;
    return (await stat(real)).isFile() ? real : null;
  } catch {
    return null;
  }
}

/** Which video or account a changed path under accounts/ belongs to. */
export function idFromPath(root: string, abs: string): LiveEvent | null {
  const rel = relative(join(root, "accounts"), abs);
  if (!rel || rel.startsWith("..")) return null;
  const p = rel.split(sep);
  const [account, slug] = p;
  if (!account || !isSegment(account)) return null;
  // ACCOUNT.md and the account's plan and numbers (kit/tools/plan.py, metrics.py) change the account page and its plan.
  // The tools write <file>.tmp and rename it, and macOS may report only the .tmp name.
  if (p.length === 2 && slug && ACCOUNT_FILES.test(slug)) return { type: "account.changed", account };
  if (p.length < 3 || !slug || !isSegment(slug)) return null;
  if (p[2] === "lang" && p[3] && isSegment(p[3]) && p.length >= 5) {
    return { type: "video.changed", id: `${account}/${slug}/lang/${p[3]}` };
  }
  return { type: "video.changed", id: `${account}/${slug}` };
}
