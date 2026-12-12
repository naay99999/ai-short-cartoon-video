import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { parseAccountMd } from "./fs/account-md";
import { parseComments, withChosen, type Comments } from "./fs/comments";
import { videoDir, videoKey } from "./fs/paths";
import { exists, listAccounts, listLangs, listVideos } from "./fs/scan";
import { formatReview, parseReview, parseVideoMd, setFieldLines, setStatusLines, writeAtomic, type Review } from "./fs/video-md";
import type { StatusService } from "./kit/status";
import { checkTransition, knownStatus, statusGroup, type Group, type Status } from "./status-rules";
import type { Pipeline, VersionEntry, VideoId } from "./types";

export type AccountSummary = {
  name: string;
  look: string;
  language: string;
  niche: string;
  videoCount: number;
  groups: Record<Group, number>;
  /** ACCOUNT.md has a `Plan:` line (the plan page exists) */
  hasPlan: boolean;
};
export type VideoCard = {
  account: string;
  slug: string;
  title: string;
  /** VIDEO.md `Series:` (the parts of one story share it); null when the clip stands alone */
  series: string | null;
  status: string;
  group: Group;
  /** false when `Status:` holds a word the app does not know (shown as กำลังทำ with a warning) */
  statusKnown: boolean;
  current: string;
  pipeline: Pipeline;
  cover: string | null;
  langs: string[];
  /** VIDEO.md `Review:` — the gallery's pass/send-back decision (null: none written) */
  review: Review | null;
  /** date of the newest `## Versions` entry (null: no version yet) */
  updated: string | null;
  /** local date of the newest change directly inside the video folder (any file or subfolder; null: unreadable) */
  touched: string | null;
};
export type AccountDetail = { name: string; title: string; fields: Record<string, string>; notes: string; videos: VideoCard[] };
export type VideoDetail = VideoCard & {
  lang: string | null;
  fields: Record<string, string>;
  posted: string;
  versions: (VersionEntry & { url: string | null })[];
  publishVideo: string | null;
  script: string | null;
  caption: string | null;
  /** publish/title.txt: the post title (Shorts title), trimmed */
  postTitle: string | null;
  /** publish/comments.json: pinned-comment options and the chosen one (null: none written) */
  comments: Comments | null;
};
export type ReviewDecision = { decision: "passed" | "returned"; note?: string; today: string };
export type SetStatusResult = { ok: true } | { ok: false; code: 404 | 409; reason: string };
export type ChooseResult = SetStatusResult;

const read = (p: string) => readFile(p, "utf8").catch(() => null);

/** Newest mtime among the folder's direct entries, as a local YYYY-MM-DD (one level only: frames/ is never walked). */
export async function lastTouched(dir: string): Promise<string | null> {
  const names = await readdir(dir).catch(() => [] as string[]);
  let newest = 0;
  for (const n of names) {
    if (n.startsWith(".")) continue;
    const st = await stat(join(dir, n)).catch(() => null);
    if (st && st.mtimeMs > newest) newest = st.mtimeMs;
  }
  return newest ? new Date(newest).toLocaleDateString("sv-SE") : null;
}

export function createCatalog(root: string, status: StatusService) {
  const accountDir = (a: string) => join(root, "accounts", a);

  /** Media URL with the file's mtime, so a re-render or re-export is not served from the browser cache. */
  async function fileUrl(id: VideoId, rel: string): Promise<string | null> {
    const st = await stat(join(videoDir(root, id), rel)).catch(() => null);
    if (!st?.isFile()) return null;
    return `/media/${id.account}/${id.slug}/${rel}?t=${Math.floor(st.mtimeMs)}` + (id.lang ? `&lang=${id.lang}` : "");
  }

  async function card(id: VideoId): Promise<VideoCard> {
    const md = parseVideoMd((await read(join(videoDir(root, id), "VIDEO.md"))) ?? "");
    const pipeline = await status.get(id);
    return {
      account: id.account,
      slug: id.slug,
      title: "title" in pipeline && pipeline.title ? pipeline.title : id.slug,
      series: md.fields.Series?.trim() || null,
      status: md.status,
      group: statusGroup(md.status),
      statusKnown: knownStatus(md.status),
      current: md.current,
      pipeline,
      cover: await fileUrl(id, "publish/cover.jpg"),
      langs: id.lang ? [] : await listLangs(root, id.account, id.slug),
      review: parseReview(md.fields.Review),
      updated: md.versions[0]?.date ?? null,
      touched: await lastTouched(videoDir(root, id)),
    };
  }

  /** publish/<slug>.mp4 is the given version's render (same size as versions/<v>.mp4) */
  async function publishIsVersion(dir: string, slug: string, version: string): Promise<boolean> {
    const [p, v] = await Promise.all([stat(join(dir, "publish", `${slug}.mp4`)).catch(() => null), stat(join(dir, "versions", `${version}.mp4`)).catch(() => null)]);
    return !!p && !!v && p.size === v.size;
  }

  async function isVideo(id: VideoId): Promise<boolean> {
    if (id.lang) return (await listLangs(root, id.account, id.slug)).includes(id.lang);
    return (await listVideos(root, id.account)).includes(id.slug);
  }

  return {
    async accounts(): Promise<AccountSummary[]> {
      const out: AccountSummary[] = [];
      for (const name of await listAccounts(root)) {
        const a = parseAccountMd((await read(join(accountDir(name), "ACCOUNT.md"))) ?? "");
        const groups: Record<Group, number> = { progress: 0, review: 0, approved: 0, posted: 0, shelved: 0 };
        const slugs = await listVideos(root, name);
        for (const s of slugs) {
          const md = parseVideoMd((await read(join(accountDir(name), s, "VIDEO.md"))) ?? "");
          const g = statusGroup(md.status);
          // a passed clip waits for the agent's publish kit, not for the creator: it leaves the review count
          const review = parseReview(md.fields.Review);
          if (g === "review" && review?.decision === "passed" && review.version === md.current) continue;
          groups[g]++;
        }
        const f = (k: string) => a.fields[k] ?? "-";
        out.push({ name, look: f("Look"), language: f("Language"), niche: f("Niche"), videoCount: slugs.length, groups, hasPlan: "Plan" in a.fields });
      }
      return out;
    },

    async account(name: string): Promise<AccountDetail | null> {
      if (!(await listAccounts(root)).includes(name)) return null;
      const a = parseAccountMd((await read(join(accountDir(name), "ACCOUNT.md"))) ?? "");
      const slugs = await listVideos(root, name);
      const videos = await Promise.all(slugs.map((slug) => card({ account: name, slug })));
      return { name, title: a.title ?? name, fields: a.fields, notes: a.notes, videos };
    },

    async video(id: VideoId): Promise<VideoDetail | null> {
      if (!(await isVideo(id))) return null;
      const dir = videoDir(root, id);
      const md = parseVideoMd((await read(join(dir, "VIDEO.md"))) ?? "");
      const versions = await Promise.all(md.versions.map(async (v) => ({ ...v, url: await fileUrl(id, `versions/v${v.n}.mp4`) })));
      return {
        ...(await card(id)),
        lang: id.lang ?? null,
        fields: md.fields,
        posted: md.posted,
        versions,
        publishVideo: await fileUrl(id, `publish/${id.slug}.mp4`),
        script: await read(join(dir, "SCRIPT.md")),
        caption: await read(join(dir, "publish", "caption.txt")),
        postTitle: (await read(join(dir, "publish", "title.txt")))?.trim() || null,
        comments: parseComments(await read(join(dir, "publish", "comments.json"))),
      };
    },

    /** marks one pinned-comment option as chosen in publish/comments.json (atomic; the rest of the file is kept) */
    async chooseComment(id: VideoId, option: string): Promise<ChooseResult> {
      if (!(await isVideo(id))) return { ok: false, code: 404, reason: "not found" };
      const path = join(videoDir(root, id), "publish", "comments.json");
      const text = await read(path);
      const c = parseComments(text);
      if (!c || text === null) return { ok: false, code: 409, reason: "ยังไม่มีตัวเลือกคอมเมนต์ใน publish/" };
      if (!c.options.some((o) => o.id === option)) return { ok: false, code: 409, reason: "ไม่มีตัวเลือกนี้" };
      await writeAtomic(path, withChosen(text, option));
      return { ok: true };
    },

    /**
     * The review queue's decision on the current version. passed: writes `Review: passed vN DATE`; Status
     * becomes approved when publish/ already holds vN, else stays review (the agent builds publish/ and sets
     * approved; the clip shows as "ผ่านแล้ว รอ publish", outside the review count). returned: writes `Review: returned vN DATE — note` and
     * Status: script, so the clip leaves the queue and the agent reads the note.
     */
    async setReview(id: VideoId, d: ReviewDecision): Promise<SetStatusResult> {
      if (!(await isVideo(id))) return { ok: false, code: 404, reason: "not found" };
      const path = join(videoDir(root, id), "VIDEO.md");
      const text = (await read(path)) ?? "";
      const md = parseVideoMd(text);
      const version = /^v\d+$/.test(md.current) ? md.current : md.versions[0] ? `v${md.versions[0].n}` : null;
      if (!version) return { ok: false, code: 409, reason: "ยังไม่มี version ให้ตรวจ" };
      if (statusGroup(md.status) !== "review") return { ok: false, code: 409, reason: "คลิปนี้ไม่ได้อยู่ในสถานะรอตรวจ" };
      const note = d.note?.trim() ?? "";
      if (d.decision === "returned" && !note) return { ok: false, code: 409, reason: "เขียนโน้ตบอก agent ว่าต้องแก้อะไร" };
      const line = formatReview({ decision: d.decision, version, date: d.today, note });
      const set: [string, string | null][] = [["Review", line]];
      if (d.decision === "returned") set.unshift(["Status", "script"]);
      // passed and the publish kit already holds this version: ready to post, no agent step left
      else if (await publishIsVersion(videoDir(root, id), id.slug, version)) set.unshift(["Status", "approved"]);
      await writeAtomic(path, setFieldLines(text, set));
      status.invalidate(videoKey(id));
      return { ok: true };
    },

    async setStatus(id: VideoId, to: Status, posted?: string): Promise<SetStatusResult> {
      if (!(await isVideo(id))) return { ok: false, code: 404, reason: "not found" };
      const dir = videoDir(root, id);
      const hasPublishMp4 = await exists(join(dir, "publish", `${id.slug}.mp4`));
      const t = checkTransition(to, { hasPublishMp4, posted });
      if (!t.ok) return { ok: false, code: 409, reason: t.reason };
      const path = join(dir, "VIDEO.md");
      await writeAtomic(path, setStatusLines((await read(path)) ?? "", to, t.posted));
      status.invalidate(videoKey(id));
      return { ok: true };
    },
  };
}

export type Catalog = ReturnType<typeof createCatalog>;
