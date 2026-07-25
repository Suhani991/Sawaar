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
