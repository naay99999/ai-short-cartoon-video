import { Elysia, t } from "elysia";
import type { Catalog } from "../catalog";
import { reveal } from "../kit/reveal";
import type { Runner } from "../kit/run";
import { langQuery, videoParams } from "./params";

const statusBody = t.Object({
  status: t.Union([t.Literal("script"), t.Literal("review"), t.Literal("approved"), t.Literal("posted"), t.Literal("shelved")]),
  posted: t.Optional(t.String({ pattern: "^[^\\r\\n]{1,200}$" })),
});

// "" = the video folder, else a path inside it; reveal() refuses anything that resolves outside the folder.
const commentBody = t.Object({ id: t.String({ pattern: "^[a-z0-9-]{1,20}$" }) });

const reviewBody = t.Object({
  decision: t.Union([t.Literal("passed"), t.Literal("returned")]),
  note: t.Optional(t.String({ maxLength: 500 })),
  today: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
});

const revealBody = t.Object({ path: t.String({ pattern: "^[A-Za-z0-9._/-]{0,200}$" }) });

export const videoRoutes = (catalog: Catalog, root: string, runner: Runner) =>
  new Elysia()
    .get(
      "/api/videos/:account/:slug",
      async ({ params, query, status }) =>
        (await catalog.video({ ...params, lang: query.lang })) ?? status(404, { error: "not found" }),
      { params: videoParams, query: langQuery },
    )
    .patch(
      "/api/videos/:account/:slug/status",
      async ({ params, query, body, status }) => {
        const r = await catalog.setStatus({ ...params, lang: query.lang }, body.status, body.posted);
        return r.ok ? { ok: true as const } : status(r.code, { error: r.reason });
      },
      { params: videoParams, query: langQuery, body: statusBody },
    )
    .post(
      "/api/videos/:account/:slug/review",
      async ({ params, query, body, status }) => {
        const r = await catalog.setReview({ ...params, lang: query.lang }, body);
        return r.ok ? { ok: true as const } : status(r.code, { error: r.reason });
      },
      { params: videoParams, query: langQuery, body: reviewBody },
    )
    .put(
      "/api/videos/:account/:slug/comment",
      async ({ params, query, body, status }) => {
        const r = await catalog.chooseComment({ ...params, lang: query.lang }, body.id);
        return r.ok ? { ok: true as const } : status(r.code, { error: r.reason });
      },
      { params: videoParams, query: langQuery, body: commentBody },
    )
    .post(
      "/api/videos/:account/:slug/reveal",
      async ({ params, query, body, status }) => {
        const id = { ...params, lang: query.lang };
        if (!(await catalog.video(id))) return status(404, { error: "not found" });
        const r = await reveal(root, id, body.path, runner);
        return r.ok ? { ok: true as const } : status(r.code, { error: r.reason });
      },
      { params: videoParams, query: langQuery, body: revealBody },
    );
