import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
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
  /** Reads the stored file's bytes first: sharp would keep the file open on Windows. */
  const stored = async (key: string) => sharp(await readFile(join(dir, key.replace('/uploads/', '')))).metadata();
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

  it('saves a logo or profile photo as a WebP of at most 512 px under a random name, and deletes it', async () => {
    const big = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: '#e9434b' } }).png().toBuffer();
    const key = await storage.saveImage({ buffer: big, size: big.length }, 'avatars');
    expect(key).toMatch(/^\/uploads\/avatars\/[0-9a-f-]{36}\.webp$/);
    const file = join(dir, key.replace('/uploads/', ''));
    expect(await stored(key)).toMatchObject({ format: 'webp', width: 512, height: 256 });
    await storage.remove(key);
    expect(existsSync(file)).toBe(false);
  });

  it('saves a listing photo capped at 1600 px with a 480 px thumbnail, and drops metadata such as the camera and GPS', async () => {
    const photo = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#2a7' } })
      .jpeg()
      .withExif({ IFD0: { Artist: 'Ana Reyes', Model: 'Phone' } })
      .toBuffer();
    expect((await sharp(photo).metadata()).exif).toBeDefined();
    const { url, thumbnailUrl } = await storage.savePhoto({ buffer: photo, size: photo.length });
    const full = await stored(url);
    const thumb = await stored(thumbnailUrl);
    expect(full).toMatchObject({ format: 'webp', width: 1600, height: 1067 });
    expect(thumb).toMatchObject({ format: 'webp', width: 480, height: 320 });
    expect(full.exif).toBeUndefined();
    expect(thumb.exif).toBeUndefined();
  });

  it('never enlarges a small photo', async () => {
    const small = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#000' } }).png().toBuffer();
    const { url } = await storage.savePhoto({ buffer: small, size: small.length });
    expect(await stored(url)).toMatchObject({ width: 300, height: 200 });
  });

  it('refuses files that are too big, not images, or broken', async () => {
    await expect(storage.savePhoto({ buffer: PNG, size: MAX_IMAGE_BYTES + 1 })).rejects.toThrow('5 MB');
    await expect(storage.savePhoto({ buffer: Buffer.from('hello'), size: 5 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(storage.savePhoto(undefined)).rejects.toThrow('Choose a photo');
    // Starts like a PNG but isn't one.
    await expect(storage.savePhoto({ buffer: PNG, size: PNG.length })).rejects.toThrow("couldn't be read");
  });

  it('never deletes outside the uploads folder or outside URLs', async () => {
    await expect(storage.remove('/uploads/../../etc/passwd')).resolves.toBeUndefined();
    await expect(storage.remove('https://lh3.googleusercontent.com/a/photo')).resolves.toBeUndefined();
  });
});
