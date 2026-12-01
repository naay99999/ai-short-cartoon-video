import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { api, keys, unwrap, type VideoRef } from "@/lib/api";
import { GROUP_LABEL, GROUPS, initialPosted, STATUS_OF_GROUP, type Group } from "@/lib/status";
import { StatusBadge } from "./StatusBadge";

const today = () => new Date().toLocaleDateString("sv-SE");

export function StatusDialog({
  id,
  group,
  posted: stored,
  hasPublishMp4,
}: {
  id: VideoRef;
  group: Group;
  posted: string;
  hasPublishMp4: boolean;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<Group>(group);
  const [posted, setPosted] = useState(() => initialPosted(stored, today()));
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
      toast.success(`ตั้งสถานะเป็น ${GROUP_LABEL[to]} แล้ว`);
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
          setPosted(initialPosted(stored, today()));
        }
      }}
    >
      <DialogTrigger render={<button type="button" className="rounded-full focus-visible:ring-2 focus-visible:ring-ring" />}>
        <StatusBadge group={group} className="cursor-pointer px-3 py-1 text-sm" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>เปลี่ยนสถานะ</DialogTitle>
        </DialogHeader>
        <RadioGroup value={to} onValueChange={(v) => setTo(v as Group)}>
          {GROUPS.map((g) => {
            const disabled = g === "approved" && !hasPublishMp4;
            return (
              <Label key={g} className={`flex items-start gap-3 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
                <RadioGroupItem value={g} disabled={disabled} className="mt-0.5" />
                <span>
                  {GROUP_LABEL[g]} <span className="font-mono text-xs text-muted-foreground">{STATUS_OF_GROUP[g]}</span>
                  {disabled && <span className="block text-xs text-muted-foreground">เตรียม publish/ กับ Claude ก่อน</span>}
                </span>
              </Label>
            );
          })}
        </RadioGroup>
        {to === "posted" && (
          <div className="space-y-1.5">
            <Label htmlFor="posted">Posted (วันที่ / ลิงก์)</Label>
            <Input id="posted" value={posted} maxLength={200} onChange={(e) => setPosted(e.target.value.replace(/[\r\n]/g, " "))} />
          </div>
        )}
        <DialogFooter>
          <Button onClick={submit} disabled={busy || (to === "posted" && !posted.trim())}>
            บันทึก
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
