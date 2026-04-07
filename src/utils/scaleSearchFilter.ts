import type { FlatScaleOption } from '../data/scaleHierarchy';
import { haystackMatchesEveryWord } from './tokenizedSearch';

/** @deprecated Use `normalizeTokenizedQuery` from `./tokenizedSearch` */
export { normalizeTokenizedQuery as normalizeScaleSearchQuery } from './tokenizedSearch';

/** Every word in query must appear somewhere in option.searchText. */
export function scaleSearchOptionMatches(option: FlatScaleOption, queryRaw: string) {
  return haystackMatchesEveryWord(option.searchText, queryRaw);
}

export function filterFlatScaleOptions(options: FlatScaleOption[], queryRaw: string) {
  return options.filter((o) => scaleSearchOptionMatches(o, queryRaw));
}
