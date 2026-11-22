import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env.js';
import { assertImage } from './image.js';

/** Public URL prefix the API serves stored files under (see app.setup.ts). */
export const UPLOADS_PREFIX = '/uploads/';

export type ImageFolder = 'avatars' | 'shops' | 'items';

/**
 * Stores uploaded photos on local disk under UPLOAD_DIR and returns their public path, for example
 * `/uploads/items/3f2c….webp`. The only place that touches files, so a cloud store (Cloudinary,
 * S3) can replace it later without changing callers. Only keys it created are ever deleted.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly root = resolve(env.uploadDir);

  async saveImage(file: { buffer: Buffer; size: number } | undefined, folder: ImageFolder): Promise<string> {
    const type = assertImage(file);
    const name = `${randomUUID()}.${type.ext}`;
    await mkdir(join(this.root, folder), { recursive: true });
    await writeFile(join(this.root, folder, name), file!.buffer, { flag: 'wx' });
    return `${UPLOADS_PREFIX}${folder}/${name}`;
  }

  /** Deletes a stored file by its public path. Ignores outside URLs (such as Google photos) and missing files. */
  async remove(key: string | null | undefined): Promise<void> {
    if (!key?.startsWith(UPLOADS_PREFIX)) return;
    const path = resolve(this.root, key.slice(UPLOADS_PREFIX.length));
    if (!path.startsWith(this.root + sep)) return; // never outside the uploads folder
    try {
      await unlink(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') this.logger.warn(`Could not delete ${key}`);
    }
  }
}
