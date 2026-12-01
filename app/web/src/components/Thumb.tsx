import { FilmIcon } from "lucide-react";

/** A 9:16 cover; clips without publish/cover.jpg get a quiet placeholder instead of a broken-looking slab. */
export function Thumb({ src, className = "w-9" }: { src: string | null; className?: string }) {
  return src ? (
    <img src={src} alt="" loading="lazy" className={`aspect-[9/16] shrink-0 rounded-[4px] bg-muted object-cover ${className}`} />
  ) : (
    <span className={`flex aspect-[9/16] shrink-0 items-center justify-center rounded-[4px] bg-muted text-muted-foreground/60 ${className}`} aria-hidden>
      <FilmIcon className="size-3.5" />
    </span>
  );
}
