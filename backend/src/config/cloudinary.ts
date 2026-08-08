import { v2 as cloudinary } from 'cloudinary';
import { env } from '@config/env';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME || undefined,
  api_key: env.CLOUDINARY_API_KEY || undefined,
  api_secret: env.CLOUDINARY_API_SECRET || undefined,
  secure: true,
});

/**
 * All three credentials are required together — the SDK needs the cloud name
 * to address the account, the key to identify the caller, and the secret to
 * sign the request. A partial set fails exactly like an empty one, so this
 * deliberately checks for all three rather than treating them independently.
 *
 * These are optional at the env-parsing layer (see config/env.ts) so the app
 * still boots without them — everything that isn't media upload keeps
 * working. This predicate is what lets the upload paths fail with a clear,
 * actionable message instead of leaking the SDK's raw "Must supply api_key".
 */
export function isCloudinaryConfigured(): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

/** Names of the credentials that are missing — used for a precise startup warning. */
export function missingCloudinaryVars(): string[] {
  return [
    ['CLOUDINARY_CLOUD_NAME', env.CLOUDINARY_CLOUD_NAME],
    ['CLOUDINARY_API_KEY', env.CLOUDINARY_API_KEY],
    ['CLOUDINARY_API_SECRET', env.CLOUDINARY_API_SECRET],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name as string);
}

/**
 * Upload/transformation helpers are intentionally not implemented here.
 * That logic belongs to the Portfolio epic (see docs/ARCHITECTURE.md § 10.2),
 * which will build a dedicated upload service on top of this configured client.
 */
export { cloudinary };
