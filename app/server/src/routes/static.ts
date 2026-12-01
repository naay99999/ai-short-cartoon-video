import { Elysia } from "elysia";
import { realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";

/** Start mode: serve the built web app from `dir`, falling back to index.html for app routes. */
export const staticRoutes = (dir: string) => {
  const index = join(dir, "index.html");
  const serve = async (rel: string) => {
    if (/^(api|media)(\/|$)/.test(rel)) return new Response("not found", { status: 404 });
    try {
      const base = await realpath(dir);
      const real = await realpath(join(base, decodeURIComponent(rel)));
      if (real.startsWith(base + sep) && (await stat(real)).isFile()) return new Response(Bun.file(real));
    } catch {
      /* not a file: fall through */
    }
    // Asset-looking paths (with an extension) are real 404s; everything else is an app route.
    if (/\.[a-z0-9]+$/i.test(rel)) return new Response("not found", { status: 404 });
    return new Response(Bun.file(index), { headers: { "content-type": "text/html; charset=utf-8" } });
  };
  return new Elysia().get("/", () => serve("")).get("/*", ({ params }) => serve(params["*"]));
};
