import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { useLive } from "@/lib/live";
import { Toaster } from "@/components/ui/sonner";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: NotFound,
});

function Root() {
  const { queryClient } = Route.useRouteContext();
  const live = useLive(queryClient);
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="font-semibold tracking-tight">
            Shorts
          </Link>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground" title="live update">
            <span className={`size-2 rounded-full ${live === "online" ? "bg-emerald-500" : "bg-muted-foreground/50"}`} />
            {live === "offline" && "ออฟไลน์"}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
      <Toaster richColors />
    </div>
  );
}

export function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-lg font-medium">ไม่พบหน้านี้</p>
      <Link to="/" className="mt-2 inline-block text-sm text-muted-foreground underline">
        กลับหน้าแรก
      </Link>
    </div>
  );
}
