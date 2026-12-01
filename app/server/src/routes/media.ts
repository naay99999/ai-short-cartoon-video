import { Elysia, t } from "elysia";
import { resolveMedia, SEGMENT } from "../fs/paths";

const seg = t.String({ pattern: SEGMENT.source });

/** `bytes=a-b`, `bytes=a-`, `bytes=-n` → inclusive [start, end], or null when unsatisfiable. */
export function parseRange(header: string, size: number): [number, number] | null {
  const m = header.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start: number, end: number;
  if (m[1] === "") {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  return start <= end && start < size ? [start, end] : null;
}

export const mediaRoutes = (root: string) =>
  new Elysia().get(
    "/media/:account/:slug/*",
    async ({ params, query, request }) => {
      const path = await resolveMedia(root, { account: params.account, slug: params.slug, lang: query.lang }, params["*"]);
      if (!path) return new Response("forbidden", { status: 403 });
      const file = Bun.file(path);
      const size = file.size;
      const base = { "accept-ranges": "bytes", "content-type": file.type };
      const range = request.headers.get("range");
      if (!range) return new Response(file, { headers: { ...base, "content-length": String(size) } });
      const r = parseRange(range, size);
      if (!r) return new Response(null, { status: 416, headers: { ...base, "content-range": `bytes */${size}` } });
      const [start, end] = r;
      return new Response(file.slice(start, end + 1), {
        status: 206,
        headers: { ...base, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) },
      });
    },
    { params: t.Object({ account: seg, slug: seg, "*": t.String() }), query: t.Object({ lang: t.Optional(seg), t: t.Optional(t.String()) }) },
  );
