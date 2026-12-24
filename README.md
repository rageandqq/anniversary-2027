# Our Anniversary Weekend · Tarrytown · Jan 2–3, 2027

A romantic, mobile-first anniversary weekend guide for Tarrytown-on-Hudson — built with React and Vite and ready to deploy to GitHub Pages. Interactive Saturday and Sunday itineraries, a cozy-weather plan, a passphrase-gated Plan & Book section, a saved checklist, and a print-to-PDF layout.

## Features

- **Saturday & Sunday timelines** — expandable stop cards with facts, links, and notes.
- **Cozy plan** — swap the outdoor harbor walks and estate stroll for warm indoor backups.
- **Plan & Book** — booking checklist with progress, train options, contacts, and an itemized cost estimate with total ranges and source links, all hidden behind a passphrase gate.
- **Save as PDF** — desktop-only button (hidden in the mobile header and footer); print styles expand every card, hide navigation, and lay out each panel cleanly.
- **Smooth scrolling** — [Lenis](https://github.com/darkroomengineering/lenis) eases wheel, keyboard, tab, and anchor scrolling while keeping native touch momentum and honoring reduced-motion preferences.
- **Local-only state** — preferred view, cozy mode, checklist progress, and unlock state live in `localStorage`; there is no backend.

## Tech Stack

- **React 19.2**
- **Vite 7.3**
- **Lenis 1.3**
- **ESLint 9** with React Hooks and React Refresh plugins

## Development

Requires Node.js (LTS recommended) and npm.

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
```

The dev server serves the app under the configured base path, e.g. `http://localhost:5173/anniversary-2027/`.

## Scrolling

Smooth scrolling uses [Lenis](https://github.com/darkroomengineering/lenis) through its React adapter (`lenis/react`).

- `src/App.jsx` wraps the app in `<ReactLenis root>` with shared options (wheel and keyboard smoothing, a gentle `lerp`, native touch, and reduced-motion support).
- `src/AnniversaryWeekend.jsx` reads the instance with `useLenis()` so tab switches and in-page links ease via `lenis.scrollTo(...)`, falling back to native `window.scrollTo`.
- `lenis/dist/lenis.css` is imported in `src/main.jsx`; the base stylesheet intentionally leaves CSS `scroll-behavior` alone so it cannot fight Lenis.
- Lenis is bundled by Vite like any other dependency — no CDN, iframe, or server runtime — so the static `dist/` build deploys to GitHub Pages unchanged.

## Project Structure

```text
.github/workflows/deploy.yml   GitHub Pages build + deploy workflow
index.html                     Vite HTML entry
src/
  main.jsx                     React entry (imports Lenis CSS)
  App.jsx                      Wraps the app in ReactLenis
  AnniversaryWeekend.jsx       All sections, data, state, scroll, and print/gate logic
  App.css                      Component and print styles
  index.css                    Base global styles
vite.config.js                 Vite config with GitHub Pages base path
eslint.config.js               ESLint flat config
```

## Deployment (GitHub Pages)

The workflow in `.github/workflows/deploy.yml` builds the site with `npm ci && npm run build` and deploys `dist/` on pushes to `main` (or manually via **Actions → Deploy static content to Pages → Run workflow**).

1. Create a GitHub repository and push this project to `main`.
2. In the repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. `vite.config.js` sets `base: '/anniversary-2027/'` for the current repository name. If the repository is named differently, update `base` to `/<repo-name>/`.

Tabs are hash-based (`#saturday`, `#sunday`, `#plan`), so no extra SPA fallback route is needed.

## Plan & Book Passphrase Gate

The **Plan & Book** tab renders a passphrase form until unlocked. Its contents — including the cost estimate — are not mounted while locked, so a locked section cannot leak through printing. Unlocking stores a flag in `localStorage`; the **Lock Plan & Book** button clears it.

The passphrase is stored ROT13-encoded as `PLAN_PASS_ROT13` in `src/AnniversaryWeekend.jsx` and compared with `rot13(input)`. This is a casual privacy screen for static hosting, not real security — anyone who reads the client bundle can recover it.

## Local State (`localStorage`)

| Key | Value | Purpose |
|---|---|---|
| `anniv2027-tab` | `saturday` \| `sunday` \| `plan` | Last viewed tab |
| `anniv2027-cozy` | `1` \| `0` | Cozy plan on/off |
| `anniv2027-checklist-v1` | JSON object of checked items | Booking checklist progress |
| `anniv2027-plan-unlocked` | `1` | Plan & Book unlocked on this device |

State is per-device and never leaves the browser.

## Private Planning Notes

`PLAN.md` and `RESEARCH.md` hold local planning notes and research details and are listed in `.gitignore` so they stay out of the deployed repository. The site's only cost details live inside the passphrase-gated Plan & Book panel.
