import type { FlatChordOption } from '../data/chordCatalog';
import { haystackMatchesEveryWord } from './tokenizedSearch';

/** Returns true if every word in `qualityQuery` appears in the option's search text. */
export function chordOptionMatches(option: FlatChordOption, qualityQuery: string): boolean {
  return haystackMatchesEveryWord(option.searchText, qualityQuery);
}

/** Filters the chord catalog by quality search text. Pass an empty string to return all options. */
export function filterChordOptions(options: FlatChordOption[], qualityQuery: string): FlatChordOption[] {
  if (!qualityQuery.trim()) return options;
  return options.filter(o => chordOptionMatches(o, qualityQuery));
}
