import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { ErrorBox } from "@/components/ErrorBox";
import { Markdown } from "@/components/Markdown";
import { PinnedComments } from "@/components/PinnedComments";
import { PipelineChecklist } from "@/components/PipelineChecklist";
import { RevealButton } from "@/components/RevealButton";
import { StatusDialog } from "@/components/StatusDialog";
import { VersionList } from "@/components/VersionList";
import { VideoPlayer, type Source } from "@/components/VideoPlayer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useVideo } from "@/lib/api";

const SEG = /^[a-z0-9-]+$/;
const HEADER_FIELDS = new Set(["Status", "Current", "Posted"]);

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
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="relative rounded-lg border p-3 pr-12">
        <p className="whitespace-pre-wrap text-sm">{text}</p>
        <Button
          size="icon"
          variant="ghost"
          className="absolute right-1.5 top-1.5"
          aria-label={`คัดลอก${label}`}
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            toast.success(`คัดลอก${label}แล้ว`);
          }}
        >
          <CopyIcon />
        </Button>
      </div>
    </div>
  );
}

function VideoPage() {
  const { account, slug } = Route.useParams();
  const { lang } = Route.useSearch();
  const q = useVideo({ account, slug, lang });

  if (q.error) return q.error.message === "not found" ? <p className="py-20 text-center text-lg font-medium">ไม่พบหน้านี้</p> : <ErrorBox error={q.error} />;
  if (q.isPending) return <Skeleton className="h-[70svh] rounded-xl" />;
  const v = q.data;

  const sources: Source[] = [
    ...(v.publishVideo ? [{ label: "publish", url: v.publishVideo }] : []),
    ...v.versions.filter((x) => x.url).map((x) => ({ label: `v${x.n}`, url: x.url! })),
  ];
  const extra = Object.entries(v.fields).filter(([k]) => !HEADER_FIELDS.has(k));

  return (
    <article className="grid gap-8 md:grid-cols-[minmax(0,340px)_1fr]">
      <div className="md:sticky md:top-20 md:self-start">
        <VideoPlayer sources={sources} />
      </div>
      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <Link to="/$account" params={{ account }} className="text-sm text-muted-foreground hover:underline">
            ← {account}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{v.title}</h1>
            <StatusDialog id={{ account, slug, lang }} group={v.group} posted={v.posted} hasPublishMp4={!!v.publishVideo} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>
              Current <span className="font-mono text-foreground">{v.current}</span>
            </span>
            <span>·</span>
            <span>Posted {v.posted}</span>
            {v.lang && <Badge variant="outline" className="uppercase">{v.lang}</Badge>}
            {!v.lang &&
              v.langs.map((l) => (
                <Link key={l} to="/$account/$slug" params={{ account, slug }} search={{ lang: l }}>
                  <Badge variant="outline" className="uppercase">{l}</Badge>
                </Link>
              ))}
            {v.lang && (
              <Link to="/$account/$slug" params={{ account, slug }} search={{}} className="hover:underline">
                ต้นฉบับ
              </Link>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <RevealButton id={{ account, slug, lang }} path="">
              โฟลเดอร์
            </RevealButton>
            {v.publishVideo && (
              <RevealButton id={{ account, slug, lang }} path="publish">
                publish
              </RevealButton>
            )}
            {v.versions.some((x) => x.url) && (
              <RevealButton id={{ account, slug, lang }} path="versions">
                versions
              </RevealButton>
            )}
          </div>
          {extra.length > 0 && (
            <dl className="grid gap-x-6 gap-y-1 pt-2 text-sm sm:grid-cols-[auto_1fr]">
              {extra.map(([k, val]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="break-words">{val}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <section className="space-y-2">
          <h2 className="font-medium">Pipeline</h2>
          <PipelineChecklist pipeline={v.pipeline} />
        </section>

        <section className="space-y-2">
          <h2 className="font-medium">Versions</h2>
          <VersionList id={{ account, slug, lang }} versions={v.versions} />
        </section>

        <Tabs defaultValue="caption">
          <TabsList>
            <TabsTrigger value="caption">โพสต์</TabsTrigger>
            <TabsTrigger value="script">บท</TabsTrigger>
          </TabsList>
          <TabsContent value="caption" className="space-y-3 pt-3">
            {v.postTitle || v.caption || v.cover || v.comments ? (
              <>
                {v.postTitle && <CopyBox label="ชื่อคลิป" text={v.postTitle} />}
                {v.caption && <CopyBox label="แคปชั่น" text={v.caption} />}
                {v.comments && <PinnedComments id={{ account, slug, lang }} comments={v.comments} />}
                {v.cover && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">หน้าปก</p>
                    <a href={v.cover} target="_blank" rel="noreferrer" className="block w-32">
                      <img src={v.cover} alt="หน้าปก" className="aspect-[9/16] w-full rounded-lg border object-cover" />
                    </a>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">ยังไม่มี publish/ (title.txt, caption.txt, cover.jpg, comments.json)</p>
            )}
          </TabsContent>
          <TabsContent value="script" className="pt-3">
            {v.script ? <Markdown>{v.script}</Markdown> : <p className="text-sm text-muted-foreground">ยังไม่มี SCRIPT.md</p>}
          </TabsContent>
        </Tabs>
      </div>
    </article>
  );
}
