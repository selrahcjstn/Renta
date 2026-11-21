import 'dotenv/config';

const REQUIRED = ['DATABASE_URL', 'FRONTEND_ORIGIN'] as const;

const PROXY_KEYWORDS = ['loopback', 'linklocal', 'uniquelocal'];

export interface Env {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  frontendOrigin: string;
  /** Express `trust proxy` setting: a hop count or a keyword. Unset when not behind a proxy. */
  trustProxy: number | string | undefined;
  swaggerEnabled: boolean;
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
  const missing = REQUIRED.filter((key) => !source[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }
  const nodeEnv = source['NODE_ENV'] ?? 'development';
  return {
    nodeEnv,
    port: readPort(source),
    databaseUrl: source['DATABASE_URL']!,
    frontendOrigin: source['FRONTEND_ORIGIN']!,
    trustProxy: readTrustProxy(source),
    // The API docs are on in development and off in production unless SWAGGER_ENABLED says otherwise.
    swaggerEnabled: source['SWAGGER_ENABLED']
      ? source['SWAGGER_ENABLED'] === 'true'
      : nodeEnv !== 'production',
  };
}

export const env = loadEnv();
