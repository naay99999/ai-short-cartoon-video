import { Elysia } from "elysia";
import { createCatalog } from "./catalog";
import { bunRunner, type Runner } from "./kit/run";
import { createPlanService } from "./kit/plan";
import { createStatusService } from "./kit/status";
import { createBus, type Bus } from "./live/bus";
import { createWatcher } from "./live/watch";
import { accountRoutes } from "./routes/accounts";
import { eventRoutes } from "./routes/events";
import { mediaRoutes } from "./routes/media";
import { planRoutes } from "./routes/plan";
import { sampleRoutes } from "./routes/samples";
import { staticRoutes } from "./routes/static";
import { videoRoutes } from "./routes/videos";

export type AppOptions = {
  root: string;
  runner?: Runner;
  watch?: boolean;
  bus?: Bus;
  debounceMs?: number;
  /** Start mode: serve the built web app (app/web/dist) with SPA fallback. */
  staticDir?: string;
};

export function createApp(opts: AppOptions) {
  const runner = opts.runner ?? bunRunner;
  const status = createStatusService(opts.root, runner);
  const catalog = createCatalog(opts.root, status);
  const bus = opts.bus ?? createBus();
  const watcher = opts.watch
    ? createWatcher(
        opts.root,
        (e) => {
          if (e.type === "video.changed") status.invalidate(e.id);
          bus.emit(e);
        },
        opts.debounceMs,
      )
    : null;
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      if (code === "VALIDATION") {
        set.status = 400;
        return { error: error.type === "body" ? "bad request" : "bad id" };
      }
    })
    .get("/api/health", () => ({ ok: true as const }))
    .use(accountRoutes(catalog))
    .use(videoRoutes(catalog, opts.root, runner))
    .use(planRoutes(opts.root, createPlanService(opts.root, runner)))
    .use(mediaRoutes(opts.root))
    .use(sampleRoutes(opts.root))
    .use(eventRoutes(bus));
  if (opts.staticDir) app.use(staticRoutes(opts.staticDir));
  return Object.assign(app, { stopWatch: watcher ? () => watcher.close() : undefined });
}

export type App = ReturnType<typeof createApp>;
