import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

const DAY = 86_400_000;
const at = (fromDays: number) => {
  const d = new Date(Date.now() + fromDays * DAY);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
};

/** The fields a proposal may carry, taken from a version the API returned. */
const editable = (v: Record<string, unknown>) => ({
  startsAt: v['startsAt'],
  endsAt: v['endsAt'],
  rentalRate: v['rentalRate'],
  rateUnit: v['rateUnit'],
  depositTerms: v['depositTerms'],
  meetingArrangement: v['meetingArrangement'],
  conditionNotes: v['conditionNotes'],
  returnArrangement: v['returnArrangement'],
  terms: v['terms'],
});

describe('Agreements (e2e)', () => {
  let app: INestApplication;
  let owner: TestAccount;
  let renter: TestAccount;
  let other: TestAccount;
  let itemId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const agreement = (account: TestAccount, id: string) => request(server()).get(`/api/rental-requests/${id}/agreement`).set(account.auth);
  const ack = (account: TestAccount, id: string, version: number) =>
    request(server()).post(`/api/rental-requests/${id}/agreement/acknowledge`).set(account.auth).send({ version });
  const revise = (account: TestAccount, id: string, body: Record<string, unknown>) => request(server()).post(`/api/rental-requests/${id}/agreement`).set(account.auth).send(body);

  /** A request for the item, accepted by the owner. */
  const accepted = async (renterAccount: TestAccount, fromDays: number, days = 2) => {
    const id = (
      await request(server())
        .post('/api/rental-requests')
        .set(renterAccount.auth)
        .send({ itemId, startsAt: at(fromDays), endsAt: at(fromDays + days) })
        .expect(201)
    ).body.id as string;
    await request(server()).post(`/api/rental-requests/${id}/accept`).set(owner.auth).expect(200);
    return id;
  };

  beforeAll(async () => {
    app = await createApp();
    [owner, renter, other] = [await signUp(app), await signUp(app), await signUp(app)];
    emails.push(owner.email, renter.email, other.email);
    await request(server()).post('/api/shops').set(owner.auth).send(SHOP_BODY).expect(201);
    const category = (await request(server()).get('/api/categories').expect(200)).body[0] as { id: string };
    itemId = (
      await request(server())
        .post('/api/shops/mine/items')
        .set(owner.auth)
        .send({
          name: 'Drone',
          description: 'A drone for the agreement tests.',
          categoryId: category.id,
          rentalRate: '1200',
          rateUnit: 'day',
          depositAmount: '5000',
          conditions: ['Fly only in open areas'],
          status: 'active',
        })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('drafts version 1 from the request and item when the owner accepts', async () => {
    const id = await accepted(renter, 3);
    const res = await agreement(renter, id).expect(200);
    expect(res.body).toMatchObject({
      status: 'AGREEMENT_PENDING',
      confirmed: false,
      canRevise: true,
      role: 'renter',
      current: {
        version: 1,
        rentalRate: '1200.00',
        rateUnit: 'day',
        units: 2,
        estimatedTotal: '2400.00',
        depositTerms: '₱5,000.00 refundable deposit',
        conditionNotes: 'Fly only in open areas',
        proposedBy: 'system',
        renterAckAt: null,
        ownerAckAt: null,
      },
      history: [],
    });
    const listed = await request(server()).get('/api/rental-requests/mine').set(renter.auth).expect(200);
    expect(listed.body.find((r: { id: string }) => r.id === id).rentalStatus).toBe('AGREEMENT_PENDING');
    await agreement(other, id).expect(404);
    await request(server()).post(`/api/rental-requests/${id}/cancel`).set(renter.auth).expect(200);
  });

  it('is confirmed only when both sides agree to the same version, recording when', async () => {
    const id = await accepted(renter, 10);
    const afterRenter = await ack(renter, id, 1).expect(200);
    expect(afterRenter.body.current.renterAckAt).not.toBeNull();
    expect(afterRenter.body).toMatchObject({ confirmed: false, status: 'AGREEMENT_PENDING' });
    // Agreeing twice keeps the first time.
    expect((await ack(renter, id, 1).expect(200)).body.current.renterAckAt).toBe(afterRenter.body.current.renterAckAt);

    const done = await ack(owner, id, 1).expect(200);
    expect(done.body).toMatchObject({ confirmed: true, status: 'AGREEMENT_CONFIRMED' });
    expect(done.body.current.ownerAckAt).not.toBeNull();
    await ack(other, id, 1).expect(404);
    await ack(renter, id, 2).expect(409);
  });

  it('keeps earlier versions and asks both sides again after a change', async () => {
    const id = await accepted(renter, 20);
    await ack(renter, id, 1).expect(200);
    await ack(owner, id, 1).expect(200);

    const base = (await agreement(owner, id).expect(200)).body.current;
    const changed = await revise(owner, id, {
      startsAt: base.startsAt,
      endsAt: base.endsAt,
      rentalRate: '1000',
      rateUnit: 'day',
      depositTerms: base.depositTerms,
      meetingArrangement: '  Meet at the shop, 9:00 AM  ',
      conditionNotes: base.conditionNotes,
    }).expect(200);
    expect(changed.body).toMatchObject({
      status: 'AGREEMENT_PENDING',
      confirmed: false,
      current: { version: 2, rentalRate: '1000.00', estimatedTotal: '2000.00', meetingArrangement: 'Meet at the shop, 9:00 AM', proposedBy: 'owner', renterAckAt: null, ownerAckAt: null },
    });
    // Version 1 and both of its acknowledgments are still on record.
    expect(changed.body.history).toHaveLength(1);
    expect(changed.body.history[0].renterAckAt).not.toBeNull();
    expect(changed.body.history[0].ownerAckAt).not.toBeNull();

    // An agreement to the old version no longer counts.
    const stale = await ack(renter, id, 1).expect(409);
    expect(stale.body.message).toMatch(/version 2/);
    // Proposing the same details again is refused.
    await revise(renter, id, editable(changed.body.current)).expect(409);
    await ack(renter, id, 2).expect(200);
    expect((await ack(owner, id, 2).expect(200)).body.confirmed).toBe(true);
  });

  it('holds the agreed dates, not the requested ones', async () => {
    const id = await accepted(renter, 40, 2);
    const current = (await agreement(renter, id).expect(200)).body.current;
    await revise(renter, id, { ...editable(current), startsAt: at(45), endsAt: at(47) }).expect(200);
    // The original dates are free again; the new ones are taken.
    const freed = await request(server()).post('/api/rental-requests').set(other.auth).send({ itemId, startsAt: at(40), endsAt: at(42) }).expect(201);
    await request(server()).post(`/api/rental-requests/${freed.body.id}/cancel`).set(other.auth).expect(200);
    await request(server()).post('/api/rental-requests').set(other.auth).send({ itemId, startsAt: at(46), endsAt: at(48) }).expect(409);
    // And a change cannot move onto another accepted rental's dates.
    const second = await accepted(other, 60);
    const mine = (await agreement(renter, id).expect(200)).body.current;
    expect((await revise(renter, id, { ...editable(mine), startsAt: at(60), endsAt: at(61) }).expect(409)).body.message).toMatch(/already booked/);
    await request(server()).post(`/api/rental-requests/${second}/cancel`).set(other.auth).expect(200);
  });

  it('validates proposed details', async () => {
    const id = await accepted(renter, 80);
    const current = (await agreement(renter, id).expect(200)).body.current;
    await revise(renter, id, { ...editable(current), endsAt: current.startsAt }).expect(400);
    await revise(renter, id, { ...editable(current), startsAt: at(-1) }).expect(400);
    await revise(renter, id, { ...editable(current), rentalRate: '0' }).expect(400);
    await revise(renter, id, { ...editable(current), rateUnit: 'year' }).expect(400);
    await revise(renter, id, { ...editable(current), terms: 'x'.repeat(2001) }).expect(400);
  });

  it('ends with the request when it is cancelled, and stays read-only', async () => {
    const id = await accepted(renter, 100);
    await request(server()).post(`/api/rental-requests/${id}/cancel`).set(owner.auth).expect(200);
    const res = await agreement(renter, id).expect(200);
    expect(res.body).toMatchObject({ status: 'CANCELLED', canRevise: false });
    await ack(renter, id, 1).expect(409);
    await revise(renter, id, { ...editable(res.body.current), terms: 'New terms' }).expect(409);
  });

  it('drafts the agreement on first view for a request accepted before agreements existed', async () => {
    const id = await accepted(renter, 120);
    await db.orm.public.RentalAgreement.where({ rentalRequestId: id }).deleteAll();
    await db.orm.public.Rental.where({ rentalRequestId: id }).deleteAll();
    expect((await agreement(owner, id).expect(200)).body.current.version).toBe(1);
    // A request that was never accepted has none.
    const pending = await request(server()).post('/api/rental-requests').set(other.auth).send({ itemId, startsAt: at(130), endsAt: at(131) }).expect(201);
    await agreement(other, pending.body.id).expect(404);
  });
});
