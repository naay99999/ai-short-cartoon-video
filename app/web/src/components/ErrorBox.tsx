export function ErrorBox({ error }: { error: unknown }) {
  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      โหลดข้อมูลไม่ได้: {error instanceof Error ? error.message : String(error)}
    </div>
  );
}
