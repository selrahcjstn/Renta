# Renta API

NestJS 12 + Prisma 8 + PostgreSQL. Global prefix `/api`; Swagger at `/api/docs` outside production.

## Layout

- `prisma/contract.prisma` — the data contract (PRD section 8). After editing it run
  `npx prisma contract emit`, then `npx prisma migration plan --name <name>`, review the files it
  writes under `migrations/app/`, and apply with `npx prisma db migrate --advance-ref db`.
  A fresh database is set up with `npx prisma db migrate`; never edit an applied migration.
- `prisma/seed.ts` — idempotent seed (`npm run seed`).
- `prisma/seed-demo.ts` — optional development content: four demo shops in Bulacan with eight items
  (`npm run seed:demo`; remove with `npm run seed:demo -- --remove`). The demo owners use
  `@renta.test` emails and random passwords, so nobody can sign in as them. Never run it in production.
- `prisma/make-admin.ts` — admin account setup. There is no admin sign-up: make an existing account an
  admin with `npm run admin:grant -- someone@example.com` (undo with `-- someone@example.com --revoke`).
- `prisma/make-thumbnails.ts` — one-time catch-up after upgrading (`npm run photos:thumbnails`): gives
  older listing photos a thumbnail and re-saves older logos and profile photos without metadata. Safe to
  run again.
- `src/config/` — environment validation; the app refuses to start without required variables.
- `src/common/` — the error filter (`{ statusCode, message, errors[] }`), database error mapping, `@Public()`.
- `src/prisma/` — the shared database client and `PrismaService`. `contract.json` / `contract.d.ts` are generated.
- `src/modules/<name>/` — one folder per domain with controller, service, `dto/`, `entities/`.

## Endpoints so far

Every route needs `Authorization: Bearer <access token>` unless marked Public. Optional routes
work without a token and use one when it is valid. Admin routes also need an admin account
(403 otherwise), and every change they make is written to the audit log.

| Method | Path                  | Access | Purpose                                                   |
| ------ | --------------------- | ------ | --------------------------------------------------------- |
| GET    | `/api/health`         | Public | API and database reachability                             |
| GET    | `/api/categories`     | Public | Active item categories, in order                          |
| GET    | `/api/auth/config`    | Public | `{ google: boolean }`: whether Google sign-in is on        |
| POST   | `/api/auth/register`  | Public | Create a renter account (name, email, password); signs in |
| POST   | `/api/auth/login`     | Public | Email + password; signs in                                |
| POST   | `/api/auth/google`    | Public | Google ID token (`credential`); signs in or signs up      |
| POST   | `/api/auth/refresh`   | Public | Rotates the refresh cookie; returns a new access token    |
| POST   | `/api/auth/logout`    | Public | Revokes the refresh cookie and clears it                  |
| GET    | `/api/auth/me`        | Bearer | The signed-in user                                        |
| POST   | `/api/auth/password`  | Bearer | Change password (or set a first one); signs out other devices |
| POST   | `/api/auth/deactivate`| Bearer | Deactivate account (refused with open rental requests)    |
| POST   | `/api/auth/password/forgot` | Public | Email a reset link; always the same answer (202)    |
| POST   | `/api/auth/password/reset`  | Public | New password with the emailed token; signs out every device |
| PATCH  | `/api/users/me`       | Bearer | Update name and phone                                     |
| POST   | `/api/users/me/avatar`| Bearer | Upload a profile photo (multipart `file`)                 |
| DELETE | `/api/users/me/avatar`| Bearer | Remove the profile photo                                  |
| POST   | `/api/shops`          | Bearer | Open my shop (one per account); makes me an owner         |
| GET    | `/api/shops/mine`     | Bearer | My shop with its full address (404 until I open one)      |
| PATCH  | `/api/shops/mine`     | Bearer | Update my shop and its location                           |
| PATCH  | `/api/shops/mine/status` | Bearer | Pause or resume my shop                                |
| POST   | `/api/shops/mine/logo`| Bearer | Upload my shop logo (multipart `file`)                    |
| DELETE | `/api/shops/mine/logo`| Bearer | Remove my shop logo                                       |
| GET    | `/api/items`          | Public | Search published items of active shops: `q`, `category` (slug), `minRate`/`maxRate`, `availableOnly`, `lat`+`lng`, `radiusKm`, `sort` (`relevance`, `distance`, `price`, `newest`), `page`, `pageSize` (max 48) |
| GET    | `/api/shops`          | Public | Search active shops with a map pin: `q`, `lat`+`lng`, `radiusKm`, `sort` (`distance`, `name`), paging; cards have the area and active listing count, never the street |
| GET    | `/api/shops/:id`      | Optional | Public shop page: active shops only, no street address; owners see their own paused shop |
| GET    | `/api/shops/:id/items`| Public | A shop's published listings (active and unavailable), newest first |
| GET    | `/api/items/:id`      | Optional | Public item page; owners also see their own unpublished items |
| POST   | `/api/rental-requests` | Bearer | Request an active item: `itemId`, `startsAt`, `endsAt`, optional `message` (409 if the dates are blocked or booked) |
| GET    | `/api/rental-requests/mine` | Bearer | Requests I sent; `scope=open` (pending, accepted) or `closed` |
| GET    | `/api/rental-requests/:id` | Bearer | One request with estimate and history, for its renter or the item owner only (404 otherwise) |
| POST   | `/api/rental-requests/:id/accept` | Bearer | Owner accepts a pending request; the dates are then held |
| POST   | `/api/rental-requests/:id/reject` | Bearer | Owner rejects a pending request |
| POST   | `/api/rental-requests/:id/cancel` | Bearer | Renter cancels a pending or accepted request; owner cancels an accepted one |
| GET    | `/api/rental-requests/:id/agreement` | Bearer | The agreement of an accepted request: current version, who agreed and when, earlier versions |
| POST   | `/api/rental-requests/:id/agreement` | Bearer | Propose a new version (every field); both sides must agree again |
| POST   | `/api/rental-requests/:id/agreement/acknowledge` | Bearer | Agree to `{ version }`; confirmed once both agreed to the current version |
| GET    | `/api/rental-requests/:id/rental` | Bearer | Rental status, due time, the time of every step and the viewer's next actions |
| POST   | `/api/rental-requests/:id/rental/handover` | Bearer | Owner: item handed over (needs a confirmed agreement) |
| POST   | `/api/rental-requests/:id/rental/receive` | Bearer | Renter: I received the item |
| POST   | `/api/rental-requests/:id/rental/acknowledge-return` | Bearer | Renter: I returned it, or I confirm the owner's record |
| POST   | `/api/rental-requests/:id/rental/return` | Bearer | Owner: item returned; completes the rental |
| GET    | `/api/shops/mine/requests` | Bearer | Requests for my items, newest first (renter name and photo, no contact details) |
| GET    | `/api/conversations` | Bearer | My threads, most recent first, with the other side, item, request, last message and unread count |
| GET    | `/api/conversations/unread` | Bearer | `{ conversations }`: how many threads have unread messages |
| POST   | `/api/conversations` | Bearer | Open (or create) the thread for one of `shopId`, `itemId` or `rentalRequestId` |
| GET    | `/api/conversations/:id` | Bearer | One thread, for its two participants only (404 otherwise) |
| GET    | `/api/conversations/:id/messages` | Bearer | Messages oldest first, 30 at a time; `before=<messageId>` for older ones |
| POST   | `/api/conversations/:id/messages` | Bearer | Send a text message (1–2,000 characters; 20 a minute per account) |
| POST   | `/api/conversations/:id/read` | Bearer | Mark the thread read |
| GET    | `/api/notifications` | Bearer | My notifications, newest first, 20 at a time (`before=<id>` for older), with the unread count |
| GET    | `/api/notifications/unread` | Bearer | `{ count }` of unread notifications |
| POST   | `/api/notifications/:id/read` | Bearer | Mark one read |
| POST   | `/api/notifications/read-all` | Bearer | Mark all read |
| GET    | `/api/rental-requests/:id/review` | Bearer | The rental's review, and whether the viewer can leave one |
| POST   | `/api/rental-requests/:id/review` | Bearer | Renter: review a completed rental once (`rating` 1–5, optional `comment`) |
| GET    | `/api/shops/:id/reviews` | Public | A shop's reviews, newest first, 10 at a time, with its rating |
| POST   | `/api/reports` | Bearer | Report an `item`, `provider`, `user`, `message` or `rental` (10 an hour per account) |
| GET    | `/api/reports/mine` | Bearer | Reports I sent, with their status |
| GET    | `/api/admin/summary` | Admin | Counts of accounts, shops, listings, rentals, open reports; latest actions |
| GET    | `/api/admin/users`, `/shops`, `/items`, `/reviews`, `/reports`, `/rentals` | Admin | Search (`q`), filter (`status`) and page (`page`, 25 a page) |
| POST   | `/api/admin/users/:id/suspend`, `/reactivate` | Admin | Suspend an account (signed out at once, its shops suspended) or reactivate it |
| POST   | `/api/admin/shops/:id/suspend`, `/reactivate` | Admin | Suspend or reactivate a shop; the owner is told |
| POST   | `/api/admin/items/:id/hide`, `/restore` | Admin | Hide a listing, or restore it as a draft; the owner is told |
| POST   | `/api/admin/reviews/:id/hide`, `/restore` | Admin | Hide a review from the shop page and its rating, or show it again |
| PATCH  | `/api/admin/reports/:id` | Admin | `reviewing`, `resolved` or `dismissed`; closing tells the reporter |
| GET    | `/api/admin/audit` | Admin | Every admin action, newest first |
| GET    | `/api/shops/mine/items` | Bearer | All my items in every status                            |
| POST   | `/api/shops/mine/items` | Bearer | Create an item (draft, or `status: "active"` to publish) |
| GET/PATCH | `/api/shops/mine/items/:id` | Bearer | Read or edit one of my items                    |
| PATCH  | `/api/shops/mine/items/:id/status` | Bearer | `draft`, `active`, `unavailable` or `archived` (never deleted) |
| POST   | `/api/shops/mine/items/:id/images` | Bearer | Add a photo (up to 8)                         |
| PATCH  | `/api/shops/mine/items/:id/images/order` | Bearer | Reorder photos; the first is the cover  |
| DELETE | `/api/shops/mine/items/:id/images/:imageId` | Bearer | Remove a photo                       |
| POST   | `/api/shops/mine/items/:id/blocks` | Bearer | Block dates the item can't be rented          |
| DELETE | `/api/shops/mine/items/:id/blocks/:blockId` | Bearer | Unblock dates                        |

## Authentication

- **Access token:** JWT (HS256, `JWT_ACCESS_SECRET`, default 15 minutes) returned in the body.
  The web app keeps it in memory only and sends it as a Bearer header.
- **Refresh token:** JWT (HS256, a different secret `JWT_REFRESH_SECRET`, default 7 days) sent only
  as an `httpOnly`, `SameSite=Strict` cookie (`Secure` in production) scoped to `/api/auth`.
  Only its SHA-256 hash is stored (`refresh_tokens`).
- **Rotation and reuse detection:** every refresh revokes the presented token and issues a new one
  in the same family, in one transaction. Presenting an already-rotated token revokes the whole
  family, so a stolen token stops working for everyone.
- **Passwords:** bcrypt (cost 12), 8–72 characters with a letter and a number. Wrong password and
  unknown email give the same message; sign-in routes are rate limited (5 per minute per IP + email).
- **Google:** the browser gets an ID token from Google Identity Services and posts it to
  `/api/auth/google`. The server verifies signature, issuer, expiry and audience (`GOOGLE_CLIENT_ID`)
  and requires a Google-verified email. It finds the account by Google id, links an existing
  account with the same email, or creates a renter account without a password.
  Without `GOOGLE_CLIENT_ID` the route answers 503 and `/api/auth/config` reports `google: false`.
- **Password reset:** a single-use link valid for 30 minutes, emailed as
  `FRONTEND_ORIGIN/reset-password#token=…`; only the token's SHA-256 hash is stored
  (`password_reset_tokens`). A newer link replaces older ones; at most one email a minute and five
  an hour per account. Resetting signs out every device and emails a confirmation.
- **Email:** `src/modules/mail/` sends over SMTP with nodemailer (`SMTP_URL`, `MAIL_FROM`). The API
  refuses to start in production without `SMTP_URL`. In development without it, emails (reset links
  included) are written to the API log instead.
- Expired refresh tokens, and reset links a day past expiry, are purged daily at 03:00.

## Money

Amounts are `Decimal(12,2)` in the database and travel as decimal strings (`"500.00"`), never JSON
numbers: `IsMoneyString` rejects numbers, more than 2 decimals and values above `99999999.99`.
Display rounding happens only when formatting (`toMoneyString`).

## Uploaded photos

`StorageService` (`src/modules/storage`) is the only code that touches files. It accepts JPEG, PNG
and WebP up to 5 MB, detected from the file's bytes (never its name), stores them under
`UPLOAD_DIR` with random names and returns a public path such as `/uploads/avatars/<uuid>.png`,
served by the API with `Cross-Origin-Resource-Policy: cross-origin` so the web app can show them.
Replace it with a cloud store (Cloudinary, S3) before production.

## Tests

- `npm test` — unit tests, no database needed.
- `npm run test:e2e` — full HTTP tests against a separate database (`TEST_DATABASE_URL`, or
  `DATABASE_URL` with `_test` appended). The suite creates and sets up that database itself and
  refuses to run against the development database.
- Test suites run in parallel and clean up after themselves. Items use the shared `e2e-shared`
  category (`sharedCategory()` in `test/helpers.ts`); a suite that creates its own categories
  deletes them at the end, so other suites must not use those.
