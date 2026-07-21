import { defineConfig } from 'vitest/config';
import path from 'node:path';

// Mirrors the path aliases in tsconfig.json — Vitest resolves modules itself
// (esbuild-based), so it doesn't read tsconfig "paths" automatically.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    globals: false,
    // config/env.ts validates process.env at import time (and exits the process
    // on failure) — these values just need to satisfy that schema. None of the
    // unit tests in this suite open a real Mongo connection.
    env: {
      NODE_ENV: 'test',
      MONGO_URI: 'mongodb://localhost:27017/sawaar_test',
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      CORS_ORIGIN: 'http://localhost:5173',
    },
  },
  resolve: {
    alias: {
      '@config': path.resolve(__dirname, './src/config'),
      '@controllers': path.resolve(__dirname, './src/controllers'),
      '@routes': path.resolve(__dirname, './src/routes'),
      '@middleware': path.resolve(__dirname, './src/middleware'),
      '@models': path.resolve(__dirname, './src/models'),
      '@services': path.resolve(__dirname, './src/services'),
      '@repositories': path.resolve(__dirname, './src/repositories'),
      '@validators': path.resolve(__dirname, './src/validators'),
      '@interfaces': path.resolve(__dirname, './src/interfaces'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@ai': path.resolve(__dirname, './src/ai'),
      '@socket': path.resolve(__dirname, './src/socket'),
      '@database': path.resolve(__dirname, './src/database'),
      '@events': path.resolve(__dirname, './src/events'),
      '@': path.resolve(__dirname, './src'),
    },
  },
});
