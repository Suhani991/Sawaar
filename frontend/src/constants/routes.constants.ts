/**
 * Central route-path registry. Every <Link>/<Route> references this instead of
 * a hardcoded string, so a path only ever changes in one place — see the full
 * route table in docs/ARCHITECTURE.md § 11.1.
 */
export const ROUTES = {
  HOME: '/',
} as const;
