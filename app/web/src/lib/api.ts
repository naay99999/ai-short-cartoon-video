import { treaty } from "@elysiajs/eden";
import type { App } from "@shorts/server";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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
