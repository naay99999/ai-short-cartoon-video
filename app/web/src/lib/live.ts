import type { QueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { keys } from "./api";

type LiveEvent =
  | { type: "video.changed"; id: string }
  | { type: "account.changed"; account: string };

/** Server pings every 25 s; silence longer than this means the connection is dead (e.g. behind the Vite proxy). */
const WATCHDOG_MS = 60_000;
const RETRY_MS = [1000, 2000, 5000, 10_000];

/**
 * Subscribe to /api/events and invalidate the queries a file change touches.
 * Reconnects itself (EventSource gives up after a non-200 such as a proxy 502) and refetches everything after a drop.
 */
export function useLive(qc: QueryClient): "online" | "offline" {
  const [state, setState] = useState<"online" | "offline">("online");
  useEffect(() => {
    let es: EventSource | null = null;
    let dropped = false;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const drop = () => {
      es?.close();
      dropped = true;
      setState("offline");
      clearTimeout(watchdog);
      if (!closed) retry = setTimeout(connect, RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)]);
    };
    const feed = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(drop, WATCHDOG_MS);
    };
    function connect() {
      es = new EventSource("/api/events");
      es.onopen = () => {
        attempt = 0;
        setState("online");
        feed();
        if (dropped) qc.invalidateQueries();
        dropped = false;
      };
      es.onerror = drop;
      es.addEventListener("ping", feed);
      es.onmessage = (m) => {
        feed();
        let e: LiveEvent;
        try {
          e = JSON.parse(m.data);
        } catch {
          return;
        }
        if (e.type === "video.changed") {
          const [account = "", slug = "", , lang] = e.id.split("/");
          qc.invalidateQueries({ queryKey: keys.video(account, slug, lang) });
          qc.invalidateQueries({ queryKey: keys.account(account) });
          qc.invalidateQueries({ queryKey: keys.plan(account) }); // a clip's state (ready, posted) shows in the plan
        } else {
          qc.invalidateQueries({ queryKey: keys.account(e.account) });
          qc.invalidateQueries({ queryKey: keys.plan(e.account) }); // plan.csv / metrics.csv / ACCOUNT.md
        }
        qc.invalidateQueries({ queryKey: keys.accounts() });
      };
    }
    connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      clearTimeout(watchdog);
      es?.close();
    };
  }, [qc]);
  return state;
}
