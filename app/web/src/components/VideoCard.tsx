import { Link } from "@tanstack/react-router";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import type { VideoCard as Card } from "@shorts/server/types";

export function StageText({ pipeline }: { pipeline: Card["pipeline"] }) {
  if ("error" in pipeline) return <span className="text-destructive">ตรวจ stage ไม่ได้</span>;
  return <span className="text-muted-foreground">{pipeline.stage}</span>;
}

export function VideoCard({ v }: { v: Card }) {
  return (
    <Link
      to="/$account/$slug"
      params={{ account: v.account, slug: v.slug }}
      className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[9/16] overflow-hidden rounded-xl border bg-muted">
        {v.cover ? (
          <img src={v.cover} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-[1.02]" />
        ) : (
          <div className="flex size-full items-center justify-center p-4 text-center text-sm text-muted-foreground">{v.slug}</div>
        )}
        <div className="absolute left-2 top-2 flex gap-1">
          <StatusBadge group={v.group} />
        </div>
        {v.langs.length > 0 && (
          <div className="absolute right-2 top-2 flex gap-1">
            {v.langs.map((l) => (
              <Badge key={l} variant="outline" className="bg-background/80 uppercase">
                {l}
              </Badge>
            ))}
          </div>
        )}
      </div>
      <div className="mt-2 space-y-0.5 px-0.5">
        <p className="line-clamp-2 font-medium leading-snug">{v.title}</p>
        <p className="flex items-center gap-2 text-xs">
          <span className="font-mono">{v.current}</span>
          <StageText pipeline={v.pipeline} />
        </p>
      </div>
    </Link>
  );
}
