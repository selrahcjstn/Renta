import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from './helpers.js';

const INDEX = '<!doctype html><title>Renta</title><div id="root"></div>';

describe('Web app served by the API (e2e)', () => {
  let app: INestApplication;
  let dir: string;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    // A stand-in for the frontend build: index.html plus one hashed asset.
    dir = await mkdtemp(join(tmpdir(), 'renta-web-'));
    await mkdir(join(dir, 'assets'));
    await writeFile(join(dir, 'index.html'), INDEX);
    await writeFile(join(dir, 'assets', 'index-abc123.js'), 'console.log("renta")');
    await writeFile(join(dir, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    app = await createApp(1000, { webDir: dir });
  });
  afterAll(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  it('serves the app for the home page and for any app link opened directly', async () => {
    for (const path of ['/', '/app/search', '/app/items/3f2c1d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f', '/signin']) {
      const res = await request(server()).get(path).set('Accept', 'text/html').expect(200);
      expect(res.text).toBe(INDEX);
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('caches hashed assets for a year, and other files never', async () => {
    const asset = await request(server()).get('/assets/index-abc123.js').expect(200);
    expect(asset.headers['content-type']).toMatch(/javascript/);
    expect(asset.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect((await request(server()).get('/favicon.svg').expect(200)).headers['cache-control']).toBe('no-cache');
  });

  it('lets the app load maps, photos and Google sign-in, and nothing else from outside', async () => {
    const csp = (await request(server()).get('/').expect(200)).headers['content-security-policy'] as string;
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain('https://api.maptiler.com');
    expect(csp).toContain("img-src 'self' data: blob: https:");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain('https://accounts.google.com/gsi/client');
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it('keeps the API and uploads as they are, never answering them with the app', async () => {
    const health = await request(server()).get('/api/health').expect(200);
    expect(health.headers['content-type']).toMatch(/json/);
    const missing = await request(server()).get('/api/no-such-route').set('Accept', 'text/html').expect(404);
    expect(missing.text).not.toContain('<div id="root">');
    await request(server()).get('/uploads/items/missing.webp').set('Accept', 'text/html').expect(404);
    await request(server()).post('/app/search').expect(404);
  });
});
