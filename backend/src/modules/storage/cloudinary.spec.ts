import { createHash } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import sharp from 'sharp';
import { CloudinaryStore } from './cloudinary.js';

const CONFIG = { cloudName: 'demo-cloud', apiKey: '1234', apiSecret: 'shh-secret' };
const URL_BASE = 'https://res.cloudinary.com/demo-cloud/image/upload/';
const ID = '3f2c1d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f';

/** A fake fetch that records each request and answers with `body`. */
function fakeFetch(body: unknown, init: { ok?: boolean } = {}) {
  const calls: { url: string; form: FormData }[] = [];
  const http = (async (url: string, request: { body: FormData }) => {
    calls.push({ url, form: request.body });
    return { ok: init.ok ?? true, json: async () => body } as Response;
  }) as unknown as typeof fetch;
  return { http, calls };
}
const fields = (form: FormData) => Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string')) as Record<string, string>;

describe('CloudinaryStore', () => {
  it('uploads with a correct signature under renta/<folder>/<uuid> and returns the https URL', async () => {
    const { http, calls } = fakeFetch({ secure_url: `${URL_BASE}v1/renta/items/${ID}.webp` });
    const store = new CloudinaryStore(CONFIG, http);
    const bytes = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#e9434b' } }).webp().toBuffer();

    await expect(store.upload('items', bytes)).resolves.toBe(`${URL_BASE}v1/renta/items/${ID}.webp`);
    expect(calls[0]!.url).toBe('https://api.cloudinary.com/v1_1/demo-cloud/image/upload');
    const sent = fields(calls[0]!.form);
    expect(sent['public_id']).toMatch(/^renta\/items\/[0-9a-f-]{36}$/);
    expect(sent['overwrite']).toBe('false');
    expect(sent['api_key']).toBe('1234');
    // Signed: the sorted parameters (not file or api_key) followed by the secret, hashed with SHA-1.
    const expected = createHash('sha1').update(`overwrite=false&public_id=${sent['public_id']}&timestamp=${sent['timestamp']}shh-secret`).digest('hex');
    expect(sent['signature']).toBe(expected);
    expect(JSON.stringify(sent)).not.toContain('shh-secret');
    const file = calls[0]!.form.get('file') as Blob;
    expect(file.type).toBe('image/webp');
    expect(Buffer.from(await file.arrayBuffer()).equals(bytes)).toBe(true);
  });

  it('answers 503 when Cloudinary fails, is unreachable or sends no URL', async () => {
    await expect(new CloudinaryStore(CONFIG, fakeFetch({ error: 'bad' }, { ok: false }).http).upload('items', Buffer.from('x'))).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(new CloudinaryStore(CONFIG, fakeFetch({}).http).upload('items', Buffer.from('x'))).rejects.toBeInstanceOf(ServiceUnavailableException);
    const offline = (async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    await expect(new CloudinaryStore(CONFIG, offline).upload('items', Buffer.from('x'))).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('only owns and deletes files it created on this cloud', async () => {
    const store = new CloudinaryStore(CONFIG, fakeFetch({}).http);
    expect(store.publicIdOf(`${URL_BASE}v1712/renta/shops/${ID}.webp`)).toBe(`renta/shops/${ID}`);
    expect(store.publicIdOf(`${URL_BASE}renta/avatars/${ID}.webp`)).toBe(`renta/avatars/${ID}`);
    for (const url of [
      `https://res.cloudinary.com/other-cloud/image/upload/v1/renta/items/${ID}.webp`,
      `${URL_BASE}v1/someone-else/items/${ID}.webp`,
      `${URL_BASE}v1/renta/items/../../secret.webp`,
      'https://lh3.googleusercontent.com/a/photo',
      `/uploads/items/${ID}.webp`,
      null,
    ]) {
      expect(store.owns(url)).toBe(false);
    }
  });

  it('deletes by public id with a signature, and treats a missing file as done', async () => {
    const { http, calls } = fakeFetch({ result: 'ok' });
    await new CloudinaryStore(CONFIG, http).destroy(`${URL_BASE}v1/renta/items/${ID}.webp`);
    expect(calls[0]!.url).toBe('https://api.cloudinary.com/v1_1/demo-cloud/image/destroy');
    const sent = fields(calls[0]!.form);
    expect(sent['public_id']).toBe(`renta/items/${ID}`);
    expect(sent['signature']).toBe(createHash('sha1').update(`public_id=renta/items/${ID}&timestamp=${sent['timestamp']}shh-secret`).digest('hex'));

    await expect(new CloudinaryStore(CONFIG, fakeFetch({ result: 'not found' }).http).destroy(`${URL_BASE}v1/renta/items/${ID}.webp`)).resolves.toBeUndefined();
    const other = fakeFetch({ result: 'ok' });
    await new CloudinaryStore(CONFIG, other.http).destroy('https://lh3.googleusercontent.com/a/photo');
    expect(other.calls).toHaveLength(0);
  });
});

describe('StorageService with Cloudinary', () => {
  it('uploads photos and their thumbnails to Cloudinary, and deletes only its own files', async () => {
    const { StorageService } = await import('./storage.service.js');
    const uploaded: string[] = [];
    const destroyed: string[] = [];
    const cloud = Object.assign(new CloudinaryStore(CONFIG, fakeFetch({}).http), {
      upload: async (folder: string) => {
        const url = `${URL_BASE}v1/renta/${folder}/${ID.slice(0, -1)}${uploaded.length}.webp`;
        uploaded.push(url);
        return url;
      },
      destroy: async (url: string) => {
        destroyed.push(url);
      },
    });
    const storage = new StorageService(cloud);
    const photo = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#ffb7a5' } }).jpeg().toBuffer();

    const { url, thumbnailUrl } = await storage.savePhoto({ buffer: photo, size: photo.length });
    expect([url, thumbnailUrl]).toEqual(uploaded);
    expect(url).toContain('/renta/items/');

    await storage.remove(url);
    await storage.remove('https://lh3.googleusercontent.com/a/photo');
    await storage.remove('/uploads/../../etc/passwd');
    expect(destroyed).toEqual([url]);
  });
});
