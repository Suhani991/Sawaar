/**
 * Canonical set of account roles across SAWAAR.
 * Brand is modeled as a `profileType` on the recruiter profile, not a separate role —
 * see docs/ARCHITECTURE.md § 4 (User Roles) for the rationale.
 */
export enum UserRole {
  DESIGNER = 'designer',
  RECRUITER = 'recruiter',
  ADMIN = 'admin',
}
