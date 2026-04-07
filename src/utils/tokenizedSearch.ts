/** Normalizes combobox / list filter input. */
export function normalizeTokenizedQuery(s: string): string {
  return s.trim().toLowerCase();
}

/** Every whitespace-separated token in `queryRaw` must appear as a substring of `haystack` (lowercase). */
export function haystackMatchesEveryWord(haystack: string, queryRaw: string): boolean {
  const q = normalizeTokenizedQuery(queryRaw);
  if (!q) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => haystack.includes(w));
}
