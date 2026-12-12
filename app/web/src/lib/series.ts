export type SeriesGroup<T> = { series: string | null; videos: T[] };

type Groupable = { slug: string; series: string | null; updated?: string | null; touched?: string | null };

/**
 * The series name a clip is grouped by: VIDEO.md `Series:` without part notes that drift between parts
 * ("บ้านมรดก (house) EP2 of 6, follows ..." and "..., finale" both become "บ้านมรดก (house)").
 */
export function seriesName(raw: string | null): string | null {
  const s = (raw ?? "")
    .replace(/\s*\bEP\s?\d+.*$/i, "")
    .replace(/,.*$/, "")
    .trim();
  return s || null;
}

/** The story a slug belongs to: `gift-ep2b` → `gift`, `night-shift-ep2` → `night-shift`, `solo` → `solo`. */
export const slugBase = (slug: string) => slug.replace(/-ep\d+[a-z]?$/i, "");

/** Part order: numbers compare as numbers (ep2 before ep10), and `x` (the first part, no suffix) before `x-ep2`. */
const partOrder = (a: { slug: string }, b: { slug: string }) => a.slug.localeCompare(b.slug, "en", { numeric: true });

/** Latest activity of a set of clips: newest version date, then newest file change. */
const activity = (vs: Groupable[]) => {
  const max = (k: "updated" | "touched") => vs.map((v) => v[k] ?? "").sort().at(-1) ?? "";
  return `${max("updated")}|${max("touched")}`;
};

/**
 * Group cards into stories: by `Series:` (normalised, see seriesName); a clip without one joins the series of
 * the clips that share its slug base, or forms a story with them when two or more share it. Stories are listed
 * by latest activity (the one being made or posted now on top), parts in order; the clips that stand alone last.
 */
export function bySeries<T extends Groupable>(videos: T[]): SeriesGroup<T>[] {
  const nameOfBase = new Map<string, string>();
  const baseCount = new Map<string, number>();
  for (const v of [...videos].sort(partOrder)) {
    const base = slugBase(v.slug);
    const n = seriesName(v.series);
    if (n && !nameOfBase.has(base)) nameOfBase.set(base, n);
    baseCount.set(base, (baseCount.get(base) ?? 0) + 1);
  }
  const groups = new Map<string, T[]>();
  const solo: T[] = [];
  for (const v of videos) {
    const base = slugBase(v.slug);
    const name = seriesName(v.series) ?? nameOfBase.get(base) ?? ((baseCount.get(base) ?? 0) > 1 ? base : null);
    if (name === null) solo.push(v);
    else groups.set(name, [...(groups.get(name) ?? []), v]);
  }
  const out: SeriesGroup<T>[] = [...groups]
    .map(([series, vs]) => ({ series, videos: vs.sort(partOrder) }))
    .sort((a, b) => activity(b.videos).localeCompare(activity(a.videos)) || a.series.localeCompare(b.series));
  if (solo.length) out.push({ series: null, videos: solo.sort((a, b) => activity([b]).localeCompare(activity([a])) || partOrder(a, b)) });
  return out;
}

/**
 * Stories for a filtered view (a status tab): a story shows when any of its parts matches, with all its parts, so
 * EP1 (posted) and EP2 (in review) stay one story in every tab; standalone clips show only when they match.
 */
export function bySeriesFiltered<T extends Groupable>(videos: T[], keep: (v: T) => boolean): SeriesGroup<T>[] {
  return bySeries(videos).flatMap((g) => {
    if (g.series !== null) return g.videos.some(keep) ? [g] : [];
    const vs = g.videos.filter(keep);
    return vs.length ? [{ series: null, videos: vs }] : [];
  });
}
