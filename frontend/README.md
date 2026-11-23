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
| `/signin`, `/signup`         | Sign in / create account     | auth (signed-out only) |
| `/forgot-password`           | Ask for a password reset link | auth (signed-out only) |
| `/reset-password#token=…`    | Choose a new password (from the email) | public |
| `/app`                       | Home / discovery             | app       |
| `/app/explore`               | Map with list view           | app       |
| `/app/search`                | Search results (`?q=&category=&sort=&available=`) | app |
| `/app/shops/:id`             | Shop profile                 | app       |
| `/app/items/:id`             | Item details                 | app       |
| `/app/items/:id/request`     | Rental request               | app, sign-in required |
| `/app/messages`              | Inbox                        | app, sign-in required |
| `/app/messages/:id`          | Conversation                 | app, sign-in required |
| `/app/rentals`               | My rentals                   | app, sign-in required |
| `/app/rentals/:id`           | Rental tracking + agreement  | app, sign-in required |
| `/app/profile`               | Profile                      | app, sign-in required |
| `/app/owner`                 | Owner dashboard (listings)   | app, sign-in required |
| `/app/owner/setup`           | Open your shop (4 steps)     | app, sign-in required |
| `/app/owner/shop`            | Edit shop                    | app, sign-in required |
| `/app/owner/items/new`, `/app/owner/items/:id` | Listing editor with preview | app, sign-in required |
| `/admin`                     | Admin overview               | admin     |
| `/admin/reports`, `/admin/users`, `/admin/shops`, `/admin/listings`, `/admin/reviews`, `/admin/rentals`, `/admin/audit` | Moderation queue, tables and audit log (`?q=&status=&page=`) | admin |

Every page is lazy-loaded and ships as its own chunk. App pages render inside `AppLayout`
(desktop header, floating bottom navigation on phones); marketing pages have no app chrome.
Admin pages render inside `AdminLayout` (a sidebar, a tab row on phones). Signed-out visitors are
asked to sign in; signed-in users who are not admins see "page not found".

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

## Authentication

- `features/auth/`: sign-in and sign-up pages, `AuthProvider` (who is signed in), `RequireAuth`
  (pages that need sign-in) and `GuestOnly` (sign-in pages bounce signed-in users onward).
- The **access token** is kept in memory only (`shared/api/token-store.ts`), never in
  localStorage. The **refresh token** is an httpOnly cookie the browser sends to `/api/auth`.
  On page load the app restores the session with one refresh call.
- `shared/api/client.ts` adds the Bearer header and, on a 401, refreshes once and retries.
  Every request that fails at the same moment waits for the same refresh (`shared/api/refresh.ts`),
  because the server treats a reused refresh token as theft and ends the whole session.
- After signing in the user returns to the page they asked for (`routes/redirect.ts`, in-app paths only).
- Password reset: "Forgot password?" on sign-in opens `/forgot-password`, which sends the link. The
  emailed link opens `/reset-password#token=…`; the page takes the token from the fragment, removes
  it from the address bar, and after saving sends the user to sign in with a confirmation message.

### Sign in with Google

1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID →
   Web application.
2. Authorized JavaScript origins: `http://localhost:5173` and `http://localhost` (add your real
   domain when you deploy). No redirect URI is needed: the app uses Google's popup.
3. Put the client ID in both `frontend/.env` (`VITE_GOOGLE_CLIENT_ID`) and `backend/.env`
   (`GOOGLE_CLIENT_ID`), then restart both.

Without it, the Google button is shown as unavailable and email sign-in works as usual.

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

## Location

- `shared/location/LocationProvider.tsx` holds the renter's selected location. The location
  picker offers GPS (asked only on tap), MapTiler place search for a town, city or barangay
  (`shared/map/PlaceSearch.tsx`, also used for the shop address), recent searches and a few
  popular areas. Without a MapTiler key, place search is hidden and the area list still works.
- A picked place and up to three recent searches are remembered in this browser's
  `localStorage` (`renta.location`). A GPS position is never stored; its area name comes from a
  reverse lookup with the position rounded to about 100 m.

## Data

Categories, discovery (home, search, explore), the owner area, and shop and item pages for real
shops come from the API (`features/catalog/api/discovery.ts` for search). Rental requests are real
too (`features/rentals/api/requests-api.ts`): the request form, My rentals, the request page with
accept, reject and cancel, the rental agreement (agree to a version, propose changes, earlier
versions), rental tracking (handover, receipt, return, overdue), and the owner's requests and
counts on the dashboard. Notifications too (`features/notifications/`): the bell in the header (on
the home page on phones), the notifications page and the profile shortcut, refreshed by polling.
Reviews (`features/reviews/`): the review form after a completed rental, shop ratings and the
shop's Reviews tab. Reports (`features/reports/ReportButton.tsx`): on listings, shops, rentals and
conversations. The admin dashboard (`features/admin/`): the reports queue, accounts, shops,
listings, reviews, rentals and the audit log, with confirmation dialogs that ask for a reason
before suspending or hiding anything. Messages are real as well
(`features/messages/api/messages-api.ts`): the inbox, conversations and the unread badge, refreshed
by polling. "Message" buttons link to `/app/messages/new?item=…` (or `shop=` / `request=`), which
signs the user in first if needed and then opens the thread. Search sends the selected
location rounded to four decimals (about 10 m), only to compute distances. The sample rental tracking page, sample conversations
and the landing demo still use the sample data in `src/mocks/sample-data.ts` until their endpoints
exist; `features/catalog/catalog.ts` is the only place that reads it. Shop and item pages pick the
source by ID: a sample ID shows sample data, anything else asks the API.

For local content to browse, run `npm run seed:demo` in `backend/`.
