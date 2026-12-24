# AGENTS.md — Coding Guidelines for Anniversary Weekend

## Project Overview

A React + Vite single-page site for a romantic anniversary weekend in Tarrytown, NY (January 2–3, 2027). Mobile-first, deployed as a static GitHub Pages project site via GitHub Actions.

## Commands

```bash
npm install     # Install dependencies
npm run dev     # Start Vite dev server (served under /anniversary-2027/)
npm run build   # Production build to dist/
npm run preview # Preview production build
npm run lint    # ESLint
```

## Code Style

- Semicolons and single quotes; 2-space indentation.
- Function components in PascalCase; regular `function` declarations for components and handlers.
- Arrow functions for callbacks and array methods; import hooks by name from `react`.
- Keep module-level constants in `UPPER_SNAKE_CASE`.
- One main component file per major view; reusable helper components live in the same file until they need their own module.
- Component-specific styles live in `src/App.css`; global base styles in `src/index.css`.
- Prefer semantic class names already in `App.css`; reuse existing tokens (`--ink`, `--gold`, `--rose`, etc.) rather than adding new palettes.

## Architecture

- `src/AnniversaryWeekend.jsx` owns the header, hero, Saturday panel, Sunday panel, Plan & Book gate/panel, checklist, cost estimate, footer, and print behavior.
- Timeline stops use the shared `StopCard`, `Facts`, `Note`, and `Links` helpers.
- Tabs are hash-based (`#saturday`, `#sunday`, `#plan`) and reflected in `localStorage`.
- `src/App.jsx` wraps `AnniversaryWeekend` in `<ReactLenis root>`; `src/main.jsx` imports `lenis/dist/lenis.css` and mounts the app.

## Scrolling (Lenis)

- Smooth scrolling uses the bundled `lenis` package (`lenis/react`); never load it from a CDN — the static `dist/` build must stay self-contained for GitHub Pages.
- `ReactLenis root` lives in `src/App.jsx` with shared options; components access the instance with `useLenis()`.
- Programmatic scrolls (tab switches, in-page anchors) go through `lenis.scrollTo(...)` with the existing `window.scrollTo` fallback. Keep the skip link native for focus handling.
- Do not re-add CSS `scroll-behavior: smooth`; Lenis works on native scroll. Keep `respectReducedMotion` enabled and leave `syncTouch` off so touch uses native momentum.

## State & Privacy Gate

- All persistent state is local to the device in `localStorage`; there is no backend.
- Keys: `anniv2027-tab`, `anniv2027-cozy`, `anniv2027-checklist-v1`, `anniv2027-plan-unlocked`.
- Plan & Book content must stay unmounted while locked — do not hide it with CSS only.
- The passphrase is stored ROT13-encoded as `PLAN_PASS_ROT13` and compared using `rot13()`. Do not add the plaintext passphrase in comments, docs, or UI copy. This is a casual privacy screen, not real security.
- Print styles must hide the gate when locked (no blank page, no leaked plan content) and must still hide the locked plan panel when printing Saturday/Sunday only.
- When unlocked, printing expands every `<details>` card and restores the prior state via `beforeprint` / `afterprint`.

## Copy Rules

- Keep **Saturday/Sunday itinerary copy declarative and confident**. Booking, confirmation, target, and optional language belongs only on the Plan & Book panel.
- Cost estimates, prices, fares, fees, and budgets belong **only inside the unlocked Plan & Book panel** (`PlanPanel`'s cost card). Never put costs in the hero, Saturday/Sunday panels, gate screen, footer, or public metadata. Keep breakdown amounts as estimates and link to external source pages (hotel, fares, menus, rideshare estimates).
- Keep activities in Tarrytown, Sleepy Hollow, or on the estate.
- Anniversary brand mark is the clinking-coupes toast (`#i-toast`); do not add ring iconography.
- Sailhouse allows bags at the table; there is no hotel bag storage.

## Deployment

- `.github/workflows/deploy.yml` deploys `dist/` to GitHub Pages on pushes to `main`.
- `vite.config.js` sets `base: '/anniversary-2027/'`; update it if the repository name changes.
- Keep `PLAN.md` and `RESEARCH.md` out of git (they are listed in `.gitignore`).
