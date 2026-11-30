import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { env } from '../src/config/env.js';
import type { Email } from '../src/modules/mail/layout.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { db } from '../src/prisma/db.js';
import { TEST_PASSWORD, createApp, deleteUsersByEmail, deviceCookie, signUp, type TestAccount } from './helpers.js';

const WRONG_CODE = 'That code is wrong or has expired. Check the newest email from Renta, or sign in again.';
const CHROME_ON_WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

describe('Sign-in code on new browsers (e2e)', () => {
  let app: INestApplication;
  let sent: Email[];
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const login = (account: TestAccount, cookie = '') =>
    request(server()).post('/api/auth/login').set('Cookie', cookie).set('User-Agent', CHROME_ON_WINDOWS).send({ email: account.email, password: TEST_PASSWORD });
  const verify = (challengeId: string, code: string) => request(server()).post('/api/auth/login/verify').send({ challengeId, code });
  const resend = (challengeId: string) => request(server()).post('/api/auth/login/resend').send({ challengeId });
  const codeFrom = (email: Email) => /^(\d{6}) is your Renta sign-in code$/.exec(email.subject)![1]!;
  const otherCode = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');
  const userId = async (account: TestAccount) => (await db.orm.public.User.where({ email: account.email }).first())!.id;
  /** Lets the next email for this account through the one-a-minute limit. */
  const ageCodes = async (account: TestAccount) => {
    await db.orm.public.SignInChallenge.where({ userId: await userId(account) }).updateAll({ createdAt: new Date(Date.now() - 120_000) });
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

  it('signs a remembered browser straight in and emails a code to a new one', async () => {
    const ana = await account('Ana Reyes');
    await login(ana, ana.device).expect(200);
    expect(sent).toHaveLength(0);

    const res = await login(ana).expect(202);
    expect(res.body).toEqual({ codeRequired: true, challengeId: expect.any(String) });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: ana.email, text: expect.stringContaining('from Chrome on Windows') });
    const code = codeFrom(sent[0]!);
    expect(JSON.stringify(await db.orm.public.SignInChallenge.where({ userId: await userId(ana) }).all())).not.toContain(`"${code}"`);

    const signedIn = await verify(res.body.challengeId, code).expect(200);
    expect(signedIn.body).toMatchObject({ accessToken: expect.any(String), user: { email: ana.email } });
    const device = deviceCookie(signedIn);
    expect(String(signedIn.headers['set-cookie'])).toMatch(/renta_device=[\w-]{43}; Path=\/api\/auth; Expires=[^;]+; HttpOnly; SameSite=Strict/);
    // Only the hash of the cookie is stored.
    expect(JSON.stringify(await db.orm.public.TrustedDevice.all())).not.toContain(device.split('=')[1]);

    // The code works once; the browser is remembered now.
    expect((await verify(res.body.challengeId, code).expect(400)).body.message).toBe(WRONG_CODE);
    await login(ana, device).expect(200);
    expect(sent).toHaveLength(1);
  });

  it('ends a code after five wrong tries', async () => {
    const ben = await account('Ben Cruz');
    const { challengeId } = (await login(ben).expect(202)).body;
    const code = codeFrom(sent[0]!);
    for (let i = 0; i < 5; i++) {
      expect((await verify(challengeId, otherCode(code)).expect(400)).body.message).toBe(WRONG_CODE);
    }
    await verify(challengeId, code).expect(400);
  });

  it('refuses an expired code, and a browser whose time is up', async () => {
    const cara = await account('Cara Diaz');
    const { challengeId } = (await login(cara).expect(202)).body;
    await db.orm.public.SignInChallenge.where({ id: challengeId }).update({ expiresAt: new Date(Date.now() - 1000) });
    await verify(challengeId, codeFrom(sent[0]!)).expect(400);

    await db.orm.public.TrustedDevice.where({ userId: await userId(cara) }).update({ expiresAt: new Date(Date.now() - 1000) });
    await login(cara, cara.device).expect(202);
  });

  it("doesn't let one account's remembered browser skip another account's code", async () => {
    const dan = await account('Dan Lim');
    const eve = await account('Eve Santos');
    await login(eve, dan.device).expect(202);
  });

  it('reuses the open code for a minute, then sends a new one that replaces it', async () => {
    const fay = await account('Fay Tan');
    const first = (await login(fay).expect(202)).body.challengeId as string;
    expect((await login(fay).expect(202)).body.challengeId).toBe(first);
    expect(sent).toHaveLength(1);
    expect((await resend(first).expect(429)).body.message).toBe('Wait a minute before asking for a new code.');

    await ageCodes(fay);
    const second = (await resend(first).expect(202)).body.challengeId as string;
    expect(second).not.toBe(first);
    expect(sent).toHaveLength(2);
    await verify(first, codeFrom(sent[0]!)).expect(400);
    await resend(first).expect(400);
    await verify(second, codeFrom(sent[1]!)).expect(200);
  });

  it('sends at most five codes an hour, then keeps pointing at the newest', async () => {
    const gil = await account('Gil Ramos');
    let last = '';
    for (let i = 0; i < 5; i++) {
      await ageCodes(gil);
      last = (await login(gil).expect(202)).body.challengeId as string;
    }
    expect(sent).toHaveLength(5);
    await ageCodes(gil);
    expect((await login(gil).expect(202)).body.challengeId).toBe(last);
    await resend(last).expect(429);
    expect(sent).toHaveLength(5);
  });

  it('signs straight in when development turns sign-in codes off', async () => {
    const hal = await account('Hal Reyes');
    env.signInCodes = false;
    try {
      await login(hal).expect(200);
    } finally {
      env.signInCodes = true;
    }
    expect(sent).toHaveLength(0);
    await login(hal).expect(202);
  });

  it('checks the shape of what it is sent', async () => {
    await verify('not-a-uuid', '123456').expect(400);
    await verify('6f1c5a4e-0000-4000-8000-000000000000', '12345').expect(400);
    expect((await verify('6f1c5a4e-0000-4000-8000-000000000000', '123456').expect(400)).body.message).toBe(WRONG_CODE);
    await resend('6f1c5a4e-0000-4000-8000-000000000000').expect(400);
  });
});
