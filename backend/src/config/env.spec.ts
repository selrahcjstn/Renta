import { loadEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  FRONTEND_ORIGIN: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

/** Production needs an SMTP connection. */
const production = { ...valid, NODE_ENV: 'production', SMTP_URL: 'smtp://localhost:25' };

describe('loadEnv', () => {
  it('returns typed settings with defaults', () => {
    expect(loadEnv(valid)).toMatchObject({
      port: 3000,
      nodeEnv: 'development',
      trustProxy: undefined,
      jwtAccessTtl: '15m',
      jwtRefreshTtl: '7d',
      googleClientId: null,
    });
  });

  it('fails when a secret is too short', () => {
    expect(() => loadEnv({ ...valid, JWT_ACCESS_SECRET: 'short' })).toThrow('at least 32');
  });

  it('fails when both secrets are the same', () => {
    expect(() => loadEnv({ ...valid, JWT_REFRESH_SECRET: valid.JWT_ACCESS_SECRET })).toThrow(
      'must be different',
    );
  });

  it.each(['15 minutes', '15mn', '0m', '-5m', 'm', '1.5h', '900', ''])(
    'fails at startup for the invalid token lifetime "%s"',
    (ttl) => {
      expect(() => loadEnv({ ...valid, JWT_ACCESS_TTL: ttl })).toThrow('JWT_ACCESS_TTL');
      expect(() => loadEnv({ ...valid, JWT_REFRESH_TTL: ttl })).toThrow('JWT_REFRESH_TTL');
    },
  );

  it('asks for sign-in codes unless development turns them off', () => {
    expect(loadEnv({ ...valid }).signInCodes).toBe(true);
    expect(loadEnv({ ...valid, NODE_ENV: 'development', SIGN_IN_CODES: 'off' }).signInCodes).toBe(false);
    expect(() => loadEnv({ ...production, SIGN_IN_CODES: 'off' })).toThrow('only allowed when NODE_ENV is development');
    expect(() => loadEnv({ ...valid, NODE_ENV: 'test', SIGN_IN_CODES: 'off' })).toThrow('only allowed');
    expect(() => loadEnv({ ...valid, SIGN_IN_CODES: 'no' })).toThrow('must be on or off');
  });

  it('needs an SMTP connection in production only', () => {
    expect(loadEnv(valid)).toMatchObject({ smtpUrl: null, mailFrom: 'Renta <no-reply@renta.local>' });
    expect(() => loadEnv({ ...valid, NODE_ENV: 'production' })).toThrow('SMTP_URL is required');
    const smtp = 'smtps://user:secret@smtp.example.com:465';
    expect(loadEnv({ ...valid, NODE_ENV: 'production', SMTP_URL: smtp, MAIL_FROM: 'Renta <hi@example.com>' })).toMatchObject({ smtpUrl: smtp, mailFrom: 'Renta <hi@example.com>' });
    expect(() => loadEnv({ ...valid, SMTP_URL: 'mail.example.com' })).toThrow('smtp://');
  });

  it("uses Render's own public address when FRONTEND_ORIGIN is not set, and serves the web app only with WEB_DIR", () => {
    const { FRONTEND_ORIGIN: _origin, ...rest } = valid;
    expect(loadEnv({ ...rest, RENDER_EXTERNAL_URL: 'https://renta.onrender.com' }).frontendOrigin).toBe('https://renta.onrender.com');
    expect(loadEnv({ ...valid, RENDER_EXTERNAL_URL: 'https://renta.onrender.com' }).frontendOrigin).toBe('http://localhost:5173');
    expect(() => loadEnv(rest)).toThrow('FRONTEND_ORIGIN');
    expect(loadEnv(valid).webDir).toBeNull();
    expect(loadEnv({ ...valid, WEB_DIR: ' /app/web ' }).webDir).toBe('/app/web');
  });

  it('stores photos on Cloudinary only when all three keys are given', () => {
    expect(loadEnv(valid).cloudinary).toBeNull();
    const keys = { CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: '1234', CLOUDINARY_API_SECRET: 'secret' };
    expect(loadEnv({ ...valid, ...keys }).cloudinary).toEqual({ cloudName: 'demo', apiKey: '1234', apiSecret: 'secret' });
    expect(() => loadEnv({ ...valid, CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: '1234' })).toThrow('CLOUDINARY_API_SECRET');
  });

  it('turns Google sign-in on only when a client ID is given', () => {
    expect(loadEnv({ ...valid, GOOGLE_CLIENT_ID: '  ' }).googleClientId).toBeNull();
    expect(loadEnv({ ...valid, GOOGLE_CLIENT_ID: 'abc.apps.googleusercontent.com' }).googleClientId).toBe(
      'abc.apps.googleusercontent.com',
    );
  });

  it.each(Object.keys(valid))('fails when %s is missing', (key) => {
    const { [key]: _removed, ...rest } = valid as Record<string, string>;
    expect(() => loadEnv(rest)).toThrow(key);
  });

  it.each(['abc', '0', '70000', '-1', '3000.5'])(
    'fails for the invalid PORT "%s"',
    (port) => {
      expect(() => loadEnv({ ...valid, PORT: port })).toThrow('PORT');
    },
  );

  it('reads a valid PORT', () => {
    expect(loadEnv({ ...valid, PORT: '8080' }).port).toBe(8080);
  });

  it('leaves trust proxy unset by default, and reads a hop count or a keyword', () => {
    expect(loadEnv(valid).trustProxy).toBeUndefined();
    expect(loadEnv({ ...valid, TRUST_PROXY: '1' }).trustProxy).toBe(1);
    expect(loadEnv({ ...valid, TRUST_PROXY: 'loopback' }).trustProxy).toBe(
      'loopback',
    );
  });

  it('rejects an unknown TRUST_PROXY value rather than trusting every proxy by accident', () => {
    expect(() => loadEnv({ ...valid, TRUST_PROXY: 'true' })).toThrow(
      'TRUST_PROXY',
    );
  });

  it('turns Swagger on outside production, off in production, and lets SWAGGER_ENABLED override', () => {
    expect(loadEnv(valid).swaggerEnabled).toBe(true);
    expect(loadEnv({ ...production }).swaggerEnabled).toBe(
      false,
    );
    expect(
      loadEnv({ ...production, SWAGGER_ENABLED: 'true' })
        .swaggerEnabled,
    ).toBe(true);
    expect(loadEnv({ ...valid, SWAGGER_ENABLED: 'false' }).swaggerEnabled).toBe(
      false,
    );
  });
});
