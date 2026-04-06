export type ThemePreference = 'system' | 'light' | 'dark';

export type ThemeContextValue = {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  /** Resolved appearance after applying system preference. */
  resolved: 'light' | 'dark';
};
