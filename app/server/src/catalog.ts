import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { parseAccountMd } from "./fs/account-md";
import { parseComments, withChosen, type Comments } from "./fs/comments";
import { videoDir, videoKey } from "./fs/paths";
import { exists, listAccounts, listLangs, listVideos } from "./fs/scan";
import { parseVideoMd, setStatusLines, writeAtomic } from "./fs/video-md";
import type { StatusService } from "./kit/status";
import { checkTransition, statusGroup, type Group, type Status } from "./status-rules";
import type { Pipeline, VersionEntry, VideoId } from "./types";

export type AccountSummary = {
  name: string;
  look: string;
  language: string;
  niche: string;
  videoCount: number;
  groups: Record<Group, number>;
};
export type VideoCard = {
  account: string;
  slug: string;
  title: string;
  /** VIDEO.md `Series:` (the parts of one story share it); null when the clip stands alone */
  series: string | null;
  status: string;
  group: Group;
  current: string;
  pipeline: Pipeline;
  cover: string | null;
  langs: string[];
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
export type SetStatusResult = { ok: true } | { ok: false; code: 404 | 409; reason: string };
export type ChooseResult = SetStatusResult;

const read = (p: string) => readFile(p, "utf8").catch(() => null);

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
      current: md.current,
      pipeline,
      cover: await fileUrl(id, "publish/cover.jpg"),
      langs: id.lang ? [] : await listLangs(root, id.account, id.slug),
    };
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
        const groups: Record<Group, number> = { progress: 0, review: 0, approved: 0, posted: 0 };
        const slugs = await listVideos(root, name);
        for (const s of slugs) {
          const md = parseVideoMd((await read(join(accountDir(name), s, "VIDEO.md"))) ?? "");
          groups[statusGroup(md.status)]++;
        }
        const f = (k: string) => a.fields[k] ?? "-";
        out.push({ name, look: f("Look"), language: f("Language"), niche: f("Niche"), videoCount: slugs.length, groups });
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
