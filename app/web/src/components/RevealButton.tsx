import { FolderOpenIcon } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, unwrap, type VideoRef } from "@/lib/api";

/** Shows a folder or file of the video in Finder. `path` is relative to the video folder ("" = the folder itself). */
export function RevealButton({ id, path, children, label }: { id: VideoRef; path: string; children?: ReactNode; label?: string }) {
  async function open() {
    try {
      unwrap(
        await api.api
          .videos({ account: id.account })({ slug: id.slug })
          .reveal.post({ path }, { query: id.lang ? { lang: id.lang } : {} }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  }
  const title = label ?? `เปิดใน Finder: ${path || "โฟลเดอร์วิดีโอ"}`;
  return children ? (
    <Button size="sm" variant="outline" onClick={open} title={title}>
      <FolderOpenIcon />
      {children}
    </Button>
  ) : (
    <Button size="icon" variant="ghost" className="size-7" onClick={open} aria-label={title} title={title}>
      <FolderOpenIcon />
    </Button>
  );
}
