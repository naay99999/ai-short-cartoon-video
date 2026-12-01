import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { RunResult, Runner } from "../src/kit/run";

async function put(path: string, text = "x") {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

/** accounts/acc/{ACCOUNT.md, one/ (approved, v2 on disk, publish/), one/lang/en/, two/ (script only)} */
export async function makeTree(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "gallery-"));
  const acc = join(root, "accounts", "acc");
  await put(join(acc, "ACCOUNT.md"), "# acc\n\nPlatform: TikTok\nNiche: science\nLook: 3d\nLanguage: th\n\n## Notes\n- n1\n");
  const one = join(acc, "one");
  await put(
    join(one, "VIDEO.md"),
    "Status: approved\nCurrent: v2\nPosted: -\nSponsor: Brand\nSeries: ซีรีส์หนึ่ง\n\n## Versions\n- v1 2026-11-09  first\n- v2 2026-11-10  second\n",
  );
  await put(join(one, "SCRIPT.md"), "# One\n\nTitle: One\nStatus: approved\n\nบทพูด\n");
  await put(join(one, "versions", "v2.mp4"), "0123456789");
  await put(join(one, "publish", "one.mp4"), "0123456789");
  await put(join(one, "publish", "cover.jpg"), "jpgdata");
  await put(join(one, "publish", "caption.txt"), "caption #tag\n");
  await put(join(one, "publish", "title.txt"), "Post title\n");
  await put(
    join(one, "publish", "comments.json"),
    JSON.stringify({ options: [{ id: "a", text: "แฉ หรือ ยอม", why: "one word", recommended: true }, { id: "b", text: "เดาก่อน" }], chosen: null }),
  );
  await put(join(one, "lang", "en", "VIDEO.md"), "Status: review\nCurrent: v1\nPosted: -\n");
  await put(join(acc, "two", "SCRIPT.md"), "Title: Two\nStatus: draft\n");
  await mkdir(join(root, "accounts", "Bad_Name"), { recursive: true });
  return root;
}

export const okResult = (stage: string, title = "T"): RunResult => ({
  code: 0,
  stdout: JSON.stringify({ path: "", title, status: "", current: "", stage, done: stage.startsWith("done"), next: null, checks: [{ ok: true, label: "l" }] }),
  stderr: "",
  timedOut: false,
});

/** Runner keyed by the video arg (`accounts/acc/one`); unknown keys succeed with stage "4 voice". Counts calls. */
export function stubRunner(map: Record<string, RunResult | "hang">) {
  const calls: string[][] = [];
  const runner: Runner = async (cmd, opts) => {
    calls.push(cmd);
    const r = map[cmd[cmd.length - 1]!];
    if (r === "hang") {
      await Bun.sleep(opts.timeoutMs + 10);
      return { code: null, stdout: "", stderr: "", timedOut: true };
    }
    return r ?? okResult("4 voice");
  };
  return { runner, calls };
}

