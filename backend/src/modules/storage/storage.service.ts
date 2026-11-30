import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { env } from '../../config/env.js';
import { assertImage } from './image.js';

/** Public URL prefix the API serves stored files under (see app.setup.ts). */
export const UPLOADS_PREFIX = '/uploads/';

export type ImageFolder = 'avatars' | 'shops' | 'items';

/** Longest side, in pixels: listing photos, their card thumbnails, and logos and profile photos (only ever shown small). */
export const PHOTO_PX = 1600;
export const THUMBNAIL_PX = 480;
export const SMALL_PX = 512;

/**
 * Re-encodes a photo as WebP no larger than `max` pixels, turned the right way up. sharp drops all
 * metadata, so the GPS position and camera details phones put in photos are never published.
 */
export async function resizeImage(buffer: Buffer, max: number): Promise<Buffer> {
  try {
    return await sharp(buffer)
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new BadRequestException("This photo couldn't be read. Try another file.");
  }
}

/**
 * Stores uploaded photos on local disk under UPLOAD_DIR and returns their public paths, for example
 * `/uploads/items/3f2c….webp`. The only place that touches files, so a cloud store (Cloudinary,
 * S3) can replace it later without changing callers. Only keys it created are ever deleted.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly root = resolve(env.uploadDir);

  /** A logo or profile photo, at most 512 px. */
  async saveImage(file: { buffer: Buffer; size: number } | undefined, folder: Exclude<ImageFolder, 'items'>): Promise<string> {
    assertImage(file);
    return this.write(folder, await resizeImage(file!.buffer, SMALL_PX));
  }

  /** A listing photo: at most 1600 px, plus a 480 px thumbnail for cards. */
  async savePhoto(file: { buffer: Buffer; size: number } | undefined): Promise<{ url: string; thumbnailUrl: string }> {
    assertImage(file);
    const [photo, thumbnail] = await Promise.all([resizeImage(file!.buffer, PHOTO_PX), resizeImage(file!.buffer, THUMBNAIL_PX)]);
    return { url: await this.write('items', photo), thumbnailUrl: await this.write('items', thumbnail) };
  }

  /** Writes already-processed WebP bytes under a new random name and returns the public path. */
  async write(folder: ImageFolder, bytes: Buffer): Promise<string> {
    const name = `${randomUUID()}.webp`;
    await mkdir(join(this.root, folder), { recursive: true });
    await writeFile(join(this.root, folder, name), bytes, { flag: 'wx' });
    return `${UPLOADS_PREFIX}${folder}/${name}`;
  }

  /** The file behind a public path, or null for outside URLs and anything outside the uploads folder. */
  pathOf(key: string | null | undefined): string | null {
    if (!key?.startsWith(UPLOADS_PREFIX)) return null;
    const path = resolve(this.root, key.slice(UPLOADS_PREFIX.length));
    return path.startsWith(this.root + sep) ? path : null;
  }

  /** Deletes a stored file by its public path. Ignores outside URLs (such as Google photos) and missing files. */
  async remove(key: string | null | undefined): Promise<void> {
    const path = this.pathOf(key);
    if (!path) return;
    try {
      await unlink(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') this.logger.warn(`Could not delete ${key}`);
    }
  }
}
