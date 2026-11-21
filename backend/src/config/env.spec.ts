import { loadEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  FRONTEND_ORIGIN: 'http://localhost:5173',
};

describe('loadEnv', () => {
  it('returns typed settings with defaults', () => {
    expect(loadEnv(valid)).toMatchObject({
      port: 3000,
      nodeEnv: 'development',
      trustProxy: undefined,
    });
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
    expect(loadEnv({ ...valid, NODE_ENV: 'production' }).swaggerEnabled).toBe(
      false,
    );
    expect(
      loadEnv({ ...valid, NODE_ENV: 'production', SWAGGER_ENABLED: 'true' })
        .swaggerEnabled,
    ).toBe(true);
    expect(loadEnv({ ...valid, SWAGGER_ENABLED: 'false' }).swaggerEnabled).toBe(
      false,
    );
  });
});
