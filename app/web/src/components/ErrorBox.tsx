/** A failed load: what failed, the server's message, and what to try. */
export function ErrorBox({ error }: { error: unknown }) {
  return (
    <div role="alert" className="space-y-1 rounded-md border border-destructive/30 bg-card px-4 py-3">
      <p className="text-[15px] font-medium text-destructive">โหลดข้อมูลไม่ได้</p>
      <p className="text-[13px] text-muted-foreground [overflow-wrap:anywhere]">{error instanceof Error ? error.message : String(error)}</p>
      <p className="text-[13px] text-muted-foreground">ลองรีเฟรชหน้า ถ้ายังไม่ได้ ดูว่า server ยังรันอยู่ (bun run app)</p>
    </div>
  );
}
