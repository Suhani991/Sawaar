/**
 * Single point of access to build-time environment variables.
 * Every other module reads from here instead of `import.meta.env` directly,
 * so a missing variable is caught in one place with a clear error.
 */
function requireEnv(key: keyof ImportMetaEnv): string {
  const value = import.meta.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const ENV = {
  API_BASE_URL: requireEnv('VITE_API_BASE_URL'),
  SOCKET_URL: requireEnv('VITE_SOCKET_URL'),
} as const;
