export type VideoId = { account: string; slug: string; lang?: string };
export type Check = { ok: boolean; label: string };
export type PipelineOk = { title: string; stage: string; done: boolean; next: string | null; checks: Check[] };
export type Pipeline = PipelineOk | { error: string };
export type VersionEntry = { n: number; date: string; note: string };
export type LiveEvent =
  | { type: "video.changed"; id: string }
  | { type: "account.changed"; account: string };
