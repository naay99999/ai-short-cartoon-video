import { Elysia, t } from "elysia";
import { join } from "node:path";
import { SEGMENT } from "../fs/paths";

/** Tracked look samples for the docs page: a 3D worked example's stills sheet, or a 2D style's sample frame. */
const SAMPLE = {
  "3d": (name: string) => join("kit", "example", name, "stills.jpg"),
  "2d": (name: string) => join("kit", "animate", "styles", name, "sample.png"),
} as const;

export const sampleRoutes = (root: string) =>
  new Elysia().get(
    "/api/samples/:kind/:name",
    async ({ params }) => {
      const file = Bun.file(join(root, SAMPLE[params.kind](params.name)));
      if (!(await file.exists())) return new Response("not found", { status: 404 });
      return new Response(file, { headers: { "content-type": file.type, "cache-control": "max-age=3600" } });
    },
    { params: t.Object({ kind: t.Union([t.Literal("3d"), t.Literal("2d")]), name: t.String({ pattern: SEGMENT.source }) }) },
  );
