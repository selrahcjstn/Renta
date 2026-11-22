import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { RentalsService } from '../src/modules/requests/rentals.service.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, sharedCategory, signUp, type TestAccount } from './helpers.js';

const DAY = 86_400_000;
const at = (fromDays: number) => {
  const d = new Date(Date.now() + fromDays * DAY);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
};

interface Note {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
}

describe('Notifications (e2e)', () => {
  let app: INestApplication;
  let owner: TestAccount;
  let renter: TestAccount;
  let itemId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const list = async (account: TestAccount) => (await request(server()).get('/api/notifications').set(account.auth).expect(200)).body as { notifications: Note[]; hasMore: boolean; unread: number };
  const types = async (account: TestAccount) => (await list(account)).notifications.map((n) => n.type);
  const post = (account: TestAccount, path: string, body?: object) => request(server()).post(`/api/${path}`).set(account.auth).send(body);

  beforeAll(async () => {
    app = await createApp();
    owner = await signUp(app, 'Olivia Owner');
    renter = await signUp(app, 'Rafael Renter');
    emails.push(owner.email, renter.email);
    await request(server()).post('/api/shops').set(owner.auth).send(SHOP_BODY).expect(201);
    const category = await sharedCategory();
    itemId = (
      await request(server())
        .post('/api/shops/mine/items')
        .set(owner.auth)
        .send({ name: 'Kayak', description: 'A kayak for the notification tests.', categoryId: category.id, rentalRate: '700', rateUnit: 'day', status: 'active' })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('needs a signed-in user', async () => {
    await request(server()).get('/api/notifications').expect(401);
  });

  it('tells each side about every step of a rental, linking to it', async () => {
    const id = (await post(renter, 'rental-requests', { itemId, startsAt: at(3), endsAt: at(4) }).expect(201)).body.id as string;
    const first = (await list(owner)).notifications[0]!;
    expect(first).toMatchObject({ type: 'request.created', title: 'New request for Kayak', link: `/app/rentals/${id}`, readAt: null });
    expect(first.body).toContain('Rafael Renter');

    await post(owner, `rental-requests/${id}/accept`).expect(200);
    expect((await list(renter)).notifications[0]).toMatchObject({ type: 'request.accepted', title: `${SHOP_BODY.name} accepted your request` });

    await post(renter, `rental-requests/${id}/agreement/acknowledge`, { version: 1 }).expect(200);
    await post(owner, `rental-requests/${id}/agreement/acknowledge`, { version: 1 }).expect(200);
    expect((await types(renter))[0]).toBe('agreement.confirmed');
    expect((await types(owner))[0]).toBe('agreement.confirmed');

    await post(owner, `rental-requests/${id}/rental/handover`).expect(200);
    await post(renter, `rental-requests/${id}/rental/receive`).expect(200);
    await post(renter, `rental-requests/${id}/rental/acknowledge-return`).expect(200);
    await post(owner, `rental-requests/${id}/rental/return`).expect(200);

    expect(await types(renter)).toEqual(['rental.completed', 'rental.handover', 'agreement.confirmed', 'request.accepted']);
    expect(await types(owner)).toEqual(['rental.return_confirmed', 'rental.received', 'agreement.confirmed', 'request.created']);
    // Nobody is told about their own actions.
    expect((await list(renter)).notifications.every((n) => !n.title.startsWith('Rafael'))).toBe(true);
  });

  it('tells the other side about rejections, cancellations and proposed changes', async () => {
    const rejected = (await post(renter, 'rental-requests', { itemId, startsAt: at(10), endsAt: at(11) }).expect(201)).body.id as string;
    await post(owner, `rental-requests/${rejected}/reject`).expect(200);
    expect((await types(renter))[0]).toBe('request.rejected');

    const id = (await post(renter, 'rental-requests', { itemId, startsAt: at(20), endsAt: at(21) }).expect(201)).body.id as string;
    await post(owner, `rental-requests/${id}/accept`).expect(200);
    const current = (await request(server()).get(`/api/rental-requests/${id}/agreement`).set(owner.auth).expect(200)).body.current;
    await post(owner, `rental-requests/${id}/agreement`, {
      startsAt: current.startsAt,
      endsAt: current.endsAt,
      rentalRate: '650',
      rateUnit: 'day',
      meetingArrangement: 'At the river dock',
    }).expect(200);
    expect((await list(renter)).notifications[0]).toMatchObject({ type: 'agreement.revised', body: 'Version 2 for Kayak needs your agreement.' });

    await post(renter, `rental-requests/${id}/cancel`).expect(200);
    expect((await list(owner)).notifications[0]).toMatchObject({ type: 'request.cancelled', title: 'Rafael Renter cancelled the request' });
  });

  it('sends one unread message notification per thread, however many messages arrive', async () => {
    const thread = (await post(renter, 'conversations', { itemId }).expect(200)).body.id as string;
    await post(renter, `conversations/${thread}/messages`, { body: 'Hi! Is the kayak free?' }).expect(201);
    await post(renter, `conversations/${thread}/messages`, { body: 'Also, do you have paddles?' }).expect(201);
    const forThread = (await list(owner)).notifications.filter((n) => n.link === `/app/messages/${thread}`);
    expect(forThread).toHaveLength(1);
    expect(forThread[0]).toMatchObject({ type: 'message.received', title: 'New message from Rafael Renter', body: 'Hi! Is the kayak free?' });

    // Once read, the next message notifies again.
    await post(owner, `notifications/${forThread[0]!.id}/read`).expect(204);
    await post(renter, `conversations/${thread}/messages`, { body: 'Thanks!' }).expect(201);
    expect((await list(owner)).notifications.filter((n) => n.link === `/app/messages/${thread}`)).toHaveLength(2);
  });

  it('reminds both sides before the return, and warns once when it is overdue', async () => {
    const id = (await post(renter, 'rental-requests', { itemId, startsAt: at(40), endsAt: at(41) }).expect(201)).body.id as string;
    await post(owner, `rental-requests/${id}/accept`).expect(200);
    for (const account of [renter, owner]) await post(account, `rental-requests/${id}/agreement/acknowledge`, { version: 1 }).expect(200);
    await post(owner, `rental-requests/${id}/rental/handover`).expect(200);

    const rentals = app.get(RentalsService);
    // Due in a few hours.
    await db.orm.public.RentalAgreement.where({ rentalRequestId: id }).update({ startsAt: new Date(Date.now() - DAY), endsAt: new Date(Date.now() + 3 * 3_600_000) });
    await rentals.remindDueSoon();
    await rentals.remindDueSoon();
    expect((await types(renter)).filter((t) => t === 'rental.due_soon')).toHaveLength(1);
    expect((await types(owner)).filter((t) => t === 'rental.due_soon')).toHaveLength(1);

    // Now past due: reading it flags it, and asking again does not warn twice.
    await db.orm.public.RentalAgreement.where({ rentalRequestId: id }).update({ endsAt: new Date(Date.now() - 3_600_000) });
    await request(server()).get(`/api/rental-requests/${id}/rental`).set(renter.auth).expect(200);
    await request(server()).get(`/api/rental-requests/${id}/rental`).set(owner.auth).expect(200);
    expect((await types(renter)).filter((t) => t === 'rental.overdue')).toHaveLength(1);
    expect((await types(owner)).filter((t) => t === 'rental.overdue')).toHaveLength(1);
    await post(owner, `rental-requests/${id}/rental/return`).expect(200);
  });

  it('counts unread, marks read, and keeps each list private', async () => {
    const before = await list(owner);
    expect(before.unread).toBeGreaterThan(0);
    expect((await request(server()).get('/api/notifications/unread').set(owner.auth).expect(200)).body.count).toBe(before.unread);

    // Someone else's notification cannot be marked read.
    const renterNote = (await list(renter)).notifications[0]!;
    await post(owner, `notifications/${renterNote.id}/read`).expect(404);

    await post(owner, 'notifications/read-all').expect(204);
    const after = await list(owner);
    expect(after.unread).toBe(0);
    expect(after.notifications.every((n) => n.readAt !== null)).toBe(true);
    expect((await list(renter)).unread).toBeGreaterThan(0);
  });

  it('pages through older notifications, newest first', async () => {
    const reader = await signUp(app);
    emails.push(reader.email);
    const user = (await db.orm.public.User.where({ email: reader.email.toLowerCase() }).first())!;
    for (let i = 1; i <= 25; i++) {
      await db.orm.public.Notification.create({ userId: user.id, type: 'request.created', title: `Note ${i}`, createdAt: new Date(Date.now() - (25 - i) * 1000) });
    }
    const first = await list(reader);
    expect(first.notifications).toHaveLength(20);
    expect(first.notifications[0]!.title).toBe('Note 25');
    expect(first).toMatchObject({ hasMore: true, unread: 25 });
    const older = (await request(server()).get('/api/notifications').query({ before: first.notifications.at(-1)!.id }).set(reader.auth).expect(200)).body;
    expect(older.notifications.map((n: Note) => n.title)).toEqual(['Note 5', 'Note 4', 'Note 3', 'Note 2', 'Note 1']);
    expect(older.hasMore).toBe(false);
    await request(server()).get('/api/notifications').query({ before: 'nope' }).set(reader.auth).expect(400);
  });
});
