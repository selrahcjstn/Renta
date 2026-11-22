import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // maplibre-gl (~1 MB) is the only chunk above Vite's default; it is lazy-loaded and only
    // downloads on pages that show the live map.
    chunkSizeWarningLimit: 1100,
  },
  server: {
    // Matches FRONTEND_ORIGIN in backend/.env.example.
    port: 5173,
    strictPort: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Tests never load the live map (no WebGL in jsdom); the illustrated map is used instead.
    env: { VITE_API_URL: 'http://localhost:3000/api', VITE_MAPTILER_KEY: '', VITE_GOOGLE_CLIENT_ID: '' },
  },
});
