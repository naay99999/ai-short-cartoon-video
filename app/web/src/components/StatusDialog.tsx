import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { api, keys, localToday, unwrap, type VideoRef } from "@/lib/api";
import { GROUP_LABEL, GROUPS, initialPosted, STATUS_OF_GROUP, type Group } from "@/lib/status";

const HELP: Record<Group, string> = {
  progress: "ยังทำไม่เสร็จ (Status: script)",
  review: "เรนเดอร์แล้ว รอคุณดู",
  approved: "ชุด publish พร้อม ลงได้",
  posted: "ลงแล้ว ใส่วันที่ เวลา และแพลตฟอร์ม เช่น 2026-12-11 18:00 Instagram, TikTok",
  shelved: "ไม่ลงแล้ว เก็บไว้เผื่อใช้ (เช่น ตอนสายที่โหวตแพ้)",
};

/** Manual status change (the review queue covers pass / send back; this is for everything else). */
export function StatusDialog({ id, group, posted: stored, hasPublishMp4 }: { id: VideoRef; group: Group; posted: string; hasPublishMp4: boolean }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<Group>(group);
  const [posted, setPosted] = useState(() => initialPosted(stored, localToday()));
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const status = STATUS_OF_GROUP[to];
      unwrap(
        await api.api
          .videos({ account: id.account })({ slug: id.slug })
          .status.patch(
            { status, ...(status === "posted" ? { posted: posted.trim() } : {}) },
            { query: id.lang ? { lang: id.lang } : {} },
          ),
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: keys.video(id.account, id.slug, id.lang) }),
        qc.invalidateQueries({ queryKey: keys.account(id.account) }),
        qc.invalidateQueries({ queryKey: keys.accounts() }),
      ]);
      toast.success(`เปลี่ยนเป็น ${GROUP_LABEL[to]} แล้ว`);
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setTo(group);
          setPosted(initialPosted(stored, localToday()));
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>เปลี่ยนสถานะ</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>เปลี่ยนสถานะ</DialogTitle>
          <DialogDescription>เขียนบรรทัด Status: ใน VIDEO.md</DialogDescription>
        </DialogHeader>
        <RadioGroup value={to} onValueChange={(v) => setTo(v as Group)}>
          {GROUPS.map((g) => {
            const disabled = g === "approved" && !hasPublishMp4;
            return (
              <Label key={g} className={`flex items-start gap-3 py-1 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
                <RadioGroupItem value={g} disabled={disabled} className="mt-1" />
                <span className="text-[15px] font-normal">
                  <span className="font-medium">{GROUP_LABEL[g]}</span>
                  <span className="block text-[13px] text-muted-foreground">
                    {disabled ? "ต้องมี publish/ ก่อน: ให้ agent ทำชุด publish" : HELP[g]}
                  </span>
                </span>
              </Label>
            );
          })}
        </RadioGroup>
        {to === "posted" && (
          <div className="space-y-1.5">
            <Label htmlFor="posted">วันที่หรือลิงก์ที่ลง</Label>
            <Input id="posted" value={posted} maxLength={200} onChange={(e) => setPosted(e.target.value.replace(/[\r\n]/g, " "))} />
          </div>
        )}
        <DialogFooter>
          <Button onClick={submit} disabled={busy || (to === group && (to !== "posted" || posted.trim() === stored.trim())) || (to === "posted" && !posted.trim())}>
            บันทึก
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
