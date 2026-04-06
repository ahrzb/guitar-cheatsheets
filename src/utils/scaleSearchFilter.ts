import type { FlatScaleOption } from '../data/scaleHierarchy';

export function normalizeScaleSearchQuery(s: string) {
  return s.trim().toLowerCase();
}

/** Every word in query must appear somewhere in option.searchText. */
export function scaleSearchOptionMatches(option: FlatScaleOption, queryRaw: string) {
  const q = normalizeScaleSearchQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => option.searchText.includes(w));
}

export function filterFlatScaleOptions(options: FlatScaleOption[], queryRaw: string) {
  return options.filter((o) => scaleSearchOptionMatches(o, queryRaw));
}
