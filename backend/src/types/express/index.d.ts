import type { UserRole } from '@sawaar/shared';

declare global {
  namespace Express {
    interface Request {
      /**
       * Populated by the auth middleware once Epic 1 (Authentication) is implemented.
       * Typed here now so downstream modules can compile against a stable shape.
       */
      user?: {
        id: string;
        role: UserRole;
      };

      /**
       * Output of validateRequest() — validated body/query/params, keyed by request part.
       */
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};
