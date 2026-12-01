import type { VideoDetail } from "@shorts/server/types";
import type { VideoRef } from "@/lib/api";
import { RevealButton } from "./RevealButton";

export function VersionList({ id, versions }: { id: VideoRef; versions: VideoDetail["versions"] }) {
  if (versions.length === 0) return <p className="text-sm text-muted-foreground">ยังไม่มี version</p>;
  return (
    <ul className="divide-y rounded-lg border text-sm">
      {versions.map((v) => (
        <li key={v.n} className={`flex items-center gap-3 px-3 py-2 ${v.url ? "" : "text-muted-foreground"}`}>
          <span className="w-8 shrink-0 font-mono font-medium">v{v.n}</span>
          <span className="w-24 shrink-0 tabular-nums text-muted-foreground">{v.date}</span>
          <span className="min-w-0 flex-1">{v.note}</span>
          {v.url ? (
            <RevealButton id={id} path={`versions/v${v.n}.mp4`} />
          ) : (
            <span className="shrink-0 text-xs">ไม่มีไฟล์</span>
          )}
        </li>
      ))}
    </ul>
  );
}
