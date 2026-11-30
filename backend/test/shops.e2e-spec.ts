import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PNG_1X1, SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

describe('Shops (e2e)', () => {
  let app: INestApplication;
  const emails: string[] = [];
  const server = () => app.getHttpServer();
  const newAccount = async () => {
    const account = await signUp(app);
    emails.push(account.email);
    return account;
  };
  const openShop = (who: TestAccount, body: object = SHOP_BODY) => request(server()).post('/api/shops').set(who.auth).send(body);

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('opens a shop with its location and makes the user an owner', async () => {
    const me = await newAccount();
    const res = await openShop(me).expect(201);
    expect(res.body).toMatchObject({
      name: 'Ana Camera Rentals',
      providerType: 'individual',
      status: 'active',
      operatingHours: 'Mon–Sat, 9:00 AM – 7:00 PM',
      location: { addressLine: '123 Rizal St.', city: 'Malolos', latitude: 14.8433, longitude: 120.8114, area: 'San Vicente, Malolos, Bulacan' },
    });
    const meNow = await request(server()).get('/api/auth/me').set(me.auth).expect(200);
    expect(meNow.body.role).toBe('owner');
  });

  it('allows one open shop per account, even with two quick submissions', async () => {
    const me = await newAccount();
    const results = await Promise.all([openShop(me), openShop(me)]);
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)!.body.message).toMatch(/already have a shop/);
  });

  it('validates the shop and its location', async () => {
    const me = await newAccount();
    await openShop(me, { ...SHOP_BODY, providerType: 'company' }).expect(400);
    await openShop(me, { ...SHOP_BODY, location: { ...SHOP_BODY.location, latitude: 120 } }).expect(400);
    await openShop(me, { ...SHOP_BODY, contactEmail: 'not-an-email' }).expect(400);
    const { location: _location, ...noLocation } = SHOP_BODY;
    await openShop(me, noLocation).expect(400);
    await request(server()).post('/api/shops').send(SHOP_BODY).expect(401);
  });

  it('returns 404 for my shop until I open one', async () => {
    const me = await newAccount();
    await request(server()).get('/api/shops/mine').set(me.auth).expect(404);
  });

  it('updates details and moves the pin; empty text clears optional fields', async () => {
    const me = await newAccount();
    await openShop(me).expect(201);
    const res = await request(server())
      .patch('/api/shops/mine')
      .set(me.auth)
      .send({ name: 'Ana Rentals', providerType: 'business', operatingHours: '', location: { ...SHOP_BODY.location, city: 'Guiguinto', latitude: 14.8333, longitude: 120.8786 } })
      .expect(200);
    expect(res.body).toMatchObject({ name: 'Ana Rentals', providerType: 'business', operatingHours: null, location: { city: 'Guiguinto', latitude: 14.8333 } });
    expect(res.body.description).toBe('Cameras and lenses for events.');
  });

  it('shows the public page without the street address, and hides paused shops from others', async () => {
    const owner = await newAccount();
    const visitor = await newAccount();
    const { body: shop } = await openShop(owner).expect(201);

    const anonymous = await request(server()).get(`/api/shops/${shop.id}`).expect(200);
    expect(anonymous.body.location).toMatchObject({ addressLine: '', area: 'San Vicente, Malolos, Bulacan', latitude: 14.8433 });

    await request(server()).patch('/api/shops/mine/status').set(owner.auth).send({ status: 'paused' }).expect(200);
    await request(server()).get(`/api/shops/${shop.id}`).expect(404);
    await request(server()).get(`/api/shops/${shop.id}`).set(visitor.auth).expect(404);
    const asOwner = await request(server()).get(`/api/shops/${shop.id}`).set(owner.auth).expect(200);
    expect(asOwner.body).toMatchObject({ status: 'paused', location: { addressLine: '123 Rizal St.' } });

    await request(server()).patch('/api/shops/mine/status').set(owner.auth).send({ status: 'active' }).expect(200);
    await request(server()).get(`/api/shops/${shop.id}`).expect(200);
    await request(server()).patch('/api/shops/mine/status').set(owner.auth).send({ status: 'deactivated' }).expect(400);
  });

  it('treats a bad token on the public page as signed out', async () => {
    const owner = await newAccount();
    const { body: shop } = await openShop(owner).expect(201);
    await request(server()).get(`/api/shops/${shop.id}`).set('Authorization', 'Bearer not-a-token').expect(200);
    await request(server()).get('/api/shops/not-a-uuid').expect(400);
  });

  it('uploads and removes the shop logo', async () => {
    const me = await newAccount();
    await openShop(me).expect(201);
    const res = await request(server()).post('/api/shops/mine/logo').set(me.auth).attach('file', PNG_1X1, 'logo.png').expect(201);
    expect(res.body.logoUrl).toMatch(/^\/uploads\/shops\/[0-9a-f-]{36}\.webp$/);
    await request(server()).get(res.body.logoUrl).expect(200);
    const removed = await request(server()).delete('/api/shops/mine/logo').set(me.auth).expect(200);
    expect(removed.body.logoUrl).toBeNull();
  });

  it('closes the shop when the owner deactivates their account', async () => {
    const me = await newAccount();
    const { body: shop } = await openShop(me).expect(201);
    await request(server()).post('/api/auth/deactivate').set(me.auth).send({ password: 'Rentals-2026' }).expect(204);
    await request(server()).get(`/api/shops/${shop.id}`).expect(404);
  });
});
