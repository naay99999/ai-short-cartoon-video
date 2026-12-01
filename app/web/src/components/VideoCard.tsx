import { Link } from "@tanstack/react-router";
import { FilmIcon } from "lucide-react";
import type { VideoCard as Card } from "@shorts/server/types";
import { StatusBadge } from "@/components/StatusBadge";
import { stageInfo } from "@/lib/stage";
import { passedCurrent } from "@/lib/today";

/** One clip on the account page: its 9:16 cover, title, and one line of state (status · stage or version). */
export function VideoCard({ v }: { v: Card }) {
  const stage = stageInfo(v.pipeline);
  const detail =
    v.group === "progress"
      ? stage.error
        ? stage.label
        : `ขั้น${stage.label}`
      : v.group === "review" && passedCurrent(v)
        ? `ผ่าน ${v.current} รอ publish`
        : v.current !== "-"
          ? v.current
          : "";
  return (
    <Link to="/$account/$slug" params={{ account: v.account, slug: v.slug }} className="group block rounded-lg">
      <div className="relative aspect-[9/16] overflow-hidden rounded-lg bg-muted">
        {v.cover ? (
          <img src={v.cover} alt="" loading="lazy" className="size-full object-cover transition-opacity group-hover:opacity-90" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground">
            <FilmIcon className="size-5 opacity-60" aria-hidden />
            <span className="text-[13px]">{stage.done ? "ยังไม่มีปก" : `ขั้น${stage.label}`}</span>
          </div>
        )}
        {v.langs.length > 0 && (
          <span className="absolute right-2 top-2 rounded bg-background/85 px-1.5 text-[11px] font-medium uppercase leading-5">
            {v.langs.join(" ")}
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-[15px] font-medium leading-snug group-hover:underline">{v.title}</p>
      <p className="mt-0.5 truncate text-[13px]">
        <StatusBadge group={v.group} />
        {detail && <span className="text-muted-foreground"> · {detail}</span>}
      </p>
    </Link>
  );
}
