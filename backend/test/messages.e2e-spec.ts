import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

describe('Messages (e2e)', () => {
  let app: INestApplication;
  let owner: TestAccount;
  let renter: TestAccount;
  let stranger: TestAccount;
  let shopId: string;
  let itemId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const start = (account: TestAccount, body: Record<string, string>) => request(server()).post('/api/conversations').set(account.auth).send(body);
  const send = (account: TestAccount, id: string, body: string) => request(server()).post(`/api/conversations/${id}/messages`).set(account.auth).send({ body });
  const inbox = async (account: TestAccount) => (await request(server()).get('/api/conversations').set(account.auth).expect(200)).body as { id: string; unread: number; lastMessage: { body: string; mine: boolean } | null; with: { kind: string; name: string } }[];

  beforeAll(async () => {
    app = await createApp();
    owner = await signUp(app, 'Olivia Owner');
    renter = await signUp(app, 'Rafael Renter');
    stranger = await signUp(app);
    emails.push(owner.email, renter.email, stranger.email);
    shopId = (await request(server()).post('/api/shops').set(owner.auth).send(SHOP_BODY).expect(201)).body.id;
    const category = (await request(server()).get('/api/categories').expect(200)).body[0] as { id: string };
    itemId = (
      await request(server())
        .post('/api/shops/mine/items')
        .set(owner.auth)
        .send({ name: 'Projector', description: 'A projector for the message tests.', categoryId: category.id, rentalRate: '300', rateUnit: 'day', status: 'active' })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('needs a signed-in user', async () => {
    await request(server()).get('/api/conversations').expect(401);
    await request(server()).post('/api/conversations').send({ shopId }).expect(401);
  });

  it('opens one thread per item, reused on the next visit, and none with my own shop', async () => {
    const first = await start(renter, { itemId }).expect(200);
    expect(first.body).toMatchObject({ role: 'renter', with: { kind: 'shop', name: SHOP_BODY.name }, item: { id: itemId, rentalRate: '300.00' }, lastMessage: null, unread: 0 });
    expect((await start(renter, { itemId }).expect(200)).body.id).toBe(first.body.id);
    // A shop-level thread is a different one.
    expect((await start(renter, { shopId }).expect(200)).body.id).not.toBe(first.body.id);
    await start(owner, { itemId }).expect(403);
    await start(renter, {}).expect(400);
    await start(renter, { shopId, itemId }).expect(400);
  });

  it('keeps a single thread when it is opened twice at the same moment', async () => {
    const results = await Promise.all([start(stranger, { shopId }), start(stranger, { shopId })]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect(results[0]!.body.id).toBe(results[1]!.body.id);
    const user = await db.orm.public.User.where({ email: stranger.email.toLowerCase() }).first();
    const threads = await db.orm.public.Conversation.where({ providerId: shopId, renterId: user!.id }).all();
    expect(threads.filter((t) => t.itemId === null)).toHaveLength(1);
  });

  it('delivers messages privately, with timestamps, unread counts and read state', async () => {
    const id = (await start(renter, { itemId }).expect(200)).body.id as string;
    const sent = await send(renter, id, '  Hi! Is it free on Saturday?  ').expect(201);
    expect(sent.body).toMatchObject({ body: 'Hi! Is it free on Saturday?', mine: true });
    expect(Date.parse(sent.body.at)).not.toBeNaN();

    // The owner sees it at the top of their inbox, unread, from the renter.
    const ownerInbox = await inbox(owner);
    expect(ownerInbox[0]).toMatchObject({ id, unread: 1, with: { kind: 'renter', name: 'Rafael Renter' }, lastMessage: { body: 'Hi! Is it free on Saturday?', mine: false } });
    expect((await request(server()).get('/api/conversations/unread').set(owner.auth).expect(200)).body).toEqual({ conversations: 1 });
    expect(JSON.stringify(ownerInbox)).not.toContain(renter.email);

    await request(server()).post(`/api/conversations/${id}/read`).set(owner.auth).expect(204);
    expect((await inbox(owner)).find((c) => c.id === id)?.unread).toBe(0);
    await send(owner, id, 'Yes, it is!').expect(201);
    expect((await inbox(renter)).find((c) => c.id === id)).toMatchObject({ unread: 1, lastMessage: { body: 'Yes, it is!', mine: false } });

    // Nobody else can read or write it.
    await request(server()).get(`/api/conversations/${id}`).set(stranger.auth).expect(404);
    await request(server()).get(`/api/conversations/${id}/messages`).set(stranger.auth).expect(404);
    await send(stranger, id, 'hello?').expect(404);
    await send(renter, id, '   ').expect(400);
    await send(renter, id, 'x'.repeat(2001)).expect(400);
  });

  it('pages through history, oldest first', async () => {
    const id = (await start(renter, { shopId }).expect(200)).body.id as string;
    for (let i = 1; i <= 5; i++) await send(renter, id, `Message ${i}`).expect(201);
    const latest = await request(server()).get(`/api/conversations/${id}/messages`).query({ limit: 3 }).set(owner.auth).expect(200);
    expect(latest.body.messages.map((m: { body: string }) => m.body)).toEqual(['Message 3', 'Message 4', 'Message 5']);
    expect(latest.body.hasMore).toBe(true);
    const older = await request(server()).get(`/api/conversations/${id}/messages`).query({ limit: 3, before: latest.body.messages[0].id }).set(owner.auth).expect(200);
    expect(older.body.messages.map((m: { body: string }) => m.body)).toEqual(['Message 1', 'Message 2']);
    expect(older.body.hasMore).toBe(false);
  });

  it('links the item thread to a rental request, for either side', async () => {
    const start2 = new Date(Date.now() + 5 * 86_400_000);
    const req = await request(server())
      .post('/api/rental-requests')
      .set(renter.auth)
      .send({ itemId, startsAt: start2.toISOString(), endsAt: new Date(start2.getTime() + 86_400_000).toISOString() })
      .expect(201);
    const fromOwner = await start(owner, { rentalRequestId: req.body.id }).expect(200);
    expect(fromOwner.body).toMatchObject({ role: 'owner', item: { id: itemId }, rentalRequest: { id: req.body.id, status: 'PENDING' } });
    // It is the same thread the renter already had about this item.
    expect((await start(renter, { itemId }).expect(200)).body.id).toBe(fromOwner.body.id);
    await start(stranger, { rentalRequestId: req.body.id }).expect(404);
    await request(server()).post(`/api/rental-requests/${req.body.id}/cancel`).set(renter.auth).expect(200);
  });

  it('rate limits sending, per account', async () => {
    // A fresh account: every attempt counts, including refused ones in earlier tests.
    const sender = await signUp(app);
    emails.push(sender.email);
    const id = (await start(sender, { shopId }).expect(200)).body.id as string;
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await send(sender, id, `Spam ${i}`)).status);
    expect(statuses.slice(0, 20).every((s) => s === 201)).toBe(true);
    expect(statuses[20]).toBe(429);
    // Others are not affected.
    const renterThread = (await start(renter, { shopId }).expect(200)).body.id as string;
    await send(renter, renterThread, 'Still here').expect(201);
  });
});
