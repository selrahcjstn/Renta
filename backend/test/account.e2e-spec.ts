import { createHash } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { PNG_1X1, TEST_PASSWORD, createApp, deleteUsersByEmail, refreshCookie, signUp, uniqueEmail } from './helpers.js';

describe('Profile and account (e2e)', () => {
  let app: INestApplication;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const newAccount = async () => {
    const account = await signUp(app);
    emails.push(account.email);
    return account;
  };

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  describe('profile', () => {
    it('updates the name and phone, and clears the phone with an empty value', async () => {
      const me = await newAccount();
      const updated = await request(server()).patch('/api/users/me').set(me.auth).send({ fullName: '  Ana R. Santos ', phone: '+63 917 123 4567' }).expect(200);
      expect(updated.body).toMatchObject({ fullName: 'Ana R. Santos', phone: '+63 917 123 4567' });

      const cleared = await request(server()).patch('/api/users/me').set(me.auth).send({ phone: '' }).expect(200);
      expect(cleared.body.phone).toBeNull();
    });

    it('validates the fields and rejects unknown ones', async () => {
      const me = await newAccount();
      await request(server()).patch('/api/users/me').set(me.auth).send({ phone: 'call me' }).expect(400);
      await request(server()).patch('/api/users/me').set(me.auth).send({ fullName: 'A' }).expect(400);
      await request(server()).patch('/api/users/me').set(me.auth).send({ role: 'admin' }).expect(400);
      await request(server()).patch('/api/users/me').set(me.auth).send({}).expect(400);
    });

    it('needs a signed-in user', async () => {
      await request(server()).patch('/api/users/me').send({ fullName: 'Nobody' }).expect(401);
    });
  });

  describe('profile photo', () => {
    it('uploads a photo, serves it cross-origin, and removes it', async () => {
      const me = await newAccount();
      const res = await request(server()).post('/api/users/me/avatar').set(me.auth).attach('file', PNG_1X1, 'me.png').expect(201);
      // Every upload is saved again as WebP, which also drops metadata such as GPS.
      expect(res.body.avatarUrl).toMatch(/^\/uploads\/avatars\/[0-9a-f-]{36}\.webp$/);

      const file = await request(server()).get(res.body.avatarUrl).expect(200);
      expect(file.headers['content-type']).toBe('image/webp');
      expect(file.headers['cross-origin-resource-policy']).toBe('cross-origin');
      expect(file.headers['cache-control']).toBe('public, max-age=31536000, immutable');

      const removed = await request(server()).delete('/api/users/me/avatar').set(me.auth).expect(200);
      expect(removed.body.avatarUrl).toBeNull();
      await request(server()).get(res.body.avatarUrl).expect(404);
    });

    it('refuses files that are not images, whatever their name', async () => {
      const me = await newAccount();
      const res = await request(server())
        .post('/api/users/me/avatar')
        .set(me.auth)
        .attach('file', Buffer.from('<script>alert(1)</script>'), { filename: 'photo.png', contentType: 'image/png' })
        .expect(400);
      expect(res.body.message).toMatch(/JPEG, PNG or WebP/);
      await request(server()).post('/api/users/me/avatar').set(me.auth).expect(400);
    });
  });

  describe('password', () => {
    it('needs the current password', async () => {
      const me = await newAccount();
      const res = await request(server()).post('/api/auth/password').set(me.auth).set('Cookie', me.cookie).send({ currentPassword: 'Wrong-pass-1', newPassword: 'Brand-new-2026' }).expect(400);
      expect(res.body.message).toMatch(/current password is incorrect/i);
      await request(server()).post('/api/auth/password').set(me.auth).send({ newPassword: 'Brand-new-2026' }).expect(400);
    });

    it('changes it, keeps this session and browser, signs out the others and forgets other browsers', async () => {
      const me = await newAccount();
      const login = (password: string, cookie?: string) => request(server()).post('/api/auth/login').set('Cookie', cookie ?? '').send({ email: me.email, password });
      const otherDevice = await login(TEST_PASSWORD, me.device).expect(200);
      const otherCookie = refreshCookie(otherDevice);
      const otherBrowser = 'renta_device=' + 'x'.repeat(43);
      await db.orm.public.TrustedDevice.create({
        userId: (await db.orm.public.User.where({ email: me.email }).first())!.id,
        tokenHash: createHash('sha256').update('x'.repeat(43)).digest('hex'),
        expiresAt: new Date(Date.now() + 86_400_000),
      });
      await login(TEST_PASSWORD, otherBrowser).expect(200);

      await request(server()).post('/api/auth/password').set(me.auth).set('Cookie', `${me.cookie}; ${me.device}`).send({ currentPassword: TEST_PASSWORD, newPassword: 'Brand-new-2026' }).expect(200);

      await request(server()).post('/api/auth/refresh').set('Cookie', otherCookie).expect(401);
      await request(server()).post('/api/auth/refresh').set('Cookie', me.cookie).expect(200);
      await login(TEST_PASSWORD, me.device).expect(401);
      await login('Brand-new-2026', me.device).expect(200);
      await login('Brand-new-2026', otherBrowser).expect(202);
    });

    it('lets a Google-only account set its first password without a current one', async () => {
      const email = uniqueEmail();
      emails.push(email);
      const user = await db.orm.public.User.create({ email, passwordHash: null, googleSub: `google-${email}`, role: 'renter' });
      await db.orm.public.UserProfile.create({ userId: user.id, fullName: 'Google User' });
      const { JwtService } = await import('@nestjs/jwt');
      const { env } = await import('../src/config/env.js');
      const token = await new JwtService().signAsync({ sub: user.id }, { secret: env.jwtAccessSecret, algorithm: 'HS256', expiresIn: '5m' });

      const res = await request(server()).post('/api/auth/password').set('Authorization', `Bearer ${token}`).send({ newPassword: 'First-pass-2026' }).expect(200);
      expect(res.body.hasPassword).toBe(true);
      // A new browser: the password is right, so a sign-in code is sent.
      await request(server()).post('/api/auth/login').send({ email, password: 'First-pass-2026' }).expect(202);
    });
  });

  describe('deactivation', () => {
    it('needs the password, then signs out everywhere and blocks sign-in', async () => {
      const me = await newAccount();
      await request(server()).post('/api/auth/deactivate').set(me.auth).send({ password: 'Wrong-pass-1' }).expect(400);

      const res = await request(server()).post('/api/auth/deactivate').set(me.auth).set('Cookie', me.cookie).send({ password: TEST_PASSWORD }).expect(204);
      expect(String(res.headers['set-cookie'])).toMatch(/refresh_token=;/);

      await request(server()).post('/api/auth/refresh').set('Cookie', me.cookie).expect(401);
      await request(server()).post('/api/auth/login').send({ email: me.email, password: TEST_PASSWORD }).expect(401);
      await request(server()).get('/api/auth/me').set(me.auth).expect(401);
    });

    it('is refused while the user has an open rental request', async () => {
      const me = await newAccount();
      const user = await db.orm.public.User.where({ email: me.email }).first();
      const owner = await newAccount();
      const ownerUser = await db.orm.public.User.where({ email: owner.email }).first();
      const category = (await db.orm.public.Category.where({ slug: 'cameras' }).first()) ??
        (await db.orm.public.Category.create({ name: `E2E ${me.email}`, slug: `e2e-${user!.id}`, icon: 'camera' }));
      const shop = await db.orm.public.ProviderProfile.create({ ownerId: ownerUser!.id, name: 'E2E Shop', providerType: 'individual' });
      const item = await db.orm.public.Item.create({ providerId: shop.id, categoryId: category.id, name: 'E2E Camera', description: 'x', rentalRate: '100.00', rateUnit: 'day', status: 'active' });
      const req = await db.orm.public.RentalRequest.create({ itemId: item.id, renterId: user!.id, startsAt: new Date(Date.now() + 86_400_000), endsAt: new Date(Date.now() + 2 * 86_400_000) });

      try {
        const res = await request(server()).post('/api/auth/deactivate').set(me.auth).send({ password: TEST_PASSWORD }).expect(409);
        expect(res.body.message).toMatch(/open rental requests/);
        // The owner of the requested item cannot leave either.
        await request(server()).post('/api/auth/deactivate').set(owner.auth).send({ password: TEST_PASSWORD }).expect(409);
      } finally {
        await db.orm.public.RentalRequest.where({ id: req.id }).deleteAll();
        await db.orm.public.Item.where({ id: item.id }).deleteAll();
        await db.orm.public.ProviderProfile.where({ id: shop.id }).deleteAll();
      }
    });
  });
});
