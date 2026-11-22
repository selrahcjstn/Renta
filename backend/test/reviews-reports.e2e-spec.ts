import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, sharedCategory, signUp, type TestAccount } from './helpers.js';

const DAY = 86_400_000;
const at = (fromDays: number) => {
  const d = new Date(Date.now() + fromDays * DAY);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
};

describe('Reviews and reports (e2e)', () => {
  let app: INestApplication;
  let owner: TestAccount;
  let renter: TestAccount;
  let stranger: TestAccount;
  let shopId: string;
  let itemId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const post = (account: TestAccount, path: string, body?: object) => request(server()).post(`/api/${path}`).set(account.auth).send(body);
  const report = (account: TestAccount, body: object) => post(account, 'reports', body);

  /** A request taken all the way to `stage`. */
  const rentalAt = async (stage: 'pending' | 'accepted' | 'completed', fromDays: number) => {
    const id = (await post(renter, 'rental-requests', { itemId, startsAt: at(fromDays), endsAt: at(fromDays + 1) }).expect(201)).body.id as string;
    if (stage === 'pending') return id;
    await post(owner, `rental-requests/${id}/accept`).expect(200);
    if (stage === 'accepted') return id;
    for (const account of [renter, owner]) await post(account, `rental-requests/${id}/agreement/acknowledge`, { version: 1 }).expect(200);
    await post(owner, `rental-requests/${id}/rental/handover`).expect(200);
    await post(owner, `rental-requests/${id}/rental/return`).expect(200);
    return id;
  };

  beforeAll(async () => {
    app = await createApp();
    owner = await signUp(app, 'Olivia Owner');
    renter = await signUp(app, 'Rafael dela Cruz');
    stranger = await signUp(app, 'Sam Stranger');
    emails.push(owner.email, renter.email, stranger.email);
    shopId = (await request(server()).post('/api/shops').set(owner.auth).send(SHOP_BODY).expect(201)).body.id;
    const category = await sharedCategory();
    itemId = (
      await request(server())
        .post('/api/shops/mine/items')
        .set(owner.auth)
        .send({ name: 'Tent', description: 'A tent for the review tests.', categoryId: category.id, rentalRate: '400', rateUnit: 'day', status: 'active' })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  describe('reviews', () => {
    it('lets the renter review a completed rental once, and shows it publicly with the rating', async () => {
      const id = await rentalAt('completed', 3);
      expect((await request(server()).get(`/api/rental-requests/${id}/review`).set(renter.auth).expect(200)).body).toEqual({ canReview: true, review: null });
      expect((await request(server()).get(`/api/rental-requests/${id}/review`).set(owner.auth).expect(200)).body.canReview).toBe(false);

      const created = await post(renter, `rental-requests/${id}/review`, { rating: 5, comment: '  Clean tent, easy pickup.  ' }).expect(201);
      expect(created.body).toMatchObject({ canReview: false, review: { rating: 5, comment: 'Clean tent, easy pickup.', authorName: 'Rafael C.', itemName: 'Tent' } });
      await post(renter, `rental-requests/${id}/review`, { rating: 1 }).expect(409);

      const second = await rentalAt('completed', 10);
      await post(renter, `rental-requests/${second}/review`, { rating: 4 }).expect(201);

      const shop = await request(server()).get(`/api/shops/${shopId}/reviews`).expect(200);
      expect(shop.body.rating).toEqual({ average: '4.5', count: 2 });
      expect(shop.body.reviews.map((r: { rating: number }) => r.rating)).toEqual([4, 5]);
      expect(JSON.stringify(shop.body)).not.toContain(renter.email);
      expect((await request(server()).get(`/api/shops/${shopId}`).expect(200)).body.rating).toEqual({ average: '4.5', count: 2 });
      const cards = await request(server()).get('/api/shops').query({ q: SHOP_BODY.name }).expect(200);
      expect(cards.body.results.find((s: { id: string }) => s.id === shopId).rating).toEqual({ average: '4.5', count: 2 });
      expect((await request(server()).get(`/api/items/${itemId}`).expect(200)).body.shop.rating).toEqual({ average: '4.5', count: 2 });

      // The owner hears about it.
      const notes = (await request(server()).get('/api/notifications').set(owner.auth).expect(200)).body.notifications;
      expect(notes[0]).toMatchObject({ type: 'review.received', title: 'New 4-star review' });
    });

    it('refuses reviews before completion, from the owner, from others and out of range', async () => {
      const accepted = await rentalAt('accepted', 20);
      expect((await post(renter, `rental-requests/${accepted}/review`, { rating: 5 }).expect(409)).body.message).toMatch(/completed/);
      const done = await rentalAt('completed', 30);
      await post(owner, `rental-requests/${done}/review`, { rating: 5 }).expect(403);
      await post(stranger, `rental-requests/${done}/review`, { rating: 5 }).expect(404);
      await post(renter, `rental-requests/${done}/review`, { rating: 6 }).expect(400);
      await post(renter, `rental-requests/${done}/review`, { rating: 0 }).expect(400);
      await post(renter, `rental-requests/${done}/review`, { rating: 4, comment: 'x'.repeat(1001) }).expect(400);
      await post(renter, `rental-requests/${accepted}/cancel`).expect(200);
    });
  });

  describe('reports', () => {
    it('accepts a report of a public listing or shop, once while it is open', async () => {
      const res = await report(stranger, { targetType: 'item', targetId: itemId, reason: 'misleading', details: '  Photos show another tent.  ' }).expect(201);
      expect(res.body).toMatchObject({ targetType: 'item', reason: 'misleading', details: 'Photos show another tent.', status: 'open' });
      expect((await report(stranger, { targetType: 'item', targetId: itemId, reason: 'scam' }).expect(409)).body.message).toMatch(/already reported/);
      await report(stranger, { targetType: 'provider', targetId: shopId, reason: 'scam' }).expect(201);
      const mine = await request(server()).get('/api/reports/mine').set(stranger.auth).expect(200);
      expect(mine.body).toHaveLength(2);
    });

    it("refuses reporting yourself, your own shop, or things you can't see", async () => {
      await report(owner, { targetType: 'item', targetId: itemId, reason: 'spam' }).expect(400);
      await report(owner, { targetType: 'provider', targetId: shopId, reason: 'spam' }).expect(400);
      const ownerUser = (await db.orm.public.User.where({ email: owner.email.toLowerCase() }).first())!;
      await report(stranger, { targetType: 'user', targetId: ownerUser.id, reason: 'harassment' }).expect(404); // never dealt with them
      await report(stranger, { targetType: 'item', targetId: '00000000-0000-4000-8000-000000000000', reason: 'spam' }).expect(404);
      await report(stranger, { targetType: 'item', targetId: itemId, reason: 'because' }).expect(400);
      await report(stranger, { targetType: 'planet', targetId: itemId, reason: 'spam' }).expect(400);
    });

    it('lets only the people involved report a message, a rental or each other', async () => {
      const thread = (await post(renter, 'conversations', { itemId }).expect(200)).body.id as string;
      const sent = (await post(renter, `conversations/${thread}/messages`, { body: 'Hello there' }).expect(201)).body.id as string;
      await report(renter, { targetType: 'message', targetId: sent, reason: 'spam' }).expect(400); // your own message
      await report(stranger, { targetType: 'message', targetId: sent, reason: 'spam' }).expect(404);
      await report(owner, { targetType: 'message', targetId: sent, reason: 'harassment' }).expect(201);

      const rental = await rentalAt('accepted', 40);
      await report(stranger, { targetType: 'rental', targetId: rental, reason: 'item_problem' }).expect(404);
      await report(renter, { targetType: 'rental', targetId: rental, reason: 'item_problem', details: 'The pole is bent.' }).expect(201);

      const renterUser = (await db.orm.public.User.where({ email: renter.email.toLowerCase() }).first())!;
      await report(owner, { targetType: 'user', targetId: renterUser.id, reason: 'harassment' }).expect(201);
      await report(renter, { targetType: 'user', targetId: renterUser.id, reason: 'spam' }).expect(400);
      await post(renter, `rental-requests/${rental}/cancel`).expect(200);
    });

    it('rate limits reporting per account', async () => {
      const busy = await signUp(app);
      emails.push(busy.email);
      const statuses: number[] = [];
      // Each is refused as a duplicate after the first, but every attempt counts.
      for (let i = 0; i < 11; i++) statuses.push((await report(busy, { targetType: 'provider', targetId: shopId, reason: 'spam' })).status);
      expect(statuses[0]).toBe(201);
      expect(statuses.slice(1, 10).every((s) => s === 409)).toBe(true);
      expect(statuses[10]).toBe(429);
    });
  });
});
