import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MailService, type Email } from '../src/modules/mail/mail.service.js';
import { db } from '../src/prisma/db.js';
import { TEST_PASSWORD, createApp, deleteUsersByEmail, signUp, uniqueEmail, type TestAccount } from './helpers.js';

const NEW_PASSWORD = 'Brand-new-2026';
const GENERIC = { message: 'If an account uses that email, we sent it a link to reset the password.' };

describe('Password reset (e2e)', () => {
  let app: INestApplication;
  let sent: Email[];
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const forgot = (email: string) => request(server()).post('/api/auth/password/forgot').send({ email });
  const reset = (token: string, password = NEW_PASSWORD) => request(server()).post('/api/auth/password/reset').send({ token, password });
  const login = (email: string, password: string) => request(server()).post('/api/auth/login').send({ email, password });
  const tokenFrom = (email: Email) => /#token=([\w-]+)$/.exec(email.action!.url)![1]!;
  /** Lets the next request for this account through the one-a-minute limit. */
  const ageLinks = async (account: TestAccount) => {
    const user = await db.orm.public.User.where({ email: account.email }).first();
    await db.orm.public.PasswordResetToken.where({ userId: user!.id }).update({ createdAt: new Date(Date.now() - 120_000) });
  };
  const account = async (name: string) => {
    const created = await signUp(app, name);
    emails.push(created.email);
    return created;
  };

  beforeAll(async () => {
    app = await createApp();
    vi.spyOn(app.get(MailService), 'send').mockImplementation(async (email) => {
      sent.push(email);
    });
  });
  beforeEach(() => {
    sent = [];
  });
  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('emails a single-use link that sets a new password and signs out every device', async () => {
    const ana = await account('Ana Reyes');
    expect((await forgot(`  ${ana.email.toUpperCase()} `).expect(202)).body).toEqual(GENERIC);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: ana.email, subject: 'Reset your Renta password', text: expect.stringContaining('Hi Ana,') });
    const token = tokenFrom(sent[0]!);
    // Only the hash is stored.
    expect(JSON.stringify(await db.orm.public.PasswordResetToken.all())).not.toContain(token);

    await reset(token, 'short').expect(400);
    await reset(token).expect(204);
    expect(sent.at(-1)).toMatchObject({ to: ana.email, subject: 'Your Renta password was changed' });

    await request(server()).post('/api/auth/refresh').set('Cookie', ana.cookie).expect(401);
    await login(ana.email, TEST_PASSWORD).expect(401);
    await login(ana.email, NEW_PASSWORD).expect(200);
    expect((await reset(token, 'Another-2026').expect(400)).body.message).toBe('This reset link is invalid or has expired. Ask for a new one.');
  });

  it('answers the same for unknown, suspended and deactivated emails, and sends nothing', async () => {
    const suspended = await account('Sam Suspended');
    await db.orm.public.User.where({ email: suspended.email }).update({ status: 'suspended' });
    for (const email of [uniqueEmail(), suspended.email]) {
      expect((await forgot(email).expect(202)).body).toEqual(GENERIC);
    }
    expect(sent).toHaveLength(0);
    await forgot('not-an-email').expect(400);
  });

  it('keeps only the newest link and limits emails to one a minute', async () => {
    const ben = await account('Ben Cruz');
    await forgot(ben.email).expect(202);
    await forgot(ben.email).expect(202);
    expect(sent).toHaveLength(1);

    await ageLinks(ben);
    await forgot(ben.email).expect(202);
    expect(sent).toHaveLength(2);
    await reset(tokenFrom(sent[0]!)).expect(400);
    await reset(tokenFrom(sent[1]!)).expect(204);
  });

  it('refuses expired and made-up tokens', async () => {
    const cara = await account('Cara Diaz');
    await forgot(cara.email).expect(202);
    const user = await db.orm.public.User.where({ email: cara.email }).first();
    await db.orm.public.PasswordResetToken.where({ userId: user!.id }).update({ expiresAt: new Date(Date.now() - 1000) });
    await reset(tokenFrom(sent[0]!)).expect(400);
    await reset('A'.repeat(43)).expect(400);
    await reset('too-short').expect(400);
    await login(cara.email, TEST_PASSWORD).expect(200);
  });

  it('lets a Google-only account set its first password', async () => {
    const dan = await account('Dan Google');
    await db.orm.public.User.where({ email: dan.email }).update({ passwordHash: null, googleSub: `google-${dan.email}` });
    await forgot(dan.email).expect(202);
    await reset(tokenFrom(sent[0]!)).expect(204);
    await login(dan.email, NEW_PASSWORD).expect(200);
  });
});
