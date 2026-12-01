export type SeriesGroup<T> = { series: string | null; videos: T[] };

/** Group cards by VIDEO.md `Series:`: each series once (ordered by its first slug, parts by slug), then the standalone clips. */
export function bySeries<T extends { slug: string; series: string | null }>(videos: T[]): SeriesGroup<T>[] {
  const sorted = [...videos].sort((a, b) => a.slug.localeCompare(b.slug));
  const groups = new Map<string, T[]>();
  const solo: T[] = [];
  for (const v of sorted) {
    if (v.series === null) solo.push(v);
    else groups.set(v.series, [...(groups.get(v.series) ?? []), v]);
  }
  const out: SeriesGroup<T>[] = [...groups].map(([series, vs]) => ({ series, videos: vs }));
  if (solo.length) out.push({ series: null, videos: solo });
  return out;
}
