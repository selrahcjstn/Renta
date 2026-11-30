import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { PNG_1X1, SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

/** A word no other test uses, so results contain only this suite's data. */
const TAG = `zq${randomUUID().slice(0, 8)}`;
const MALOLOS = { lat: 14.8433, lng: 120.8114 };

describe('Discovery (e2e)', () => {
  let app: INestApplication;
  let categoryId: string;
  let otherCategoryId: string;
  const emails: string[] = [];
  const createdCategories: string[] = [];
  const server = () => app.getHttpServer();

  const openShop = async (name: string, latitude: number, longitude: number): Promise<TestAccount> => {
    const account = await signUp(app);
    emails.push(account.email);
    await request(server())
      .post('/api/shops')
      .set(account.auth)
      .send({ ...SHOP_BODY, name: `${name} ${TAG}`, location: { ...SHOP_BODY.location, latitude, longitude } })
      .expect(201);
    return account;
  };
  const addItem = async (owner: TestAccount, body: Record<string, unknown>) =>
    (
      await request(server())
        .post('/api/shops/mine/items')
        .set(owner.auth)
        .send({ description: `A test listing for ${TAG} searches.`, categoryId, rateUnit: 'day', status: 'active', ...body })
        .expect(201)
    ).body as { id: string };
  const items = (query: Record<string, string | number | boolean>) => request(server()).get('/api/items').query({ q: TAG, ...query });

  let near: TestAccount;
  let paused: TestAccount;
  let cameraThumbnail: string;

  beforeAll(async () => {
    app = await createApp();
    for (const slug of ['e2e-disc-cameras', 'e2e-disc-tools']) {
      const existing = await db.orm.public.Category.where({ slug }).first();
      const category = existing ?? (await db.orm.public.Category.create({ name: slug === 'e2e-disc-tools' ? 'Disc Tools' : 'Disc Cameras', slug, icon: 'camera' }));
      if (!existing) createdCategories.push(category.id);
      if (slug === 'e2e-disc-cameras') categoryId = category.id;
      else otherCategoryId = category.id;
    }

    near = await openShop('Near Rentals', 14.8466, 120.8132); // ~0.4 km from Malolos
    const mid = await openShop('Mid Rentals', 14.8337, 120.8786); // ~7 km
    const far = await openShop('Far Rentals', 14.5995, 120.9842); // ~33 km (Manila)
    paused = await openShop('Paused Rentals', 14.845, 120.812);

    const camera = await addItem(near, { name: 'Mirrorless camera', rentalRate: '500' });
    cameraThumbnail = (await request(server()).post(`/api/shops/mine/items/${camera.id}/images`).set(near.auth).attach('file', PNG_1X1, 'c.png').expect(201)).body.images[0].thumbnailUrl;
    await addItem(near, { name: 'Tripod', rentalRate: '120.50', status: 'draft' });
    await addItem(mid, { name: 'Camera lens kit', rentalRate: '300', categoryId: otherCategoryId });
    await addItem(mid, { name: 'Broken camera', rentalRate: '50' }).then((i) =>
      request(server()).patch(`/api/shops/mine/items/${i.id}/status`).set(mid.auth).send({ status: 'unavailable' }),
    );
    await addItem(far, { name: 'Cinema camera', rentalRate: '2500' });
    await addItem(paused, { name: 'Hidden camera bag', rentalRate: '80' });
    await request(server()).patch('/api/shops/mine/status').set(paused.auth).send({ status: 'paused' }).expect(200);
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    for (const id of createdCategories) await db.orm.public.Category.where({ id }).deleteAll();
    await app.close();
  });

  it('finds published items of active shops, never drafts or paused shops', async () => {
    const res = await items({}).expect(200);
    const names = res.body.results.map((r: { name: string }) => r.name).sort();
    expect(names).toEqual(['Broken camera', 'Camera lens kit', 'Cinema camera', 'Mirrorless camera']);
    expect(res.body).toMatchObject({ total: 4, page: 1, pageSize: 24 });
  });

  it('returns cards with money strings, the cover photo and the shop area, without a street address', async () => {
    const res = await items({ q: `${TAG} mirrorless` }).expect(200);
    expect(res.body.results).toHaveLength(1);
    const card = res.body.results[0];
    expect(card).toMatchObject({ rentalRate: '500.00', rateUnit: 'day', status: 'active', shop: { area: 'San Vicente, Malolos, Bulacan' } });
    // Cards show the thumbnail, not the full photo.
    expect(card.coverUrl).toBe(cameraThumbnail);
    expect(JSON.stringify(card)).not.toContain('Rizal');
  });

  it('measures distance and filters by radius', async () => {
    const res = await items({ ...MALOLOS, radiusKm: 10, sort: 'distance' }).expect(200);
    const names = res.body.results.map((r: { name: string }) => r.name);
    expect(names[0]).toBe('Mirrorless camera');
    // The other two share a shop, so the same distance; newest first breaks the tie.
    expect(names.slice(1)).toEqual(['Broken camera', 'Camera lens kit']);
    expect(res.body.results[0].distanceKm).toBeLessThan(1);
    expect(res.body.results[1].distanceKm).toBeGreaterThan(6);
  });

  it('filters by category, availability and price range, compared exactly', async () => {
    expect((await items({ category: 'e2e-disc-tools' }).expect(200)).body.results.map((r: { name: string }) => r.name)).toEqual(['Camera lens kit']);
    expect((await items({ availableOnly: true }).expect(200)).body.total).toBe(3);
    const priced = await items({ minRate: '50', maxRate: '500', sort: 'price' }).expect(200);
    expect(priced.body.results.map((r: { rentalRate: string }) => r.rentalRate)).toEqual(['50.00', '300.00', '500.00']);
    expect((await items({ category: 'no-such-category' }).expect(200)).body.total).toBe(0);
  });

  it('ranks name matches above description matches', async () => {
    const res = await items({ q: `${TAG} camera` }).expect(200);
    expect(res.body.results.map((r: { name: string }) => r.name)).toContain('Camera lens kit');
    expect((await items({ q: `${TAG} cinema` }).expect(200)).body.results.map((r: { name: string }) => r.name)).toEqual(['Cinema camera']);
  });

  it('sorts by newest, and by best match then nearest', async () => {
    const newest = (await items({ sort: 'newest' }).expect(200)).body.results.map((r: { name: string }) => r.name);
    expect(newest).toEqual(['Cinema camera', 'Broken camera', 'Camera lens kit', 'Mirrorless camera']);
    // "camera" is in every name, and in the category of all but the lens kit; equal matches go nearest first.
    const best = (await items({ q: `${TAG} camera`, ...MALOLOS }).expect(200)).body.results.map((r: { name: string }) => r.name);
    expect(best).toEqual(['Mirrorless camera', 'Broken camera', 'Cinema camera', 'Camera lens kit']);
    // "Nearest first" without a location means best match.
    expect((await items({ q: `${TAG} cinema`, sort: 'distance' }).expect(200)).body.results).toHaveLength(1);
  });

  it('treats %, _ and quotes in search words as plain text', async () => {
    for (const q of [`${TAG} 100%`, `${TAG} a_b`, `${TAG} o'neil`, String.raw`back\slash ${TAG}`]) {
      expect((await items({ q }).expect(200)).body.total).toBe(0);
    }
    expect((await request(server()).get('/api/shops').query({ q: `${TAG} %` }).expect(200)).body.total).toBe(0);
  });

  it('pages through results', async () => {
    const first = await items({ pageSize: 3, sort: 'price' }).expect(200);
    const second = await items({ pageSize: 3, page: 2, sort: 'price' }).expect(200);
    expect(first.body.results).toHaveLength(3);
    expect(second.body.results).toHaveLength(1);
    expect(second.body.total).toBe(4);
  });

  it('searches shops by name, nearest first, with active listing counts', async () => {
    const res = await request(server()).get('/api/shops').query({ q: TAG, ...MALOLOS }).expect(200);
    expect(res.body.results.map((s: { name: string }) => s.name)).toEqual([`Near Rentals ${TAG}`, `Mid Rentals ${TAG}`, `Far Rentals ${TAG}`]);
    expect(res.body.results[0]).toMatchObject({ activeListings: 1, area: 'San Vicente, Malolos, Bulacan' });
    expect(res.body.results[1].activeListings).toBe(1); // the unavailable one does not count
    expect(res.body.results[0]).not.toHaveProperty('contactPhone');

    const within = await request(server()).get('/api/shops').query({ q: TAG, ...MALOLOS, radiusKm: 5 }).expect(200);
    expect(within.body.total).toBe(1);
  });

  it('validates the query', async () => {
    await request(server()).get('/api/items').query({ lat: 14.8 }).expect(400);
    await request(server()).get('/api/items').query({ minRate: '-5' }).expect(400);
    await request(server()).get('/api/items').query({ pageSize: 500 }).expect(400);
    await request(server()).get('/api/items').query({ sort: 'cheapest' }).expect(400);
    await request(server()).get('/api/shops').query({ radiusKm: 0 }).expect(400);
    await request(server()).get('/api/items').query({ unknown: 'x' }).expect(400);
  });
});
