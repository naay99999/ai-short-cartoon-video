import { CheckIcon, XIcon } from "lucide-react";
import type { Pipeline } from "@shorts/server/types";

export function PipelineChecklist({ pipeline }: { pipeline: Pipeline }) {
  if ("error" in pipeline) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
        <p className="font-medium text-destructive">ตรวจ stage ไม่ได้</p>
        <pre className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{pipeline.error}</pre>
      </div>
    );
  }
  return (
    <div className="space-y-2 text-sm">
      <p>
        <span className="font-medium">{pipeline.stage}</span>
        {pipeline.next && (
          <code className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">stages/{pipeline.next}</code>
        )}
      </p>
      {pipeline.checks.length > 0 && (
        <ul className="space-y-1">
          {pipeline.checks.map((c) => (
            <li key={c.label} className="flex items-start gap-2">
              {c.ok ? (
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              ) : (
                <XIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
              )}
              <span className={c.ok ? "text-muted-foreground" : ""}>{c.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
