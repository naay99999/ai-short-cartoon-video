import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { isSegment } from "./paths";

export const MARKERS = ["SCRIPT.md", "VIDEO.md", "piece.json", "web"];

export async function exists(p: string): Promise<boolean> {
  return stat(p).then(() => true, () => false);
}

async function dirs(p: string): Promise<string[]> {
  try {
    const ents = await readdir(p, { withFileTypes: true });
    return ents.filter((e) => e.isDirectory() && isSegment(e.name)).map((e) => e.name).sort();
  } catch {
    return [];
  }
}

export async function isVideoDir(dir: string): Promise<boolean> {
  for (const m of MARKERS) if (await exists(join(dir, m))) return true;
  return false;
}

export function listAccounts(root: string): Promise<string[]> {
  return dirs(join(root, "accounts"));
}

export async function listVideos(root: string, account: string): Promise<string[]> {
  const out: string[] = [];
  for (const s of await dirs(join(root, "accounts", account))) if (await isVideoDir(join(root, "accounts", account, s))) out.push(s);
  return out;
}

export async function listLangs(root: string, account: string, slug: string): Promise<string[]> {
  const base = join(root, "accounts", account, slug, "lang");
  const out: string[] = [];
  for (const l of await dirs(base)) if (await isVideoDir(join(base, l))) out.push(l);
  return out;
}
