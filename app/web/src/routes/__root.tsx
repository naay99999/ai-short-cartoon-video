import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { BookOpenIcon, CalendarDaysIcon, InboxIcon } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { useAccounts } from "@/lib/api";
import { useLive } from "@/lib/live";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: NotFound,
});

const navItem =
  "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[15px] text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground";
const navActive = "bg-sidebar-accent font-semibold text-sidebar-foreground";

function Sidebar({ live }: { live: "online" | "offline" }) {
  const accounts = useAccounts();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const reviewCount = accounts.data?.reduce((n, a) => n + a.groups.review, 0) ?? 0;

  return (
    <aside className="flex h-svh flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-14 items-center px-5">
        <Link to="/" className="text-[17px] font-semibold tracking-tight">
          Shorts
        </Link>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4" aria-label="หลัก">
        <Link to="/" className={navItem} activeProps={{ className: navActive }} activeOptions={{ exact: true, includeSearch: false }}>
          <InboxIcon className="size-4 opacity-70" aria-hidden />
          วันนี้
          {reviewCount > 0 && (
            <span className="ml-auto text-[13px] tabular-nums text-muted-foreground" aria-label={`รอตรวจ ${reviewCount}`}>
              {reviewCount}
            </span>
          )}
        </Link>
        <Link to="/docs" className={`${navItem} -mt-5`} activeProps={{ className: navActive }}>
          <BookOpenIcon className="size-4 opacity-70" aria-hidden />
          คู่มือ
        </Link>

        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[13px] text-muted-foreground">ช่อง</p>
          {accounts.data?.map((a) => {
            const inAccount = path === `/${a.name}` || path.startsWith(`/${a.name}/`);
            return (
              <div key={a.name}>
                <Link to="/$account" params={{ account: a.name }} className={`${navItem} ${inAccount ? "text-sidebar-foreground" : ""}`} activeProps={{ className: navActive }} activeOptions={{ exact: true }}>
                  <span className="truncate">{a.name}</span>
                  <span className="ml-auto text-[13px] tabular-nums text-muted-foreground">{a.videoCount}</span>
                </Link>
                {a.hasPlan && inAccount && (
                  <Link to="/$account/plan" params={{ account: a.name }} className={`${navItem} pl-7`} activeProps={{ className: navActive }}>
                    <CalendarDaysIcon className="size-4 opacity-70" aria-hidden />
                    แผนลงคลิป
                  </Link>
                )}
              </div>
            );
          })}
          {accounts.data?.length === 0 && <p className="px-2.5 text-[13px] text-muted-foreground">ยังไม่มีช่อง</p>}
        </div>
      </nav>
      <p className="flex items-center gap-2 border-t border-sidebar-border px-5 py-3 text-[13px] text-muted-foreground" role="status">
        <span className={`size-1.5 rounded-full ${live === "online" ? "bg-ok" : "bg-warn"}`} aria-hidden />
        {live === "online" ? "อัปเดตตามไฟล์อัตโนมัติ" : "ขาดการเชื่อมต่อ กำลังลองใหม่"}
      </p>
    </aside>
  );
}

function Root() {
  const { queryClient } = Route.useRouteContext();
  const live = useLive(queryClient);
  const home = useRouterState({ select: (s) => s.location.pathname === "/" });
  return (
    <div className="grid h-svh grid-cols-[220px_minmax(0,1fr)] bg-background text-foreground">
      <Sidebar live={live} />
      <main className="h-svh overflow-y-auto">
        {home ? (
          <Outlet />
        ) : (
          <Page>
            <Outlet />
          </Page>
        )}
      </main>
      <Toaster />
    </div>
  );
}

/** Account, clip and plan pages: a centered reading column inside the shell (the home page uses the full width). */
function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-8 py-8">{children}</div>;
}

export function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="text-xl font-semibold">ไม่พบหน้านี้</p>
      <Link to="/" className="mt-3 inline-block text-[15px] text-muted-foreground underline">
        กลับไปหน้าวันนี้
      </Link>
    </div>
  );
}
