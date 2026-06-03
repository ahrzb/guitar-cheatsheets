import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'bookmarkedScales';

/** Scale value keys bookmarked by default for brand-new users. */
const DEFAULT_BOOKMARKS: readonly string[] = [
  'pentatonic|minor|minor_pent',   // Minor pentatonic
  'diatonic|church_modes|aeolian', // Natural minor
];

function load(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) return new Set(JSON.parse(raw) as string[]);
  } catch { /* ignore */ }
  // First visit — seed with defaults
  return new Set(DEFAULT_BOOKMARKS);
}

/**
 * Persists a set of bookmarked scale keys to localStorage.
 * New users start with minor pentatonic and natural minor pre-bookmarked.
 */
export function useFavoriteScales() {
  const [favorites, setFavorites] = useState<ReadonlySet<string>>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites]));
    } catch { /* quota exceeded — ignore */ }
  }, [favorites]);

  const toggleFavorite = useCallback((value: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }, []);

  return { favorites, toggleFavorite };
}
