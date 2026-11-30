import { get, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { env } from '../src/config/env.js';
import { publish } from '../src/modules/events/live-events.js';
import { db } from '../src/prisma/db.js';
import { SHOP_BODY, createApp, deleteUsersByEmail, signUp, type TestAccount } from './helpers.js';

interface Stream {
  events: { type: string; data: unknown }[];
  /** Resolves when an event of this type arrives (or one already did). */
  next: (type: string, timeoutMs?: number) => Promise<{ type: string; data: unknown }>;
  ended: Promise<void>;
  close: () => void;
}

describe('Live updates (e2e)', () => {
  let app: INestApplication;
  let port: number;
  let owner: TestAccount;
  let shopId: string;
  const emails: string[] = [];
  const open: Stream[] = [];
  const server = () => app.getHttpServer();
  const userId = async (account: TestAccount) => (await db.orm.public.User.where({ email: account.email }).first())!.id;
  const account = async (name: string) => {
    const created = await signUp(app, name);
    emails.push(created.email);
    return created;
  };

  /** Opens GET /api/events like the app does: a streamed request with a Bearer token. */
  const stream = (token: string) =>
    new Promise<Stream>((resolve, reject) => {
      const events: Stream['events'] = [];
      const waiting: { type: string; done: (e: Stream['events'][number]) => void }[] = [];
      let endStream!: () => void;
      const ended = new Promise<void>((r) => (endStream = r));
      const req = get({ host: '127.0.0.1', port, path: '/api/events', headers: { Authorization: `Bearer ${token}` } }, (res: IncomingMessage) => {
        if (res.statusCode !== 200) return reject(new Error(`status ${res.statusCode}`));
        let buffer = '';
        res.setEncoding('utf8');
        res.on('data', (chunk: string) => {
          buffer += chunk;
          let end;
          while ((end = buffer.indexOf('\n\n')) >= 0) {
            const block = buffer.slice(0, end);
            buffer = buffer.slice(end + 2);
            const type = /^event: (.+)$/m.exec(block)?.[1] ?? 'message';
            const data = JSON.parse(/^data: (.+)$/m.exec(block)?.[1] ?? 'null') as unknown;
            const event = { type, data };
            events.push(event);
            for (const w of waiting.filter((x) => x.type === type)) w.done(event);
          }
        });
        res.on('end', endStream);
        const s: Stream = {
          events,
          ended,
          close: () => req.destroy(),
          next: (type, timeoutMs = 3000) =>
            new Promise((done, fail) => {
              const found = events.find((e) => e.type === type);
              if (found) return done(found);
              const timer = setTimeout(() => fail(new Error(`no ${type} event`)), timeoutMs);
              waiting.push({ type, done: (e) => (clearTimeout(timer), done(e)) });
            }),
        };
        open.push(s);
        resolve(s);
      });
      req.on('error', (error) => (error.message === 'socket hang up' ? endStream() : reject(error)));
    });

  beforeAll(async () => {
    app = await createApp();
    await app.listen(0, '127.0.0.1');
    port = (server().address() as AddressInfo).port;
    owner = await account('Olivia Owner');
    shopId = (await request(server()).post('/api/shops').set(owner.auth).send({ ...SHOP_BODY, name: 'Live Test Rentals' }).expect(201)).body.id;
  });
  afterAll(async () => {
    for (const s of open) s.close();
    await deleteUsersByEmail(emails);
    await app.close();
  });

  it('needs a signed-in user', async () => {
    await request(server()).get('/api/events').expect(401);
  });

  it('tells both sides about a new message, and the recipient about the notification, but nobody else', async () => {
    const renter = await account('Rafael dela Cruz');
    const stranger = await account('Sam Stranger');
    const [ownerStream, renterStream, strangerStream] = await Promise.all([stream(owner.accessToken), stream(renter.accessToken), stream(stranger.accessToken)]);
    await Promise.all([ownerStream.next('ready'), renterStream.next('ready'), strangerStream.next('ready')]);

    const conversation = (await request(server()).post('/api/conversations').set(renter.auth).send({ shopId }).expect(200)).body.id as string;
    await request(server()).post(`/api/conversations/${conversation}/messages`).set(renter.auth).send({ body: 'Is it free on Saturday?' }).expect(201);

    expect((await ownerStream.next('message')).data).toEqual({ conversationId: conversation });
    await ownerStream.next('notification');
    expect((await renterStream.next('message')).data).toEqual({ conversationId: conversation });
    await new Promise((r) => setTimeout(r, 300));
    expect(strangerStream.events.map((e) => e.type)).toEqual(['ready']);
    expect(renterStream.events.map((e) => e.type)).not.toContain('notification');
  });

  it('sends nothing for a change that was rolled back', async () => {
    const me = await account('Rita Rollback');
    const s = await stream(me.accessToken);
    await s.next('ready');
    const id = await userId(me);
    await db
      .transaction(async (tx) => {
        await publish(tx, { userIds: [id], kind: 'notification' });
        throw new Error('roll back');
      })
      .catch(() => undefined);
    await new Promise((r) => setTimeout(r, 300));
    expect(s.events.map((e) => e.type)).toEqual(['ready']);

    await db.transaction(async (tx) => publish(tx, { userIds: [id], kind: 'notification' }));
    await s.next('notification');
  });

  it('ends the stream when the access token expires', async () => {
    const me = await account('Eli Expiry');
    const token = await new JwtService().signAsync({ sub: await userId(me), role: 'renter' }, { secret: env.jwtAccessSecret, algorithm: 'HS256', expiresIn: '2s' });
    const s = await stream(token);
    await s.next('ready');
    await expect(Promise.race([s.ended.then(() => 'ended'), new Promise((r) => setTimeout(() => r('still open'), 5000))])).resolves.toBe('ended');
  });
});
