import { realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";
import { videoDir } from "../fs/paths";
import type { VideoId } from "../types";
import type { Runner } from "./run";

export type RevealResult = { ok: true } | { ok: false; code: 404 | 500; reason: string };

/** The OS command that shows `abs` in the file manager: a folder opens, a file is selected in its folder. */
export function revealCommand(abs: string, isDir: boolean, platform = process.platform): string[] {
  if (platform === "darwin") return isDir ? ["open", abs] : ["open", "-R", abs];
  if (platform === "win32") return isDir ? ["explorer", abs] : ["explorer", `/select,${abs}`];
  return ["xdg-open", isDir ? abs : join(abs, "..")];
}

/** Open the video folder, or a folder/file inside it (`rel`), in Finder. Refuses anything outside the video folder. */
export async function reveal(root: string, id: VideoId, rel: string, runner: Runner): Promise<RevealResult> {
  let abs: string;
  let isDir: boolean;
  try {
    const base = await realpath(videoDir(root, id));
    abs = await realpath(join(base, rel));
    if (abs !== base && !abs.startsWith(base + sep)) return { ok: false, code: 404, reason: "not found" };
    isDir = (await stat(abs)).isDirectory();
  } catch {
    return { ok: false, code: 404, reason: "not found" };
  }
  const r = await runner(revealCommand(abs, isDir), { cwd: root, timeoutMs: 5_000 });
  return r.code === 0 ? { ok: true } : { ok: false, code: 500, reason: "เปิด Finder ไม่ได้" };
}
