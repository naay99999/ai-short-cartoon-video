import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeftIcon, CheckIcon, CopyIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CopyPrompt } from "@/components/CopyPrompt";
import { ErrorBox } from "@/components/ErrorBox";
import { Markdown } from "@/components/Markdown";
import { PinnedComments } from "@/components/PinnedComments";
import { RevealButton } from "@/components/RevealButton";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusDialog } from "@/components/StatusDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { localToday, useVideo } from "@/lib/api";
import { seriesName } from "@/lib/series";
import { agentPrompt, stageInfo } from "@/lib/stage";
import { postNudge } from "@/lib/status";
import { passedCurrent } from "@/lib/today";

const SEG = /^[a-z0-9-]+$/;
const HEADER_FIELDS = new Set(["Status", "Current", "Posted", "Review", "Series"]);

export const Route = createFileRoute("/$account/$slug")({
  beforeLoad: ({ params }) => {
    if (!SEG.test(params.account) || !SEG.test(params.slug)) throw notFound();
  },
  validateSearch: (s: Record<string, unknown>): { lang?: string } =>
    typeof s.lang === "string" && SEG.test(s.lang) ? { lang: s.lang } : {},
  component: VideoPage,
});

function CopyBox({ label, text }: { label: string; text: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            toast.success(`คัดลอก${label}แล้ว`);
          }}
        >
          <CopyIcon />
          คัดลอก
        </Button>
      </div>
      <p className="whitespace-pre-wrap rounded-md border bg-card px-3 py-2.5 text-[15px]">{text}</p>
    </div>
  );
}

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function VideoPage() {
  const { account, slug } = Route.useParams();
  const { lang } = Route.useSearch();
  const q = useVideo({ account, slug, lang });
  const [shown, setShown] = useState<string | null>(null);

  if (q.error)
    return q.error.message === "not found" ? <p className="py-24 text-center text-xl font-semibold">ไม่พบคลิปนี้</p> : <ErrorBox error={q.error} />;
  if (q.isPending)
    return (
      <div className="grid gap-10 md:grid-cols-[340px_1fr]">
        <Skeleton className="aspect-[9/16] rounded-lg" />
        <div className="space-y-3">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    );
  const v = q.data;
  const id = { account, slug, lang };
  const stage = stageInfo(v.pipeline);
  const sources = [
    ...(v.publishVideo ? [{ key: "publish", label: "publish", url: v.publishVideo }] : []),
    ...v.versions.filter((x) => x.url).map((x) => ({ key: `v${x.n}`, label: `v${x.n}`, url: x.url! })),
  ];
  const src = sources.find((s) => s.key === shown) ?? sources.find((s) => s.key === v.current) ?? sources[0];
  const extra = Object.entries(v.fields).filter(([k]) => !HEADER_FIELDS.has(k));
  const hasPost = !!(v.postTitle || v.caption || v.cover || v.comments);
  // a rendered clip waiting for review: its stage line would contradict the status, so it steps back
  const inReview = v.group === "review" && v.current !== "-";

  return (
    <article className="grid gap-10 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3 md:sticky md:top-8 md:self-start">
        {src ? (
          <video key={src.url} src={src.url} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded-lg bg-stage" />
        ) : (
          <div className="flex aspect-[9/16] flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-6 text-center">
            <p className="text-[15px] font-medium">ยังไม่มีวิดีโอ</p>
            <p className="text-[13px] text-muted-foreground">คลิปนี้อยู่ขั้น{stage.label}</p>
          </div>
        )}
        {src && <p className="text-center text-[13px] text-muted-foreground">กำลังเล่น {src.label}</p>}
      </div>

      <div className="min-w-0 max-w-[72ch] space-y-6">
        <header className="space-y-3">
          <Link to="/$account" params={{ account }} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-3.5" aria-hidden />
            {account}
          </Link>
          <h1 className="text-balance text-[28px] font-semibold leading-tight">{v.title}</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
            <span>{slug}</span>
            {seriesName(v.series) && <span>· ซีรีส์ {seriesName(v.series)}</span>}
            {v.posted !== "-" && <span>· ลงแล้ว {v.posted}</span>}
            {v.lang ? (
              <>
                <span className="rounded border px-1 uppercase">{v.lang}</span>
                <Link to="/$account/$slug" params={{ account, slug }} search={{}} className="underline">
                  ต้นฉบับ
                </Link>
              </>
            ) : (
              v.langs.map((l) => (
                <Link key={l} to="/$account/$slug" params={{ account, slug }} search={{ lang: l }} className="rounded border px-1 uppercase hover:text-foreground">
                  {l}
                </Link>
              ))
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <StatusBadge group={v.group} className="text-[15px]" />
            {v.review && (
              <span className="text-[15px] text-muted-foreground">
                {v.review.decision === "passed" ? `ผ่าน ${v.review.version} เมื่อ ${v.review.date}` : `ส่งกลับ ${v.review.version} เมื่อ ${v.review.date}`}
              </span>
            )}
            <span className="ml-auto flex gap-2">
              <StatusDialog id={id} group={v.group} posted={v.posted} hasPublishMp4={!!v.publishVideo} />
              <RevealButton id={id} path="">
                โฟลเดอร์
              </RevealButton>
              {v.publishVideo && (
                <RevealButton id={id} path="publish" label="เปิดใน Finder: publish/ (mp4, แคปชั่น, ปก, story)">
                  โฟลเดอร์ publish
                </RevealButton>
              )}
            </span>
          </div>
          {!v.statusKnown && (
            <p className="rounded-md bg-muted px-3 py-2 text-[15px]">
              Status: "{v.status}" ไม่ใช่สถานะที่แอปรู้จัก (script, review, approved, posted, shelved) จึงแสดงเป็นกำลังทำ กด "เปลี่ยนสถานะ" เพื่อแก้
            </p>
          )}
          {postNudge(v, localToday()) && (
            <p className="rounded-md bg-muted px-3 py-2 text-[15px]">
              พร้อมโพสต์มาตั้งแต่ {v.updated} ถ้าลงแล้ว กด "เปลี่ยนสถานะ" เลือกโพสต์แล้ว ใส่วันที่ เวลา และแพลตฟอร์ม
            </p>
          )}
          {v.review?.decision === "returned" && v.review.note && (
            <p className="rounded-md bg-muted px-3 py-2 text-[15px]">โน้ตถึง agent: {v.review.note}</p>
          )}
          {v.group === "review" && passedCurrent(v) && <CopyPrompt text={`อนุมัติ ${account}/${slug} ${v.current}`} />}
          {v.group === "review" && !passedCurrent(v) && !lang && (
            <Link to="/" search={{ v: `review:${account}/${slug}` }} className="inline-block text-[15px] underline decoration-border underline-offset-4 hover:decoration-foreground">
              ตรวจคลิปนี้ในคิว (ผ่าน / ส่งกลับ)
            </Link>
          )}
        </header>

        <Section title="ขั้นตอนผลิต" aside={!inReview && !stage.done && !stage.error && <span className="text-[13px] text-muted-foreground">{stage.hint}</span>}>
          {"error" in v.pipeline ? (
            <div className="space-y-1 text-[15px]">
              <p className="text-destructive">ตรวจ stage ไม่ได้ ลองเปิด agent แล้วรัน status.py</p>
              <pre className="whitespace-pre-wrap text-[13px] text-muted-foreground">{v.pipeline.error}</pre>
            </div>
          ) : (
            <>
              {inReview ? (
                <p className="text-[15px] text-muted-foreground">
                  เรนเดอร์ {v.current} แล้ว รอคุณตรวจ
                  {!stage.done && ` · ไฟล์งานบางส่วนอยู่ขั้น${stage.label} (แก้ต่อได้หลังตรวจ)`}
                </p>
              ) : (
                <>
                  <p className="text-[15px]">
                    {stage.done ? "ทำครบทุกขั้นแล้ว" : <>อยู่ขั้น <span className="font-semibold">{stage.label}</span></>}
                    {v.pipeline.next && <span className="text-muted-foreground"> · คู่มือ stages/{v.pipeline.next}</span>}
                  </p>
                  {!stage.done && <CopyPrompt text={agentPrompt(account, slug)} />}
                </>
              )}
              {v.pipeline.checks.length > 0 && (
                <details className="group">
                  <summary className="cursor-pointer list-none text-[13px] text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                    ไฟล์ที่ตรวจ {v.pipeline.checks.filter((c) => c.ok).length}/{v.pipeline.checks.length}
                  </summary>
                  <ul className="mt-2 space-y-1">
                    {v.pipeline.checks.map((c) => (
                      <li key={c.label} className="flex items-start gap-2 text-[13px]">
                        {c.ok ? <CheckIcon className="mt-0.5 size-3.5 shrink-0 text-ok" aria-label="ผ่าน" /> : <XIcon className="mt-0.5 size-3.5 shrink-0 text-destructive" aria-label="ยังไม่ผ่าน" />}
                        <span className={c.ok ? "text-muted-foreground" : ""}>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </Section>

        <Section title="เวอร์ชัน" aside={<span className="text-[13px] tabular-nums text-muted-foreground">{v.versions.length}</span>}>
          {v.versions.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">ยังไม่มีเวอร์ชัน จะขึ้นที่นี่หลังเรนเดอร์ครั้งแรก</p>
          ) : (
            <ul className="divide-y rounded-md border bg-card">
              {v.versions.map((x) => {
                const playing = src?.key === `v${x.n}`;
                return (
                  <li key={x.n} className={`flex items-center gap-4 px-3 py-2 text-[15px] ${playing ? "bg-selected" : ""}`}>
                    <button
                      type="button"
                      disabled={!x.url}
                      onClick={() => setShown(`v${x.n}`)}
                      aria-pressed={playing}
                      className="w-10 shrink-0 text-left font-semibold tabular-nums hover:underline disabled:font-normal disabled:text-muted-foreground disabled:no-underline"
                      title={x.url ? `เล่น v${x.n}` : "ไม่มีไฟล์"}
                    >
                      v{x.n}
                    </button>
                    <span className="w-24 shrink-0 text-[13px] tabular-nums text-muted-foreground">{x.date}</span>
                    <span className="min-w-0 flex-1 text-[13px]">{x.note}</span>
                    {x.url ? <RevealButton id={id} path={`versions/v${x.n}.mp4`} /> : <span className="text-[13px] text-muted-foreground">ไม่มีไฟล์</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Tabs defaultValue={hasPost ? "post" : "script"} className="border-t pt-6">
          <TabsList variant="line" className="gap-5">
            <TabsTrigger value="post">โพสต์</TabsTrigger>
            <TabsTrigger value="script">บท</TabsTrigger>
            {extra.length > 0 && <TabsTrigger value="fields">ข้อมูลอื่น</TabsTrigger>}
          </TabsList>
          <TabsContent value="post" className="space-y-5 pt-4">
            {hasPost ? (
              <>
                {v.postTitle && <CopyBox label="ชื่อคลิป" text={v.postTitle} />}
                {v.caption && <CopyBox label="แคปชั่น" text={v.caption} />}
                {v.comments && <PinnedComments id={id} comments={v.comments} />}
                {v.cover && (
                  <div className="space-y-1.5">
                    <p className="text-[13px] text-muted-foreground">หน้าปก</p>
                    <a href={v.cover} target="_blank" rel="noreferrer" className="block w-32">
                      <img src={v.cover} alt="หน้าปก" className="aspect-[9/16] w-full rounded-md object-cover" />
                    </a>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[15px] text-muted-foreground">ยังไม่มีชุดโพสต์ (ชื่อคลิป แคปชั่น ปก คอมเมนต์ปักหมุด) agent จะทำให้หลังคลิปผ่าน</p>
            )}
          </TabsContent>
          <TabsContent value="script" className="pt-4">
            {v.script ? <Markdown>{v.script}</Markdown> : <p className="text-[15px] text-muted-foreground">ยังไม่มีบท (SCRIPT.md)</p>}
          </TabsContent>
          {extra.length > 0 && (
            <TabsContent value="fields" className="pt-4">
              <dl className="grid gap-x-8 gap-y-2 text-[15px] sm:grid-cols-[minmax(6rem,auto)_1fr]">
                {extra.map(([k, val]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-words">{val}</dd>
                  </div>
                ))}
              </dl>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </article>
  );
}
