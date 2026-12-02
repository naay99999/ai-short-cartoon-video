import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** A sentence for the agent, with a copy button: the gallery's hand-off to the AI coding agent. */
export function CopyPrompt({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border bg-card py-1.5 pl-3 pr-1.5">
      <span className="min-w-0 flex-1 text-[15px] [overflow-wrap:anywhere]">
        {/* [placeholders] are for the user to fill in after pasting */}
        {text.split(/(\[[^\]]+\])/).map((part, i) => (i % 2 ? <span key={i} className="text-muted-foreground">{part}</span> : part))}
      </span>
      <Button
        size="sm"
        variant="ghost"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          toast.success("คัดลอกแล้ว วางในแชตกับ agent ได้เลย");
        }}
      >
        <CopyIcon />
        คัดลอก
      </Button>
    </div>
  );
}
