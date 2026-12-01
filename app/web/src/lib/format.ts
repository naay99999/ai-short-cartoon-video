export function formatCount(n: number): string {
  const f = (v: number, unit: string) => `${v.toFixed(1).replace(/\.0$/, "")}${unit}`;
  if (n >= 1_000_000) return f(n / 1_000_000, "M");
  if (n >= 1000) return f(n / 1000, "K");
  return String(n);
}

export const formatPercent = (p: number) => `${Math.round(p)}%`;

/** For metrics that may not exist yet (Analytics lags 2-3 days): null shows as —, never as 0. */
export const orDash = <T,>(v: T | null, f: (v: T) => string) => (v === null ? "—" : f(v));
