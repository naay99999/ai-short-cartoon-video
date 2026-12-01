import { Elysia } from "elysia";
import type { Bus } from "../live/bus";

export const KEEPALIVE_MS = 25_000;

export const eventRoutes = (bus: Bus) =>
  new Elysia().get("/api/events", () => {
    const enc = new TextEncoder();
    let cleanup = () => {};
    const stream = new ReadableStream<Uint8Array>({
      start(ctl) {
        const send = (s: string) => {
          try {
            ctl.enqueue(enc.encode(s));
          } catch {
            cleanup();
          }
        };
        send(": connected\n\n");
        const off = bus.subscribe((e) => send(`data: ${JSON.stringify(e)}\n\n`));
        // A named event (not a comment) so the client can run a watchdog on it.
        const ping = setInterval(() => send("event: ping\ndata: {}\n\n"), KEEPALIVE_MS);
        cleanup = () => {
          off();
          clearInterval(ping);
        };
      },
      cancel() {
        cleanup();
      },
    });
    return new Response(stream, {
      headers: { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" },
    });
  });
