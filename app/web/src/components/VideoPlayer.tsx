import { useState } from "react";
import { Button } from "@/components/ui/button";

export type Source = { label: string; url: string };

export function VideoPlayer({ sources }: { sources: Source[] }) {
  const [i, setI] = useState(0);
  const src = sources[i] ?? sources[0];
  if (!src) {
    return (
      <div className="flex aspect-[9/16] items-center justify-center rounded-xl border bg-muted text-sm text-muted-foreground">
        ยังไม่มีไฟล์วิดีโอ
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <video key={src.url} src={src.url} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded-xl bg-black" />
      {sources.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {sources.map((s, j) => (
            <Button key={s.url} size="sm" variant={j === i ? "default" : "outline"} onClick={() => setI(j)}>
              {s.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
