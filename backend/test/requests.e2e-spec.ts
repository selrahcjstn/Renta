import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

const DAY = 86_400_000;
/** A period starting `fromDays` days from now, `days` long, on whole hours. */
const period = (fromDays: number, days = 1) => {
  const start = new Date(Date.now() + fromDays * DAY);
  start.setUTCMinutes(0, 0, 0);
  return { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + days * DAY).toISOString() };
};

describe('Rental requests (e2e)', () => {
  let app: INestApplication;
  let owner: TestAccount;
  let renter: TestAccount;
  let other: TestAccount;
  let itemId: string;
  let draftId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const send = (account: TestAccount, body: Record<string, unknown>) => request(server()).post('/api/rental-requests').set(account.auth).send(body);
  const act = (account: TestAccount, id: string, action: 'accept' | 'reject' | 'cancel') =>
    request(server()).post(`/api/rental-requests/${id}/${action}`).set(account.auth);

  beforeAll(async () => {
    app = await createApp();
    [owner, renter, other] = [await signUp(app), await signUp(app), await signUp(app)];
    emails.push(owner.email, renter.email, other.email);
    await request(server()).post('/api/shops').set(owner.auth).send(SHOP_BODY).expect(201);
    const category = (await request(server()).get('/api/categories').expect(200)).body[0] as { id: string };
    const create = async (status: string) =>
      (
        await request(server())
          .post('/api/shops/mine/items')
          .set(owner.auth)
          .send({ name: `Camera ${status}`, description: 'A camera for the request tests.', categoryId: category.id, rentalRate: '250.50', rateUnit: 'day', status })
          .expect(201)
      ).body.id as string;
    itemId = await create('active');
    draftId = await create('draft');
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('needs a signed-in user', async () => {
    await request(server()).post('/api/rental-requests').send({ itemId, ...period(2) }).expect(401);
    await request(server()).get('/api/rental-requests/mine').expect(401);
  });

  it('creates a pending request with an exact estimate and records who sent it', async () => {
    const res = await send(renter, { itemId, ...period(3, 2), message: '  Morning pickup please  ' }).expect(201);
    expect(res.body).toMatchObject({
      status: 'PENDING',
      role: 'renter',
      message: 'Morning pickup please',
      item: { id: itemId, rentalRate: '250.50', rateUnit: 'day' },
      estimate: { units: 2, total: '501.00' },
      events: [{ status: 'PENDING', by: 'renter' }],
    });
    expect(JSON.stringify(res.body)).not.toContain(renter.email);
    // The owner sees it in their inbox, with the renter's name but no contact details.
    const inbox = await request(server()).get('/api/shops/mine/requests').set(owner.auth).expect(200);
    expect(inbox.body).toHaveLength(1);
    expect(inbox.body[0]).toMatchObject({ id: res.body.id, role: 'owner', renter: { fullName: 'Ana Reyes' } });
    expect(JSON.stringify(inbox.body)).not.toContain(renter.email);
    // A second pending request for the same item is refused.
    await send(renter, { itemId, ...period(20) }).expect(409);
    await act(renter, res.body.id, 'cancel').expect(200);
  });

  it('refuses invalid periods, own items, drafts and blocked dates', async () => {
    await send(renter, { itemId, ...period(-1) }).expect(400);
    const p = period(4);
    await send(renter, { itemId, startsAt: p.endsAt, endsAt: p.startsAt }).expect(400);
    await send(renter, { itemId, ...period(400) }).expect(400);
    await send(renter, { itemId, ...period(4), message: 'x'.repeat(501) }).expect(400);
    await send(owner, { itemId, ...period(4) }).expect(403);
    await send(renter, { itemId: draftId, ...period(4) }).expect(404);

    const blocked = period(30, 3);
    await request(server()).post(`/api/shops/mine/items/${itemId}/blocks`).set(owner.auth).send(blocked).expect(201);
    const res = await send(renter, { itemId, ...period(31) }).expect(409);
    expect(res.body.message).toMatch(/blocked/i);
  });

  it('lets only the owner respond, and never accepts overlapping periods', async () => {
    const first = (await send(renter, { itemId, ...period(10, 2) }).expect(201)).body.id as string;
    const second = (await send(other, { itemId, ...period(11, 2) }).expect(201)).body.id as string;

    await act(renter, first, 'accept').expect(403);
    await act(other, first, 'accept').expect(404); // not their request: nothing is revealed
    const accepted = await act(owner, first, 'accept').expect(200);
    expect(accepted.body.events.map((e: { status: string; by: string }) => `${e.status}:${e.by}`)).toEqual(['PENDING:renter', 'ACCEPTED:owner']);
    await act(owner, first, 'accept').expect(409);

    const clash = await act(owner, second, 'accept').expect(409);
    expect(clash.body.message).toMatch(/already booked/i);
    // New requests for those dates are refused too; touching periods are fine.
    await send(other, { itemId, ...period(11) }).expect(409);
    await act(owner, second, 'reject').expect(200);
    await act(other, second, 'cancel').expect(409);

    const after = period(12, 1);
    const touching = await send(other, { itemId, ...after }).expect(201);
    await act(other, touching.body.id, 'cancel').expect(200);
  });

  it('accepts only one of two overlapping requests sent at the same moment', async () => {
    const a = (await send(renter, { itemId, ...period(50, 2) }).expect(201)).body.id as string;
    const b = (await send(other, { itemId, ...period(51, 2) }).expect(201)).body.id as string;
    const results = await Promise.all([act(owner, a, 'accept'), act(owner, b, 'accept')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const statuses = (await db.orm.public.RentalRequest.where((r) => r.id.in([a, b])).all()).map((r) => r.status).sort();
    expect(statuses).toEqual(['ACCEPTED', 'PENDING']);
    // Leave no pending request behind, whichever one lost.
    const loser = results[0]!.status === 409 ? a : b;
    await act(loser === a ? renter : other, loser, 'cancel').expect(200);
  });

  it('follows the cancellation rules for each side', async () => {
    const id = (await send(renter, { itemId, ...period(70) }).expect(201)).body.id as string;
    await act(owner, id, 'cancel').expect(409); // a pending request is rejected, not cancelled
    await act(owner, id, 'accept').expect(200);
    const cancelled = await act(owner, id, 'cancel').expect(200);
    expect(cancelled.body.status).toBe('CANCELLED');
    expect(cancelled.body.events.at(-1)).toMatchObject({ status: 'CANCELLED', by: 'owner' });
    await act(renter, id, 'cancel').expect(409);
  });

  it('lists my requests by scope and keeps others private', async () => {
    const open = await request(server()).get('/api/rental-requests/mine').query({ scope: 'open' }).set(renter.auth).expect(200);
    const closed = await request(server()).get('/api/rental-requests/mine').query({ scope: 'closed' }).set(renter.auth).expect(200);
    expect(open.body.every((r: { status: string }) => ['PENDING', 'ACCEPTED'].includes(r.status))).toBe(true);
    expect(closed.body.every((r: { status: string }) => ['REJECTED', 'CANCELLED'].includes(r.status))).toBe(true);
    expect(open.body.length + closed.body.length).toBeGreaterThan(2);

    const mineId = closed.body[0].id as string;
    await request(server()).get(`/api/rental-requests/${mineId}`).set(other.auth).expect(404);
    await request(server()).get(`/api/rental-requests/${mineId}`).set(owner.auth).expect(200);
    await request(server()).get('/api/rental-requests/mine').query({ scope: 'all' }).set(renter.auth).expect(400);
    await request(server()).get('/api/rental-requests/not-a-uuid').set(renter.auth).expect(400);
  });
});
