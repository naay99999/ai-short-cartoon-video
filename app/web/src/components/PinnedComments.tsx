import type { Comments } from "@shorts/server/types";
import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, keys, unwrap, type VideoRef } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Pinned-comment options from publish/comments.json: pick one (saved back as `chosen`) and copy it to post. */
export function PinnedComments({ id, comments }: { id: VideoRef; comments: Comments }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  async function choose(option: string) {
    setBusy(option);
    try {
      unwrap(
        await api.api
          .videos({ account: id.account })({ slug: id.slug })
          .comment.put({ id: option }, { query: id.lang ? { lang: id.lang } : {} }),
      );
      await qc.invalidateQueries({ queryKey: keys.video(id.account, id.slug, id.lang) });
      toast.success("เลือกคอมเมนต์ปักหมุดแล้ว");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-[13px] text-muted-foreground">คอมเมนต์ปักหมุด: เลือกหนึ่งอัน แล้วคัดลอกไปโพสต์</p>
      <div className="grid gap-2" role="radiogroup" aria-label="คอมเมนต์ปักหมุด">
        {comments.options.map((o) => {
          const chosen = comments.chosen === o.id;
          return (
            <div
              key={o.id}
              role="radio"
              aria-checked={chosen}
              className={cn("relative rounded-md border bg-card p-3 pr-12", chosen && "border-primary bg-selected")}
            >
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[13px] uppercase text-muted-foreground">{o.id}</span>
                {o.recommended && <span className="text-[13px] font-medium">แนะนำ</span>}
                {chosen && (
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-primary">
                    <CheckIcon className="size-3.5" aria-hidden /> เลือกแล้ว
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap text-[15px]">{o.text}</p>
              {o.why && <p className="mt-1 text-[13px] text-muted-foreground">{o.why}</p>}
              {!chosen && (
                <Button size="sm" variant="outline" className="mt-2" disabled={busy !== null} onClick={() => choose(o.id)}>
                  {busy === o.id ? "กำลังบันทึก…" : "เลือกอันนี้"}
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="absolute right-1.5 top-1.5"
                aria-label={`คัดลอกคอมเมนต์ ${o.id}`}
                onClick={async () => {
                  await navigator.clipboard.writeText(o.text);
                  toast.success("คัดลอกคอมเมนต์แล้ว");
                }}
              >
                <CopyIcon />
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
