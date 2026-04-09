# Guitar Cheatsheets

Small **personal** cheat-sheet web app for scales, triads, two-string patterns, and a bit of ear-training workflow — tuned for how I practice guitar.

**Live build (Cloudflare Pages):** [https://guitar-cheatsheet.pages.dev](https://guitar-cheatsheet.pages.dev)

> Preview deployments get unique URLs (e.g. commit-specific `*.pages.dev` links). The project subdomain above is the usual “main” Pages hostname for this app.

## Disclaimer

This repo is **for my own use**. Most of the code was written or iterated with **AI assistance** (e.g. Cursor). It is **not** polished product software — expect rough edges, opinionated UX, and changes whenever my practice habits change.

## Features (high level)

- **Scales** — seven-string fretboard overview, scale-degree / note-name labels, arpeggio playback with dot highlights, diatonic & pentatonic **two-string pattern** grids (standard + G–B warp), sort patterns **by degree** or **by pitch**.
- **Triads** — A·D·G voicings, reference-scale context, optional **play** / **arp** (when pitch is locked), shape filters.
- **Ear training** — separate page for drills (see app routes).
- **PWA** — installable; theme preference persisted locally.

## Tech

- React 19, Vite 8, TypeScript, Tailwind v4, React Router
- [Tone.js](https://github.com/Tonejs/Tone.js) for scheduling; electric-guitar samples (e.g. gleitz FluidR3) for playback
- Deploy: `npm run pages:deploy` → [Cloudflare Pages](https://developers.cloudflare.com/pages/) (`wrangler`)

## Scripts

| Command            | Description                           |
| ------------------ | ------------------------------------- |
| `npm run dev`      | Local dev server                      |
| `npm run build`    | Production build to `dist/`            |
| `npm run typecheck`| `tsc --noEmit`                         |
| `npm test`         | Vitest                                 |
| `npm run pages:deploy` | Build + deploy to Cloudflare Pages |

## License

[MIT](LICENSE) — Copyright (c) 2026 AmirHossein Roozbahani.
