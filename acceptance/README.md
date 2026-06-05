# Acceptance tests — Guitar Cheatsheets

Use cases are grouped by **page / feature area**, with a separate section for cross-cutting concerns (navigation, theme, keyboard shortcuts, audio).

## ID scheme

| Prefix | Area              |
|--------|-------------------|
| NAV    | Navigation/Layout |
| SC     | Scales page       |
| CH     | Chords page       |
| ET     | Ear training      |
| TR     | Triads page       |
| THEME  | Theme/Preferences |
| KB     | Keyboard shortcuts|
| AUDIO  | Audio system      |

IDs are sequential within each prefix: `NAV-01`, `NAV-02`, `SC-01`, etc.

## Priority

- **P0** — core flow, breakage blocks the page's primary purpose
- **P1** — important feature, workaround exists
- **P2** — nice-to-have, edge case, visual polish

## Automation readiness

| Label       | Meaning |
|-------------|---------|
| automatable | Can be tested with Playwright (DOM interactions, navigation, CSS assertions) |
| visual-only | Requires visual snapshot comparison (warp lines, layout) |
| audio-gated | Needs audio mocking (Tone.js / FluidR3 samples) to test fully |

## Mapping to tests

Each use case maps to one or more `test()` in the corresponding `acceptance/<area>.spec.ts` file.
The use case ID appears:
- In the test title (e.g. `test("NAV-01: Default route redirects to Scales")`)
- As a preceding comment (e.g. `// NAV-01: Default route redirects to Scales`)
- In the doc entry as `**Test:** <filename>`
