# SAWAAR — Backend Specification (Sprint 2)

**Status:** Planning only — no implementation code in this document, per Sprint 2 scope.
**Builds on:** [docs/ARCHITECTURE.md](ARCHITECTURE.md) (high-level architecture, established in Sprint 0/1). This document goes one level deeper: exact schemas, exact endpoints, exact AI pipelines, exact security mechanics — the specification the implementation epics will be built against.

---

## Table of Contents

1. [Database Design](#1-database-design)
2. [Relationship Design](#2-relationship-design)
3. [API Design](#3-api-design)
4. [AI Service Architecture](#4-ai-service-architecture)
5. [Backend Folder Organization](#5-backend-folder-organization)
6. [Security Plan](#6-security-plan)
7. [Final Database Schema Summary](#7-final-database-schema-summary)
8. [API Roadmap](#8-api-roadmap)
9. [AI Module Roadmap](#9-ai-module-roadmap)
10. [Recommended Implementation Order](#10-recommended-implementation-order)

---

## 1. Database Design

A note on scope before the collections: this section refines the DB planning in `docs/ARCHITECTURE.md § 8` into the full 21-collection model requested for Sprint 2. Two deliberate upgrades over the Sprint 0 sketch, both explained where they occur below:

- **Media is its own collection (`PortfolioMedia`)**, not an embedded array on `PortfolioProject` — because each media item has its own independent AI-analysis lifecycle.
- **`Like`, `Bookmark`, and `Comment` are separate top-level collections** (per this sprint's explicit requirement) but each stays **polymorphic** internally (`targetType` + `targetId`), so a single schema/service/index pattern serves both Posts and Portfolio Projects instead of four near-duplicate collections.

### 1.1 User

**Purpose:** the authentication identity. Deliberately lean — this is the document read most often (every authenticated request resolves back to a user), so it carries only auth-relevant fields. Display/professional data lives in `Profile`.

| Field                     | Type                               | Required | Notes                                 |
| ------------------------- | ---------------------------------- | -------- | ------------------------------------- |
| `_id`                     | ObjectId                           | —        |                                       |
| `email`                   | String                             | ✅       | unique, lowercase, indexed            |
| `passwordHash`            | String                             | ✅       | `select: false`                       |
| `role`                    | Enum: `designer, recruiter, admin` | ✅       | default `designer`                    |
| `isVerified`              | Boolean                            | —        | default `false`                       |
| `isSuspended`             | Boolean                            | —        | default `false`                       |
| `suspendedReason`         | String                             | optional |                                       |
| `refreshTokenHash`        | String                             | optional | `select: false`; see scalability note |
| `passwordResetTokenHash`  | String                             | optional | `select: false`, single-use           |
| `passwordResetExpires`    | Date                               | optional |                                       |
| `lastLoginAt`             | Date                               | optional |                                       |
| `createdAt` / `updatedAt` | Date                               | —        | timestamps                            |

- **References:** target of every `*Id: ref User` field across the schema (see § 2 for the rule on referencing `User` vs `Profile`).
- **Embedded vs referenced:** N/A — `User` is a root entity.
- **Indexes:** `email` (unique), `role`, `createdAt`.
- **Validation:** email format and password strength are Zod-layer concerns (DTO), not schema concerns — the schema's `match` regex on `email` is a backstop, not the primary check.
- **Scalability:** a single `refreshTokenHash` field supports exactly one active session per user. **Recommended upgrade path** (not built in Epic 1, but flagged now so the schema doesn't need to change later): a dedicated `Session`/`RefreshToken` collection keyed by `{ userId, tokenId, deviceInfo, expiresAt }`, enabling multi-device login and per-device revocation. Because nothing else references `refreshTokenHash` directly, this migration is additive and doesn't touch any other collection.

### 1.2 Profile

**Purpose:** professional/display data, 1:1 with `User`. Split out so the hot, small `User` document isn't dragged down by a large, infrequently-read-in-bulk profile document.

| Field                              | Type                                        | Required | Notes                                                                                    |
| ---------------------------------- | ------------------------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `_id`                              | ObjectId                                    | —        |                                                                                          |
| `userId`                           | ObjectId → User                             | ✅       | unique indexed                                                                           |
| `profileType`                      | Enum: `designer, recruiter, brand`          | ✅       | brand is a profile-level distinction, not a `User.role` — see `docs/ARCHITECTURE.md § 4` |
| `displayName`                      | String                                      | ✅       |                                                                                          |
| `headline`                         | String                                      | optional | short tagline                                                                            |
| `bio`                              | String                                      | optional | maxlength 1000                                                                           |
| `photoUrl`, `photoPublicId`        | String                                      | optional | Cloudinary                                                                               |
| `coverUrl`, `coverPublicId`        | String                                      | optional | Cloudinary                                                                               |
| `skills`                           | [String]                                    | optional | capped at 30 (Zod-enforced); indexed                                                     |
| `experience`                       | [{ title, company, from, to, description }] | optional | embedded                                                                                 |
| `education`                        | [{ institute, degree, from, to }]           | optional | embedded                                                                                 |
| `socialLinks`                      | { website, instagram, linkedin, behance }   | optional | embedded                                                                                 |
| `location`                         | { city, country }                           | optional | embedded                                                                                 |
| `company`                          | { name, industry, website }                 | optional | recruiter/brand only                                                                     |
| `followersCount`, `followingCount` | Number                                      | —        | denormalized, default 0                                                                  |
| `portfolioProjectsCount`           | Number                                      | —        | denormalized, default 0                                                                  |
| `createdAt` / `updatedAt`          | Date                                        | —        |                                                                                          |

- **Embedded vs referenced:** `experience`, `education`, `socialLinks`, `location`, `company` are embedded — small, bounded, always fetched with the profile, never queried independently. Classic embed case.
- **References:** `userId` → `User`.
- **Indexes:** `userId` (unique); `skills` (multikey, feeds `TalentMatch` and search); `profileType`; text index on `displayName` + `bio` + `skills`.
- **Validation:** `bio` maxlength; `skills` length cap at the DTO layer; `experience` date-range sanity (`to > from`) at the service layer (Mongoose can't express this cleanly across array subdocuments).
- **Scalability:** denormalized counters (`followersCount`, etc.) must be updated at the same service-layer transaction boundary as the `Follow`/`PortfolioProject` write that changes them — this is an explicit consistency responsibility of the `FollowService`/`PortfolioService`, not automatic.

### 1.3 PortfolioProject

**Purpose:** a designer's showcased project/collection — the parent container for media, and the unit that search, `TrendPulse`, and `TalentMatch` operate on.

| Field                                           | Type                                                                | Required | Notes                                |
| ----------------------------------------------- | ------------------------------------------------------------------- | -------- | ------------------------------------ |
| `_id`                                           | ObjectId                                                            | —        |                                      |
| `ownerId`                                       | ObjectId → User                                                     | ✅       | indexed                              |
| `title`                                         | String                                                              | ✅       | maxlength 150                        |
| `description`                                   | String                                                              | optional | maxlength 2000                       |
| `category`                                      | String (controlled tag list)                                        | optional | indexed                              |
| `coverMediaId`                                  | ObjectId → PortfolioMedia                                           | optional | which media item is the thumbnail    |
| `mediaCount`                                    | Number                                                              | —        | denormalized, default 0              |
| `status`                                        | Enum: `draft, published`                                            | —        | default `published`                  |
| `aggregateAiTags`                               | { garmentTypes[], styles[], colorPalette[], fabrics[], keywords[] } | —        | **denormalized rollup**, see below   |
| `latestTrendScore`                              | { score, confidence, computedAt }                                   | optional | **denormalized snapshot**, see below |
| `likesCount`, `commentsCount`, `bookmarksCount` | Number                                                              | —        | denormalized, default 0              |
| `createdAt` / `updatedAt`                       | Date                                                                | —        |                                      |

- **Embedded vs referenced:** media is **referenced** (own collection, § 1.4) — each media item needs independent `AIImageAnalysis` lineage, independent add/remove/reorder, and independent moderation. `aggregateAiTags` and `latestTrendScore` **are** embedded, deliberately, as read-optimized summaries: the source of truth lives in `AIImageAnalysis` and `TrendScore` respectively, but every card/list render needs this data with zero joins.
- **Indexes:** `ownerId`; `category`; `aggregateAiTags.keywords` (multikey); text index on `title` + `description` + `aggregateAiTags`; compound `{ ownerId, createdAt }` for profile listings.
- **Validation:** `title` required; `category` from an allowed/curated list; `status` enum.
- **Scalability — the one real gotcha here:** `aggregateAiTags` must be recomputed whenever a child `PortfolioMedia`'s analysis completes or changes. This is **event-driven denormalization**: `StyleSenseService` emits `media.analyzed` after writing `AIImageAnalysis`, and a listener on `PortfolioProjectService` recomputes the rollup for that project. This coupling is the price of fast reads — call it out explicitly in the Portfolio epic's design so it isn't missed.

### 1.4 PortfolioMedia

**Purpose:** one image/video asset — the direct, individual target of `StyleSense` analysis.

| Field                     | Type                              | Required | Notes                                                              |
| ------------------------- | --------------------------------- | -------- | ------------------------------------------------------------------ |
| `_id`                     | ObjectId                          | —        |                                                                    |
| `projectId`               | ObjectId → PortfolioProject       | ✅       | indexed                                                            |
| `ownerId`                 | ObjectId → User                   | ✅       | indexed; denormalized from project to authorize without a populate |
| `type`                    | Enum: `image, video`              | ✅       |                                                                    |
| `url`                     | String                            | ✅       | Cloudinary secure_url                                              |
| `publicId`                | String                            | ✅       | needed for deletion/transformation                                 |
| `order`                   | Number                            | —        | default 0, display order within project                            |
| `width`, `height`         | Number                            | optional | from Cloudinary response                                           |
| `aiAnalysisId`            | ObjectId → AIImageAnalysis        | optional | set once analysis completes                                        |
| `aiStatus`                | Enum: `pending, analyzed, failed` | —        | default `pending`, indexed                                         |
| `createdAt` / `updatedAt` | Date                              | —        |                                                                    |

- **Embedded vs referenced:** `aiAnalysisId` is referenced, not embedded — `AIImageAnalysis` is independently versioned/auditable (see § 1.17) and can be re-run without touching this document's identity.
- **Indexes:** `projectId`; `ownerId`; `aiStatus` (background workers sweep for `pending`/`failed` to retry); compound `{ projectId, order }`.
- **Validation:** `type` enum; URL shape validated at the service layer post-upload (not a schema concern).
- **Scalability:** Mongo has no FK cascade — deleting a `PortfolioProject` must explicitly cascade-delete its `PortfolioMedia` (and their `AIImageAnalysis`) at the service layer inside a transaction/session, or orphans accumulate.

### 1.5 Post

**Purpose:** social-feed content. Deliberately a separate collection from `PortfolioProject` — different lifecycle (chronological, lightweight) vs. curated, permanent portfolio work.

| Field                                           | Type                        | Required  | Notes                            |
| ----------------------------------------------- | --------------------------- | --------- | -------------------------------- |
| `_id`                                           | ObjectId                    | —         |                                  |
| `authorId`                                      | ObjectId → User             | ✅        | indexed                          |
| `text`                                          | String                      | optional* | maxlength 3000                   |
| `media`                                         | [{ url, publicId, type }]   | optional* | **embedded**, capped at 10 items |
| `linkedPortfolioProjectId`                      | ObjectId → PortfolioProject | optional  | a post can showcase a project    |
| `visibility`                                    | Enum: `public, followers`   | —         | default `public`                 |
| `likesCount`, `commentsCount`, `bookmarksCount` | Number                      | —         | denormalized, default 0          |
| `createdAt` / `updatedAt`                       | Date                        | —         |                                  |

*At least one of `text`/`media` must be present — enforced by a custom Mongoose validator, since "at least one of two fields" isn't expressible via `required` alone.

- **Embedded vs referenced — the deliberate contrast with `PortfolioMedia`:** `Post.media` **is** embedded. It's small, bounded, and — critically — a feed image has no independent AI-analysis lifecycle or moderation need beyond the post itself. This is the same data shape (image URL + type) as `PortfolioMedia`, embedded here and referenced there, purely because of what else needs to point at it.
- **Indexes:** `authorId`; `createdAt`; compound `{ authorId, createdAt }`.
- **Scalability — known, accepted limit:** the feed query (`find({ authorId: { $in: followingIds } })`) doesn't scale gracefully once a user follows thousands of accounts. A fan-out-on-write timeline collection is the standard fix, explicitly deferred — flagged here so it isn't a surprise later, not solved now.

### 1.6 Comment

**Purpose:** a comment on a `Post` or `PortfolioProject` — its own collection per this sprint's requirement, kept **polymorphic** so one schema/service serves both content types.

| Field                     | Type                           | Required | Notes                                                  |
| ------------------------- | ------------------------------ | -------- | ------------------------------------------------------ |
| `_id`                     | ObjectId                       | —        |                                                        |
| `authorId`                | ObjectId → User                | ✅       |                                                        |
| `targetType`              | Enum: `post, portfolioProject` | ✅       | indexed                                                |
| `targetId`                | ObjectId                       | ✅       | indexed (compound with `targetType`)                   |
| `text`                    | String                         | ✅       | maxlength 1000                                         |
| `parentCommentId`         | ObjectId → Comment             | optional | one-level reply threading (scope decision — can defer) |
| `createdAt` / `updatedAt` | Date                           | —        |                                                        |

- **Indexes:** compound `{ targetType, targetId, createdAt }` (the actual query: "comments on this target, newest first"); `authorId`.
- **Validation:** `text` non-empty after trim.
- **Embedded vs referenced:** referenced, correctly — comments are unbounded and paginated independently; embedding was never viable here regardless of the "own collection" requirement.

### 1.7 Like

**Purpose:** records a user liking a `Post` or `PortfolioProject`. Its own collection, polymorphic.

| Field        | Type                           | Required | Notes |
| ------------ | ------------------------------ | -------- | ----- |
| `_id`        | ObjectId                       | —        |       |
| `userId`     | ObjectId → User                | ✅       |       |
| `targetType` | Enum: `post, portfolioProject` | ✅       |       |
| `targetId`   | ObjectId                       | ✅       |       |
| `createdAt`  | Date                           | —        |       |

- **Indexes:** **unique** compound `{ userId, targetType, targetId }` — this is the load-bearing index; it both prevents duplicate likes and makes "did I like this" an index-only lookup. Compound `{ targetType, targetId }` for listing likers.
- **Validation:** enforced by the unique index; like/unlike is an idempotent toggle at the service layer (upsert / delete-if-exists).
- **Scalability:** highest-growth collection alongside `Notification`/`Message`. `likesCount` denormalized on the target document means this collection is never counted live for rendering — only for the toggle check itself.

### 1.8 Bookmark

**Purpose:** saved-for-later content. Same polymorphic shape as `Like`, extended to a third target type since jobs are bookmarkable too (per the Job Board feature set).

| Field        | Type                                | Required | Notes |
| ------------ | ----------------------------------- | -------- | ----- |
| `_id`        | ObjectId                            | —        |       |
| `userId`     | ObjectId → User                     | ✅       |       |
| `targetType` | Enum: `post, portfolioProject, job` | ✅       |       |
| `targetId`   | ObjectId                            | ✅       |       |
| `createdAt`  | Date                                | —        |       |

- **Indexes:** unique compound `{ userId, targetType, targetId }`; compound `{ userId, createdAt }` for "my bookmarks" listing.
- **Scalability:** same profile as `Like`.

### 1.9 Follow (Followers)

**Purpose:** a directed follow relationship between two users.

| Field         | Type            | Required | Notes   |
| ------------- | --------------- | -------- | ------- |
| `_id`         | ObjectId        | —        |         |
| `followerId`  | ObjectId → User | ✅       | indexed |
| `followingId` | ObjectId → User | ✅       | indexed |
| `createdAt`   | Date            | —        |         |

- **Indexes:** unique compound `{ followerId, followingId }` (prevents duplicates, makes follow/unfollow an idempotent toggle); single index on `followingId` ("my followers"); single index on `followerId` ("who I follow" — feeds the feed query).
- **Validation:** `followerId !== followingId`, enforced at the service layer.
- **Scalability:** `Profile.followersCount`/`followingCount` are updated at the same service boundary as this write. The genuine scaling limit is the feed-query pattern noted under `Post`, not this collection itself.

### 1.10 Job

**Purpose:** a recruiter's job posting.

| Field                     | Type                                                | Required | Notes                   |
| ------------------------- | --------------------------------------------------- | -------- | ----------------------- |
| `_id`                     | ObjectId                                            | —        |                         |
| `recruiterId`             | ObjectId → User                                     | ✅       | indexed                 |
| `title`                   | String                                              | ✅       |                         |
| `description`             | String                                              | ✅       | maxlength 5000          |
| `requiredSkills`          | [String]                                            | ✅       | indexed (multikey)      |
| `experienceLevel`         | Enum: `entry, mid, senior`                          | optional |                         |
| `location`                | { city, country, remote }                           | optional | embedded                |
| `type`                    | Enum: `full-time, part-time, freelance, internship` | ✅       |                         |
| `salaryRange`             | { min, max, currency }                              | optional | embedded                |
| `deadline`                | Date                                                | optional | indexed                 |
| `status`                  | Enum: `open, closed, draft`                         | —        | default `open`, indexed |
| `applicationsCount`       | Number                                              | —        | denormalized, default 0 |
| `createdAt` / `updatedAt` | Date                                                | —        |                         |

- **Indexes:** `recruiterId`; `requiredSkills` (multikey); `status`; compound `{ status, createdAt }` (the public job-listing default sort/filter); text index on `title` + `description` + `requiredSkills`.
- **Validation:** `deadline` must be a future date at creation (service-layer check).
- **Scalability:** `status` index is critical since every public job search filters `status: 'open'` first.

### 1.11 JobApplication

**Purpose:** a designer's application to a specific job. This is where the **application-time** `TalentMatch` score lives — distinct from `JobRecommendation` (§ 1.19), which is precomputed _before_ any application exists.

| Field                        | Type                                          | Required | Notes                           |
| ---------------------------- | --------------------------------------------- | -------- | ------------------------------- |
| `_id`                        | ObjectId                                      | —        |                                 |
| `jobId`                      | ObjectId → Job                                | ✅       | indexed                         |
| `designerId`                 | ObjectId → User                               | ✅       | indexed                         |
| `coverNote`                  | String                                        | optional | maxlength 2000                  |
| `attachedPortfolioProjectId` | ObjectId → PortfolioProject                   | optional |                                 |
| `matchScore`                 | { score, explanation, computedAt }            | optional | populated async post-submission |
| `status`                     | Enum: `applied, shortlisted, rejected, hired` | —        | default `applied`, indexed      |
| `createdAt` / `updatedAt`    | Date                                          | —        |                                 |

- **Indexes:** **unique** compound `{ jobId, designerId }` (one application per job per designer); compound `{ jobId, status }` (recruiter filtering); `designerId` ("my applications").
- **Validation:** the target job must have `status: 'open'` at application time (service-layer check, not schema-level).
- **Scalability:** `matchScore` is computed asynchronously after the application document is created (identical async pattern to `StyleSense` — see § 4) so submission is never blocked on an AI call.

### 1.12 Collaboration

**Purpose:** peer collaboration request board.

| Field                     | Type                                                                 | Required | Notes              |
| ------------------------- | -------------------------------------------------------------------- | -------- | ------------------ |
| `_id`                     | ObjectId                                                             | —        |                    |
| `ownerId`                 | ObjectId → User                                                      | ✅       | indexed            |
| `title`                   | String                                                               | ✅       |                    |
| `description`             | String                                                               | ✅       | maxlength 2000     |
| `skillTags`               | [String]                                                             | optional | indexed (multikey) |
| `deadline`                | Date                                                                 | optional |                    |
| `status`                  | Enum: `open, closed`                                                 | —        | default `open`     |
| `requests`                | [{ designerId, status: `pending\|accepted\|rejected`, requestedAt }] | —        | embedded           |
| `createdAt` / `updatedAt` | Date                                                                 | —        |                    |

- **Embedded vs referenced:** `requests[]` is embedded — realistically bounded (tens, not millions, of join-requests per posting), always read together with the parent when the owner reviews them, no independent query pattern. **Watch-point:** if a collaboration could go viral (thousands of requests), this would need its own collection — noted, not solved, since it's out of proportion for this feature's expected usage.
- **Indexes:** `ownerId`; `skillTags` (multikey); `status`.
- **Validation:** a given `designerId` may only appear once in `requests` — service-layer check.

### 1.13 Conversation

**Purpose:** a chat thread between two or more participants.

| Field                     | Type                       | Required | Notes                     |
| ------------------------- | -------------------------- | -------- | ------------------------- |
| `_id`                     | ObjectId                   | —        |                           |
| `participantIds`          | [ObjectId → User]          | ✅       | indexed (multikey)        |
| `isGroup`                 | Boolean                    | —        | default `false`           |
| `lastMessage`             | { text, senderId, sentAt } | optional | **denormalized snapshot** |
| `lastMessageAt`           | Date                       | —        | indexed                   |
| `createdAt` / `updatedAt` | Date                       | —        |                           |

- **Embedded vs referenced:** `lastMessage` is an embedded, denormalized summary (renders the conversation list with zero joins); full history lives in `Message` — the same "summary embedded, detail referenced" pattern as `PortfolioProject.latestTrendScore`.
- **Indexes:** `participantIds` (multikey — "conversations I'm in"); `lastMessageAt` (sort by recency).
- **Validation:** `participantIds.length >= 2`.
- **Scalability/implementation note:** for 1:1 chat, add a deterministic sorted-pair key (e.g., a hash of the two sorted participant IDs) with a unique index, to prevent duplicate conversations being created between the same two users.

### 1.14 Message

**Purpose:** an individual chat message — the highest-volume collection in the whole system at real scale.

| Field                     | Type                    | Required  | Notes        |
| ------------------------- | ----------------------- | --------- | ------------ |
| `_id`                     | ObjectId                | —         |              |
| `conversationId`          | ObjectId → Conversation | ✅        | indexed      |
| `senderId`                | ObjectId → User         | ✅        |              |
| `text`                    | String                  | optional* |              |
| `fileUrl`, `filePublicId` | String                  | optional* | Cloudinary   |
| `seenBy`                  | [ObjectId → User]       | —         | default `[]` |
| `createdAt`               | Date                    | —         |              |

*At least one of `text`/`fileUrl` required (custom validator).

- **Indexes:** compound `{ conversationId, createdAt }` — by far the dominant query (paginated history).
- **Scalability:** flagged explicitly as the collection most likely to need archiving/cold-storage of old messages in a future sprint. Not solved now — noted so it isn't a surprise.

### 1.15 Notification

**Purpose:** per-user notification feed, fan-out-on-write from every triggering event across the platform.

| Field         | Type                                                                                | Required | Notes                                  |
| ------------- | ----------------------------------------------------------------------------------- | -------- | -------------------------------------- |
| `_id`         | ObjectId                                                                            | —        |                                        |
| `recipientId` | ObjectId → User                                                                     | ✅       | indexed                                |
| `type`        | Enum: `like, comment, follow, job_status, message, collab_request, collab_response` | ✅       |                                        |
| `actorId`     | ObjectId → User                                                                     | optional | who triggered it                       |
| `payload`     | { targetType, targetId, preview }                                                   | —        | denormalized, renders without populate |
| `isRead`      | Boolean                                                                             | —        | default `false`, indexed               |
| `createdAt`   | Date                                                                                | —        | indexed, **TTL**                       |

- **Indexes:** compound `{ recipientId, createdAt }`; compound `{ recipientId, isRead }` (unread badge count). **TTL index on `createdAt`** (e.g., 90 days) — not optional at scale, since this collection is written on every social action platform-wide.
- **Scalability:** second-highest write-throughput collection after `Message`; the TTL index is load-bearing, not a nice-to-have.

### 1.16 Report

**Purpose:** user-submitted abuse/spam reports for moderation.

| Field                     | Type                                                                 | Required | Notes                   |
| ------------------------- | -------------------------------------------------------------------- | -------- | ----------------------- |
| `_id`                     | ObjectId                                                             | —        |                         |
| `reporterId`              | ObjectId → User                                                      | ✅       |                         |
| `targetType`              | Enum: `user, post, portfolioProject, job, comment`                   | ✅       |                         |
| `targetId`                | ObjectId                                                             | ✅       | indexed                 |
| `reason`                  | Enum: `spam, harassment, inappropriate_content, fake_profile, other` | ✅       |                         |
| `details`                 | String                                                               | optional | maxlength 1000          |
| `status`                  | Enum: `open, resolved, dismissed`                                    | —        | default `open`, indexed |
| `resolvedBy`              | ObjectId → User                                                      | optional | admin                   |
| `resolutionNote`          | String                                                               | optional |                         |
| `createdAt` / `updatedAt` | Date                                                                 | —        |                         |

- **Indexes:** compound `{ status, createdAt }` (admin queue, oldest-open-first); compound `{ targetType, targetId }` (repeat-offender detection across reports).
- **Scalability:** low relative volume; no special concerns.

### 1.17 AIImageAnalysis

**Purpose:** `StyleSense` output — one document per analyzed `PortfolioMedia` item. The audit/versioned record of what the AI actually returned, kept independent of the media document itself.

| Field          | Type                      | Required | Notes                                             |
| -------------- | ------------------------- | -------- | ------------------------------------------------- |
| `_id`          | ObjectId                  | —        |                                                   |
| `mediaId`      | ObjectId → PortfolioMedia | ✅       | unique indexed — see scalability note             |
| `garmentType`  | String                    | —        |                                                   |
| `style`        | String                    | —        |                                                   |
| `colorPalette` | [String]                  | —        |                                                   |
| `fabric`       | String                    | —        |                                                   |
| `occasion`     | String                    | —        |                                                   |
| `season`       | String                    | —        |                                                   |
| `keywords`     | [String]                  | —        | indexed (multikey)                                |
| `modelVersion` | String                    | ✅       | which provider/model/prompt version produced this |
| `rawResponse`  | Mixed                     | optional | raw model output, kept for debugging/reprocessing |
| `status`       | Enum: `success, failed`   | ✅       |                                                   |
| `errorMessage` | String                    | optional | if `status: failed`                               |
| `createdAt`    | Date                      | —        |                                                   |

- **Indexes:** `mediaId` (unique for MVP — see below); `keywords` (multikey).
- **Validation:** if `status: success`, structured fields should be populated — a service-layer check, not a schema requirement (a failed analysis legitimately has nulls).
- **Scalability/future-proofing:** unique-per-media works for MVP but blocks re-analysis history (e.g., after a model upgrade). **Upgrade path:** drop the unique constraint, add `isLatest: Boolean` with a compound index `{ mediaId, isLatest }`, and keep historical rows instead of overwriting. Flagged now so it's a additive migration later, not a breaking one.

### 1.18 TrendScore

**Purpose:** `TrendPulse` output — the historical record of trend scoring for a `PortfolioProject` (project-level, aggregating across its media's AI tags against the current trend reference set).

| Field                   | Type                        | Required | Notes                                               |
| ----------------------- | --------------------------- | -------- | --------------------------------------------------- |
| `_id`                   | ObjectId                    | —        |                                                     |
| `projectId`             | ObjectId → PortfolioProject | ✅       | indexed                                             |
| `score`                 | Number (0–100)              | ✅       |                                                     |
| `confidence`            | Number (0–100)              | ✅       |                                                     |
| `explanation`           | String                      | ✅       |                                                     |
| `trendReferenceVersion` | String                      | ✅       | which version of the curated trend dataset was used |
| `computedAt`            | Date                        | —        | indexed                                             |

- **Indexes:** compound `{ projectId, computedAt }` (history, latest first); `score` (feeds "trending now" discovery queries across all projects).
- **Validation:** `score`/`confidence` bounded 0–100 via Mongoose `min`/`max`.
- **Embedded vs referenced:** full history lives here; `PortfolioProject.latestTrendScore` embeds just the newest snapshot — the same summary/detail split used elsewhere.

### 1.19 JobRecommendation

**Purpose:** `TalentMatch` output for **proactive discovery** — this is _not_ the same thing as `JobApplication.matchScore`. It powers "recommended jobs for you" (designer side) and "recommended candidates" (recruiter side) _before_ any application exists.

| Field         | Type            | Required | Notes                                        |
| ------------- | --------------- | -------- | -------------------------------------------- |
| `_id`         | ObjectId        | —        |                                              |
| `jobId`       | ObjectId → Job  | ✅       | indexed                                      |
| `designerId`  | ObjectId → User | ✅       | indexed                                      |
| `score`       | Number (0–100)  | ✅       |                                              |
| `explanation` | String          | ✅       |                                              |
| `rank`        | Number          | optional | position within this job's candidate ranking |
| `computedAt`  | Date            | —        | indexed                                      |
| `expiresAt`   | Date            | —        | indexed, **TTL**                             |

- **Indexes:** **unique** compound `{ jobId, designerId }` (recompute overwrites, never duplicates); compound `{ designerId, score }` (designer's top matches); compound `{ jobId, score }` (recruiter's top candidates); TTL on `expiresAt`.
- **Scalability — the important one:** this is a combinatorial collection (designers × open jobs). It must never be generated as a full cross-join. Generate selectively — e.g., top-K candidates per job via a batch job, or only for designers who opted in — see § 4.3.

### 1.20 RecruiterAnalytics

**Purpose:** aggregated recruiter-dashboard stats, deliberately **not** computed live via aggregation pipelines on every dashboard load — a materialized view refreshed on a schedule.

| Field                       | Type            | Required | Notes          |
| --------------------------- | --------------- | -------- | -------------- |
| `_id`                       | ObjectId        | —        |                |
| `recruiterId`               | ObjectId → User | ✅       | unique indexed |
| `totalJobsPosted`           | Number          | —        | default 0      |
| `activeJobsCount`           | Number          | —        | default 0      |
| `totalApplicationsReceived` | Number          | —        | default 0      |
| `totalHires`                | Number          | —        | default 0      |
| `averageMatchScore`         | Number          | optional |                |
| `viewsLast30Days`           | Number          | —        | default 0      |
| `lastComputedAt`            | Date            | —        |                |

- **Indexes:** `recruiterId` unique.
- **Scalability:** refreshed by a scheduled job (e.g., nightly), not on read — the explicit contrast with the real-time denormalized counters used elsewhere (`likesCount`, etc.). Different pattern for a different reason: those counters change on every single write and must stay live; these stats are dashboard-only and tolerate staleness.

### 1.21 AdminLog

**Purpose:** append-only audit trail of admin moderation actions.

| Field        | Type                                                                                                            | Required | Notes   |
| ------------ | --------------------------------------------------------------------------------------------------------------- | -------- | ------- |
| `_id`        | ObjectId                                                                                                        | —        |         |
| `adminId`    | ObjectId → User                                                                                                 | ✅       | indexed |
| `action`     | Enum: `suspend_user, unsuspend_user, delete_post, delete_portfolio, delete_job, resolve_report, dismiss_report` | ✅       |         |
| `targetType` | Enum: `user, post, portfolioProject, job, report`                                                               | ✅       |         |
| `targetId`   | ObjectId                                                                                                        | ✅       |         |
| `reason`     | String                                                                                                          | optional |         |
| `createdAt`  | Date                                                                                                            | —        | indexed |

- **Indexes:** compound `{ adminId, createdAt }`; compound `{ targetType, targetId }` (full action history against one entity).
- **Invariant:** this collection is append-only. The repository layer for `AdminLog` should expose only `create`/`find` — no `updateById`/`deleteById` — enforced by simply not writing those methods, since audit integrity depends on it.

---

## 2. Relationship Design

### 2.1 The core rule: content references `User`, not `Profile`

Every collection that records authorship or ownership (`Post.authorId`, `PortfolioProject.ownerId`, `Job.recruiterId`, `Comment.authorId`, etc.) references **`User._id`**, never `Profile._id`. `Profile` is joined in at query time (via `populate` or a manual lookup) whenever display data (name, photo) is needed. This means a profile can be edited freely without touching any of the dozens of collections that reference the person who owns it — the reference point never moves.

### 2.2 Chain 1 — User → Profile → Portfolio → Portfolio Media

```
User (1) ──── (1) Profile
  │
  └──(1)──── (N) PortfolioProject ──(1)──── (N) PortfolioMedia ──(1)──── (1) AIImageAnalysis
                       │
                       └──(1)──── (N) TrendScore
```

- **User ↔ Profile: reference, 1:1.** Split for read-pattern reasons (§ 1.2), not cardinality reasons — it's a true 1:1, but the two documents are read at very different frequencies.
- **PortfolioProject ↔ PortfolioMedia: reference, 1:N.** Each media item has its own AI lifecycle; embedding would force the whole project document to be rewritten every time one photo finishes analysis.
- **PortfolioMedia ↔ AIImageAnalysis: reference, 1:1** (for MVP). Kept separate so the analysis record can carry a large `rawResponse` payload and independent versioning without bloating the media document.
- **PortfolioProject ↔ TrendScore: reference, 1:N** (history) **+ embedded snapshot** (`latestTrendScore`) for fast reads. This is the "detail referenced, summary embedded" pattern used three times in this schema (also `Conversation.lastMessage`, and `PortfolioProject.aggregateAiTags`).

### 2.3 Chain 2 — User → Posts → Comments → Likes

```
User (1) ──── (N) Post
                │
                ├──(N)──── Comment  [targetType: 'post']
                └──(N)──── Like     [targetType: 'post']
                └──(N)──── Bookmark [targetType: 'post']
```

- **Post ↔ Comment/Like/Bookmark: reference, 1:N, polymorphic.** These three collections don't have a foreign key to `Post` specifically — they have `{ targetType, targetId }`, which can equally point at a `PortfolioProject`. This is why the _exact same_ schema serves:

```
PortfolioProject (1) ──(N)──── Comment  [targetType: 'portfolioProject']
                  ──(N)──── Like     [targetType: 'portfolioProject']
                  ──(N)──── Bookmark [targetType: 'portfolioProject']
```

**Why polymorphic reference over embedding, and over four separate collections:** embedding is disqualified immediately — likes/comments are unbounded and must be paginated independently of the parent. Four separate collections (`PostLike`, `PortfolioLike`, `PostComment`, `PortfolioComment`, ...) would work, but duplicates the schema, the indexes, the service logic, and the API shape for what is identical behavior with a different target — exactly the kind of duplication `docs/ARCHITECTURE.md § 1.4` calls out as a reusable-module opportunity. One `Comment` collection + one `Like` collection + one `Bookmark` collection, each internally polymorphic, is the correct middle ground between those two extremes, and satisfies this sprint's explicit ask for named, separate collections.

### 2.4 Chain 3 — Recruiter → Jobs → Applications → Recommended Candidates

```
User [recruiter] (1) ──(N)──── Job ──(N)──── JobApplication ──(N)──── User [designer]
                                │
                                └──(N)──── JobRecommendation ──(N)──── User [designer]
```

- **Job ↔ JobApplication: reference, 1:N.** An application is a first-class, stateful entity (status transitions: applied → shortlisted → rejected/hired) — never a candidate for embedding into `Job`, since `Job` would then be rewritten on every single application and every status change, and a recruiter's "list open jobs" query would drag along every applicant every time.
- **Job ↔ JobRecommendation: reference, 1:N, and distinct from JobApplication.** This is the one relationship in the whole schema that's easy to get wrong, so it's worth restating plainly: `JobApplication.matchScore` answers _"how well does this specific applicant fit, given they applied"_ — computed once, tied to a real application. `JobRecommendation` answers _"which designers should we surface for this job before anyone has applied"_ — computed proactively, in batches, expires and gets recomputed (TTL), and can exist for a designer/job pair that never becomes an application at all.

### 2.5 Follow graph (not one of the three requested chains, but load-bearing)

```
User (follower) ──(N)──── Follow ──(N)──── User (following)
```

A self-referencing many-to-many via a join collection — the only viable Mongo pattern for a graph relationship at this scale (embedding a `following: [ObjectId]` array on `User` would work for small counts but breaks down identically to the feed-query problem already flagged under `Post`, and would mix identity data with a rapidly-changing social graph on the hottest-read document in the system).

### 2.6 Messaging chain

```
User (N) ──(N)──── Conversation ──(1)──── (N) Message
```

`Conversation.participantIds` is the many-to-many edge (a user can be in many conversations, a conversation has many participants); `Message` references `Conversation`, never the reverse — the conversation document never grows with message volume, only `lastMessage` (a fixed-size snapshot) does.

---

## 3. API Design

All routes prefixed `/api/v1`. Every endpoint below is **specification only** — no implementation in this sprint. "Authz" means role/ownership checks beyond simply being logged in.

### 3.1 Authentication

| Endpoint                           | Auth          | Authz             | Request Body                             | Success Response                             | Validation                                                                  | Errors                                                       |
| ---------------------------------- | ------------- | ----------------- | ---------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `POST /auth/register`              | ❌            | —                 | `{ email, password, displayName, role }` | `201` `{ user, accessToken, refreshToken }`  | email format, password ≥8 chars w/ complexity, role ∈ {designer, recruiter} | `400` validation, `409` email exists                         |
| `POST /auth/login`                 | ❌            | —                 | `{ email, password }`                    | `200` `{ user, accessToken, refreshToken }`  | email/password present                                                      | `400` validation, `401` invalid credentials, `403` suspended |
| `POST /auth/refresh`               | refresh token | —                 | `{ refreshToken }` (or httpOnly cookie)  | `200` `{ accessToken, refreshToken }`        | token present & well-formed                                                 | `401` invalid/expired/reused token                           |
| `POST /auth/logout`                | ✅            | owner             | —                                        | `204`                                        | —                                                                           | `401` unauthenticated                                        |
| `POST /auth/forgot-password`       | ❌            | —                 | `{ email }`                              | `200` generic success (no email enumeration) | email format                                                                | `400` validation                                             |
| `POST /auth/reset-password/:token` | ❌            | valid reset token | `{ newPassword }`                        | `200`                                        | password complexity, token not expired/used                                 | `400` validation, `400`/`410` invalid or expired token       |
| `GET /auth/me`                     | ✅            | owner             | —                                        | `200` `{ user }`                             | —                                                                           | `401` unauthenticated                                        |

### 3.2 Profile

| Endpoint                          | Auth | Authz    | Request Body           | Success Response                         | Validation                                        | Errors                                    |
| --------------------------------- | ---- | -------- | ---------------------- | ---------------------------------------- | ------------------------------------------------- | ----------------------------------------- |
| `GET /profiles/me`                | ✅   | owner    | —                      | `200` `{ profile }`                      | —                                                 | `401`                                     |
| `GET /profiles/:userId`           | ❌   | —        | —                      | `200` `{ profile }` (public fields only) | valid ObjectId                                    | `404` not found                           |
| `PATCH /profiles/me`              | ✅   | owner    | partial profile fields | `200` `{ profile }`                      | field-level (bio length, skills cap, URL formats) | `400` validation                          |
| `POST /profiles/me/photo`         | ✅   | owner    | multipart file         | `200` `{ photoUrl }`                     | file type/size (image only, ≤5MB)                 | `400` invalid file, `413` too large       |
| `POST /profiles/me/cover`         | ✅   | owner    | multipart file         | `200` `{ coverUrl }`                     | same as above                                     | `400`, `413`                              |
| `GET /profiles/:userId/followers` | ❌   | —        | — (paginated)          | `200` `{ items, page, ... }`             | valid ObjectId                                    | `404`                                     |
| `GET /profiles/:userId/following` | ❌   | —        | — (paginated)          | `200` `{ items, page, ... }`             | valid ObjectId                                    | `404`                                     |
| `POST /profiles/:userId/follow`   | ✅   | not self | —                      | `200` `{ following: boolean }` (toggle)  | `userId !== self`                                 | `400` self-follow, `404` target not found |

### 3.3 Portfolio (Projects + Media)

| Endpoint                                 | Auth | Authz               | Request Body                                 | Success Response                         | Validation                          | Errors                  |
| ---------------------------------------- | ---- | ------------------- | -------------------------------------------- | ---------------------------------------- | ----------------------------------- | ----------------------- |
| `POST /portfolio-projects`               | ✅   | designer            | `{ title, description?, category? }`         | `201` `{ project }`                      | title required, maxlengths          | `400`, `403` wrong role |
| `GET /portfolio-projects`                | ❌   | —                   | query: `category, tag, ownerId, page, limit` | `200` `{ items, page, ... }`             | pagination bounds                   | `400` bad query         |
| `GET /portfolio-projects/:id`            | ❌   | —                   | —                                            | `200` `{ project, media[] }`             | valid ObjectId                      | `404`                   |
| `PATCH /portfolio-projects/:id`          | ✅   | owner               | partial fields                               | `200` `{ project }`                      | —                                   | `403` not owner, `404`  |
| `DELETE /portfolio-projects/:id`         | ✅   | owner or admin      | —                                            | `204`                                    | —                                   | `403`, `404`            |
| `POST /portfolio-projects/:id/media`     | ✅   | owner               | multipart file(s)                            | `202` `{ media[] (aiStatus: pending) }`  | file type (image/video), size limit | `400`, `403`, `413`     |
| `DELETE /portfolio-media/:id`            | ✅   | owner (via project) | —                                            | `204`                                    | —                                   | `403`, `404`            |
| `GET /portfolio-projects/:id/comments`   | ❌   | —                   | paginated                                    | `200` `{ items, ... }`                   | —                                   | `404`                   |
| `POST /portfolio-projects/:id/comments`  | ✅   | any authenticated   | `{ text }`                                   | `201` `{ comment }`                      | text non-empty, maxlength           | `400`, `404`            |
| `POST /portfolio-projects/:id/likes`     | ✅   | any authenticated   | —                                            | `200` `{ liked: boolean }` (toggle)      | —                                   | `404`                   |
| `POST /portfolio-projects/:id/bookmarks` | ✅   | any authenticated   | —                                            | `200` `{ bookmarked: boolean }` (toggle) | —                                   | `404`                   |

### 3.4 Posts

| Endpoint                    | Auth | Authz                   | Request Body                                     | Success Response                | Validation                 | Errors       |
| --------------------------- | ---- | ----------------------- | ------------------------------------------------ | ------------------------------- | -------------------------- | ------------ |
| `POST /posts`               | ✅   | any authenticated       | `{ text?, media?[], linkedPortfolioProjectId? }` | `201` `{ post }`                | at least one of text/media | `400`        |
| `GET /posts/feed`           | ✅   | any authenticated       | query: `page, limit`                             | `200` `{ items, ... }`          | pagination bounds          | `400`        |
| `GET /posts/:id`            | ❌   | —                       | —                                                | `200` `{ post }`                | valid ObjectId             | `404`        |
| `DELETE /posts/:id`         | ✅   | owner or admin          | —                                                | `204`                           | —                          | `403`, `404` |
| `GET /posts/:id/comments`   | ❌   | —                       | paginated                                        | `200` `{ items, ... }`          | —                          | `404`        |
| `POST /posts/:id/comments`  | ✅   | any authenticated       | `{ text }`                                       | `201` `{ comment }`             | text non-empty             | `400`, `404` |
| `DELETE /comments/:id`      | ✅   | comment author or admin | —                                                | `204`                           | —                          | `403`, `404` |
| `POST /posts/:id/likes`     | ✅   | any authenticated       | —                                                | `200` `{ liked: boolean }`      | —                          | `404`        |
| `POST /posts/:id/bookmarks` | ✅   | any authenticated       | —                                                | `200` `{ bookmarked: boolean }` | —                          | `404`        |

### 3.5 Jobs

| Endpoint                   | Auth | Authz                    | Request Body                                                                         | Success Response                | Validation                          | Errors                  |
| -------------------------- | ---- | ------------------------ | ------------------------------------------------------------------------------------ | ------------------------------- | ----------------------------------- | ----------------------- |
| `POST /jobs`               | ✅   | recruiter                | `{ title, description, requiredSkills[], type, location?, salaryRange?, deadline? }` | `201` `{ job }`                 | required fields, deadline in future | `400`, `403` wrong role |
| `GET /jobs`                | ❌   | —                        | query: `skill, location, type, page, limit`                                          | `200` `{ items, ... }`          | pagination bounds                   | `400`                   |
| `GET /jobs/:id`            | ❌   | —                        | —                                                                                    | `200` `{ job }`                 | valid ObjectId                      | `404`                   |
| `PATCH /jobs/:id`          | ✅   | owner recruiter          | partial fields                                                                       | `200` `{ job }`                 | —                                   | `403`, `404`            |
| `DELETE /jobs/:id`         | ✅   | owner recruiter or admin | —                                                                                    | `204`                           | —                                   | `403`, `404`            |
| `POST /jobs/:id/bookmarks` | ✅   | designer                 | —                                                                                    | `200` `{ bookmarked: boolean }` | —                                   | `404`                   |

### 3.6 Applications

| Endpoint                         | Auth | Authz                        | Request Body                                  | Success Response                             | Validation                   | Errors                                                    |
| -------------------------------- | ---- | ---------------------------- | --------------------------------------------- | -------------------------------------------- | ---------------------------- | --------------------------------------------------------- |
| `POST /jobs/:id/applications`    | ✅   | designer                     | `{ coverNote?, attachedPortfolioProjectId? }` | `201` `{ application }` (matchScore pending) | job must be `open`           | `400`, `403` wrong role, `404` job, `409` already applied |
| `GET /jobs/:id/applications`     | ✅   | owner recruiter              | query: `page, limit, sort=matchScore`         | `200` `{ items, ... }` (ranked)              | —                            | `403`, `404`                                              |
| `GET /applications/me`           | ✅   | designer                     | paginated                                     | `200` `{ items, ... }`                       | —                            | `403`                                                     |
| `GET /applications/:id`          | ✅   | applicant or job's recruiter | —                                             | `200` `{ application }`                      | —                            | `403`, `404`                                              |
| `PATCH /applications/:id/status` | ✅   | owner recruiter              | `{ status }`                                  | `200` `{ application }`                      | status ∈ allowed transitions | `400` invalid transition, `403`, `404`                    |

### 3.7 Collaborations

| Endpoint                                        | Auth | Authz               | Request Body                                    | Success Response          | Validation            | Errors                        |
| ----------------------------------------------- | ---- | ------------------- | ----------------------------------------------- | ------------------------- | --------------------- | ----------------------------- |
| `POST /collaborations`                          | ✅   | designer            | `{ title, description, skillTags?, deadline? }` | `201` `{ collaboration }` | required fields       | `400`, `403`                  |
| `GET /collaborations`                           | ❌   | —                   | query: `skillTag, status, page, limit`          | `200` `{ items, ... }`    | —                     | `400`                         |
| `GET /collaborations/:id`                       | ❌   | —                   | —                                               | `200` `{ collaboration }` | —                     | `404`                         |
| `PATCH /collaborations/:id`                     | ✅   | owner               | partial fields                                  | `200` `{ collaboration }` | —                     | `403`, `404`                  |
| `POST /collaborations/:id/requests`             | ✅   | designer, not owner | —                                               | `201` `{ request }`       | not already requested | `400` duplicate, `403`, `404` |
| `PATCH /collaborations/:id/requests/:requestId` | ✅   | owner               | `{ status: accepted\|rejected }`                | `200` `{ request }`       | status ∈ allowed      | `400`, `403`, `404`           |

### 3.8 Messages

| Endpoint                           | Auth | Authz             | Request Body          | Success Response                                                         | Validation                   | Errors                         |
| ---------------------------------- | ---- | ----------------- | --------------------- | ------------------------------------------------------------------------ | ---------------------------- | ------------------------------ |
| `POST /conversations`              | ✅   | any authenticated | `{ participantId }`   | `201`/`200` `{ conversation }` (existing 1:1 thread returned if present) | target user exists           | `400`, `404`                   |
| `GET /conversations`               | ✅   | participant       | paginated             | `200` `{ items, ... }`                                                   | —                            | `401`                          |
| `GET /conversations/:id/messages`  | ✅   | participant       | paginated             | `200` `{ items, ... }`                                                   | —                            | `403` not a participant, `404` |
| `POST /conversations/:id/messages` | ✅   | participant       | `{ text?, fileUrl? }` | `201` `{ message }` (REST fallback — primary path is the socket event)   | at least one of text/fileUrl | `400`, `403`, `404`            |

Socket events (not REST, documented for completeness): `message:send`, `message:receive`, `typing:start`, `typing:stop`, `message:seen` — all scoped to a personal room the socket joins on connect (`user:{id}`), per `docs/ARCHITECTURE.md § 12.4`.

### 3.9 Notifications

| Endpoint                          | Auth | Authz | Request Body | Success Response          | Validation | Errors       |
| --------------------------------- | ---- | ----- | ------------ | ------------------------- | ---------- | ------------ |
| `GET /notifications`              | ✅   | owner | paginated    | `200` `{ items, ... }`    | —          | `401`        |
| `GET /notifications/unread-count` | ✅   | owner | —            | `200` `{ count }`         | —          | `401`        |
| `PATCH /notifications/:id/read`   | ✅   | owner | —            | `200` `{ notification }`  | —          | `403`, `404` |
| `PATCH /notifications/read-all`   | ✅   | owner | —            | `200` `{ modifiedCount }` | —          | `401`        |

### 3.10 AI

| Endpoint                                   | Auth | Authz           | Request Body          | Success Response                                      | Validation     | Errors       |
| ------------------------------------------ | ---- | --------------- | --------------------- | ----------------------------------------------------- | -------------- | ------------ |
| `GET /portfolio-media/:id/analysis`        | ❌   | —               | —                     | `200` `{ analysis }` or `202` `{ status: 'pending' }` | valid ObjectId | `404`        |
| `POST /portfolio-projects/:id/trend-score` | ✅   | owner           | —                     | `202` `{ status: 'queued' }`                          | —              | `403`, `404` |
| `GET /portfolio-projects/:id/trend-score`  | ❌   | —               | query: `history=true` | `200` `{ latest, history?[] }`                        | —              | `404`        |
| `GET /jobs/:id/candidate-recommendations`  | ✅   | owner recruiter | query: `page, limit`  | `200` `{ items, ... }` (ranked)                       | —              | `403`, `404` |
| `GET /profiles/me/job-recommendations`     | ✅   | designer        | paginated             | `200` `{ items, ... }` (ranked)                       | —              | `403`        |
| `POST /jobs/:id/talent-match/recompute`    | ✅   | owner recruiter | —                     | `202` `{ status: 'queued' }`                          | —              | `403`, `404` |

### 3.11 Admin

| Endpoint                               | Auth | Authz | Request Body                               | Success Response                  | Validation       | Errors              |
| -------------------------------------- | ---- | ----- | ------------------------------------------ | --------------------------------- | ---------------- | ------------------- |
| `GET /admin/users`                     | ✅   | admin | query: `role, isSuspended, q, page, limit` | `200` `{ items, ... }`            | —                | `403`               |
| `PATCH /admin/users/:id/suspend`       | ✅   | admin | `{ reason }`                               | `200` `{ user }`                  | reason required  | `400`, `403`, `404` |
| `PATCH /admin/users/:id/unsuspend`     | ✅   | admin | —                                          | `200` `{ user }`                  | —                | `403`, `404`        |
| `DELETE /admin/posts/:id`              | ✅   | admin | —                                          | `204`                             | —                | `403`, `404`        |
| `DELETE /admin/portfolio-projects/:id` | ✅   | admin | —                                          | `204`                             | —                | `403`, `404`        |
| `DELETE /admin/jobs/:id`               | ✅   | admin | —                                          | `204`                             | —                | `403`, `404`        |
| `GET /admin/reports`                   | ✅   | admin | query: `status, page, limit`               | `200` `{ items, ... }`            | —                | `403`               |
| `PATCH /admin/reports/:id`             | ✅   | admin | `{ status, resolutionNote? }`              | `200` `{ report }`                | status ∈ allowed | `400`, `403`, `404` |
| `GET /admin/analytics`                 | ✅   | admin | —                                          | `200` `{ ...aggregated metrics }` | —                | `403`               |
| `GET /admin/logs`                      | ✅   | admin | query: `adminId, targetType, page, limit`  | `200` `{ items, ... }`            | —                | `403`               |

---

## 4. AI Service Architecture

All three services sit behind the single provider adapter established in `docs/ARCHITECTURE.md § 10.1` (`analyzeImage()`, `generateStructured<T>()`). This section specifies each pipeline's exact workflow, storage, caching, and failure handling.

### 4.1 StyleSense AI

**Input:** one `PortfolioMedia` image. **Output:** `AIImageAnalysis` fields (§ 1.17).

**Workflow:**

1. `PortfolioMediaService.create()` uploads to Cloudinary, writes the `PortfolioMedia` doc with `aiStatus: 'pending'`, and returns immediately (`202`) — the upload response is never blocked on AI.
2. It then enqueues `StyleSenseService.analyze(mediaId, imageUrl)` — fire-and-forget from the request's perspective, but must run in a durable job (see Failure Handling), not a bare unawaited promise, so a process restart doesn't silently drop it.
3. `StyleSenseService` calls `aiProvider.analyzeImage(imageUrl)` with the StyleSense prompt/schema, validates the response against the `AIImageAnalysis` Zod schema, and writes the `AIImageAnalysis` document.
4. On success: updates `PortfolioMedia.aiStatus = 'analyzed'`, sets `aiAnalysisId`, and emits `media.analyzed` — which `PortfolioProjectService` listens for to recompute `aggregateAiTags` (§ 1.3).
5. On failure: writes an `AIImageAnalysis` with `status: 'failed'` + `errorMessage`, sets `PortfolioMedia.aiStatus = 'failed'`. No exception propagates to the user-facing request, since that request already returned in step 1.

**Service layer:** `services/ai/stylesense/stylesense.service.ts` owns steps 3–5; it is the _only_ code that writes to `AIImageAnalysis`.

**Storage:** `AIImageAnalysis` collection (§ 1.17), one document per media item, with `rawResponse` preserved for reprocessing without a second paid API call.

**Caching:** the "cache" here is the persisted `AIImageAnalysis` document itself — once analyzed, `GET /portfolio-media/:id/analysis` never re-calls the model, it reads the stored document. Re-analysis (e.g., after a prompt/model upgrade) is a deliberate, explicit action, not an automatic cache-invalidation.

**Failure handling:** a background sweep job (queryable via the `aiStatus` index — § 1.4) periodically retries media stuck in `pending` beyond a timeout (crashed mid-flight) or `failed` (transient API error), with capped retry attempts before surfacing a permanent-failure state the UI can show ("analysis unavailable").

### 4.2 TrendPulse AI

**Input:** a `PortfolioProject`'s aggregated AI tags (rolled up from its media's `AIImageAnalysis` records) + the current trend reference set. **Output:** `TrendScore` fields (§ 1.18).

**How scores are calculated:** `TrendPulseService` sends `{ aggregateAiTags, trendReferenceSet }` through `aiProvider.generateStructured()` against the `TrendScoreSchema` (`score`, `confidence`, `explanation`). The reference set is a curated, versioned, admin-editable dataset (`ai/trendpulse/trendpulse.reference-data.ts` per `docs/ARCHITECTURE.md § 10.3`) rather than a live scrape — a deliberate scope decision that keeps scoring deterministic and demoable, with `trendReferenceVersion` stored on every `TrendScore` document so a score is always traceable to _which_ reference set produced it.

**How trends are stored:** every computation appends a new `TrendScore` document (full history, § 1.18); `PortfolioProject.latestTrendScore` is overwritten with just the newest snapshot for fast card rendering.

**Refresh strategy:** two triggers, both explicit rather than continuous polling —

1. **Event-driven:** automatically queued once `StyleSense` finishes analyzing all of a project's media (first score).
2. **Manual:** `POST /portfolio-projects/:id/trend-score`, rate-limited per project (e.g., once per 24h) since re-scoring against an unchanged reference set produces no new information and costs a model call.

There is deliberately no scheduled "recompute everything nightly" job for `TrendScore` — trend relevance changes on the order of weeks (a new `trendReferenceVersion` release), not hours, so the two triggers above are sufficient and cheaper.

**Workflow summary:** `PortfolioProjectService` (project fully analyzed OR manual request) → `TrendPulseService.compute(projectId)` → `aiProvider.generateStructured()` → write `TrendScore` → update `PortfolioProject.latestTrendScore`.

### 4.3 TalentMatch AI

**Input:** designer profile (skills, experience), the designer's portfolio (`aggregateAiTags` + `latestTrendScore` across their projects), and a job's requirements. **Output:** `matchScore` on `JobApplication` (reactive) or `JobRecommendation` documents (proactive) — both share the same underlying scoring function, different triggers and storage.

**Matching algorithm — hybrid, not pure-LLM:**

1. **Deterministic pre-score** (pure function, no AI call, fully reproducible): weighted skill-overlap percentage between `Job.requiredSkills` and `Profile.skills` ∪ portfolio `aggregateAiTags.keywords`, plus an experience-level fit term.
2. **AI-assisted adjustment + explanation:** the deterministic pre-score, along with the same structured inputs, is passed through `aiProvider.generateStructured()` to produce the final bounded `score` (adjusted within a defined range of the pre-score, so the AI can't produce a wildly unexplainable number) and a human-readable `explanation`.

**Why hybrid (restated from `docs/ARCHITECTURE.md § 10.4`):** a pure-LLM score is irreproducible and undefendable ("why did A rank above B?"); the deterministic component is the part you can point to, the AI component is the part that adds nuance and language.

**Recommendation pipeline (the part that's new detail versus Sprint 0):**

- **Reactive path (`JobApplication.matchScore`):** triggered once per application, exactly the async-after-create pattern used by `StyleSense` — cheap, since it's one designer × one job.
- **Proactive path (`JobRecommendation`):** this is the combinatorial one flagged in § 1.19. It runs as a **batch job**, not per-request:
  - On a new `Job` posting: compute `JobRecommendation` only against designers whose `Profile.skills` overlap the job's `requiredSkills` by at least a threshold (a cheap Mongo query using the `skills` multikey index, before any AI call) — never all designers.
  - On a designer significantly updating their profile/portfolio: recompute only against currently-open jobs matching the same skill-overlap prefilter.
  - Every `JobRecommendation` carries an `expiresAt` (TTL); a scheduled job regenerates recommendations for jobs/designers nearing expiry, rather than the system trying to keep everything perpetually fresh.

**Scoring consistency:** both paths call the same `talentmatch.scoring.ts` pure function for the deterministic component, so an applicant's `JobApplication.matchScore` and their earlier `JobRecommendation` score (if one existed) are computed the same way — no silent drift between "you were recommended this job" and "here's your fit after applying."

---

## 5. Backend Folder Organization

The layered structure from Sprint 1 (`routes → controllers → services → repositories`, plus `middleware/`, `utils/`, `validators/`, `interfaces/`, `models/`, `ai/`, `socket/`, `database/`, `config/`) holds up well at this scale and **does not need restructuring**. The recommendation is a **naming convention**, not a folder-shape change: one file per collection/module per layer, named `<module>.<layer>.ts`, kept flat within each layer folder rather than introducing per-module subfolders duplicated seven times over (`controllers/auth/`, `services/auth/`, ...). For a solo developer, flat-with-consistent-naming is easier to navigate (`Ctrl+P user.service.ts` beats remembering which nested folder) and avoids the ceremony of nested folders that only ever hold one file each.

### 5.1 Full module → file mapping

| Collection/Module        | Model(s)                                                 | Repository                                                              | Service(s)                                                                            | Controller                                                                           | Validator (DTO)          | Routes                                                                  |
| ------------------------ | -------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------ | ----------------------------------------------------------------------- |
| Auth                     | `user.model.ts`                                          | `user.repository.ts`                                                    | `auth.service.ts`                                                                     | `auth.controller.ts`                                                                 | `auth.dto.ts`            | `auth.routes.ts`                                                        |
| Profile                  | `profile.model.ts`                                       | `profile.repository.ts`                                                 | `profile.service.ts`                                                                  | `profile.controller.ts`                                                              | `profile.dto.ts`         | `profile.routes.ts`                                                     |
| Follow                   | (part of `profile.model.ts` graph) `follow.model.ts`     | `follow.repository.ts`                                                  | `follow.service.ts`                                                                   | `profile.controller.ts` (follow endpoints)                                           | `follow.dto.ts`          | `profile.routes.ts`                                                     |
| Portfolio                | `portfolio-project.model.ts`, `portfolio-media.model.ts` | `portfolio-project.repository.ts`, `portfolio-media.repository.ts`      | `portfolio-project.service.ts`, `portfolio-media.service.ts`                          | `portfolio.controller.ts`                                                            | `portfolio.dto.ts`       | `portfolio.routes.ts`                                                   |
| Posts                    | `post.model.ts`                                          | `post.repository.ts`                                                    | `post.service.ts`                                                                     | `post.controller.ts`                                                                 | `post.dto.ts`            | `post.routes.ts`                                                        |
| Comments/Likes/Bookmarks | `comment.model.ts`, `like.model.ts`, `bookmark.model.ts` | `comment.repository.ts`, `like.repository.ts`, `bookmark.repository.ts` | `interaction.service.ts` (shared polymorphic logic, per `docs/ARCHITECTURE.md § 1.4`) | (sub-routes on `post.controller.ts`/`portfolio.controller.ts`)                       | `interaction.dto.ts`     | (sub-routes on `post.routes.ts`/`portfolio.routes.ts`)                  |
| Jobs                     | `job.model.ts`                                           | `job.repository.ts`                                                     | `job.service.ts`                                                                      | `job.controller.ts`                                                                  | `job.dto.ts`             | `job.routes.ts`                                                         |
| Applications             | `job-application.model.ts`                               | `job-application.repository.ts`                                         | `job-application.service.ts`                                                          | `job-application.controller.ts`                                                      | `job-application.dto.ts` | `job-application.routes.ts` (nested under `job.routes.ts` for creation) |
| Collaborations           | `collaboration.model.ts`                                 | `collaboration.repository.ts`                                           | `collaboration.service.ts`                                                            | `collaboration.controller.ts`                                                        | `collaboration.dto.ts`   | `collaboration.routes.ts`                                               |
| Messaging                | `conversation.model.ts`, `message.model.ts`              | `conversation.repository.ts`, `message.repository.ts`                   | `messaging.service.ts`                                                                | `conversation.controller.ts`                                                         | `messaging.dto.ts`       | `conversation.routes.ts` + `socket/chat.gateway.ts`                     |
| Notifications            | `notification.model.ts`                                  | `notification.repository.ts`                                            | `notification.service.ts` (also the event listener hub — see below)                   | `notification.controller.ts`                                                         | `notification.dto.ts`    | `notification.routes.ts`                                                |
| Reports                  | `report.model.ts`                                        | `report.repository.ts`                                                  | `report.service.ts`                                                                   | (sub-routes on `admin.controller.ts` + a `report.controller.ts` for the create-side) | `report.dto.ts`          | `report.routes.ts`                                                      |
| AI — StyleSense          | `ai-image-analysis.model.ts`                             | `ai-image-analysis.repository.ts`                                       | `ai/stylesense/stylesense.service.ts`                                                 | (exposed via `portfolio.controller.ts`)                                              | —                        | (sub-routes on `portfolio.routes.ts`)                                   |
| AI — TrendPulse          | `trend-score.model.ts`                                   | `trend-score.repository.ts`                                             | `ai/trendpulse/trendpulse.service.ts`                                                 | (exposed via `portfolio.controller.ts`)                                              | —                        | (sub-routes on `portfolio.routes.ts`)                                   |
| AI — TalentMatch         | `job-recommendation.model.ts`                            | `job-recommendation.repository.ts`                                      | `ai/talentmatch/talentmatch.service.ts`                                               | `ai.controller.ts` (recommendation endpoints)                                        | —                        | `ai.routes.ts`                                                          |
| Admin                    | (reads across all models above)                          | (reuses existing repositories)                                          | `admin.service.ts`                                                                    | `admin.controller.ts`                                                                | `admin.dto.ts`           | `admin.routes.ts`                                                       |
| Admin analytics          | `recruiter-analytics.model.ts`                           | `recruiter-analytics.repository.ts`                                     | `recruiter-analytics.service.ts` (scheduled job)                                      | `admin.controller.ts`                                                                | —                        | `admin.routes.ts`                                                       |
| Admin audit              | `admin-log.model.ts`                                     | `admin-log.repository.ts` (create/find only, § 1.21 invariant)          | `admin-log.service.ts`                                                                | (written internally by `admin.service.ts`, not user-facing)                          | —                        | —                                                                       |

### 5.2 Notes on cross-cutting pieces

- **`interaction.service.ts`** is the one deliberate exception to "one service per collection": `Like`, `Bookmark`, and `Comment` share a single service with a `targetType` parameter, because their logic (toggle-create-or-delete for Like/Bookmark; create/list/delete for Comment) is identical regardless of target — this is the reusable module identified in `docs/ARCHITECTURE.md § 1.4`, now made concrete.
- **`notification.service.ts`** additionally acts as an event hub: every other service (`interaction.service.ts`, `job.service.ts`, `messaging.service.ts`, `collaboration.service.ts`) emits a domain event on the relevant action, and `notification.service.ts` subscribes to create the corresponding `Notification` document + push it over the socket's personal room. This keeps "who creates notifications" in one place instead of scattering `Notification.create()` calls across every other service.
- **`recruiter-analytics.service.ts`** is invoked by a scheduled job (see `docs/ARCHITECTURE.md § 14` deployment notes — a simple cron-triggered endpoint or worker process is sufficient at this scale; no separate job-queue infrastructure needed for a FYP), not by any HTTP route directly.
- No new top-level folders are needed. `ai/` gains three subfolders (`stylesense/`, `trendpulse/`, `talentmatch/`) exactly as already planned in `docs/ARCHITECTURE.md § 7.2`.

---

## 6. Security Plan

Expands `docs/ARCHITECTURE.md § 13` into concrete mechanics per topic.

**JWT.** Two secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`), already provisioned in `config/env.ts`. Access tokens: 15 min expiry, carry `{ sub: userId, role }` only — no PII in the payload. Verified via `utils/jwt.ts` (already built). Every protected route goes through `authGuard` middleware, which populates `req.user` (typed in `types/express/index.d.ts`, already built).

**Refresh Tokens.** Stored **hashed** (never plaintext) on `User.refreshTokenHash` (or the future `Session` collection, § 1.1). Rotated on every use: a refresh request invalidates the old token and issues a new pair — if an already-invalidated refresh token is presented again, treat it as a reuse/theft signal and invalidate the entire session (force re-login), not just reject the single request.

**Role-based Access.** `roleGuard(['recruiter'])`-style middleware (pattern already built in Sprint 1) on every route in § 3 marked with an "Authz" requirement. Ownership checks (e.g., "owner recruiter" on `PATCH /jobs/:id`) are **not** expressible as a generic middleware — they're a service-layer check comparing `req.user.id` against the resource's owner field, since the owner field differs per collection (`recruiterId`, `ownerId`, `authorId`, ...).

**Rate Limiting.** The global limiter (`middleware/rateLimiter.ts`, already built) covers baseline abuse. Additive, stricter limiters recommended for: `/auth/login` and `/auth/forgot-password` (brute-force/enumeration — e.g., 5 requests/15 min per IP), and any AI-triggering endpoint (`trend-score`, `talent-match/recompute` — cost control, since each call spends real API budget).

**Input Validation.** Every mutating endpoint in § 3 gets a Zod DTO validated by the existing `validateRequest` middleware — this is non-negotiable given `docs/ARCHITECTURE.md § 1.2`'s validation-layer split (Zod at the edge, Mongoose at rest). No controller should ever read `req.body` fields not already passed through a schema.

**Password Hashing.** bcrypt, cost factor 12, via `utils/hash.ts` (already built). Never log, return, or include `passwordHash` in any response — enforced by `select: false` on the schema field plus never spreading the raw Mongoose document into a response body (controllers map to explicit response DTOs).

**File Upload Validation.** Enforced _before_ the file reaches Cloudinary: MIME-type allow-list (image: jpeg/png/webp; video: mp4/webm for portfolio media), size caps (e.g., 10MB image, 100MB video — tunable), and file-count caps per request. Validated at the `multer` layer (reject before upload) — never trust the client-reported `Content-Type` alone; validate the actual file signature/magic bytes server-side.

**Cloudinary Security.** Uploads are **signed server-side** — the API secret never reaches the client. The server generates a short-lived upload signature (timestamp + params), the client uploads directly to Cloudinary with that signature, and the server never proxies the raw file bytes through itself for large media (saves bandwidth/memory on the Render instance). `publicId`s are namespaced per environment (e.g., `sawaar/prod/...` vs `sawaar/dev/...`) to prevent cross-environment collisions.

**MongoDB Injection Prevention.** Mongoose parameterizes queries by default, closing the classic NoSQL-injection vector — but only if query objects are never built from raw, unvalidated `req.body`/`req.query` directly. Since every input already passes through a Zod schema (which only accepts primitive types for filter fields, never nested objects like `{ $ne: null }`), this is structurally prevented, not just "usually fine." Never use `$where` or accept a raw filter object from the client.

**XSS.** React escapes rendered output by default; the codebase has no `dangerouslySetInnerHTML` usage and none is planned (no rich-text HTML rendering in the current feature set). User-generated text (bios, post text, comments) is stored as plain text, never as HTML, removing the stored-XSS vector at the source rather than relying on output-side sanitization alone.

**CSRF.** JWT delivered via `Authorization: Bearer` header for API calls (not an ambient cookie), which is inherently CSRF-resistant since a malicious page can't read or attach it. If the refresh token ever moves to a cookie for httpOnly protection, it must be `httpOnly; Secure; SameSite=Strict`.

**CORS.** Explicit origin allow-list (`CORS_ORIGIN` env var, already wired in `app.ts`) — never `origin: '*'` combined with `credentials: true`. Production allow-list contains exactly the deployed Vercel frontend origin; development contains `localhost:5173`.

---

## 7. Final Database Schema Summary

| #   | Collection         | Purpose (one line)                    | Key References                        |
| --- | ------------------ | ------------------------------------- | ------------------------------------- |
| 1   | User               | Auth identity                         | — (root)                              |
| 2   | Profile            | Display/professional data             | → User                                |
| 3   | PortfolioProject   | A showcased project                   | → User                                |
| 4   | PortfolioMedia     | One image/video in a project          | → PortfolioProject, → User            |
| 5   | Post               | Feed content                          | → User, → PortfolioProject (optional) |
| 6   | Comment            | Comment on Post/Project (polymorphic) | → User, → {Post,PortfolioProject}     |
| 7   | Like               | Like on Post/Project (polymorphic)    | → User, → {Post,PortfolioProject}     |
| 8   | Bookmark           | Saved Post/Project/Job (polymorphic)  | → User, → {Post,PortfolioProject,Job} |
| 9   | Follow             | Follow graph edge                     | → User (x2)                           |
| 10  | Job                | Job posting                           | → User (recruiter)                    |
| 11  | JobApplication     | Application to a job                  | → Job, → User (designer)              |
| 12  | Collaboration      | Peer collab board post                | → User (owner)                        |
| 13  | Conversation       | Chat thread                           | → User (participants)                 |
| 14  | Message            | Chat message                          | → Conversation, → User (sender)       |
| 15  | Notification       | Per-user notification                 | → User (recipient/actor)              |
| 16  | Report             | Moderation report                     | → User (reporter), → target           |
| 17  | AIImageAnalysis    | StyleSense result                     | → PortfolioMedia                      |
| 18  | TrendScore         | TrendPulse result (history)           | → PortfolioProject                    |
| 19  | JobRecommendation  | TalentMatch proactive match           | → Job, → User (designer)              |
| 20  | RecruiterAnalytics | Recruiter dashboard rollup            | → User (recruiter)                    |
| 21  | AdminLog           | Admin audit trail                     | → User (admin), → target              |

---

## 8. API Roadmap

Grouped by the epic that implements it (epic numbering matches `docs/ARCHITECTURE.md § 15`):

- **Epic 1 (Auth):** § 3.1 in full.
- **Epic 2 (Profile):** § 3.2 in full.
- **Epic 3 (Portfolio):** § 3.3 in full, minus the AI-specific reads (deferred to Epic 4/6).
- **Epic 4 (StyleSense):** `GET /portfolio-media/:id/analysis`.
- **Epic 5 (Feed):** § 3.4 in full.
- **Epic 6 (TrendPulse):** `POST`/`GET /portfolio-projects/:id/trend-score`.
- **Epic 7 (Job Board):** § 3.5 in full.
- **Epic 8 (TalentMatch):** `GET /jobs/:id/candidate-recommendations`, `GET /profiles/me/job-recommendations`, `POST /jobs/:id/talent-match/recompute`, plus § 3.6 in full (applications, including the reactive `matchScore`).
- **Epic 9 (Collaboration):** § 3.7 in full.
- **Epic 10 (Messaging):** § 3.8 in full + socket events.
- **Epic 11 (Notifications):** § 3.9 in full.
- **Epic 12 (Admin):** § 3.11 in full.

## 9. AI Module Roadmap

- **Epic 4 — StyleSense:** `AIImageAnalysis` model + repository, `ai/stylesense/` service, event emission on completion, `PortfolioProject.aggregateAiTags` recomputation listener.
- **Epic 6 — TrendPulse:** `TrendScore` model + repository, `ai/trendpulse/` service + versioned reference dataset, event-driven + manual triggers, `PortfolioProject.latestTrendScore` snapshot maintenance.
- **Epic 8 — TalentMatch:** `talentmatch.scoring.ts` deterministic function (build and unit-test this _before_ wiring the AI call — it's the part a viva panel will ask about), `ai/talentmatch/` service, reactive path on `JobApplication`, proactive batch path producing `JobRecommendation` with skill-overlap prefiltering and TTL-based refresh.

## 10. Recommended Implementation Order

Unchanged from `docs/ARCHITECTURE.md § 15`'s dependency-ordered roadmap — this sprint's output is the detailed spec for that same sequence, not a re-ordering of it:

1. **Epic 1 — Authentication** (root dependency for everything)
2. **Epic 2 — Profile**
3. **Epic 3 — Portfolio** (Project + Media models, polymorphic Interaction service built here and reused in Epic 5)
4. **Epic 4 — StyleSense AI**
5. **Epic 5 — Feed** (can run in parallel with Epic 4/6 once Epic 2/3 land — both only depend on Profile/Portfolio existing)
6. **Epic 6 — TrendPulse AI**
7. **Epic 7 — Job Board**
8. **Epic 8 — TalentMatch AI**
9. **Epic 9 — Collaboration**
10. **Epic 10 — Messaging**
11. **Epic 11 — Notifications** (depends on nearly everything above, since it's a listener on all of them)
12. **Epic 12 — Admin** (depends on everything, including `RecruiterAnalytics` and `AdminLog` introduced in this sprint)
13. **Epic 13 — Hardening & Deployment**

The one sequencing detail this sprint adds: within **Epic 3**, build `PortfolioProject` before `PortfolioMedia` before the polymorphic `Interaction` (`Like`/`Bookmark`/`Comment`) service — each depends on the previous existing to have something to reference/target.

---

_End of document. Sprint 3 begins implementation of Epic 1 (Authentication) against this specification._
