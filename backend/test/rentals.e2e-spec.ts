import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, sharedCategory, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

const DAY = 86_400_000;
const at = (fromDays: number) => {
  const d = new Date(Date.now() + fromDays * DAY);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
};

describe('Rental tracking (e2e)', () => {
  let app: INestApplication;
  let owner: TestAccount;
  let renter: TestAccount;
  let other: TestAccount;
  let itemId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const rental = (account: TestAccount, id: string) => request(server()).get(`/api/rental-requests/${id}/rental`).set(account.auth);
  const step = (account: TestAccount, id: string, action: 'handover' | 'receive' | 'acknowledge-return' | 'return') =>
    request(server()).post(`/api/rental-requests/${id}/rental/${action}`).set(account.auth);

  /** A request the owner accepted; `agree` also has both sides agree to version 1. */
  const accepted = async (fromDays: number, agree = true) => {
    const id = (await request(server()).post('/api/rental-requests').set(renter.auth).send({ itemId, startsAt: at(fromDays), endsAt: at(fromDays + 1) }).expect(201)).body.id as string;
    await request(server()).post(`/api/rental-requests/${id}/accept`).set(owner.auth).expect(200);
    if (agree) {
      for (const account of [renter, owner]) {
        await request(server()).post(`/api/rental-requests/${id}/agreement/acknowledge`).set(account.auth).send({ version: 1 }).expect(200);
      }
    }
    return id;
  };

  beforeAll(async () => {
    app = await createApp();
    [owner, renter, other] = [await signUp(app), await signUp(app), await signUp(app)];
    emails.push(owner.email, renter.email, other.email);
    await request(server()).post('/api/shops').set(owner.auth).send(SHOP_BODY).expect(201);
    const category = await sharedCategory();
    itemId = (
      await request(server())
        .post('/api/shops/mine/items')
        .set(owner.auth)
        .send({ name: 'Ladder', description: 'A ladder for the tracking tests.', categoryId: category.id, rentalRate: '150', rateUnit: 'day', status: 'active' })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('follows the whole rental, recording when each step happened', async () => {
    const id = await accepted(3);
    const confirmed = await rental(owner, id).expect(200);
    expect(confirmed.body).toMatchObject({ status: 'AGREEMENT_CONFIRMED', role: 'owner', actions: ['handover'], releasedAt: null });
    expect(confirmed.body.confirmedAt).not.toBeNull();
    expect(confirmed.body.dueAt).toBe(at(4));

    const released = await step(owner, id, 'handover').expect(200);
    expect(released.body).toMatchObject({ status: 'ITEM_RELEASED', actions: ['return'] });
    expect(released.body.releasedAt).not.toBeNull();
    expect((await rental(renter, id).expect(200)).body.actions).toEqual(['receive', 'acknowledge-return']);

    const ongoing = await step(renter, id, 'receive').expect(200);
    expect(ongoing.body).toMatchObject({ status: 'ONGOING', actions: ['acknowledge-return'] });

    const back = await step(renter, id, 'acknowledge-return').expect(200);
    expect(back.body).toMatchObject({ status: 'RETURN_PENDING', actions: [] });

    const done = await step(owner, id, 'return').expect(200);
    expect(done.body).toMatchObject({ status: 'COMPLETED', actions: [] });
    expect(done.body.returnedAt).not.toBeNull();
    expect(done.body.completedAt).toBe(done.body.returnedAt);

    // Completed rentals are history for both sides (TRACK-07).
    const closed = await request(server()).get('/api/rental-requests/mine').query({ scope: 'closed' }).set(renter.auth).expect(200);
    expect(closed.body.find((r: { id: string }) => r.id === id)).toMatchObject({ status: 'ACCEPTED', rentalStatus: 'COMPLETED' });
    const open = await request(server()).get('/api/rental-requests/mine').query({ scope: 'open' }).set(renter.auth).expect(200);
    expect(open.body.find((r: { id: string }) => r.id === id)).toBeUndefined();
  });

  it('never skips a step or lets the wrong side act', async () => {
    const pending = await accepted(10, false);
    expect((await step(owner, pending, 'handover').expect(409)).body.message).toMatch(/agree/i);
    await step(owner, pending, 'return').expect(409);
    await step(renter, pending, 'receive').expect(409);
    await step(renter, pending, 'acknowledge-return').expect(409);

    const id = await accepted(20);
    await step(renter, id, 'handover').expect(403);
    await step(owner, id, 'receive').expect(403);
    await step(other, id, 'handover').expect(404);
    await rental(other, id).expect(404);
    await step(owner, id, 'handover').expect(200);
    await step(owner, id, 'handover').expect(409);

    // After the handover the agreement is frozen and the rental cannot be cancelled.
    await request(server()).post(`/api/rental-requests/${id}/agreement/acknowledge`).set(renter.auth).send({ version: 1 }).expect(409);
    await request(server()).post(`/api/rental-requests/${id}/cancel`).set(renter.auth).expect(409);

    // The owner can record the return without the renter confirming anything first.
    await step(owner, id, 'return').expect(200);
    await step(owner, id, 'return').expect(409);
    // The renter can still confirm afterwards; the rental stays completed.
    const confirmedLater = await step(renter, id, 'acknowledge-return').expect(200);
    expect(confirmedLater.body.status).toBe('COMPLETED');
    expect(confirmedLater.body.returnAckAt).not.toBeNull();
    await step(renter, id, 'acknowledge-return').expect(409);
    await request(server()).post(`/api/rental-requests/${pending}/cancel`).set(renter.auth).expect(200);
  });

  it('flags a rental still out after the agreed return time as overdue', async () => {
    const id = await accepted(30);
    await step(owner, id, 'handover').expect(200);
    // Move the agreed return into the past, as if time had passed.
    await db.orm.public.RentalAgreement.where({ rentalRequestId: id }).update({ startsAt: new Date(Date.now() - 2 * DAY), endsAt: new Date(Date.now() - DAY) });

    const late = await rental(renter, id).expect(200);
    expect(late.body.status).toBe('OVERDUE');
    const listed = await request(server()).get('/api/shops/mine/requests').set(owner.auth).expect(200);
    expect(listed.body.find((r: { id: string }) => r.id === id).rentalStatus).toBe('OVERDUE');

    // An overdue rental can still be received, returned and completed.
    expect((await step(renter, id, 'receive').expect(200)).body.status).toBe('OVERDUE');
    expect((await step(owner, id, 'return').expect(200)).body.status).toBe('COMPLETED');
  });

  it('has no rental before the request is accepted', async () => {
    const id = (await request(server()).post('/api/rental-requests').set(renter.auth).send({ itemId, startsAt: at(50), endsAt: at(51) }).expect(201)).body.id as string;
    await rental(renter, id).expect(404);
    await step(owner, id, 'handover').expect(409);
    await request(server()).post(`/api/rental-requests/${id}/cancel`).set(renter.auth).expect(200);
  });
});
