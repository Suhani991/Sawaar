# SAWAAR — Authentication & User Management API

**Status:** Implemented in Sprint 3 (Epic 1). Base spec: [BACKEND_SPEC.md § 3.1](BACKEND_SPEC.md#31-authentication). Every endpoint below was exercised against a live server during implementation — examples are real, not illustrative.

Base URL: `/api/v1/auth`

## Conventions

- All responses use the envelope `{ success, message, data }` on success or `{ success: false, message, errors? }` on failure (`@sawaar/shared` `ApiResponse` type).
- The **access token** is returned in the JSON response body (`data.accessToken`) and must be sent as `Authorization: Bearer <token>` on subsequent requests. It expires in 15 minutes (`JWT_ACCESS_EXPIRY`).
- The **refresh token** is never returned in the JSON body — it's set as an `httpOnly`, `Secure` (production), `SameSite=Strict` cookie named `sawaar_refresh_token`, scoped to the `/api/v1/auth` path. The browser sends it automatically; a plain `fetch`/`axios` client just needs `credentials: 'include'`.
- Public registration can only create `designer`/`recruiter` accounts — `role: 'admin'` is rejected by validation. Admin accounts are provisioned directly against the database, never through this API.

---

### `POST /auth/register`

Registers a new Designer or Recruiter account, creates a minimal `Profile` stub, and sends a (mock-logged) verification email.

**Auth required:** No

**Request body:**

```json
{
  "name": "Ada Lovelace",
  "username": "ada_lovelace",
  "email": "ada@example.com",
  "password": "Password123",
  "role": "designer"
}
```

| Field      | Rule                                                           |
| ---------- | -------------------------------------------------------------- |
| `name`     | 2–100 chars                                                    |
| `username` | 3–30 chars, lowercase letters/numbers/underscores only         |
| `email`    | valid email, lowercased                                        |
| `password` | 8–128 chars, at least one uppercase, one lowercase, one number |
| `role`     | `"designer"` or `"recruiter"` only                             |

**Success — `201 Created`:**

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "6a5398559e110de394989961",
      "name": "Ada Lovelace",
      "username": "ada_lovelace",
      "email": "ada@example.com",
      "role": "designer",
      "isVerified": false,
      "isSuspended": false,
      "lastLoginAt": null,
      "createdAt": "2026-07-12T13:36:21.658Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

`Set-Cookie: sawaar_refresh_token=...; HttpOnly; Path=/api/v1/auth; SameSite=Strict`

**Errors:**

| Status | Cause                                                                          |
| ------ | ------------------------------------------------------------------------------ |
| `400`  | validation failure (weak password, invalid email/username shape, invalid role) |
| `409`  | email already registered — `"An account with this email already exists"`       |
| `409`  | username already taken — `"This username is already taken"`                    |

---

### `POST /auth/login`

**Auth required:** No · **Rate limited:** 10 requests / 15 min / IP

**Request body:**

```json
{ "email": "ada@example.com", "password": "Password123" }
```

**Success — `200 OK`:** same shape as register's `data` (`user`, `accessToken`), refresh cookie set.

**Errors:**

| Status | Cause                                                                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | validation failure (missing fields)                                                                                                           |
| `401`  | wrong email or password — deliberately identical message for both (`"Invalid email or password"`), so a client can't tell which one was wrong |
| `403`  | account is suspended — message is the admin-set suspension reason, or a generic fallback                                                      |

---

### `POST /auth/refresh`

Rotates the refresh token on every call. Reads the token from the `sawaar_refresh_token` cookie — no request body.

**Auth required:** valid refresh cookie

**Success — `200 OK`:**

```json
{ "success": true, "message": "Token refreshed", "data": { "accessToken": "eyJ..." } }
```

A new refresh cookie is also set, replacing the old one.

**Errors:**

| Status | Cause                                                                                                                                              |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `401`  | no cookie present (`"No refresh token provided"`)                                                                                                  |
| `401`  | token invalid/expired, or already-rotated (reuse detected — the whole session is invalidated server-side when this happens, forcing a fresh login) |
| `403`  | account suspended since the token was issued                                                                                                       |

---

### `POST /auth/logout`

**Auth required:** Yes (access token)

Clears the stored refresh-token hash server-side and clears the cookie client-side. Idempotent.

**Success — `204 No Content`**

---

### `POST /auth/forgot-password`

**Auth required:** No · **Rate limited:** 10 requests / 15 min / IP

**Request body:** `{ "email": "ada@example.com" }`

**Success — `200 OK`** (always, regardless of whether the email exists — no account enumeration):

```json
{
  "success": true,
  "message": "If an account exists for this email, a reset link has been sent",
  "data": null
}
```

If the account exists, a reset link (`{CLIENT_URL}/reset-password/{token}`) is sent via the mock email service (visible in server logs during development).

---

### `POST /auth/reset-password/:token`

**Auth required:** No (the token itself is the credential — single-use, 30-minute expiry)

**Request body:** `{ "newPassword": "NewPassword456" }`

**Success — `200 OK`:** `"Password has been reset — please log in again"`. All existing sessions are invalidated (refresh token hash cleared) — the user must log in again everywhere.

**Errors:**

| Status | Cause                                                                               |
| ------ | ----------------------------------------------------------------------------------- |
| `400`  | new password fails complexity rules                                                 |
| `400`  | token invalid, already used, or expired (`"Reset token is invalid or has expired"`) |

---

### `GET /auth/verify-email/:token`

A `GET` (not `POST`) so it works as a direct link clicked from an email — the token's single-use, time-limited nature (24h default) mitigates the usual "GET shouldn't mutate state" concern.

**Auth required:** No

**Success — `200 OK`:** `"Email verified successfully"` — sets `User.isVerified = true`.

**Errors:**

| Status | Cause                    |
| ------ | ------------------------ |
| `400`  | token invalid or expired |

---

### `POST /auth/resend-verification`

Not in the original spec table — added this sprint because without it, a user who loses/misses their verification email has no recovery path. Additive, not a redesign.

**Auth required:** No

**Request body:** `{ "email": "ada@example.com" }`

**Success — `200 OK`** (always — no enumeration, and a no-op if the account is already verified): `"If the account exists and is unverified, a new email has been sent"`

---

### `GET /auth/me`

Returns the authenticated user's identity, profile, and role-derived permissions in one call — the frontend never needs to hardcode role-based UI logic itself.

**Auth required:** Yes (access token)

**Success — `200 OK`:**

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "user": {
      "id": "6a5398559e110de394989961",
      "name": "Ada Lovelace",
      "username": "ada_lovelace",
      "email": "ada@example.com",
      "role": "designer",
      "isVerified": true,
      "isSuspended": false,
      "lastLoginAt": "2026-07-12T13:36:49.491Z",
      "createdAt": "2026-07-12T13:36:21.658Z"
    },
    "profile": {
      "id": "6a5398559e110de394989964",
      "profileType": "designer",
      "displayName": "Ada Lovelace",
      "headline": null,
      "bio": null,
      "photoUrl": null,
      "coverUrl": null,
      "skills": []
    },
    "permissions": [
      "profile:edit:own",
      "portfolio:create",
      "portfolio:edit:own",
      "portfolio:delete:own",
      "post:create",
      "job:apply",
      "job:save",
      "collaboration:create",
      "message:send"
    ]
  }
}
```

**Errors:**

| Status | Cause                                          |
| ------ | ---------------------------------------------- |
| `401`  | missing/malformed/invalid/expired access token |

---

## Role permission sets (`utils/permissions.ts`)

| Role        | Permissions                                                                                                                                                          |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `designer`  | `profile:edit:own`, `portfolio:create`, `portfolio:edit:own`, `portfolio:delete:own`, `post:create`, `job:apply`, `job:save`, `collaboration:create`, `message:send` |
| `recruiter` | `profile:edit:own`, `job:create`, `job:edit:own`, `job:delete:own`, `application:review:own`, `message:send`                                                         |
| `admin`     | `*` (everything)                                                                                                                                                     |

These are consumed by `permissionGuard(...permissions)` middleware in future epics — not yet attached to any route in this sprint, since no other modules exist yet to protect.

## Middleware reference

| Middleware                      | Role                                                        | File                            |
| ------------------------------- | ----------------------------------------------------------- | ------------------------------- |
| `authGuard`                     | Authentication — verifies the access token, sets `req.user` | `middleware/authGuard.ts`       |
| `roleGuard(...roles)`           | Authorization — coarse role membership                      | `middleware/roleGuard.ts`       |
| `permissionGuard(...perms)`     | Authorization — fine-grained capability check               | `middleware/permissionGuard.ts` |
| `validateRequest(schema, part)` | Validation — Zod, from Sprint 1                             | `middleware/validateRequest.ts` |
| `errorHandler`                  | Centralized error handling, from Sprint 1                   | `middleware/errorHandler.ts`    |
