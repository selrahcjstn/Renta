import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp, uniqueEmail } from './helpers.js';

/**
 * Its own file because it needs an app with a low limit, and closing an app closes the shared
 * database client: other suites keep theirs (each test file runs in its own module scope).
 */
describe('Auth rate limit (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp(3);
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers 429 after too many sign-in attempts for one IP and email', async () => {
    const email = uniqueEmail();
    const attempt = () => request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'Wrong-pass-1' });
    for (let i = 0; i < 3; i++) await attempt().expect(401);
    const limited = await attempt().expect(429);
    expect(limited.body).toMatchObject({ statusCode: 429 });
  });
});
