import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/test-database.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    // Workers and the app under test read DATABASE_URL, so point it at the test database.
    // Uploaded test photos go to a temporary folder, never backend/uploads.
    env: { DATABASE_URL: testDatabaseUrl(), UPLOAD_DIR: join(tmpdir(), 'renta-e2e-uploads') },
  },
});
