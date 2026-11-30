import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { PNG_1X1, SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

describe('Item listings (e2e)', () => {
  let app: INestApplication;
  let categoryId: string;
  let otherCategoryId: string;
  const emails: string[] = [];
  const createdCategories: string[] = [];
  const server = () => app.getHttpServer();

  const ITEM = {
    name: 'Canon EOS 250D',
    description: 'Light DSLR with two batteries and a 64 GB card.',
    rentalRate: '500',
    rateUnit: 'day',
    depositAmount: '3000.5',
    conditions: ['  Valid ID at pickup ', '', 'Return charged'],
  };

  /** A new user with an open shop. */
  const owner = async (): Promise<TestAccount> => {
    const account = await signUp(app);
    emails.push(account.email);
    await request(server()).post('/api/shops').set(account.auth).send(SHOP_BODY).expect(201);
    return account;
  };
  const createItem = (who: TestAccount, body: object = {}) =>
    request(server()).post('/api/shops/mine/items').set(who.auth).send({ ...ITEM, categoryId, ...body });

  beforeAll(async () => {
    app = await createApp();
    for (const slug of ['e2e-cameras', 'e2e-tools']) {
      const existing = await db.orm.public.Category.where({ slug }).first();
      const category = existing ?? (await db.orm.public.Category.create({ name: slug, slug, icon: 'camera' }));
      if (!existing) createdCategories.push(category.id);
      if (slug === 'e2e-cameras') categoryId = category.id;
      else otherCategoryId = category.id;
    }
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    for (const id of createdCategories) await db.orm.public.Category.where({ id }).deleteAll();
    await app.close();
  });

  it('creates a draft with exact money strings and cleaned-up conditions', async () => {
    const me = await owner();
    const res = await createItem(me).expect(201);
    expect(res.body).toMatchObject({
      name: 'Canon EOS 250D',
      status: 'draft',
      rentalRate: '500.00',
      depositAmount: '3000.50',
      rateUnit: 'day',
      conditions: ['Valid ID at pickup', 'Return charged'],
      category: { id: categoryId },
      images: [],
      blockedPeriods: [],
    });
  });

  it('validates money as strings, the rate unit and the category', async () => {
    const me = await owner();
    await createItem(me, { rentalRate: 500 }).expect(400);
    await createItem(me, { rentalRate: '0' }).expect(400);
    await createItem(me, { rentalRate: '12.345' }).expect(400);
    await createItem(me, { rateUnit: 'year' }).expect(400);
    await createItem(me, { depositAmount: '-1' }).expect(400);
    await createItem(me, { description: 'Too short' }).expect(400);
    const unknown = await createItem(me, { categoryId: '00000000-0000-4000-8000-000000000000' }).expect(400);
    expect(unknown.body.message).toMatch(/categor/i);
  });

  it('needs an open shop', async () => {
    const renter = await signUp(app);
    emails.push(renter.email);
    const res = await createItem(renter).expect(404);
    expect(res.body.message).toMatch(/don't have a shop/);
  });

  it("keeps other owners' items out of reach", async () => {
    const me = await owner();
    const other = await owner();
    const { body: item } = await createItem(me).expect(201);
    await request(server()).get(`/api/shops/mine/items/${item.id}`).set(other.auth).expect(404);
    await request(server()).patch(`/api/shops/mine/items/${item.id}`).set(other.auth).send({ name: 'Mine now' }).expect(404);
    await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(other.auth).send({ status: 'archived' }).expect(404);
  });

  it('edits fields, clears the deposit and changes the category', async () => {
    const me = await owner();
    const { body: item } = await createItem(me).expect(201);
    const res = await request(server())
      .patch(`/api/shops/mine/items/${item.id}`)
      .set(me.auth)
      .send({ rentalRate: '450.75', depositAmount: '', categoryId: otherCategoryId, conditions: [] })
      .expect(200);
    expect(res.body).toMatchObject({ rentalRate: '450.75', depositAmount: null, category: { id: otherCategoryId }, conditions: [] });
  });

  it('shows only published items of open shops to the public', async () => {
    const me = await owner();
    const { body: item } = await createItem(me).expect(201);
    const shop = await request(server()).get('/api/shops/mine').set(me.auth).expect(200);

    await request(server()).get(`/api/items/${item.id}`).expect(404);
    await request(server()).get(`/api/items/${item.id}`).set(me.auth).expect(200);
    expect((await request(server()).get(`/api/shops/${shop.body.id}/items`).expect(200)).body).toEqual([]);

    await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(me.auth).send({ status: 'active' }).expect(200);
    const published = await request(server()).get(`/api/items/${item.id}`).expect(200);
    expect(published.body.shop).toMatchObject({ id: shop.body.id, name: 'Ana Camera Rentals', area: 'San Vicente, Malolos, Bulacan' });
    expect((await request(server()).get(`/api/shops/${shop.body.id}/items`).expect(200)).body).toHaveLength(1);

    await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(me.auth).send({ status: 'unavailable' }).expect(200);
    await request(server()).get(`/api/items/${item.id}`).expect(200);

    await request(server()).patch('/api/shops/mine/status').set(me.auth).send({ status: 'paused' }).expect(200);
    await request(server()).get(`/api/items/${item.id}`).expect(404);
    await request(server()).get(`/api/shops/${shop.body.id}/items`).expect(404);
    await request(server()).patch('/api/shops/mine/status').set(me.auth).send({ status: 'active' }).expect(200);

    await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(me.auth).send({ status: 'archived' }).expect(200);
    await request(server()).get(`/api/items/${item.id}`).expect(404);
    const mine = await request(server()).get('/api/shops/mine/items').set(me.auth).expect(200);
    expect(mine.body[0].status).toBe('archived');
  });

  it('can publish on creation, and owners cannot set or undo a moderator hide', async () => {
    const me = await owner();
    const { body: item } = await createItem(me, { status: 'active' }).expect(201);
    expect(item.status).toBe('active');
    await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(me.auth).send({ status: 'hidden' }).expect(400);
    await db.orm.public.Item.where({ id: item.id }).update({ status: 'hidden' });
    const res = await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(me.auth).send({ status: 'active' }).expect(403);
    expect(res.body.message).toMatch(/moderator/);
  });

  it('adds, reorders and removes photos, up to the limit', async () => {
    const me = await owner();
    const { body: item } = await createItem(me).expect(201);
    const upload = () => request(server()).post(`/api/shops/mine/items/${item.id}/images`).set(me.auth).attach('file', PNG_1X1, 'photo.png');

    await upload().expect(201);
    const two = await upload().expect(201);
    const [first, second] = two.body.images as { id: string; url: string; thumbnailUrl: string }[];
    expect(first!.url).toMatch(/^\/uploads\/items\/[0-9a-f-]{36}\.webp$/);
    expect(first!.thumbnailUrl).toMatch(/^\/uploads\/items\/[0-9a-f-]{36}\.webp$/);
    expect(first!.thumbnailUrl).not.toBe(first!.url);
    await request(server()).get(first!.thumbnailUrl).expect(200);

    const reordered = await request(server()).patch(`/api/shops/mine/items/${item.id}/images/order`).set(me.auth).send({ imageIds: [second!.id, first!.id] }).expect(200);
    expect(reordered.body.images.map((i: { id: string }) => i.id)).toEqual([second!.id, first!.id]);
    await request(server()).patch(`/api/shops/mine/items/${item.id}/images/order`).set(me.auth).send({ imageIds: [first!.id] }).expect(400);

    const removed = await request(server()).delete(`/api/shops/mine/items/${item.id}/images/${first!.id}`).set(me.auth).expect(200);
    expect(removed.body.images).toHaveLength(1);
    await request(server()).get(first!.url).expect(404);
    await request(server()).get(first!.thumbnailUrl).expect(404);

    for (let i = 0; i < 7; i++) await upload().expect(201);
    const tooMany = await upload().expect(409);
    expect(tooMany.body.message).toMatch(/up to 8 photos/);
  });

  it('blocks and unblocks dates, and refuses periods that end before they start or are past', async () => {
    const me = await owner();
    const { body: item } = await createItem(me).expect(201);
    const day = 86_400_000;
    const start = new Date(Date.now() + 2 * day).toISOString();
    const end = new Date(Date.now() + 4 * day).toISOString();

    const res = await request(server()).post(`/api/shops/mine/items/${item.id}/blocks`).set(me.auth).send({ startsAt: start, endsAt: end, reason: 'Holiday' }).expect(201);
    expect(res.body.blockedPeriods).toEqual([expect.objectContaining({ startsAt: start, endsAt: end, reason: 'Holiday' })]);

    await request(server()).post(`/api/shops/mine/items/${item.id}/blocks`).set(me.auth).send({ startsAt: end, endsAt: start }).expect(400);
    await request(server()).post(`/api/shops/mine/items/${item.id}/blocks`).set(me.auth).send({ startsAt: new Date(Date.now() - 3 * day).toISOString(), endsAt: new Date(Date.now() - day).toISOString() }).expect(400);
    await request(server()).post(`/api/shops/mine/items/${item.id}/blocks`).set(me.auth).send({ startsAt: 'soon', endsAt: end }).expect(400);

    // Renters see the blocked dates, never the owner's private reason.
    await request(server()).patch(`/api/shops/mine/items/${item.id}/status`).set(me.auth).send({ status: 'active' }).expect(200);
    const publicView = await request(server()).get(`/api/items/${item.id}`).expect(200);
    expect(publicView.body.blockedPeriods).toEqual([expect.objectContaining({ startsAt: start, reason: null })]);

    const blockId = res.body.blockedPeriods[0].id as string;
    const cleared = await request(server()).delete(`/api/shops/mine/items/${item.id}/blocks/${blockId}`).set(me.auth).expect(200);
    expect(cleared.body.blockedPeriods).toEqual([]);
  });
});
