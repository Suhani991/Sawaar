/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      '@api': path.resolve(import.meta.dirname, './src/api'),
      '@assets': path.resolve(import.meta.dirname, './src/assets'),
      '@components': path.resolve(import.meta.dirname, './src/components'),
      '@design-system': path.resolve(import.meta.dirname, './src/design-system'),
      '@pages': path.resolve(import.meta.dirname, './src/pages'),
      '@layouts': path.resolve(import.meta.dirname, './src/layouts'),
      '@hooks': path.resolve(import.meta.dirname, './src/hooks'),
      '@contexts': path.resolve(import.meta.dirname, './src/contexts'),
      '@services': path.resolve(import.meta.dirname, './src/services'),
      '@types': path.resolve(import.meta.dirname, './src/types'),
      '@utils': path.resolve(import.meta.dirname, './src/utils'),
      '@constants': path.resolve(import.meta.dirname, './src/constants'),
      '@styles': path.resolve(import.meta.dirname, './src/styles'),
      '@routes': path.resolve(import.meta.dirname, './src/routes'),
    },
  },
  server: {
    port: 5173,
    // Fail loudly instead of silently drifting to 5174, 5175, … when 5173 is
    // taken (typically by an orphaned dev server from a previous session).
    // That silent fallback is a genuine trap: the app still loads, but its
    // origin is no longer in the backend's CORS allowlist, so every
    // credentialed API call dies at the preflight with a browser-side CORS
    // error and no response headers — which looks like a backend fault and
    // isn't. Better to refuse to start and say the port is busy.
    strictPort: true,
  },
  optimizeDeps: {
    // @sawaar/shared is a symlinked npm-workspace package, so Vite serves its
    // CommonJS build raw via /@fs/ instead of pre-bundling it — and its dev-serve
    // CJS→ESM interop fails to statically detect names re-exported through
    // TypeScript's nested `__exportStar` helper (index.js -> constants/trend-weights.js),
    // throwing "does not provide an export named ..." at runtime. Forcing it through
    // esbuild's dependency optimizer (which handles this correctly) fixes it.
    include: ['@sawaar/shared'],
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.spec.{ts,tsx}'],
  },
});
