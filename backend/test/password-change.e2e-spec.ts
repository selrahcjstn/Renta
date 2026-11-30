import { createHash } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { env } from '../src/config/env.js';
import type { Email } from '../src/modules/mail/layout.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { db } from '../src/prisma/db.js';
import { TEST_PASSWORD, createApp, deleteUsersByEmail, refreshCookie, signUp, uniqueEmail, type TestAccount } from './helpers.js';

const NEW_PASSWORD = 'Brand-new-2026';
const WRONG_CODE = 'That code is wrong or has expired. Check the newest email from Renta, or send a new code.';

describe('Password change with an emailed code (e2e)', () => {
  let app: INestApplication;
  let sent: Email[];
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const newAccount = async () => {
    const account = await signUp(app);
    emails.push(account.email);
    return account;
  };
  const passwords = { currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD };
  const askCode = (me: TestAccount, body: object = passwords) => request(server()).post('/api/auth/password/code').set(me.auth).send(body);
  const change = (me: TestAccount, body: object, cookie = me.cookie) => request(server()).post('/api/auth/password').set(me.auth).set('Cookie', cookie).send(body);
  const codeFrom = (email: Email) => /^(\d{6}) is your Renta code to change your password$/.exec(email.subject)![1]!;
  const otherCode = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');
  const login = (email: string, password: string, cookie = '') => request(server()).post('/api/auth/login').set('Cookie', cookie).send({ email, password });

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

  it('checks the passwords before emailing a code, and changes nothing until the code is entered', async () => {
    const me = await newAccount();
    const wrong = await askCode(me, { currentPassword: 'Wrong-pass-1', newPassword: NEW_PASSWORD }).expect(400);
    expect(wrong.body.message).toMatch(/current password is incorrect/i);
    expect((await askCode(me, { currentPassword: TEST_PASSWORD, newPassword: TEST_PASSWORD }).expect(400)).body.message).toMatch(/not used here/);
    await askCode(me, { currentPassword: TEST_PASSWORD, newPassword: 'short' }).expect(400);
    expect(sent).toHaveLength(0);

    const res = await askCode(me).set('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36').expect(200);
    expect(res.body).toEqual({ codeRequired: true, challengeId: expect.any(String) });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: me.email, text: expect.stringContaining('from Chrome on Windows') });
    // Only a keyed hash of the code is stored, and the password is the same until the code is entered.
    expect(JSON.stringify(await db.orm.public.SignInChallenge.where({ id: res.body.challengeId }).all())).not.toContain(`"${codeFrom(sent[0]!)}"`);
    await login(me.email, TEST_PASSWORD, me.device).expect(200);
  });

  it('needs the code: without it, or with a wrong one, nothing changes', async () => {
    const me = await newAccount();
    expect((await change(me, passwords).expect(400)).body.message).toBe('Enter the 6-digit code from the email.');
    const { challengeId } = (await askCode(me).expect(200)).body;
    const code = codeFrom(sent[0]!);
    expect((await change(me, { ...passwords, challengeId, code: otherCode(code) }).expect(400)).body.message).toBe(WRONG_CODE);
    // The passwords are checked again with the code.
    await change(me, { currentPassword: 'Wrong-pass-1', newPassword: NEW_PASSWORD, challengeId, code }).expect(400);
    await change(me, { ...passwords, challengeId, code: '12ab56' }).expect(400);
    await login(me.email, TEST_PASSWORD, me.device).expect(200);
  });

  it('changes it with the code, keeps this session and browser, signs out the others and forgets other browsers', async () => {
    const me = await newAccount();
    const otherCookie = refreshCookie(await login(me.email, TEST_PASSWORD, me.device).expect(200));
    const otherBrowser = 'renta_device=' + 'x'.repeat(43);
    await db.orm.public.TrustedDevice.create({
      userId: (await db.orm.public.User.where({ email: me.email }).first())!.id,
      tokenHash: createHash('sha256').update('x'.repeat(43)).digest('hex'),
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    await login(me.email, TEST_PASSWORD, otherBrowser).expect(200);

    const { challengeId } = (await askCode(me).expect(200)).body;
    const code = codeFrom(sent[0]!);
    await change(me, { ...passwords, challengeId, code }, `${me.cookie}; ${me.device}`).expect(200);

    await request(server()).post('/api/auth/refresh').set('Cookie', otherCookie).expect(401);
    await request(server()).post('/api/auth/refresh').set('Cookie', me.cookie).expect(200);
    await login(me.email, TEST_PASSWORD, me.device).expect(401);
    await login(me.email, NEW_PASSWORD, me.device).expect(200);
    await login(me.email, NEW_PASSWORD, otherBrowser).expect(202);
    // The code works once.
    await change(me, { currentPassword: NEW_PASSWORD, newPassword: 'Another-pass-3', challengeId, code }).expect(400);
  });

  it('ends a code after five wrong tries', async () => {
    const me = await newAccount();
    const { challengeId } = (await askCode(me).expect(200)).body;
    const code = codeFrom(sent[0]!);
    for (let i = 0; i < 5; i++) await change(me, { ...passwords, challengeId, code: otherCode(code) }).expect(400);
    expect((await change(me, { ...passwords, challengeId, code }).expect(400)).body.message).toBe(WRONG_CODE);
  }, 20_000); // Every try checks the password hashes again, which is slow on purpose.

  it('refuses an expired code', async () => {
    const me = await newAccount();
    const { challengeId } = (await askCode(me).expect(200)).body;
    await db.orm.public.SignInChallenge.where({ id: challengeId }).update({ expiresAt: new Date(Date.now() - 1000) });
    await change(me, { ...passwords, challengeId, code: codeFrom(sent[0]!) }).expect(400);
  });

  it('never accepts a sign-in code, or another account’s code', async () => {
    const me = await newAccount();
    const signIn = await login(me.email, TEST_PASSWORD).expect(202);
    const signInCode = /^(\d{6}) is your Renta sign-in code$/.exec(sent[0]!.subject)![1]!;
    await change(me, { ...passwords, challengeId: signIn.body.challengeId, code: signInCode }).expect(400);

    const other = await newAccount();
    sent = [];
    const { challengeId } = (await askCode(other, { currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD }).expect(200)).body;
    await change(me, { ...passwords, challengeId, code: codeFrom(sent[0]!) }).expect(400);
    await request(server()).post('/api/auth/password/code/resend').set(me.auth).send({ challengeId }).expect(400);
    // Neither code was used up by the attempts above.
    await request(server()).post('/api/auth/login/verify').send({ challengeId: signIn.body.challengeId, code: signInCode }).expect(200);
  });

  it('resends a new code after a minute, and the old one stops working', async () => {
    const me = await newAccount();
    const { challengeId } = (await askCode(me).expect(200)).body;
    const first = codeFrom(sent[0]!);
    // Asking again within the minute reuses the open code.
    expect((await askCode(me).expect(200)).body.challengeId).toBe(challengeId);
    await request(server()).post('/api/auth/password/code/resend').set(me.auth).send({ challengeId }).expect(429);
    expect(sent).toHaveLength(1);

    await db.orm.public.SignInChallenge.where({ id: challengeId }).update({ createdAt: new Date(Date.now() - 120_000) });
    const resent = await request(server()).post('/api/auth/password/code/resend').set(me.auth).send({ challengeId }).expect(200);
    expect(sent).toHaveLength(2);
    await change(me, { ...passwords, challengeId, code: first }).expect(400);
    await change(me, { ...passwords, challengeId: resent.body.challengeId, code: codeFrom(sent[1]!) }).expect(200);
  });

  it('lets a Google-only account set its first password with a code, without a current one', async () => {
    const email = uniqueEmail();
    emails.push(email);
    const user = await db.orm.public.User.create({ email, passwordHash: null, googleSub: `google-${email}`, role: 'renter' });
    await db.orm.public.UserProfile.create({ userId: user.id, fullName: 'Google User' });
    const token = await new JwtService().signAsync({ sub: user.id }, { secret: env.jwtAccessSecret, algorithm: 'HS256', expiresIn: '5m' });
    const auth = { Authorization: `Bearer ${token}` };

    const { challengeId } = (await request(server()).post('/api/auth/password/code').set(auth).send({ newPassword: 'First-pass-2026' }).expect(200)).body;
    const res = await request(server()).post('/api/auth/password').set(auth).send({ newPassword: 'First-pass-2026', challengeId, code: codeFrom(sent[0]!) }).expect(200);
    expect(res.body.hasPassword).toBe(true);
    // A new browser: the password is right, so a sign-in code is sent.
    await login(email, 'First-pass-2026').expect(202);
  });

  it('needs no code when sign-in codes are off (development only)', async () => {
    const me = await newAccount();
    env.signInCodes = false;
    try {
      expect((await askCode(me).expect(200)).body).toEqual({ codeRequired: false, challengeId: null });
      await change(me, passwords).expect(200);
      expect(sent).toHaveLength(0);
    } finally {
      env.signInCodes = true;
    }
  });

  it('needs a signed-in user', async () => {
    await request(server()).post('/api/auth/password/code').send(passwords).expect(401);
  });
});
