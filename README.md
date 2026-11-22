# Renta

Location-based rental marketplace: discover nearby rental shops and items, message owners,
send rental requests, acknowledge agreements and track rentals. Renta does not process
payments — renters and owners arrange payment and handover directly.

## Monorepo

| Folder      | Stack                                                        |
| ----------- | ------------------------------------------------------------ |
| `backend/`  | NestJS 12, Prisma 8 (contract), PostgreSQL 15+, Vitest, oxlint |
| `frontend/` | React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router, TanStack Query |
| `docs/`     | `PRD.md` (product requirements) and `design.md` (design system) |

Rules for contributors and coding agents are in `AGENTS.md`.

## Getting started

Requirements: Node.js 22.18+ and PostgreSQL 15+.

```bash
# Backend
cd backend
cp .env.example .env        # set DATABASE_URL
npm install
npx prisma db migrate       # create the tables by applying every migration
npm run seed                # starter categories
npm run seed:demo           # optional: demo shops and items to browse (development only)
npm run start:dev           # http://localhost:3000/api, docs at /api/docs

# Frontend
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173 (landing page; the app is at /app)
```

Frontend structure, routes and asset rules: `frontend/README.md`.

## Checks

Run in each package: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
