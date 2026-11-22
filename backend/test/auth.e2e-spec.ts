import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { db } from '../src/prisma/db.js';
import { TEST_PASSWORD, createApp, deleteUsersByEmail, refreshCookie, uniqueEmail } from './helpers.js';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const created: string[] = [];
  const server = () => app.getHttpServer();

  const register = (email = uniqueEmail(), password = TEST_PASSWORD) => {
    created.push(email);
    return request(server()).post('/api/auth/register').send({ fullName: 'Ana Reyes', email, password });
  };

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await deleteUsersByEmail(created);
    await app.close();
  });

  it('keeps health and categories public and everything else behind a token', async () => {
    await request(server()).get('/api/health').expect(200);
    await request(server()).get('/api/categories').expect(200);
    await request(server()).get('/api/auth/me').expect(401);
  });

  it('registers a renter, returns an access token and sets a strict httpOnly refresh cookie', async () => {
    const email = uniqueEmail();
    const res = await register(email).expect(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email, fullName: 'Ana Reyes', role: 'renter', hasPassword: true, googleLinked: false });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('refresh_token='))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/auth/);

    const me = await request(server()).get('/api/auth/me').set('Authorization', `Bearer ${res.body.accessToken}`).expect(200);
    expect(me.body.email).toBe(email);
  });

  it('stores emails lowercase and refuses a second account with the same email', async () => {
    const email = uniqueEmail();
    await register(email.toUpperCase()).expect(201);
    const again = await register(email).expect(409);
    expect(again.body.message).toMatch(/already exists/);
  });

  it('rejects weak passwords with the standard validation shape', async () => {
    const res = await register(uniqueEmail(), 'password').expect(400);
    expect(res.body).toMatchObject({ statusCode: 400, message: 'Validation failed' });
  });

  it('gives the same message for a wrong password and an unknown email', async () => {
    const email = uniqueEmail();
    await register(email).expect(201);
    const wrong = await request(server()).post('/api/auth/login').send({ email, password: 'Wrong-pass-1' }).expect(401);
    const unknown = await request(server()).post('/api/auth/login').send({ email: uniqueEmail(), password: TEST_PASSWORD }).expect(401);
    expect(wrong.body.message).toBe('Invalid email or password');
    expect(unknown.body.message).toBe('Invalid email or password');
    await request(server()).post('/api/auth/login').send({ email, password: TEST_PASSWORD }).expect(200);
  });

  it('rotates the refresh token, and a reused old token revokes the whole session family', async () => {
    const first = await register().expect(201);
    const cookie1 = refreshCookie(first);

    const second = await request(server()).post('/api/auth/refresh').set('Cookie', cookie1).expect(200);
    const cookie2 = refreshCookie(second);
    expect(cookie2).not.toBe(cookie1);
    expect(second.body.accessToken).toEqual(expect.any(String));

    // Replaying the rotated token is treated as theft: 401, and the newest token dies too.
    await request(server()).post('/api/auth/refresh').set('Cookie', cookie1).expect(401);
    await request(server()).post('/api/auth/refresh').set('Cookie', cookie2).expect(401);
  });

  it('logs out without an access token and the refresh cookie stops working', async () => {
    const res = await register().expect(201);
    const cookie = refreshCookie(res);
    await request(server()).post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await request(server()).post('/api/auth/refresh').set('Cookie', cookie).expect(401);
  });

  it('stores only a hash of each refresh token', async () => {
    const email = uniqueEmail();
    const res = await register(email).expect(201);
    const raw = refreshCookie(res).split('=')[1]!;
    const user = await db.orm.public.User.where({ email }).first();
    const tokens = await db.orm.public.RefreshToken.where({ userId: user!.id }).all();
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(tokens[0]!.tokenHash).not.toBe(raw);
  });

  it('answers 503 for Google sign-in when no client ID is configured', async () => {
    const config = await request(server()).get('/api/auth/config').expect(200);
    if (config.body.google) return; // configured locally: the verifier is covered by unit tests
    await request(server()).post('/api/auth/google').send({ credential: 'x' }).expect(503);
  });

  it('rate limits repeated sign-in attempts', async () => {
    const limited = await createApp(3);
    try {
      const email = uniqueEmail();
      for (let i = 0; i < 3; i++) {
        await request(limited.getHttpServer()).post('/api/auth/login').send({ email, password: 'Wrong-pass-1' }).expect(401);
      }
      await request(limited.getHttpServer()).post('/api/auth/login').send({ email, password: 'Wrong-pass-1' }).expect(429);
    } finally {
      await limited.close();
    }
  });
});
