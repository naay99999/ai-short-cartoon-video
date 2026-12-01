import type { LiveEvent } from "../types";

export type Bus = { emit(e: LiveEvent): void; subscribe(fn: (e: LiveEvent) => void): () => void };

export function createBus(): Bus {
  const subs = new Set<(e: LiveEvent) => void>();
  return {
    emit(e) {
      for (const fn of subs) fn(e);
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
