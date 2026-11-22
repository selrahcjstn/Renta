import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Response } from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { db } from '../src/prisma/db.js';

export const TEST_PASSWORD = 'Rentals-2026';

export async function createApp(rateLimit = 1000): Promise<INestApplication> {
  process.env['AUTH_RATE_LIMIT'] = String(rateLimit);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export const uniqueEmail = () => `e2e-${randomUUID()}@test.local`;

/** Removes users a test created, after the rows that point at them. */
export async function deleteUsersByEmail(emails: string[]) {
  for (const email of emails) {
    const user = await db.orm.public.User.where({ email: email.toLowerCase() }).first();
    if (!user) continue;
    await db.orm.public.RefreshToken.where({ userId: user.id }).deleteAll();
    await db.orm.public.UserProfile.where({ userId: user.id }).deleteAll();
    await db.orm.public.User.where({ id: user.id }).deleteAll();
  }
}

/** The `refresh_token=...` pair from a response, ready to send back as a Cookie header. */
export function refreshCookie(res: Response): string {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = cookies?.find((value) => value.startsWith('refresh_token='));
  if (!cookie) throw new Error('No refresh_token cookie in response');
  return cookie.split(';')[0]!;
}
