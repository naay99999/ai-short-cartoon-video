import { Link } from "@tanstack/react-router";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GROUPS } from "@/lib/status";
import type { AccountSummary } from "@shorts/server/types";

const short = (s: string) => s.split(" (")[0];

export function AccountCard({ a }: { a: AccountSummary }) {
  return (
    <Link to="/$account" params={{ account: a.name }} className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
      <Card className="h-full transition-colors hover:bg-accent/40">
        <CardHeader>
          <CardTitle className="flex items-baseline justify-between gap-2">
            <span>{a.name}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {short(a.look)} · {short(a.language)}
            </span>
          </CardTitle>
          <CardDescription className="line-clamp-2">{a.niche}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{a.videoCount} คลิป</span>
          {GROUPS.filter((g) => a.groups[g] > 0).map((g) => (
            <StatusBadge key={g} group={g} count={a.groups[g]} />
          ))}
        </CardContent>
      </Card>
    </Link>
  );
}
