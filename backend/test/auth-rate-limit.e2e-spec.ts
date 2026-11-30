import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PNG_1X1, createApp, deleteUsersByEmail, signUp, uniqueEmail } from './helpers.js';

const TOO_MANY = 'Too many requests. Wait a little and try again.';

/**
 * Its own file because it needs an app with low limits, and closing an app closes the shared
 * database client: other suites keep theirs (each test file runs in its own module scope).
 */
describe('Rate limits (e2e)', () => {
  let app: INestApplication;
  const emails: string[] = [];
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    app = await createApp(3);
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('answers 429 after too many sign-in attempts for one IP and email', async () => {
    const email = uniqueEmail();
    const attempt = () => request(server()).post('/api/auth/login').send({ email, password: 'Wrong-pass-1' });
    for (let i = 0; i < 3; i++) await attempt().expect(401);
    const limited = await attempt().expect(429);
    expect(limited.body).toEqual({ statusCode: 429, message: TOO_MANY, errors: [] });
  });

  it('limits photo uploads per account', async () => {
    const me = await signUp(app, 'Una Upload');
    emails.push(me.email);
    process.env['UPLOAD_RATE_LIMIT'] = '2';
    try {
      const upload = () => request(server()).post('/api/users/me/avatar').set(me.auth).attach('file', PNG_1X1, 'me.png');
      await upload().expect(201);
      await upload().expect(201);
      expect((await upload().expect(429)).body.message).toBe(TOO_MANY);
      // Other routes are not affected.
      await request(server()).get('/api/auth/me').set(me.auth).expect(200);
    } finally {
      process.env['UPLOAD_RATE_LIMIT'] = '100000';
    }
  });

  it('limits every route together per account (or IP), but never the health check', async () => {
    const me = await signUp(app, 'Ari Api');
    const other = await signUp(app, 'Bea Api');
    emails.push(me.email, other.email);
    process.env['API_RATE_LIMIT'] = '3';
    try {
      await request(server()).get('/api/auth/me').set(me.auth).expect(200);
      await request(server()).get('/api/notifications').set(me.auth).expect(200);
      await request(server()).get('/api/conversations').set(me.auth).expect(200);
      expect((await request(server()).get('/api/auth/me').set(me.auth).expect(429)).body.message).toBe(TOO_MANY);
      // Each account has its own count, and the health check is never limited.
      await request(server()).get('/api/auth/me').set(other.auth).expect(200);
      await request(server()).get('/api/health').expect(200);
    } finally {
      process.env['API_RATE_LIMIT'] = '100000';
    }
  });
});
