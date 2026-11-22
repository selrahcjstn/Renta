import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BadRequestException } from '@nestjs/common';
import { detectImage, MAX_IMAGE_BYTES } from './image.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);

describe('detectImage', () => {
  it('recognises JPEG, PNG and WebP by their bytes', () => {
    expect(detectImage(JPEG)?.ext).toBe('jpg');
    expect(detectImage(PNG)?.ext).toBe('png');
    expect(detectImage(WEBP)?.ext).toBe('webp');
  });

  it('rejects anything else, whatever it is called', () => {
    expect(detectImage(Buffer.from('<svg onload=alert(1)>'))).toBeNull();
    expect(detectImage(Buffer.from('GIF89a'))).toBeNull();
    expect(detectImage(Buffer.alloc(0))).toBeNull();
  });
});

describe('StorageService', () => {
  let dir: string;
  let storage: import('./storage.service.js').StorageService;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'renta-uploads-'));
    process.env['UPLOAD_DIR'] = dir;
    vi.resetModules();
    const { StorageService } = await import('./storage.service.js');
    storage = new StorageService();
  });

  afterEach(async () => {
    delete process.env['UPLOAD_DIR'];
    await rm(dir, { recursive: true, force: true });
  });

  it('saves a photo under a random name and deletes it by its public path', async () => {
    const key = await storage.saveImage({ buffer: PNG, size: PNG.length }, 'avatars');
    expect(key).toMatch(/^\/uploads\/avatars\/[0-9a-f-]{36}\.png$/);
    const file = join(dir, key.replace('/uploads/', ''));
    expect(existsSync(file)).toBe(true);
    await storage.remove(key);
    expect(existsSync(file)).toBe(false);
  });

  it('refuses files that are too big or not images', async () => {
    await expect(storage.saveImage({ buffer: PNG, size: MAX_IMAGE_BYTES + 1 }, 'items')).rejects.toThrow('5 MB');
    await expect(storage.saveImage({ buffer: Buffer.from('hello'), size: 5 }, 'items')).rejects.toBeInstanceOf(BadRequestException);
    await expect(storage.saveImage(undefined, 'items')).rejects.toThrow('Choose a photo');
  });

  it('never deletes outside the uploads folder or outside URLs', async () => {
    await expect(storage.remove('/uploads/../../etc/passwd')).resolves.toBeUndefined();
    await expect(storage.remove('https://lh3.googleusercontent.com/a/photo')).resolves.toBeUndefined();
  });
});
