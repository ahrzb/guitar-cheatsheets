# AGENTS.md — Guitar Cheatsheets

## Project

A personal, client-side single-page app for interactive guitar theory reference: scale fretboard diagrams, chord voicings, two-string pattern grids, ear training drills, movable triad shapes. Built iteratively with AI assistance. Deployed to Cloudflare Pages at [guitar-cheatsheet.pages.dev](https://guitar-cheatsheet.pages.dev).

## Stack

| Layer       | Tech                                         |
|------------|----------------------------------------------|
| Framework  | React 19 + React Router 7 (HashRouter)       |
| Language   | TypeScript 6 (strict, `noUncheckedIndexedAccess`) |
| Build      | Vite 8 (single bundle, `cssCodeSplit: false`, `codeSplitting: false`) |
| CSS        | Tailwind CSS v4 (`@tailwindcss/vite` plugin) |
| Audio      | Tone.js 15, FluidR3 electric guitar samples from CDN |
| PWA        | `vite-plugin-pwa` with workbox caching       |
| Tests      | Vitest (unit) + Playwright (E2E)             |
| Lint       | ESLint flat config, `typescript-eslint`, `react-hooks`, `react-refresh` |
| Deploy     | Cloudflare Pages via `wrangler`              |
| Runtime    | Node 22 (managed by `mise`)                  |

## Commands

```bash
npm run dev           # Vite dev server (http://localhost:5173)
npm run build         # Production build to dist/
npm run build:html    # Build + inline into single guitar-cheatsheets.html
npm run preview       # Preview production build
npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm test              # Vitest unit tests (src/**/*.test.ts)
npm run test:e2e      # Playwright (starts dev server automatically)
npm run test:e2e:ui   # Playwright with UI mode
npm run test:e2e:debug # Playwright with debugger
npm run icons         # Generate PWA icons
npm run pages:deploy  # Build + deploy to Cloudflare Pages
```

Always run `npm run typecheck` and `npm run lint` after making changes. No type errors or lint violations are tolerated.

## Directory structure

```
src/
  audio/           # Tone.js audio subsystem (React Context + hooks)
  components/      # Shared UI components
    Fretboard/     # Complex fretboard diagram sub-module
  data/            # Static music-theory data (scale hierarchy, chord catalog)
  hooks/           # Custom React hooks
  pages/           # Route-level page components (one per route)
  theme/           # Theme context/provider/hooks
  types/           # Shared TypeScript types
  utils/           # Pure utility functions (co-located .test.ts)
acceptance/        # Playwright E2E specs (.md use-case docs + .spec.ts)
public/            # Static assets copied verbatim
scripts/           # Build scripts (PWA icons, HTML inlining)
```

## Architecture

### Routes (HashRouter)

| Hash path        | Page component      |
|------------------|---------------------|
| `#/`             | Scales (default)    |
| `#/chords`       | Chords              |
| `#/triads`       | Triads              |
| `#/ear-training` | EarTraining         |
| `#/warptest`     | WarpTest            |
| `#/hotkeys`      | HotkeysHelp         |

### Provider hierarchy

```
HashRouter → ThemeProvider → AudioProvider → App
```

### Key patterns

- **Functional components only.** No class components anywhere.
- **Context for cross-cutting concerns.** Theme and audio each have their own context/hook/provider triplet.
- **Props destructured inline** with TypeScript: `({ tonic, scale }: { tonic: number, scale: Scale })`
- **`forwardRef` + `useImperativeHandle`** used on Fretboard for parent-triggered audio playback.
- **State stays local** unless shared through context. No global state library.
- **Immutable data by convention.** `readonly` on arrays and object properties. Pure functions in `utils/`.
- **Numeric pitch-class representation** (0–11) used throughout the music-theory layer.
- **`as const` assertions** for tuple narrowing: `[4, 7, 'major' as TriadQuality] as const`
- **localStorage keys:** `guitar-cheatsheets-theme`, `bookmarkedScales`

### Audio subsystem

- `AudioProvider` manages enable/disable, preset (clean/jazz), and sampler ready/loading/error states.
- `electricGuitar.ts` wraps a Tone.js Sampler loading FluidR3 electric guitar soundfonts from CDN.
- `guitarPhrase.ts` schedules note sequences with `onAttack`/`onRelease` callbacks (used for fretboard dot highlighting during playback).
- `lilyPondish.ts` parses a custom LilyPond-inspired notation for rhythm patterns.
- Audio requires explicit user enablement (Web Audio autoplay policy).
- CDN audio routes are mocked in E2E tests via `page.route(/\/gh\/gleitz\/midi-js-soundfonts\//, r => r.abort())`.

## Code conventions

### Naming

| Kind            | Convention       | Examples                              |
|-----------------|------------------|---------------------------------------|
| Components      | PascalCase       | `AudioProvider`, `Fretboard`          |
| Functions/hooks | camelCase        | `useFavoriteScales`, `parseNoteToPitchClass` |
| Constants       | UPPER_SNAKE_CASE | `PITCH_CLASS_NAMES`, `ELECTRIC_GUITAR_LOW_MIDI` |
| Types/interfaces| PascalCase       | `ScaleCatalogRef`, `HoverMode`        |
| Event handlers  | `on` prefix      | `onClick`, `onKeyDown`               |
| Refs            | `*Ref` suffix    | `presetRef`, `prevReadyRef`          |

### Formatting

- 2-space indentation
- **No semicolons**
- Single quotes
- No trailing commas
- Arrow functions preferred for callbacks

### Imports

- Order: React/core → third-party → project-internal
- Type-only imports use inline `type`: `import { type ReactNode } from 'react'`
- VS Code configured for non-relative imports (`@/` alias), though relative imports are common in existing code. Prefer relative imports for same-directory files, `@/` for cross-directory.

### Comments

- JSDoc (`/** ... */`) on exported functions and types
- Section dividers: `// ─── Section Name ──────────────────────────`
- Inline comments only for non-obvious logic; do not add comments for self-documenting code

### Tailwind

- Dark mode via `dark:` prefix (custom variant based on `.dark` class)
- Responsive breakpoints: `md:`, `lg:`, `max-md:`
- Complex conditional class strings built inline with template literals

## Testing

### Unit tests (Vitest)

- **Co-located:** `src/utils/foo.ts` → `src/utils/foo.test.ts`
- **Style:** `describe`/`it` blocks, `expect` assertions
- **Environment:** `node` (configured in `vite.config.ts`)
- Test pure utility code (music theory logic, search, parsing). Do not test React components with Vitest.

### E2E tests (Playwright)

- **Location:** `acceptance/` directory
- **Use-case IDs:** `NAV-01`, `SC-01`, `CH-01`, `ET-01`, `TR-01`, `THEME-01`, `KB-01`, `AUDIO-01`
- **Priority:** P0 (core), P1 (important), P2 (nice-to-have)
- **Each feature has two files:** `<area>.md` (use-case specs) and `<area>.spec.ts` (test implementation)
- **Test naming:** `test("NAV-01: Default route redirects to Scales", ...)`
- **CI config:** retries=2, workers=1, `forbidOnly: true`

When adding new features, add corresponding acceptance test specs and implementations.

## Music theory data model

- Pitches are **integers 0–11** (C = 0, C# = 1, ..., B = 11)
- **`src/data/scaleHierarchy.ts`:** Three-level hierarchy: Families → Branches → Scales. Each scale has `steps` (array of pitch-class offsets), `name`, `aliases` (for search), and `defaultContext` (framing tones for ear training).
- **`src/data/chordCatalog.ts`:** Flat array of chord quality definitions with `steps`, `label`, `aliases`.
- All data is **static and in-memory** — no API calls.

## Commit style

```
type(scope): description
```

- **Types:** `feat`, `fix`, `refactor`, `chore`, `docs`
- **Scopes:** `chords`, `scales`, `triads`, `fretboard`, `chordQuality`, or no scope
- **Description:** lowercase, present-tense imperative, no period
- **Single-line messages** (no body unless necessary)
- Example: `feat(scales): add two-string pattern sort by degree`

## Workflow for common tasks

### Adding a new page

1. Create `src/pages/NewPage.tsx` with a default-exported React component
2. Add a route in `src/App.tsx` (`<Route path="/new-page" element={<NewPage />} />`)
3. Add nav link with icon in `src/App.tsx` sidebar
4. Create `acceptance/new-page.md` with use-case specs
5. Create `acceptance/new-page.spec.ts` with Playwright tests

### Adding a new utility

1. Create `src/utils/newUtil.ts` with pure, exported functions
2. Create `src/utils/newUtil.test.ts` co-located with the source
3. Run `npm test` to verify

### Adding audio features

1. Interact through the `useGuitarAudio()` hook (returns `sampler`, `ready`, `enabled`, `setEnabled`)
2. Use `guitarPhrase.ts` helpers for scheduling notes with highlight callbacks
3. Mock CDN audio routes in any new E2E tests

### Before committing

1. `npm run typecheck` — must pass
2. `npm run lint` — must pass
3. `npm test` — must pass
4. `npm run test:e2e` — must pass (or explain why skipped)