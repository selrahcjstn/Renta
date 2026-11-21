# Renta API

NestJS 12 + Prisma 8 + PostgreSQL. Global prefix `/api`; Swagger at `/api/docs` outside production.

## Layout

- `prisma/contract.prisma` — the data contract (PRD section 8). After editing it run
  `npx prisma contract emit`, then plan and apply a migration
  (`npx prisma migration plan --name <name>`, review, `npx prisma db migrate --advance-ref db`).
  First setup uses `npx prisma db init`.
- `prisma/seed.ts` — idempotent seed (`npm run seed`).
- `src/config/` — environment validation; the app refuses to start without required variables.
- `src/common/` — the error filter (`{ statusCode, message, errors[] }`), database error mapping, `@Public()`.
- `src/prisma/` — the shared database client and `PrismaService`. `contract.json` / `contract.d.ts` are generated.
- `src/modules/<name>/` — one folder per domain with controller, service, `dto/`, `entities/`.

## Endpoints so far

| Method | Path              | Access | Purpose                          |
| ------ | ----------------- | ------ | -------------------------------- |
| GET    | `/api/health`     | Public | API and database reachability    |
| GET    | `/api/categories` | Public | Active item categories, in order |
