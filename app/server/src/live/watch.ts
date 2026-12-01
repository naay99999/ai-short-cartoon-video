import { watch, type FSWatcher } from "node:fs";
import { join } from "node:path";
import { idFromPath } from "../fs/paths";
import type { LiveEvent } from "../types";

export const DEBOUNCE_MS = 1000;

/** Recursive watch on accounts/: one event per video/account per debounce window. */
export function createWatcher(root: string, onEvent: (e: LiveEvent) => void, debounceMs = DEBOUNCE_MS): { close(): void } {
  const dir = join(root, "accounts");
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  let w: FSWatcher | null = null;
  try {
    w = watch(dir, { recursive: true }, (_ev, filename) => {
      if (!filename) return;
      const e = idFromPath(root, join(dir, filename.toString()));
      if (!e) return;
      const key = e.type === "video.changed" ? `video:${e.id}` : `account:${e.account}`;
      clearTimeout(timers.get(key));
      timers.set(
        key,
        setTimeout(() => {
          timers.delete(key);
          onEvent(e);
        }, debounceMs),
      );
    });
    // Vanished paths can emit "error"; swallow it (cast: @types/node 26 types FSWatcher events differently).
    (w as unknown as { on(e: "error", f: () => void): void }).on("error", () => {});
  } catch {
    w = null;
  }
  return {
    close() {
      w?.close();
      for (const t of timers.values()) clearTimeout(t);
      timers.clear();
    },
  };
}
