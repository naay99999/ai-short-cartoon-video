import { treaty } from "@elysiajs/eden";
import type { App } from "@shorts/server";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";

// parseDate: false — keep "2026-11-10" strings as strings (Eden turns date-like strings into Date by default).
export const api = treaty<App>(location.origin, { parseDate: false });

export type VideoRef = { account: string; slug: string; lang?: string };

/** Unwrap an Eden response: throw with the server's { error } message. */
export function unwrap<T>(r: { data: T; error: null } | { data: null; error: { status: unknown; value: unknown } }): T {
  if (r.error) {
    const v = r.error.value as { error?: string } | string | undefined;
    throw new Error(typeof v === "object" && v?.error ? v.error : String(v ?? r.error.status));
  }
  return r.data as T;
}

export const keys = {
  accounts: () => ["accounts"] as const,
  account: (name: string) => ["account", name] as const,
  video: (account: string, slug: string, lang?: string | null) => ["video", account, slug, lang ?? null] as const,
  /** every plan query of an account starts with this (invalidate the prefix on any change) */
  plan: (account: string) => ["plan", account] as const,
};

export const useAccounts = () =>
  useQuery({ queryKey: keys.accounts(), queryFn: async () => unwrap(await api.api.accounts.get()) });

export const useAccount = (name: string) =>
  useQuery({ queryKey: keys.account(name), queryFn: async () => unwrap(await api.api.accounts({ account: name }).get()) });

export const useVideo = ({ account, slug, lang }: VideoRef) =>
  useQuery({
    queryKey: keys.video(account, slug, lang),
    queryFn: async () => unwrap(await api.api.videos({ account })({ slug }).get({ query: lang ? { lang } : {} })),
  });

export const usePlan = (account: string, from?: string) =>
  useQuery({
    queryKey: [...keys.plan(account), "view", from ?? null],
    queryFn: async () => unwrap(await api.api.plan({ account }).get({ query: from ? { from } : {} })),
  });

export const useWeek = (account: string, date?: string) =>
  useQuery({
    queryKey: [...keys.plan(account), "week", date ?? null],
    queryFn: async () => unwrap(await api.api.plan({ account }).week.get({ query: date ? { date } : {} })),
  });

export const useEngagement = (account: string) =>
  useQuery({
    queryKey: [...keys.plan(account), "engagement"],
    queryFn: async () => unwrap(await api.api.engagement({ account }).get()),
  });

export function useMoveSlot(account: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { from: string; to: string }) => unwrap(await api.api.plan({ account }).move.post(v)),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.plan(account) }),
  });
}

/** Every account's detail (videos) at once, for the cross-account วันนี้ page. */
export const useAllAccounts = (names: string[]) =>
  useQueries({
    queries: names.map((name) => ({
      queryKey: keys.account(name),
      queryFn: async () => unwrap(await api.api.accounts({ account: name }).get()),
    })),
  });

/** The plan view of every account that has one (same cache entries as the plan page's default view). */
export const usePlans = (names: string[]) =>
  useQueries({
    queries: names.map((account) => ({
      queryKey: [...keys.plan(account), "view", null] as const,
      queryFn: async () => unwrap(await api.api.plan({ account }).get({ query: {} })),
    })),
  });

export const localToday = () => new Date().toLocaleDateString("sv-SE");

/** Pass (Review: passed vN) or send back with a note (Review: returned ..., Status: script). */
export function useReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: VideoRef; decision: "passed" | "returned"; note?: string }) =>
      unwrap(
        await api.api
          .videos({ account: v.id.account })({ slug: v.id.slug })
          .review.post(
            { decision: v.decision, note: v.note, today: localToday() },
            { query: v.id.lang ? { lang: v.id.lang } : {} },
          ),
      ),
    onSettled: (_d, _e, v) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.video(v.id.account, v.id.slug, v.id.lang) }),
        qc.invalidateQueries({ queryKey: keys.account(v.id.account) }),
        qc.invalidateQueries({ queryKey: keys.accounts() }),
      ]),
  });
}
