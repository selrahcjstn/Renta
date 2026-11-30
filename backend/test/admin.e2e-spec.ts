import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Email } from '../src/modules/mail/layout.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, TEST_PASSWORD, createApp, deleteUsersByEmail, sharedCategory, signUp, type TestAccount } from './helpers.js';

const DAY = 86_400_000;
const at = (fromDays: number) => {
  const d = new Date(Date.now() + fromDays * DAY);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
};

describe('Admin dashboard (e2e)', () => {
  let app: INestApplication;
  let admin: TestAccount;
  let otherAdmin: TestAccount;
  let owner: TestAccount;
  let renter: TestAccount;
  let shopId: string;
  let itemId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const get = (account: TestAccount, path: string, query: object = {}) => request(server()).get(`/api/${path}`).set(account.auth).query(query);
  const post = (account: TestAccount, path: string, body?: object) => request(server()).post(`/api/${path}`).set(account.auth).send(body);
  const types = async (account: TestAccount) => ((await get(account, 'notifications').expect(200)).body.notifications as { type: string }[]).map((n) => n.type);
  const actions = async () => ((await get(admin, 'admin/audit').expect(200)).body.results as { action: string; targetId: string }[]);

  const makeAdmin = async (account: TestAccount) => {
    await db.orm.public.User.where({ email: account.email }).update({ role: 'admin' });
  };

  const sent: Email[] = [];

  beforeAll(async () => {
    app = await createApp();
    vi.spyOn(app.get(MailService), 'send').mockImplementation(async (email) => {
      sent.push(email);
    });
    admin = await signUp(app, 'Ada Admin');
    otherAdmin = await signUp(app, 'Otto Admin');
    owner = await signUp(app, 'Olivia Owner');
    renter = await signUp(app, 'Rafael dela Cruz');
    emails.push(admin.email, otherAdmin.email, owner.email, renter.email);
    await makeAdmin(admin);
    await makeAdmin(otherAdmin);
    shopId = (await post(owner, 'shops', { ...SHOP_BODY, name: 'Admin Test Rentals' }).expect(201)).body.id;
    const category = await sharedCategory();
    itemId = (
      await post(owner, 'shops/mine/items', { name: 'Projector', description: 'A projector for the admin tests.', categoryId: category.id, rentalRate: '700', rateUnit: 'day', status: 'active' }).expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('is for admins only', async () => {
    await request(server()).get('/api/admin/summary').expect(401);
    await get(owner, 'admin/summary').expect(403);
    await post(renter, `admin/items/${itemId}/hide`, { note: 'Not allowed' }).expect(403);
    const summary = (await get(admin, 'admin/summary').expect(200)).body;
    expect(summary).toMatchObject({ users: { total: expect.any(Number) }, openReports: expect.any(Number), recentActions: expect.any(Array) });
    expect(summary.users.total).toBeGreaterThanOrEqual(4);
  });

  it('searches accounts by name or email and filters by status', async () => {
    const byName = (await get(admin, 'admin/users', { q: 'olivia owner' }).expect(200)).body;
    const found = byName.results.find((u: { email: string }) => u.email === owner.email);
    expect(found).toMatchObject({ fullName: 'Olivia Owner', role: 'owner', status: 'active', shops: [{ id: shopId, name: 'Admin Test Rentals', status: 'active' }] });
    expect((await get(admin, 'admin/users', { q: renter.email }).expect(200)).body.results).toHaveLength(1);
    const admins = (await get(admin, 'admin/users', { status: 'admin' }).expect(200)).body.results as { role: string }[];
    expect(admins.every((u) => u.role === 'admin')).toBe(true);
    await get(admin, 'admin/users', { status: 'nobody' }).expect(400);
  });

  it('hides a listing with a reason, tells the owner, and restores it as a draft', async () => {
    await post(admin, `admin/items/${itemId}/hide`, {}).expect(400);
    await post(admin, `admin/items/${itemId}/hide`, { note: ' x ' }).expect(400);
    const hidden = await post(admin, `admin/items/${itemId}/hide`, { note: 'Photos show a different projector.' }).expect(200);
    expect(hidden.body).toMatchObject({ id: itemId, status: 'hidden', rentalRate: '700.00', shop: { id: shopId } });
    await post(admin, `admin/items/${itemId}/hide`, { note: 'Again' }).expect(409);

    await request(server()).get(`/api/items/${itemId}`).expect(404);
    expect(await types(owner)).toContain('listing.hidden');
    // The owner can't publish it again themselves.
    await request(server()).patch(`/api/shops/mine/items/${itemId}/status`).set(owner.auth).send({ status: 'active' }).expect(403);

    expect((await post(admin, `admin/items/${itemId}/restore`).expect(200)).body.status).toBe('draft');
    await post(admin, `admin/items/${itemId}/restore`).expect(409);
    expect(await types(owner)).toContain('listing.restored');
    await request(server()).patch(`/api/shops/mine/items/${itemId}/status`).set(owner.auth).send({ status: 'active' }).expect(200);

    const log = await actions();
    expect(log.findIndex((a) => a.action === 'item.restore' && a.targetId === itemId)).toBeLessThan(log.findIndex((a) => a.action === 'item.hide' && a.targetId === itemId));
  });

  it('suspends and reactivates a shop', async () => {
    const suspended = await post(admin, `admin/shops/${shopId}/suspend`, { note: 'Many scam reports.' }).expect(200);
    expect(suspended.body).toMatchObject({ status: 'suspended', owner: { email: owner.email }, listings: 1 });
    await request(server()).get(`/api/shops/${shopId}`).expect(404);
    await request(server()).get(`/api/items/${itemId}`).expect(404);
    expect(await types(owner)).toContain('shop.suspended');

    expect((await post(admin, `admin/shops/${shopId}/reactivate`).expect(200)).body.status).toBe('active');
    await post(admin, `admin/shops/${shopId}/reactivate`).expect(409);
    await request(server()).get(`/api/shops/${shopId}`).expect(200);
  });

  it('suspends an account at once, with its shop, and reactivates it', async () => {
    await post(admin, `admin/users/${(await get(admin, 'admin/users', { q: admin.email }).expect(200)).body.results[0].id}/suspend`, { note: 'Myself' }).expect(400);
    const otherAdminId = (await get(admin, 'admin/users', { q: otherAdmin.email }).expect(200)).body.results[0].id;
    await post(admin, `admin/users/${otherAdminId}/suspend`, { note: 'Another admin' }).expect(403);

    const ownerId = (await get(admin, 'admin/users', { q: owner.email }).expect(200)).body.results[0].id as string;
    const result = await post(admin, `admin/users/${ownerId}/suspend`, { note: 'Fake shop.' }).expect(200);
    expect(result.body).toMatchObject({ status: 'suspended', shops: [{ id: shopId, status: 'suspended' }] });
    await post(admin, `admin/users/${ownerId}/suspend`, { note: 'Again' }).expect(409);

    // Signed out everywhere: the access token stops working and the session can't be refreshed.
    await get(owner, 'auth/me').expect(401);
    await request(server()).post('/api/auth/refresh').set('Cookie', owner.cookie).expect(401);
    await request(server()).post('/api/auth/login').send({ email: owner.email, password: TEST_PASSWORD }).expect(401);
    await request(server()).get(`/api/shops/${shopId}`).expect(404);
    expect((await actions()).slice(0, 2).map((a) => a.action).sort()).toEqual(['shop.suspend', 'user.suspend']);

    // The shop waits for the account.
    await post(admin, `admin/shops/${shopId}/reactivate`).expect(409);
    expect((await post(admin, `admin/users/${ownerId}/reactivate`, { note: 'Verified by phone.' }).expect(200)).body.status).toBe('active');
    // The suspension also forgot the owner's browser, so signing in again takes an emailed code.
    const challenge = await request(server()).post('/api/auth/login').set('Cookie', owner.device).send({ email: owner.email, password: TEST_PASSWORD }).expect(202);
    const code = /^(\d{6}) is your Renta sign-in code$/.exec(sent.findLast((e) => e.to === owner.email)!.subject)![1];
    const login = await request(server()).post('/api/auth/login/verify').send({ challengeId: challenge.body.challengeId, code }).expect(200);
    owner = { ...owner, accessToken: login.body.accessToken, auth: { Authorization: `Bearer ${login.body.accessToken}` } };
    await request(server()).get(`/api/shops/${shopId}`).expect(404);
    await post(admin, `admin/shops/${shopId}/reactivate`).expect(200);
    await request(server()).get(`/api/shops/${shopId}`).expect(200);
  });

  it('reviews reports and tells the reporter when one is closed', async () => {
    const reportId = (await post(renter, 'reports', { targetType: 'item', targetId: itemId, reason: 'misleading', details: 'Wrong model.' }).expect(201)).body.id;
    const open = (await get(admin, 'admin/reports', { q: 'projector' }).expect(200)).body.results as { id: string }[];
    const report = open.find((r) => r.id === reportId);
    expect(report).toMatchObject({
      status: 'open',
      reason: 'misleading',
      reporter: { email: renter.email },
      target: { type: 'item', id: itemId, label: 'Projector', detail: 'Admin Test Rentals' },
      subject: { type: 'item', id: itemId, status: 'active' },
      openOnTarget: 1,
    });

    expect((await request(server()).patch(`/api/admin/reports/${reportId}`).set(admin.auth).send({ status: 'reviewing' }).expect(200)).body.status).toBe('reviewing');
    expect(await types(renter)).not.toContain('report.closed');
    const resolved = await request(server()).patch(`/api/admin/reports/${reportId}`).set(admin.auth).send({ status: 'resolved', note: 'Owner fixed the photos.' }).expect(200);
    expect(resolved.body.resolvedAt).not.toBeNull();
    await request(server()).patch(`/api/admin/reports/${reportId}`).set(admin.auth).send({ status: 'dismissed' }).expect(409);
    await request(server()).patch(`/api/admin/reports/${reportId}`).set(admin.auth).send({ status: 'open' }).expect(400);
    expect(await types(renter)).toContain('report.closed');
    const entry = ((await get(admin, 'admin/audit').expect(200)).body.results as { action: string; targetId: string; targetLabel: string; note: string | null }[]).find((a) => a.targetId === reportId && a.action === 'report.resolved');
    expect(entry).toMatchObject({ targetLabel: 'Report on Projector', note: 'Owner fixed the photos.' });

    // Closed reports leave the default list and show under their status.
    expect(((await get(admin, 'admin/reports').expect(200)).body.results as { id: string }[]).some((r) => r.id === reportId)).toBe(false);
    expect(((await get(admin, 'admin/reports', { status: 'resolved' }).expect(200)).body.results as { id: string }[]).some((r) => r.id === reportId)).toBe(true);
    // The reporter sees the new status.
    expect(((await get(renter, 'reports/mine').expect(200)).body as { id: string; status: string }[]).find((r) => r.id === reportId)?.status).toBe('resolved');
  });

  it('shows a reported message to admins and offers the sender for suspension', async () => {
    const conversation = (await post(renter, 'conversations', { shopId }).expect(200)).body.id;
    await post(renter, `conversations/${conversation}/messages`, { body: 'Hello' }).expect(201);
    const reply = (await post(owner, `conversations/${conversation}/messages`, { body: 'Send money first or no deal.' }).expect(201)).body.id;
    await post(renter, 'reports', { targetType: 'message', targetId: reply, reason: 'scam' }).expect(201);
    const report = ((await get(admin, 'admin/reports', { q: 'money first' }).expect(200)).body.results as { target: object; subject: object }[])[0];
    expect(report).toMatchObject({ target: { label: 'Message from Olivia Owner', detail: 'Send money first or no deal.' }, subject: { type: 'user', label: 'Olivia Owner' } });
  });

  it('hides a review from the shop page and its rating, and lists rentals', async () => {
    const id = (await post(renter, 'rental-requests', { itemId, startsAt: at(5), endsAt: at(6) }).expect(201)).body.id as string;
    await post(owner, `rental-requests/${id}/accept`).expect(200);
    for (const account of [renter, owner]) await post(account, `rental-requests/${id}/agreement/acknowledge`, { version: 1 }).expect(200);
    await post(owner, `rental-requests/${id}/rental/handover`).expect(200);
    await post(owner, `rental-requests/${id}/rental/return`).expect(200);
    await post(renter, `rental-requests/${id}/review`, { rating: 1, comment: 'Rude owner.' }).expect(201);

    const reviewId = ((await get(admin, 'admin/reviews', { q: 'admin test rentals' }).expect(200)).body.results as { id: string }[])[0]!.id;
    const hidden = await post(admin, `admin/reviews/${reviewId}/hide`, { note: 'Personal attack.' }).expect(200);
    expect(hidden.body).toMatchObject({ hiddenAt: expect.any(String), author: { email: renter.email }, shop: { id: shopId } });
    const shopPage = (await request(server()).get(`/api/shops/${shopId}/reviews`).expect(200)).body;
    expect(shopPage).toMatchObject({ rating: null, reviews: [] });
    expect((await request(server()).get(`/api/shops/${shopId}`).expect(200)).body.rating).toBeNull();
    expect((await get(admin, 'admin/reviews', { status: 'hidden', q: 'rude owner' }).expect(200)).body.total).toBe(1);

    await post(admin, `admin/reviews/${reviewId}/restore`).expect(200);
    await post(admin, `admin/reviews/${reviewId}/restore`).expect(409);
    expect((await request(server()).get(`/api/shops/${shopId}/reviews`).expect(200)).body.rating).toEqual({ average: '1.0', count: 1 });

    const rentals = (await get(admin, 'admin/rentals', { q: 'projector', status: 'COMPLETED' }).expect(200)).body.results as { id: string }[];
    expect(rentals.find((r) => r.id === id)).toMatchObject({ state: 'COMPLETED', itemName: 'Projector', renter: { email: renter.email }, shop: { id: shopId } });
  });

  describe('suspensions and open requests', () => {
    let shop2: string;
    let item2: string;
    let owner2: TestAccount;
    let renter2: TestAccount;
    const request = async (fromDays: number) => (await post(renter2, 'rental-requests', { itemId: item2, startsAt: at(fromDays), endsAt: at(fromDays + 1) }).expect(201)).body.id as string;
    const status = async (account: TestAccount, id: string) => (await get(account, `rental-requests/${id}`).expect(200)).body as { status: string; rentalStatus: string | null; events: { status: string; by: string }[] };

    beforeAll(async () => {
      owner2 = await signUp(app, 'Nora Second');
      renter2 = await signUp(app, 'Leo Renter');
      emails.push(owner2.email, renter2.email);
      shop2 = (await post(owner2, 'shops', { ...SHOP_BODY, name: 'Second Test Rentals' }).expect(201)).body.id;
      const category = await sharedCategory();
      item2 = (await post(owner2, 'shops/mine/items', { name: 'Tripod', description: 'A tripod for the suspension tests.', categoryId: category.id, rentalRate: '200', rateUnit: 'day', status: 'active' }).expect(201)).body.id;
    });

    it("cancels a suspended shop's open requests and tells the renter, but keeps rentals with the item out", async () => {
      // One pending request per item at a time, so each is accepted before the next is sent.
      const out = await request(26);
      await post(owner2, `rental-requests/${out}/accept`).expect(200);
      for (const account of [renter2, owner2]) await post(account, `rental-requests/${out}/agreement/acknowledge`, { version: 1 }).expect(200);
      await post(owner2, `rental-requests/${out}/rental/handover`).expect(200);
      const accepted = await request(23);
      await post(owner2, `rental-requests/${accepted}/accept`).expect(200);
      const pending = await request(20);

      await post(admin, `admin/shops/${shop2}/suspend`, { note: 'Fake shop.' }).expect(200);

      const cancelled = await status(renter2, pending);
      expect(cancelled.status).toBe('CANCELLED');
      expect(cancelled.events.at(-1)).toMatchObject({ status: 'CANCELLED', by: 'renta' });
      expect(await status(renter2, accepted)).toMatchObject({ status: 'CANCELLED', rentalStatus: 'CANCELLED' });
      expect(await status(renter2, out)).toMatchObject({ status: 'ACCEPTED', rentalStatus: 'ITEM_RELEASED' });
      const notes = (await get(renter2, 'notifications').expect(200)).body.notifications as { type: string; title: string }[];
      expect(notes.filter((n) => n.type === 'request.cancelled' && n.title === 'Your request for Tripod was cancelled')).toHaveLength(2);
      const log = (await get(admin, 'admin/audit').expect(200)).body.results as { action: string; targetId: string; targetLabel: string }[];
      expect(log.find((a) => a.action === 'request.cancel' && a.targetId === pending)?.targetLabel).toBe('Rental of Tripod by Leo Renter');

      // Finish the rental that was out, so the next test starts clean.
      await post(admin, `admin/shops/${shop2}/reactivate`).expect(200);
      await post(owner2, `rental-requests/${out}/rental/return`).expect(200);
    });

    it("cancels a suspended renter's open requests and tells the owner", async () => {
      const pending = await request(40);
      const renterId = (await get(admin, 'admin/users', { q: renter2.email }).expect(200)).body.results[0].id as string;
      await post(admin, `admin/users/${renterId}/suspend`, { note: 'Scam reports.' }).expect(200);
      expect((await status(owner2, pending)).status).toBe('CANCELLED');
      const notes = (await get(owner2, 'notifications').expect(200)).body.notifications as { type: string; title: string }[];
      expect(notes.some((n) => n.type === 'request.cancelled' && n.title === 'A request for Tripod was cancelled')).toBe(true);
    });
  });
});
