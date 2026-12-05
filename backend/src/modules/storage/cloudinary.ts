import { createHash, randomUUID } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/** Every file Renta stores goes under this folder, and only files under it are ever deleted. */
const ROOT = 'renta';

const UNAVAILABLE = "Photos can't be saved right now. Try again in a minute.";

/**
 * Stores photos on Cloudinary through its signed upload API (no SDK needed), for hosts whose own
 * disk does not last, such as Render. Files get a new random name and are never overwritten.
 */
export class CloudinaryStore {
  constructor(
    private readonly config: CloudinaryConfig,
    private readonly http: typeof fetch = fetch,
  ) {}

  /** Uploads WebP bytes to `renta/<folder>/<uuid>` and returns their https URL. */
  async upload(folder: string, bytes: Buffer): Promise<string> {
    const params = { overwrite: 'false', public_id: `${ROOT}/${folder}/${randomUUID()}` };
    const form = this.signed(params);
    form.append('file', new Blob([new Uint8Array(bytes)], { type: 'image/webp' }), 'photo.webp');
    const body = await this.post('upload', form);
    if (typeof body?.secure_url !== 'string') throw new ServiceUnavailableException(UNAVAILABLE);
    return body.secure_url;
  }

  /** Whether a URL is a file this store created (on this cloud, under the renta folder). */
  owns(url: string | null | undefined): boolean {
    return this.publicIdOf(url) !== null;
  }

  /** Deletes a file this store created. Other URLs are ignored; a missing file is not an error. */
  async destroy(url: string): Promise<void> {
    const publicId = this.publicIdOf(url);
    if (!publicId) return;
    const body = await this.post('destroy', this.signed({ public_id: publicId }));
    if (body?.result !== 'ok' && body?.result !== 'not found') throw new Error(`Cloudinary did not delete ${publicId}`);
  }

  /** `https://res.cloudinary.com/<cloud>/image/upload/v123/renta/items/<uuid>.webp` → `renta/items/<uuid>`. */
  publicIdOf(url: string | null | undefined): string | null {
    if (!url) return null;
    const prefix = `https://res.cloudinary.com/${this.config.cloudName}/image/upload/`;
    if (!url.startsWith(prefix)) return null;
    const match = /^(?:v\d+\/)?(renta\/(?:avatars|shops|items)\/[0-9a-f-]{36})\.webp$/.exec(url.slice(prefix.length));
    return match ? match[1]! : null;
  }

  /** The form fields of a signed request: the parameters, api_key, timestamp and SHA-1 signature. */
  private signed(params: Record<string, string>): FormData {
    const all: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
    const toSign = Object.keys(all)
      .sort()
      .map((key) => `${key}=${all[key]}`)
      .join('&');
    const form = new FormData();
    for (const [key, value] of Object.entries(all)) form.append(key, value);
    form.append('api_key', this.config.apiKey);
    form.append('signature', createHash('sha1').update(toSign + this.config.apiSecret).digest('hex'));
    return form;
  }

  private async post(action: 'upload' | 'destroy', form: FormData): Promise<{ secure_url?: unknown; result?: unknown } | null> {
    let response: Response;
    try {
      response = await this.http(`https://api.cloudinary.com/v1_1/${encodeURIComponent(this.config.cloudName)}/image/${action}`, { method: 'POST', body: form });
    } catch {
      throw new ServiceUnavailableException(UNAVAILABLE);
    }
    if (!response.ok) throw new ServiceUnavailableException(UNAVAILABLE);
    return (await response.json().catch(() => null)) as { secure_url?: unknown; result?: unknown } | null;
  }
}
