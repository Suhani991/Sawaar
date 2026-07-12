import { v2 as cloudinary } from 'cloudinary';
import { env } from '@config/env';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME || undefined,
  api_key: env.CLOUDINARY_API_KEY || undefined,
  api_secret: env.CLOUDINARY_API_SECRET || undefined,
  secure: true,
});

/**
 * Upload/transformation helpers are intentionally not implemented here.
 * That logic belongs to the Portfolio epic (see docs/ARCHITECTURE.md § 10.2),
 * which will build a dedicated upload service on top of this configured client.
 */
export { cloudinary };
