import 'dotenv/config';
import type { CloudinaryConfig } from '../modules/storage/cloudinary.js';

const REQUIRED = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const;

/** A token lifetime such as `15m` or `7d`. */
export type Ttl = `${number}${'ms' | 's' | 'm' | 'h' | 'd' | 'w'}`;

const TTL_PATTERN = /^[1-9]\d*(ms|s|m|h|d|w)$/;
const PROXY_KEYWORDS = ['loopback', 'linklocal', 'uniquelocal'];

export interface Env {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  /** The web app's public address: allowed by CORS and used in email links. */
  frontendOrigin: string;
  /** The built web app to serve from the API (one origin for site and API, as on Render). Null: API only. */
  webDir: string | null;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessTtl: Ttl;
  jwtRefreshTtl: Ttl;
  /** OAuth client ID for "Sign in with Google". Null turns Google sign-in off. */
  googleClientId: string | null;
  /** Folder for uploaded photos, served at /uploads. Not used when Cloudinary is set. */
  uploadDir: string;
  /** Cloudinary account for photos (all three CLOUDINARY_* keys). Null keeps photos on local disk. */
  cloudinary: CloudinaryConfig | null;
  /** Express `trust proxy` setting: a hop count or a keyword. Unset when not behind a proxy. */
  trustProxy: number | string | undefined;
  swaggerEnabled: boolean;
  /** SMTP connection for emails, e.g. smtps://user:pass@smtp.example.com:465. Required in production. */
  smtpUrl: string | null;
  /** The From address of emails. */
  mailFrom: string;
  /**
   * Whether a password sign-in from a new browser needs an emailed code (PRD AUTH-08). Only
   * development may turn it off (SIGN_IN_CODES=off), for seed accounts with made-up emails.
   */
  signInCodes: boolean;
}

function readTtl(source: NodeJS.ProcessEnv, key: string, fallback: Ttl): Ttl {
  const value = source[key] ?? fallback;
  if (!TTL_PATTERN.test(value)) {
    throw new Error(`${key} must look like 15m, 12h or 7d (got "${value}")`);
  }
  return value as Ttl;
}

function readPort(source: NodeJS.ProcessEnv): number {
  const port = Number(source['PORT'] ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `PORT must be an integer from 1 to 65535 (got "${source['PORT']}")`,
    );
  }
  return port;
}

function readCloudinary(source: NodeJS.ProcessEnv): CloudinaryConfig | null {
  const keys = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'] as const;
  const [cloudName, apiKey, apiSecret] = keys.map((key) => source[key]?.trim() || '');
  const given = [cloudName, apiKey, apiSecret].filter(Boolean).length;
  if (given === 0) return null;
  if (given < 3) throw new Error(`Set all of ${keys.join(', ')} to store photos on Cloudinary, or none of them`);
  return { cloudName: cloudName!, apiKey: apiKey!, apiSecret: apiSecret! };
}

function readTrustProxy(
  source: NodeJS.ProcessEnv,
): number | string | undefined {
  const value = source['TRUST_PROXY']?.trim();
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value);
  if (PROXY_KEYWORDS.includes(value)) return value;
  throw new Error(
    `TRUST_PROXY must be a hop count or one of ${PROXY_KEYWORDS.join(', ')} (got "${value}")`,
  );
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  // On Render, the service's own public address stands in for FRONTEND_ORIGIN.
  const frontendOrigin = source['FRONTEND_ORIGIN']?.trim() || source['RENDER_EXTERNAL_URL']?.trim() || '';
  const missing = [...REQUIRED.filter((key) => !source[key]?.trim()), ...(frontendOrigin ? [] : ['FRONTEND_ORIGIN'])];
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Copy backend/.env.example to backend/.env.`,
    );
  }
  const accessSecret = source['JWT_ACCESS_SECRET']!;
  const refreshSecret = source['JWT_REFRESH_SECRET']!;
  if (accessSecret.length < 32 || refreshSecret.length < 32) {
    throw new Error('JWT secrets must be at least 32 characters long');
  }
  if (accessSecret === refreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
  const nodeEnv = source['NODE_ENV'] ?? 'development';
  const smtpUrl = source['SMTP_URL']?.trim() || null;
  if (nodeEnv === 'production' && !smtpUrl) {
    throw new Error('SMTP_URL is required in production, so password reset emails can be sent');
  }
  if (smtpUrl && !/^smtps?:\/\//.test(smtpUrl)) {
    throw new Error('SMTP_URL must start with smtp:// or smtps://');
  }
  const codes = source['SIGN_IN_CODES']?.trim() || 'on';
  if (codes !== 'on' && codes !== 'off') throw new Error(`SIGN_IN_CODES must be on or off (got "${codes}")`);
  if (codes === 'off' && nodeEnv !== 'development') {
    throw new Error('SIGN_IN_CODES=off is only allowed when NODE_ENV is development');
  }
  return {
    nodeEnv,
    port: readPort(source),
    databaseUrl: source['DATABASE_URL']!,
    frontendOrigin,
    webDir: source['WEB_DIR']?.trim() || null,
    jwtAccessSecret: accessSecret,
    jwtRefreshSecret: refreshSecret,
    jwtAccessTtl: readTtl(source, 'JWT_ACCESS_TTL', '15m'),
    jwtRefreshTtl: readTtl(source, 'JWT_REFRESH_TTL', '7d'),
    googleClientId: source['GOOGLE_CLIENT_ID']?.trim() || null,
    uploadDir: source['UPLOAD_DIR']?.trim() || 'uploads',
    cloudinary: readCloudinary(source),
    trustProxy: readTrustProxy(source),
    // The API docs are on in development and off in production unless SWAGGER_ENABLED says otherwise.
    swaggerEnabled: source['SWAGGER_ENABLED']
      ? source['SWAGGER_ENABLED'] === 'true'
      : nodeEnv !== 'production',
    smtpUrl,
    mailFrom: source['MAIL_FROM']?.trim() || 'Renta <no-reply@renta.local>',
    signInCodes: codes === 'on',
  };
}

export const env = loadEnv();
