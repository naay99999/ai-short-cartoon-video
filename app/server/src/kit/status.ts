import { PYTHON } from "../config";
import { videoKey } from "../fs/paths";
import type { Pipeline, PipelineOk, VideoId } from "../types";
import type { Runner } from "./run";

export const STATUS_TIMEOUT_MS = 10_000;
export const MAX_PARALLEL = 4;

export type StatusService = {
  get(id: VideoId, timeoutMs?: number): Promise<Pipeline>;
  invalidate(key: string): void;
};

function isPipeline(j: unknown): j is PipelineOk {
  const o = j as PipelineOk | null;
  return !!o && typeof o === "object" && typeof o.stage === "string" && typeof o.title === "string" && Array.isArray(o.checks);
}

/** A tiny semaphore: at most `n` status.py processes at once. */
function limiter(n: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active >= n) await new Promise<void>((r) => queue.push(r));
    active++;
    try {
      return await fn();
    } finally {
      active--;
      queue.shift()?.();
    }
  };
}

export function createStatusService(root: string, runner: Runner): StatusService {
  const cache = new Map<string, Pipeline>();
  const inflight = new Map<string, Promise<Pipeline>>();
  const gen = new Map<string, number>(); // bumped by invalidate(); a run that started earlier is not cached
  const limit = limiter(MAX_PARALLEL);

  async function run(key: string, timeoutMs: number): Promise<Pipeline> {
    let r;
    try {
      r = await limit(() => runner([PYTHON, "kit/tools/status.py", "--json", `accounts/${key}`], { cwd: root, timeoutMs }));
    } catch (e) {
      return { error: String(e).slice(0, 300) };
    }
    if (r.timedOut) return { error: "timeout" };
    if (r.code !== 0) return { error: (r.stderr.trim() || `exit ${r.code}`).slice(0, 300) };
    let j: unknown;
    try {
      j = JSON.parse(r.stdout);
    } catch {
      return { error: "bad json" };
    }
    if (!isPipeline(j)) return { error: "bad json" };
    return { title: j.title, stage: j.stage, done: !!j.done, next: j.next ?? null, checks: j.checks };
  }

  return {
    get(id, timeoutMs = STATUS_TIMEOUT_MS) {
      const key = videoKey(id);
      const hit = cache.get(key);
      if (hit) return Promise.resolve(hit);
      const pending = inflight.get(key);
      if (pending) return pending;
      const started = gen.get(key) ?? 0;
      const p = run(key, timeoutMs).then((res) => {
        if (inflight.get(key) === p) inflight.delete(key);
        if (!("error" in res) && (gen.get(key) ?? 0) === started) cache.set(key, res);
        return res;
      });
      inflight.set(key, p);
      return p;
    },
    invalidate(key) {
      cache.delete(key);
      inflight.delete(key);
      gen.set(key, (gen.get(key) ?? 0) + 1);
    },
  };
}
