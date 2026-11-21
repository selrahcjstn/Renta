# Renta web app

React 19 + Vite 8 + TypeScript + Tailwind CSS 4. Follow the root `AGENTS.md` and `docs/design.md`.

## Commands

```bash
npm run dev        # http://localhost:5173
npm run lint       # oxlint
npm run typecheck  # tsc --noEmit
npm test           # vitest
npm run build
```

## Routes

All URLs come from `src/shared/routing/paths.ts`; the route table is `src/app/router.tsx`.
Never type a path string in a component, use `paths.*` or `searchPath()`.

| URL                          | Page                         | Group     |
| ---------------------------- | ---------------------------- | --------- |
| `/`                          | Landing page                 | marketing |
| `/welcome`                   | Onboarding                   | marketing |
| `/app`                       | Home / discovery             | app       |
| `/app/explore`               | Map with list view           | app       |
| `/app/search`                | Search results (`?q=&category=&sort=&available=`) | app |
| `/app/shops/:id`             | Shop profile                 | app       |
| `/app/items/:id`             | Item details                 | app       |
| `/app/items/:id/request`     | Rental request               | app       |
| `/app/messages`              | Inbox                        | app       |
| `/app/messages/:id`          | Conversation                 | app       |
| `/app/rentals`               | My rentals                   | app       |
| `/app/rentals/:id`           | Rental tracking + agreement  | app       |
| `/app/profile`               | Profile                      | app       |

Every page is lazy-loaded and ships as its own chunk. App pages render inside `AppLayout`
(desktop header, floating bottom navigation on phones); marketing pages have no app chrome.

## Folders

```text
src/
├── app/                 providers, router, layout/ (AppLayout)
├── assets/              every image (SVG) — see "Assets" below
├── features/<name>/     one folder per area: pages/, components/, api/, plus logic + tests
│   ├── landing/         public landing page and its sections
│   ├── onboarding/      /welcome
│   ├── home/ explore/ search/ shops/ items/ messages/ rentals/ profile/
│   └── catalog/         shared marketplace pieces: cards, search bar, location picker, data helpers
├── mocks/               sample data until the listing, messaging and rental APIs exist
├── shared/
│   ├── api/             the one axios client
│   ├── brand/           PipMascot, BrandLogo
│   ├── lib/             money (bigint centavos), format, geo, cx
│   ├── location/        selected location (manual or GPS, never sent to owners)
│   ├── routing/         paths.ts
│   ├── ui/              Button, Chip, StatusChip, Sheet, Toast, states…
│   └── types.ts
├── styles/              tokens.css (design tokens as the Tailwind theme), index.css
└── test/                test helpers
```

Business rules stay out of components: they live in plain modules next to the feature
(`features/rentals/request.ts`, `features/rentals/timeline.ts`, `shared/lib/money.ts`) with unit tests.

## Assets

- Every image lives in `src/assets/<group>/`: `brand/`, `pip/`, `map/`, `illustrations/`, `landing/`.
  Do not paste SVG markup into components; import the file (`import art from '../assets/map/map-pin.svg'`).
- Pip the Fox: `assets/pip/pip-<pose>.svg` (10 poses) and `pip-avatar-<pose>.svg` (head only).
  Use `<PipMascot pose="…" />` / `<PipAvatar />`. Keep proportions, colors, scarf and face consistent.
- `src/assets/assets.test.ts` checks every SVG: viewBox present, no script, event handler,
  `foreignObject` or external reference, unique ids, and every `url(#id)` resolves.
- Item and shop photos are never faked. Without an owner photo, cards show a branded placeholder.

## Map

- `features/explore/components/DiscoveryMap.tsx` is the only map component pages use.
- With `VITE_MAPTILER_KEY` set (see `.env.example`) and WebGL available it renders `LiveMap`:
  MapLibre GL JS with MapTiler's Dataviz style, lazy-loaded so `maplibre-gl` downloads only when a
  map is on screen. Without a key, without WebGL, or if MapTiler rejects the key, it falls back to
  `IllustratedMap` (the built-in drawing). Tests always use the illustrated map.
- The key is a browser key: it ends up in the page, so restrict it to your origins in the MapTiler
  dashboard (`localhost`, `127.0.0.1`, then your deployed domain). Never commit `.env`.
- Shop pins are HTML buttons (keyboard and screen-reader friendly); the list view stays the
  alternative to the map. The renter's own position is drawn only on their screen.
- Keep the MapTiler / OpenStreetMap attribution visible.

## Data

Categories come from the API (`GET /api/categories`). Shops, items, messages and rentals are sample
data in `src/mocks/sample-data.ts` until their endpoints exist; `features/catalog/catalog.ts` is the
only place that reads it, so swapping in API queries touches one module.
