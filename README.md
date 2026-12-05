# Renta

![Renta: local rentals, made friendly](docs/images/renta-banner.png)

**Find. Rent. Connect.** Renta is a location-based rental marketplace. Renters discover nearby rental
shops and items on a map, message owners, send rental requests, confirm agreements and track every
rental from pickup to return. Owners open a shop, list items and manage requests.

Renta does not process payments: renters and owners arrange payment and handover directly.

## Features

- **Discover nearby:** a live map of rental shops, plus search with distance, price, category and
  availability filters. Search, distance, ranking and paging run in a single SQL query.
- **Rental requests and agreements:** request dates with an estimated amount. Owners accept or
  decline, both sides confirm the agreement, and each rental is tracked from pickup to return, with
  reminders.
- **Real-time chat and notifications:** messages and notifications arrive instantly over
  server-sent events, fed by PostgreSQL `LISTEN/NOTIFY`, with slower polling as a fallback.
- **Owner tools:** open a shop with a map pin, list items with photos, and manage requests from a
  dashboard.
- **Reviews and reports,** plus an admin area for users, shops, listings, rentals and an audit log.
- **Account security:**
  - **Emailed 6-digit codes:** for sign-ins from new browsers, for password changes and for password
    resets. Only keyed hashes are stored.
  - **Sessions:** a short-lived access token, plus a rotating, httpOnly refresh cookie.
  - **Rate limits:** per IP and per account.
- **Photos:** uploads are resized to WebP with 480 px thumbnails, and hidden data such as GPS
  location is stripped.
- **Email:** sign-in codes, password resets and event emails (requests, agreements, reminders,
  messages), each with its own on/off switch in the profile.
- **Money:** amounts are stored as `Decimal(12,2)`, sent as strings and shown in Philippine pesos (₱).

## Tech stack

| Folder      | Stack                                                                                  |
| ----------- | -------------------------------------------------------------------------------------- |
| `backend/`  | NestJS, Prisma ORM (contract workflow), PostgreSQL 15+, sharp, Nodemailer, Vitest, oxlint |
| `frontend/` | React 19, Vite, TypeScript, Tailwind CSS 4, React Router, TanStack Query, MapLibre      |
| `docs/`     | `PRD.md` (product requirements and business rules) and `design.md` (design system)     |

Rules for contributors and coding agents are in [`AGENTS.md`](AGENTS.md).

## Getting started

Requirements: Node.js 22.18+ and PostgreSQL 15+.

```bash
# Backend
cd backend
cp .env.example .env        # set DATABASE_URL and the two JWT secrets
npm install
npx prisma db migrate       # create the tables by applying every migration
npm run seed                # starter categories
npm run seed:demo           # optional: demo shops and items to browse (development only)
npm run start:dev           # http://localhost:3000/api, API docs at /api/docs

# Frontend (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173 (landing page; the app is at /app)
```

Make an existing account an admin with `npm run admin:grant -- someone@example.com` in `backend/`.

### Configuration

Each variable is explained in `backend/.env.example` and `frontend/.env.example`. The main ones:

| Variable | Where | What it does |
| --- | --- | --- |
| `DATABASE_URL` | backend | PostgreSQL connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | backend | Token signing secrets. Use long random values. |
| `SMTP_URL`, `MAIL_FROM` | backend | Any SMTP provider. If `SMTP_URL` is empty in development, emails, codes included, are written to the API log instead. |
| `SIGN_IN_CODES` | backend | `off` skips emailed sign-in and password-change codes. Development only. |
| `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID` | both | Optional Google sign-in |
| `VITE_MAPTILER_KEY` | frontend | Optional live map tiles. Without it, an illustrated map is shown. |
| `VITE_API_URL` | frontend | API base URL (`http://localhost:3000/api` in the example file) |

## Deploy to Render

The repo includes a Render Blueprint (`render.yaml`) and a `Dockerfile`. They set up one web
service that serves both the website and the API at one address. The PostgreSQL database is hosted
on Neon's free plan, because Render allows only one free database per account.

1. In Render, choose **New → Blueprint** and pick this repository.
2. Fill in the values it asks for:
   - **`DATABASE_URL`:** the database's **direct** connection string. On Neon: open the project,
     click **Connect** and turn **Connection pooling** off. Live updates use PostgreSQL
     `LISTEN/NOTIFY`, which a pooled connection drops.
   - **`SMTP_URL`, `MAIL_FROM`:** required. Sign-in codes and password resets are sent by email.
     If your mail provider limits which IP addresses may send (Brevo's "Authorized IPs"), allow
     Render's outbound IPs or turn the limit off.
   - **`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`:** photos are stored
     on Cloudinary, because Render's disk is wiped on every deploy.
   - **`VITE_MAPTILER_KEY`:** live map tiles. Restrict the key to your Render address.

   The JWT secrets are generated by Render. The site's address (`FRONTEND_ORIGIN`) comes from
   Render's `RENDER_EXTERNAL_URL`.
3. Render builds the image and starts it. On every start the container applies pending database
   migrations first; if one fails, the app doesn't start. Every push to `main` redeploys.

On the free plan:
- **The service sleeps after 15 minutes without visits,** so the first visit after that takes about
  a minute. Background jobs, such as event emails and return reminders, run only while it's awake.
- **Neon's free database never expires,** but it pauses when idle and wakes on the next query.

## Checks

Run these in each package:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The backend also has end-to-end tests (`npm run test:e2e`). They create and use their own test
database and never send real email.

## Project docs

- [`docs/PRD.md`](docs/PRD.md): product requirements, business rules and API behaviour.
- [`docs/design.md`](docs/design.md): colours, type, components and Pip the fox.
- [`frontend/README.md`](frontend/README.md): frontend structure, routes and asset rules.
