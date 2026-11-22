import { BadRequestException } from '@nestjs/common';

/** Largest photo the API accepts (PRD 9.1: validate uploaded file types and sizes). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** The parts of a Multer upload the API reads. */
export interface UploadedImage {
  buffer: Buffer;
  size: number;
}

export type ImageType = { mime: 'image/jpeg' | 'image/png' | 'image/webp'; ext: 'jpg' | 'png' | 'webp' };

/**
 * Detects the image type from the file's first bytes. The name and the browser-sent type are
 * never trusted, so a renamed script or HTML file cannot be stored as a "photo".
 */
export function detectImage(buffer: Buffer): ImageType | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

/** Throws a 400 with a clear message unless the upload is a JPEG, PNG or WebP within the size limit. */
export function assertImage(file: UploadedImage | undefined): ImageType {
  if (!file) throw new BadRequestException('Choose a photo to upload.');
  if (file.size > MAX_IMAGE_BYTES) throw new BadRequestException('Photos must be 5 MB or smaller.');
  const type = detectImage(file.buffer);
  if (!type) throw new BadRequestException('Photos must be JPEG, PNG or WebP images.');
  return type;
}
