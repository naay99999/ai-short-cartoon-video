import { createFileRoute } from "@tanstack/react-router";
import { AccountCard } from "@/components/AccountCard";
import { ErrorBox } from "@/components/ErrorBox";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccounts } from "@/lib/api";

export const Route = createFileRoute("/")({ component: Accounts });

function Accounts() {
  const q = useAccounts();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">บัญชี</h1>
      {q.error && <ErrorBox error={q.error} />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {q.isPending && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
        {q.data?.map((a) => <AccountCard key={a.name} a={a} />)}
      </div>
      {q.data?.length === 0 && <p className="text-muted-foreground">ยังไม่มีบัญชีใน accounts/</p>}
    </section>
  );
}
