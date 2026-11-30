import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    // Unit tests never connect to a database; these only satisfy the startup check in src/config/env.ts.
    env: {
      DATABASE_URL: 'postgresql://unit:test@localhost:5432/renta_unit',
      FRONTEND_ORIGIN: 'http://localhost:5173',
      JWT_ACCESS_SECRET: 'unit-test-access-secret-0123456789abcdef',
      JWT_REFRESH_SECRET: 'unit-test-refresh-secret-0123456789abcdef',
      // Wins over backend/.env, so tests never send real email.
      SMTP_URL: '',
    },
  },
});
