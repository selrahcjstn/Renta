import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request, { type Response } from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { db } from '../src/prisma/db.js';

export const TEST_PASSWORD = 'Rentals-2026';

/** Limits are read on each request, so a test can lower one with process.env while the app runs. */
const RATE_LIMITS = ['API_RATE_LIMIT', 'REQUEST_RATE_LIMIT', 'LISTING_RATE_LIMIT', 'UPLOAD_RATE_LIMIT', 'REVIEW_RATE_LIMIT', 'CONVERSATION_RATE_LIMIT'];

export async function createApp(rateLimit = 1000, setup: Parameters<typeof configureApp>[1] = {}): Promise<INestApplication> {
  process.env['AUTH_RATE_LIMIT'] = String(rateLimit);
  for (const key of RATE_LIMITS) process.env[key] = '100000';
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app, setup);
  await app.init();
  return app;
}

export const uniqueEmail = () => `e2e-${randomUUID()}@test.local`;

/** Removes users a test created, after the rows that point at them. */
export async function deleteUsersByEmail(emails: string[]) {
  for (const email of emails) {
    const user = await db.orm.public.User.where({ email: email.toLowerCase() }).first();
    if (!user) continue;
    await deleteConversations(await db.orm.public.Conversation.where({ renterId: user.id }).all());
    await deleteRequests(await db.orm.public.RentalRequest.where({ renterId: user.id }).all());
    for (const shop of await db.orm.public.ProviderProfile.where({ ownerId: user.id }).all()) {
      await deleteShop(shop.id);
    }
    await db.orm.public.RentalRequestEvent.where({ actorId: user.id }).deleteAll();
    await db.orm.public.RentalAgreement.where({ proposedById: user.id }).update({ proposedById: null });
    await db.orm.public.Notification.where({ userId: user.id }).deleteAll();
    await db.orm.public.Report.where({ reporterId: user.id }).deleteAll();
    await db.orm.public.AdminAuditLog.where({ adminId: user.id }).deleteAll();
    await db.orm.public.RefreshToken.where({ userId: user.id }).deleteAll();
    await db.orm.public.PasswordResetToken.where({ userId: user.id }).deleteAll();
    await db.orm.public.SignInChallenge.where({ userId: user.id }).deleteAll();
    await db.orm.public.TrustedDevice.where({ userId: user.id }).deleteAll();
    await db.orm.public.UserProfile.where({ userId: user.id }).deleteAll();
    await db.orm.public.User.where({ id: user.id }).deleteAll();
  }
}

/** Removes conversations with their participants and messages. */
export async function deleteConversations(conversations: { id: string }[]) {
  for (const conversation of conversations) {
    await db.orm.public.Message.where({ conversationId: conversation.id }).deleteAll();
    await db.orm.public.ConversationParticipant.where({ conversationId: conversation.id }).deleteAll();
    await db.orm.public.Conversation.where({ id: conversation.id }).deleteAll();
  }
}

/** Removes rental requests with their history, agreements and rental records. */
export async function deleteRequests(requests: { id: string }[]) {
  for (const request of requests) {
    await db.orm.public.RentalRequestEvent.where({ rentalRequestId: request.id }).deleteAll();
    await db.orm.public.RentalAgreement.where({ rentalRequestId: request.id }).deleteAll();
    for (const rental of await db.orm.public.Rental.where({ rentalRequestId: request.id }).all()) {
      await db.orm.public.Review.where({ rentalId: rental.id }).deleteAll();
    }
    await db.orm.public.Rental.where({ rentalRequestId: request.id }).deleteAll();
    await db.orm.public.Conversation.where({ rentalRequestId: request.id }).update({ rentalRequestId: null });
    await db.orm.public.RentalRequest.where({ id: request.id }).deleteAll();
  }
}

/** Removes a shop and everything under it (conversations, items, their requests, photos, blocked dates, location). */
export async function deleteShop(shopId: string) {
  await deleteConversations(await db.orm.public.Conversation.where({ providerId: shopId }).all());
  for (const item of await db.orm.public.Item.where({ providerId: shopId }).all()) {
    await deleteRequests(await db.orm.public.RentalRequest.where({ itemId: item.id }).all());
    await db.orm.public.ItemImage.where({ itemId: item.id }).deleteAll();
    await db.orm.public.ItemAvailability.where({ itemId: item.id }).deleteAll();
    await db.orm.public.Item.where({ id: item.id }).deleteAll();
  }
  await db.orm.public.ProviderLocation.where({ providerId: shopId }).deleteAll();
  await db.orm.public.ProviderProfile.where({ id: shopId }).deleteAll();
}

function cookiePair(res: Response, name: string): string {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = cookies?.find((value) => value.startsWith(`${name}=`));
  if (!cookie) throw new Error(`No ${name} cookie in response`);
  return cookie.split(';')[0]!;
}

/** The `refresh_token=...` pair from a response, ready to send back as a Cookie header. */
export const refreshCookie = (res: Response) => cookiePair(res, 'refresh_token');
/** The `renta_device=...` pair that marks a remembered browser, set at sign-up and after a sign-in code. */
export const deviceCookie = (res: Response) => cookiePair(res, 'renta_device');

/** A tiny valid PNG (1x1), for upload tests. */
export const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export interface TestAccount {
  email: string;
  accessToken: string;
  cookie: string;
  /** The browser that signed up, which is remembered: send it to sign in with a password and no code. */
  device: string;
  auth: { Authorization: string };
}

/** Signs up a fresh renter through the API. Remember to delete it with deleteUsersByEmail. */
const SHARED_CATEGORY = 'e2e-shared';

/**
 * The category test items use. Suites that make their own categories delete them when they end,
 * which fails while another suite's items still use them, so everyone else shares this one and
 * nobody deletes it. Safe when several suites ask at the same moment.
 */
export async function sharedCategory(): Promise<{ id: string }> {
  const find = () => db.orm.public.Category.where({ slug: SHARED_CATEGORY }).first();
  const existing = await find();
  if (existing) return existing;
  try {
    return await db.orm.public.Category.create({ name: 'Test items', slug: SHARED_CATEGORY, icon: 'package' });
  } catch (error) {
    const created = await find();
    if (!created) throw error;
    return created;
  }
}

export async function signUp(app: INestApplication, fullName = 'Ana Reyes'): Promise<TestAccount> {
  const email = uniqueEmail();
  const res = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({ fullName, email, password: TEST_PASSWORD })
    .expect(201);
  const accessToken = res.body.accessToken as string;
  return { email, accessToken, cookie: refreshCookie(res), device: deviceCookie(res), auth: { Authorization: `Bearer ${accessToken}` } };
}

/** A valid shop body for POST /api/shops. */
export const SHOP_BODY = {
  name: 'Ana Camera Rentals',
  providerType: 'individual',
  description: 'Cameras and lenses for events.',
  contactPhone: '+63 917 123 4567',
  operatingHours: 'Mon–Sat, 9:00 AM – 7:00 PM',
  location: { addressLine: '123 Rizal St.', barangay: 'San Vicente', city: 'Malolos', province: 'Bulacan', latitude: 14.8433, longitude: 120.8114 },
};
