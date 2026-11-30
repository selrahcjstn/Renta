import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Email } from '../src/modules/mail/layout.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { MESSAGE_DELAY_MS, NotificationEmailService } from '../src/modules/notifications/notification-email.service.js';
import { NotificationsService, type NewNotification } from '../src/modules/notifications/notifications.service.js';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

describe('Event emails (e2e)', () => {
  let app: INestApplication;
  let sent: Email[];
  let failFor: string | null;
  let owner: TestAccount;
  let shopId: string;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const later = () => new Date(Date.now() + MESSAGE_DELAY_MS + 60_000);
  const userId = async (account: TestAccount) => (await db.orm.public.User.where({ email: account.email }).first())!.id;
  const row = async (id: string) => (await db.orm.public.Notification.where({ id }).first())!;
  const to = (account: TestAccount) => sent.filter((e) => e.to === account.email);
  const account = async (name: string) => {
    const created = await signUp(app, name);
    emails.push(created.email);
    return created;
  };
  /** Makes one notification the way the app does, and returns its id. */
  const notify = async (account: TestAccount, n: Omit<NewNotification, 'userId'>) => {
    const id = await userId(account);
    await app.get(NotificationsService).notify(db, [{ ...n, userId: id }]);
    return (await db.orm.public.Notification.where({ userId: id }).orderBy((x) => x.createdAt.desc()).first())!.id;
  };
  /** Runs the job until this notification is handled; other suites' rows may be queued ahead of it. */
  const runUntilHandled = async (id: string, now = new Date()) => {
    for (let i = 0; i < 20 && (await row(id)).emailStatus === 'pending'; i++) await app.get(NotificationEmailService).sendPending(now);
    return row(id);
  };
  /** A renter's first message to the shop, and the owner's notification for it. */
  const firstMessage = async (renter: TestAccount) => {
    const conversation = (await request(server()).post('/api/conversations').set(renter.auth).send({ shopId }).expect(200)).body.id as string;
    await request(server()).post(`/api/conversations/${conversation}/messages`).set(renter.auth).send({ body: 'Is the camera free on Saturday?' }).expect(201);
    const notification = await db.orm.public.Notification.where({ userId: await userId(owner), link: `/app/messages/${conversation}` }).first();
    return { conversation, notificationId: notification!.id };
  };

  beforeAll(async () => {
    app = await createApp();
    vi.spyOn(app.get(MailService), 'send').mockImplementation(async (email) => {
      if (email.to === failFor) throw new Error('SMTP is down');
      sent.push(email);
    });
    owner = await account('Olivia Owner');
    shopId = (await request(server()).post('/api/shops').set(owner.auth).send({ ...SHOP_BODY, name: 'Email Test Rentals' }).expect(201)).body.id;
  });
  beforeEach(() => {
    sent = [];
    failFor = null;
  });
  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('emails a request notification once, in the shared design, with a link back to the app', async () => {
    const link = `/app/rentals/${randomUUID()}`;
    const id = await notify(owner, { type: 'request.created', title: 'New request for Canon EOS 250D', body: 'Rafael wants it from Dec 6 to Dec 8.', link });
    expect((await row(id)).emailStatus).toBe('pending');

    const handled = await runUntilHandled(id);
    expect(handled).toMatchObject({ emailStatus: 'sent', emailAttempts: 1, emailedAt: expect.any(Date) });
    expect(to(owner)).toHaveLength(1);
    expect(to(owner)[0]).toMatchObject({ subject: 'New request for Canon EOS 250D' });
    expect(to(owner)[0]!.text).toContain('Hi Olivia,');
    expect(to(owner)[0]!.text).toContain('Rafael wants it from Dec 6 to Dec 8.');
    expect(to(owner)[0]!.text).toContain(`View request: http://localhost:5173${link}`);
    expect(to(owner)[0]!.text).toContain('because you get emails about rental requests');

    await app.get(NotificationEmailService).sendPending();
    expect(to(owner)).toHaveLength(1);
  });

  it('keeps in-app-only notifications out of email', async () => {
    const id = await notify(owner, { type: 'review.received', title: 'New review' });
    expect((await row(id)).emailStatus).toBe('none');
  });

  it('skips the kinds a person turned off, and accounts that cannot sign in', async () => {
    const renter = await account('Rafael dela Cruz');
    const res = await request(server()).patch('/api/users/me/email-notifications').set(renter.auth).send({ requests: false }).expect(200);
    expect(res.body.emailNotifications).toEqual({ requests: false, agreements: true, reminders: true, messages: true });
    await request(server()).patch('/api/users/me/email-notifications').set(renter.auth).send({ messages: 'no' }).expect(400);
    await request(server()).patch('/api/users/me/email-notifications').send({ requests: true }).expect(401);
    expect((await request(server()).get('/api/auth/me').set(renter.auth).expect(200)).body.emailNotifications.requests).toBe(false);

    const off = await notify(renter, { type: 'request.accepted', title: 'Email Test Rentals accepted your request' });
    expect((await runUntilHandled(off)).emailStatus).toBe('skipped');
    const on = await notify(renter, { type: 'agreement.confirmed', title: 'Agreement confirmed' });
    expect((await runUntilHandled(on)).emailStatus).toBe('sent');

    await db.orm.public.User.where({ email: renter.email }).update({ status: 'suspended' });
    const suspended = await notify(renter, { type: 'rental.overdue', title: 'Camera is overdue' });
    expect((await runUntilHandled(suspended)).emailStatus).toBe('skipped');
    expect(to(renter).map((e) => e.subject)).toEqual(['Agreement confirmed']);
  });

  it('emails a message only when it is still unread 15 minutes later, at most once an hour per conversation', async () => {
    const renter = await account('Mia Santos');
    const { conversation, notificationId } = await firstMessage(renter);
    await app.get(NotificationEmailService).sendPending();
    expect((await row(notificationId)).emailStatus).toBe('pending');

    expect((await runUntilHandled(notificationId, later())).emailStatus).toBe('sent');
    expect(to(owner)[0]).toMatchObject({ subject: 'New message from Mia Santos' });
    expect(to(owner)[0]!.text).toContain(`Reply: http://localhost:5173/app/messages/${conversation}`);

    // Reading the notification lets a new one be made for the next message; it isn't emailed within the hour.
    await request(server()).post(`/api/notifications/${notificationId}/read`).set(owner.auth).expect(204);
    await request(server()).post(`/api/conversations/${conversation}/messages`).set(renter.auth).send({ body: 'Hello again' }).expect(201);
    const second = await db.orm.public.Notification.where({ userId: await userId(owner), link: `/app/messages/${conversation}` }).where((n) => n.readAt.isNull()).first();
    expect((await runUntilHandled(second!.id, later())).emailStatus).toBe('skipped');
    expect(to(owner)).toHaveLength(1);
  });

  it("doesn't email a message the person already read in the app", async () => {
    const renter = await account('Leo Garcia');
    const { conversation, notificationId } = await firstMessage(renter);
    await request(server()).post(`/api/conversations/${conversation}/read`).set(owner.auth).expect(204);
    expect((await runUntilHandled(notificationId, later())).emailStatus).toBe('skipped');
    expect(to(owner)).toHaveLength(0);
  });

  it('tries a failed email three times, then marks it failed', async () => {
    failFor = owner.email;
    const id = await notify(owner, { type: 'rental.due_soon', title: 'Camera is due back soon' });
    expect(await runUntilHandled(id)).toMatchObject({ emailStatus: 'failed', emailAttempts: 3, emailedAt: null });
  });
});
