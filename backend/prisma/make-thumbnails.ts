import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { db } from '../src/prisma/db.js';
import { PHOTO_PX, SMALL_PX, StorageService, THUMBNAIL_PX, resizeImage } from '../src/modules/storage/storage.service.js';

/**
 * One-time catch-up for photos uploaded before thumbnails existed (PRD 9.2):
 *
 *   npm run photos:thumbnails
 *
 * Listing photos without a thumbnail are saved again at most 1600 px with a 480 px thumbnail.
 * Logos and profile photos that are too large, not WebP, or still carry metadata (such as GPS) are
 * saved again at most 512 px. Each gets a new file name; the old file is deleted afterwards.
 * Running it again changes nothing. Missing files are reported and skipped.
 */
const storage = new StorageService();
const counts = { photos: 0, small: 0, missing: 0 };

async function read(key: string): Promise<Buffer | null> {
  const path = storage.pathOf(key);
  if (!path) return null;
  try {
    return await readFile(path);
  } catch {
    console.warn(`Missing file: ${key}`);
    counts.missing++;
    return null;
  }
}

/** A logo or profile photo that still needs processing: returns the new key, or null to leave it. */
async function resaveSmall(key: string | null, folder: 'avatars' | 'shops'): Promise<string | null> {
  if (!key) return null;
  const bytes = await read(key);
  if (!bytes) return null;
  const meta = await sharp(bytes).metadata();
  const done = meta.format === 'webp' && Math.max(meta.width ?? 0, meta.height ?? 0) <= SMALL_PX && !meta.exif && !meta.xmp && !meta.icc;
  if (done) return null;
  counts.small++;
  return storage.write(folder, await resizeImage(bytes, SMALL_PX));
}

for (const image of await db.orm.public.ItemImage.where((i) => i.thumbnailUrl.isNull()).all()) {
  const bytes = await read(image.url);
  if (!bytes) continue;
  const [photo, thumbnail] = await Promise.all([resizeImage(bytes, PHOTO_PX), resizeImage(bytes, THUMBNAIL_PX)]);
  const url = await storage.write('items', photo);
  const thumbnailUrl = await storage.write('items', thumbnail);
  await db.orm.public.ItemImage.where({ id: image.id }).update({ url, thumbnailUrl });
  await storage.remove(image.url);
  counts.photos++;
}

for (const profile of await db.orm.public.UserProfile.where((p) => p.avatarUrl.isNotNull()).all()) {
  const key = await resaveSmall(profile.avatarUrl, 'avatars');
  if (!key) continue;
  await db.orm.public.UserProfile.where({ id: profile.id }).update({ avatarUrl: key });
  await storage.remove(profile.avatarUrl);
}

for (const shop of await db.orm.public.ProviderProfile.where((s) => s.imageUrl.isNotNull()).all()) {
  const key = await resaveSmall(shop.imageUrl, 'shops');
  if (!key) continue;
  await db.orm.public.ProviderProfile.where({ id: shop.id }).update({ imageUrl: key });
  await storage.remove(shop.imageUrl);
}

console.log(`Listing photos given thumbnails: ${counts.photos}. Logos and profile photos resized: ${counts.small}. Missing files: ${counts.missing}.`);
await db.close();
