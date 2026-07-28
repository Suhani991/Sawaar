# SAWAAR — Software Architecture Document

**Version:** 1.0
**Status:** Original approved blueprint — implemented. All epics/sprints in § 15 are complete; the design/UI layer went through a further "Sprint 17A–17M" frontend design-system migration and production-readiness pass not detailed in this document (see [frontend/docs/DESIGN-SYSTEM.md](../frontend/docs/DESIGN-SYSTEM.md) and [frontend/docs/COMPONENT-LIBRARY.md](../frontend/docs/COMPONENT-LIBRARY.md)). The architectural decisions below reflect what was actually built, not just what was planned.
**Project:** AI-powered professional networking platform for fashion designers
**Author context:** B.Tech Final Year Project, built incrementally, production-quality standard

---

## Table of Contents

1. [Project Analysis](#1-project-analysis)
2. [Functional Requirements](#2-functional-requirements)
3. [Non-Functional Requirements](#3-non-functional-requirements)
4. [User Roles](#4-user-roles)
5. [Complete Feature Breakdown](#5-complete-feature-breakdown)
6. [Software Architecture](#6-software-architecture)
7. [Folder Architecture](#7-folder-architecture)
8. [Database Planning](#8-database-planning)
9. [API Planning](#9-api-planning)
10. [AI Module Architecture](#10-ai-module-architecture)
11. [Frontend Architecture](#11-frontend-architecture)
12. [Backend Architecture](#12-backend-architecture)
13. [Security Architecture](#13-security-architecture)
14. [Deployment Architecture](#14-deployment-architecture)
15. [Epic → Sprint → Task Roadmap](#15-epic--sprint--task-roadmap)
16. [Why This Architecture Is Optimal](#16-why-this-architecture-is-optimal)

---

## 1. Project Analysis

### 1.1 What SAWAAR actually is

SAWAAR is not a single application — it is **three coupled systems** sharing one data model:

1. **A professional social network** (profiles, feed, follow, messaging, notifications) — the LinkedIn/Instagram-hybrid layer.
2. **A recruitment marketplace** (job board, applications, recruiter tools) — the job-board layer.
3. **An AI inference layer** (StyleSense, TrendPulse, TalentMatch) that annotates content produced by layers 1 and 2 and feeds back into search, ranking, and matching.

This matters architecturally because the AI layer is not a bolt-on feature — it is a **cross-cutting service** that every other module depends on for its most valuable behavior (search, recommendations, job matching). It must be designed as a first-class backend service (`services/ai/*`), not as a controller-level API call to an external model, so that its outputs (tags, scores) are versioned, cached, and reusable across features.

### 1.2 Key architectural tensions to resolve up front

| Tension                                | Decision                                                                                                     | Rationale                                                                                                                                                                                                                                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monolith vs microservices              | **Modular monolith** (single Express app, strict internal module boundaries)                                 | A FYP has one developer, one deploy target (Render free/starter tier), and a defined deadline. Microservices add network latency, deployment complexity, and distributed-transaction problems with zero benefit at this scale. Modularity is enforced through folder/layer discipline instead. |
| Real-time chat: Socket.io vs polling   | **Socket.io**, isolated behind a `RealtimeGateway` module                                                    | Explicitly required (typing indicators, seen status). Isolating it means it can be swapped for a managed service (e.g., Ably) later without touching business logic.                                                                                                                           |
| AI: call OpenAI/HF live vs pre-compute | **Async job pipeline**: image uploaded → queued analysis → result written to Mongo → client polls/subscribes | Vision-model calls take 2–10s. Doing this synchronously inside the upload request would block the HTTP thread and cause timeouts on Render's free tier.                                                                                                                                        |
| MongoDB vs relational DB               | **MongoDB (given)**                                                                                          | Correct choice here: portfolio documents are naturally nested (tags, AI results, comments), schema evolves per sprint, and Mongoose gives enough structure via schemas + Zod for input validation.                                                                                             |
| Where does validation live             | **Zod schemas at the edge (DTOs), Mongoose schemas at the data layer**                                       | Two different concerns: Zod validates _shape of untrusted input_; Mongoose enforces _data integrity at rest_. Conflating them causes duplicate/inconsistent rules.                                                                                                                             |

### 1.3 Dependency map (what must exist before what)

```
Auth & User Model
      │
      ├──> Designer Profile ──> Portfolio ──> StyleSense AI ──> TrendPulse AI
      │                              │                              │
      │                              └──> Social Feed ──────────────┤
      │                                                             │
      ├──> Job Board (Recruiter) ───────────────────────> TalentMatch AI
      │
      ├──> Messaging (needs User + Profile)
      ├──> Notifications (needs almost everything — it's a listener)
      └──> Admin (needs everything — it's a manager of everything)
```

**Implication:** Auth is the true root dependency. Portfolio must exist before StyleSense; StyleSense output must exist before TrendPulse and TalentMatch can be meaningful (they consume its tags). Notifications and Admin are built last because they observe/manage state produced by every other module — building them early means building against a moving target.

### 1.4 Reusable modules identified across features

- **File upload pipeline** (Cloudinary signed upload + multer) — reused by profile photo, cover image, portfolio media, job attachments, chat file sharing.
- **Pagination/query-builder utility** — reused by feed, job search, portfolio grid, admin tables.
- **Like/Comment/Bookmark subsystem** — reused identically across Posts and Portfolio items (interaction schema is polymorphic, not duplicated per content type).
- **Notification dispatcher** — single service triggered by events from likes, comments, jobs, messages, collab requests.
- **Card/List/Modal/Form primitives** — reused across every screen (see §11).
- **AI result renderer** (tag chips, score badge) — reused wherever AI output is displayed (portfolio card, job match list, admin analytics).

---

## 2. Functional Requirements

### 2.1 Authentication & Authorization

- FR-1: Users can register with email, password, name, and role (Designer / Recruiter).
- FR-2: Users can log in and receive a short-lived access token + long-lived refresh token.
- FR-3: Users can request a password reset link (emailed, single-use, time-limited token).
- FR-4: Users can reset their password using a valid reset token.
- FR-5: All non-public routes must reject requests without a valid JWT.
- FR-6: Role-based route guards must reject requests where the authenticated role lacks permission (e.g., Designer cannot create a Job).

### 2.2 Profile Management

- FR-7: A Designer can create/update profile: photo, cover image, bio, skills (tag list), experience entries, education entries, social links.
- FR-8: A Recruiter/Brand can create/update a company profile: logo, company bio, industry, website, social links.
- FR-9: Any authenticated user can view another user's public profile.

### 2.3 Portfolio

- FR-10: Designers can upload one or more images/videos as a "Portfolio Project" with title, description, category.
- FR-11: Uploaded media is stored in Cloudinary; only the secure URL + metadata is stored in MongoDB.
- FR-12: Other users can like, comment on, bookmark, and share a portfolio project.
- FR-13: On upload, StyleSense AI automatically analyzes the media and stores extracted tags against the project.

### 2.4 Social Feed

- FR-14: Designers can create text/image posts.
- FR-15: Users can like, comment, and save posts.
- FR-16: Users can follow/unfollow other designers.
- FR-17: The feed shows posts from followed users ordered by recency (extensible to relevance ranking later).

### 2.5 Job Board

- FR-18: Recruiters can create, edit, and delete job postings (title, description, required skills, location, type, deadline).
- FR-19: Designers can search and filter jobs by skill, location, type, and posted date.
- FR-20: Designers can apply to a job (with cover note + portfolio attachment) and save jobs for later.
- FR-21: Recruiters can view ranked applicants for a job using TalentMatch AI output.

### 2.6 Peer Collaboration

- FR-22: Designers can post a "Collaboration Request" with required skill tags, description, and deadline.
- FR-23: Other designers can request to join; the owner can accept/reject.

### 2.7 Messaging

- FR-24: Users can start a direct conversation and exchange real-time messages.
- FR-25: Typing indicators and seen/delivered status are shown in real time.
- FR-26: Users can share files/images within a chat.

### 2.8 Notifications

- FR-27: A notification is generated for: new like, new comment, job status change, new message, new collaboration request/response.
- FR-28: Users can view, mark-as-read, and clear notifications. Real-time push via Socket.io when online.

### 2.9 Admin

- FR-29: Admin can view/suspend/delete any user, post, job.
- FR-30: Admin can view platform-wide analytics (user growth, engagement, job stats, AI usage).
- FR-31: Admin can review and act on user-submitted reports (abuse, spam).

### 2.10 AI Features

- FR-32 (StyleSense): On portfolio upload, extract garment type, style, color palette, fabric, occasion, season, keywords; persist to the portfolio document.
- FR-33 (TrendPulse): On demand or on upload, compare portfolio content against a current trend reference set and produce a Trend Score (0–100), Confidence Score, and one-line explanation.
- FR-34 (TalentMatch): On job application (or recruiter request), compute a Match Score + explanation ranking each applicant against the job's requirements using skills, portfolio tags, experience, and trend scores.

---

## 3. Non-Functional Requirements

| Category                    | Requirement                                                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Performance**             | API p95 response time < 500ms for non-AI endpoints; AI analysis runs asynchronously and must not block the request thread. Frontend route-level code splitting; initial load < 3s on 4G.                                             |
| **Scalability**             | Stateless API instances (JWT, no server-side session) so horizontal scaling on Render works without sticky sessions, except the Socket.io layer which uses a Mongo/Redis-backed adapter reference for future multi-instance support. |
| **Security**                | OWASP Top 10 mitigations (see §13): hashed passwords (bcrypt, cost 12), JWT with short expiry + rotation, input validation on every boundary, rate limiting, Helmet headers, CORS allow-list, signed Cloudinary uploads.             |
| **Reliability**             | Centralized error-handling middleware; all async routes wrapped so unhandled rejections never crash the process; health-check endpoint for deployment monitors.                                                                      |
| **Maintainability**         | Clean architecture layering (routes → controllers → services → repositories); no business logic in controllers; consistent naming; TypeScript strict mode across both apps.                                                          |
| **Usability/Accessibility** | Responsive design (mobile-first Tailwind), keyboard-navigable forms, semantic HTML, color-contrast-compliant palette (see `dataviz`/design conventions for any charts in admin analytics).                                           |
| **Observability**           | Structured logging (pino/winston) with request IDs; error tracking hook point (Sentry-ready); AI service calls logged with latency + token/cost metadata.                                                                            |
| **Testability**             | Services and repositories are pure/DI-friendly and unit-testable without a live DB (mockable repository interfaces); integration tests against an in-memory/test MongoDB instance.                                                   |
| **Cost**                    | Fits free/low-cost tiers: Vercel (frontend), Render (backend), MongoDB Atlas free cluster, Cloudinary free tier, and a low-cost/free-tier AI API (see §10 for model choice discussion).                                              |

---

## 4. User Roles

| Role          | Description                                                                                                               | Key Permissions                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Designer**  | Primary creative user                                                                                                     | Manage own profile/portfolio, post to feed, apply to jobs, message, collaborate                                 |
| **Recruiter** | Represents a company or hires independently                                                                               | Manage company profile, post/edit/delete jobs, view applicants + TalentMatch rankings, message applicants       |
| **Brand**     | Modeled as a specialization of Recruiter (same permission set, differing profile schema fields e.g. brand story, catalog) | Same as Recruiter, plus brand-specific profile fields                                                           |
| **Admin**     | Platform operator                                                                                                         | Full read access to all entities; suspend/delete users, posts, jobs; view analytics dashboards; resolve reports |

Role is stored as a single enum field on the `User` document: `role: 'designer' | 'recruiter' | 'admin'`. Brand is _not_ a separate role — it is a `profileType` distinguishing field on the Recruiter's profile document, avoiding a 4th permission matrix for what is functionally identical access control.

---

## 5. Complete Feature Breakdown

### 5.1 Module map

```
├── Auth Module
├── User & Profile Module
├── Portfolio Module
├── Feed (Posts) Module
├── Job Board Module
├── Collaboration Module
├── Messaging Module
├── Notification Module
├── Admin Module
└── AI Module (StyleSense / TrendPulse / TalentMatch)
```

### 5.2 Feature-to-module matrix

| Feature                             | Primary Module                                 | Depends On                                       |
| ----------------------------------- | ---------------------------------------------- | ------------------------------------------------ |
| Signup/Login/Reset Password         | Auth                                           | —                                                |
| Protected/Role-based routes         | Auth                                           | —                                                |
| Profile CRUD                        | User & Profile                                 | Auth                                             |
| Portfolio upload/CRUD               | Portfolio                                      | Auth, User, Cloudinary, AI                       |
| Like/Comment/Bookmark/Share         | Portfolio + Feed (shared `Interaction` schema) | Portfolio, Feed                                  |
| Post CRUD, Follow                   | Feed                                           | Auth, User                                       |
| Job CRUD (recruiter)                | Job Board                                      | Auth, User                                       |
| Apply/Save/Search/Filter jobs       | Job Board                                      | Auth, User, AI (TalentMatch)                     |
| Collaboration requests              | Collaboration                                  | Auth, User                                       |
| Real-time chat, typing, seen, files | Messaging                                      | Auth, User, Socket.io, Cloudinary                |
| Notifications (all triggers)        | Notification                                   | All modules (event listeners)                    |
| Admin management + analytics        | Admin                                          | All modules (read/write override)                |
| StyleSense                          | AI                                             | Portfolio                                        |
| TrendPulse                          | AI                                             | Portfolio, StyleSense output                     |
| TalentMatch                         | AI                                             | Job Board, Profile, Portfolio, TrendPulse output |

---

## 6. Software Architecture

### 6.1 Architectural style

**Modular Monolith, Layered (Clean Architecture)**, with a clear one-way dependency rule:

```
Routes  →  Controllers  →  Services  →  Repositories  →  Mongoose Models  →  MongoDB
                 │              │
                 │              └──> AI Services (StyleSense/TrendPulse/TalentMatch)
                 │
            DTO Validation (Zod)
```

- **Routes**: declare endpoints, attach middleware (auth, role-guard, validation), delegate to controller.
- **Controllers**: translate HTTP ↔ domain. No business logic. Parse request, call service, shape response.
- **Services**: all business logic and orchestration lives here (e.g., "create portfolio project" = save doc + trigger AI analysis job + emit notification event).
- **Repositories**: the only layer that talks to Mongoose models. Services never import a Model directly — this keeps services testable (mock the repository interface) and lets the AI layer or future caching sit between service and DB transparently.
- **AI Services**: sit alongside domain services, invoked by them, never called directly from controllers.

Dependency direction is strictly downward — a lower layer never imports from a higher layer. This is enforced by folder structure and code review discipline (no framework needed at FYP scale, but ESLint `import/no-restricted-paths` can enforce it if desired).

### 6.2 High-level system diagram

```mermaid
graph TD
    subgraph Client["Frontend (React 19 + Vite, Vercel)"]
        UI[Pages/Components]
        CTX[Context API - Auth/Socket/Theme]
        RQ[Axios API Client]
    end

    subgraph Server["Backend (Node/Express, Render)"]
        MW[Middleware: Auth, RateLimit, Validation]
        CTRL[Controllers]
        SVC[Services]
        REPO[Repositories]
        AI[AI Services: StyleSense/TrendPulse/TalentMatch]
        WS[Socket.io Gateway]
    end

    DB[(MongoDB Atlas)]
    CLD[(Cloudinary)]
    MODEL[(AI Inference Provider)]
    MAIL[(Email Provider - password reset)]

    UI --> RQ --> MW --> CTRL --> SVC --> REPO --> DB
    SVC --> AI --> MODEL
    SVC --> CLD
    SVC --> MAIL
    CTX <--> WS
    WS <--> SVC
```

### 6.3 Request lifecycle example (Portfolio Upload)

```mermaid
sequenceDiagram
    participant U as Designer (Browser)
    participant API as Express API
    participant SVC as PortfolioService
    participant CLD as Cloudinary
    participant DB as MongoDB
    participant AI as StyleSense Worker

    U->>API: POST /api/portfolio (multipart)
    API->>API: authGuard + roleGuard + zod validate
    API->>SVC: createPortfolio(dto, userId)
    SVC->>CLD: upload media
    CLD-->>SVC: secure_url, public_id
    SVC->>DB: save Portfolio doc (status: analyzing)
    SVC-->>API: 201 Created (portfolio doc)
    API-->>U: response (media visible immediately)
    SVC->>AI: enqueue analyzeImage(portfolioId, url)
    AI->>AI: call vision model, extract tags
    AI->>DB: update Portfolio.aiTags, status: analyzed
    AI->>SVC: emit "portfolio.analyzed" event
    SVC->>DB: create Notification (optional, self)
```

This confirms the async-AI decision from §1.2: the user gets their upload confirmed immediately; tags populate a few seconds later (frontend can poll the portfolio doc or listen on a socket room for `portfolio:{id}:analyzed`).

---

## 7. Folder Architecture

### 7.1 Repository layout (monorepo, two apps)

```
SAWAAR/
├── apps/
│   ├── client/                  # React 19 + Vite + TS
│   └── server/                  # Node + Express + TS
├── docs/
│   └── ARCHITECTURE.md          # this document
├── .github/workflows/           # CI (lint, typecheck, test)
├── package.json                 # workspace root (npm workspaces)
└── README.md
```

A monorepo with npm workspaces is used rather than two unrelated repos so that shared TypeScript types (e.g., `PortfolioAITags`, `UserRole`) can live in a `packages/shared-types` package consumed by both apps without publishing to npm.

```
SAWAAR/
├── packages/
│   └── shared-types/             # DTOs/enums shared FE↔BE (role enum, AI tag shapes)
```

### 7.2 Backend (`apps/server/src`)

```
src/
├── config/
│   ├── env.ts                   # validated env (zod-parsed process.env)
│   ├── db.ts                    # Mongoose connection
│   ├── cloudinary.ts
│   └── socket.ts
├── modules/
│   ├── auth/
│   │   ├── auth.routes.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.dto.ts          # Zod schemas
│   │   └── auth.repository.ts
│   ├── user/
│   │   ├── user.routes.ts
│   │   ├── user.controller.ts
│   │   ├── user.service.ts
│   │   ├── user.dto.ts
│   │   ├── user.repository.ts
│   │   └── user.model.ts
│   ├── portfolio/
│   │   ├── portfolio.routes.ts
│   │   ├── portfolio.controller.ts
│   │   ├── portfolio.service.ts
│   │   ├── portfolio.dto.ts
│   │   ├── portfolio.repository.ts
│   │   └── portfolio.model.ts
│   ├── feed/                    # posts, follow
│   ├── jobs/                    # job board
│   ├── collaboration/
│   ├── messaging/
│   ├── notifications/
│   ├── admin/
│   └── ai/
│       ├── stylesense/
│       │   ├── stylesense.service.ts
│       │   └── stylesense.prompt.ts
│       ├── trendpulse/
│       │   ├── trendpulse.service.ts
│       │   └── trendpulse.reference-data.ts
│       ├── talentmatch/
│       │   ├── talentmatch.service.ts
│       │   └── talentmatch.scoring.ts
│       └── ai.provider.ts        # single adapter around the chosen model API
├── middleware/
│   ├── auth.middleware.ts        # JWT verify
│   ├── role.middleware.ts        # RBAC guard
│   ├── validate.middleware.ts    # generic Zod validator
│   ├── error.middleware.ts       # centralized error handler
│   └── rateLimit.middleware.ts
├── shared/
│   ├── interactions/              # polymorphic Like/Comment/Bookmark schema + service
│   │   ├── interaction.model.ts
│   │   └── interaction.service.ts
│   └── upload/
│       └── upload.service.ts      # Cloudinary + multer wrapper
├── utils/
│   ├── ApiError.ts
│   ├── ApiResponse.ts
│   ├── asyncHandler.ts
│   ├── logger.ts
│   └── pagination.ts
├── types/
│   └── express/index.d.ts        # augment Request with `user`
├── app.ts                        # express app assembly
└── server.ts                     # entrypoint, http + socket bootstrap
```

### 7.3 Frontend (`apps/client/src`)

```
src/
├── api/
│   ├── axiosClient.ts             # instance w/ interceptors (token refresh)
│   ├── auth.api.ts
│   ├── portfolio.api.ts
│   ├── jobs.api.ts
│   └── ...
├── app/
│   ├── App.tsx
│   ├── router.tsx                 # React Router v6 route tree
│   └── providers.tsx              # composes all context providers
├── contexts/
│   ├── AuthContext.tsx
│   ├── SocketContext.tsx
│   └── ThemeContext.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useSocket.ts
│   ├── usePagination.ts
│   └── useDebounce.ts
├── features/
│   ├── auth/
│   │   ├── components/ (LoginForm, SignupForm, ResetPasswordForm)
│   │   └── pages/ (LoginPage, SignupPage, ForgotPasswordPage)
│   ├── profile/
│   ├── portfolio/
│   ├── feed/
│   ├── jobs/
│   ├── collaboration/
│   ├── messaging/
│   ├── notifications/
│   └── admin/
├── components/
│   ├── ui/                        # Button, Input, Modal, Card, Avatar, Badge, Tag
│   ├── layout/                    # Navbar, Sidebar, Footer, ProtectedLayout
│   └── ai/                        # AITagChips, TrendScoreBadge, MatchScoreCard
├── lib/
│   └── validators/                # React Hook Form + Zod resolvers, mirrors backend DTOs
├── types/
├── styles/
│   └── index.css                  # Tailwind entry
└── main.tsx
```

Each `features/<name>` folder is self-contained (components + pages + local hooks), while `components/ui` holds truly generic primitives reused everywhere — this mirrors the backend's module boundary discipline on the frontend.

---

## 8. Database Planning

### 8.1 Collections overview

```
users
profiles           (1:1 with users; separate doc so User stays lean for auth-only reads)
portfolios
posts
interactions        (polymorphic: likes/comments/bookmarks on posts OR portfolios)
jobs
applications
collaborations
conversations
messages
notifications
reports
```

### 8.2 Key schemas (Mongoose, conceptual)

**users**

```
_id
email            (unique, indexed)
passwordHash
role              enum: designer | recruiter | admin
isVerified        boolean
isSuspended       boolean
refreshTokenHash  (rotated on each use)
createdAt / updatedAt
```

**profiles** (1:1 with users via `userId`)

```
_id
userId            (ref: users, unique index)
profileType       enum: designer | recruiter | brand
displayName
photoUrl / coverUrl
bio
skills[]          (indexed, used by TalentMatch)
experience[]       { title, company, from, to, description }
education[]        { institute, degree, from, to }
socialLinks{}
company            { name, industry, website }  (recruiter/brand only)
followersCount / followingCount   (denormalized counters)
```

**portfolios**

```
_id
ownerId           (ref: users, indexed)
title / description / category
media[]            { url, publicId, type: image|video }
aiTags             { garmentType, style, colorPalette[], fabric, occasion, season, keywords[] }
aiStatus           enum: pending | analyzed | failed
trendScore         { score, confidence, explanation, computedAt }
likesCount / commentsCount / bookmarksCount  (denormalized)
createdAt
```

**posts**

```
_id
authorId (indexed)
text
media[]
likesCount / commentsCount
createdAt
```

**interactions** (polymorphic — single collection avoids duplicating like/comment/bookmark logic per content type)

```
_id
userId
targetType    enum: post | portfolio
targetId      (indexed, compound with targetType)
type          enum: like | comment | bookmark
commentText   (only when type = comment)
createdAt
```

Compound index: `{ targetType: 1, targetId: 1, type: 1 }` and unique index `{ userId: 1, targetId: 1, type: 1 }` for like/bookmark (prevents duplicate likes), non-unique for comments.

**jobs**

```
_id
recruiterId (indexed)
title / description
requiredSkills[]  (indexed)
location / type (enum: full-time|freelance|internship)
deadline
status            enum: open | closed
createdAt
```

**applications**

```
_id
jobId (indexed)
designerId (indexed)
coverNote
portfolioRef (ref: portfolios, optional)
matchScore        { score, explanation, computedAt }   ← TalentMatch output
status            enum: applied | shortlisted | rejected | hired
createdAt
```

Compound unique index `{ jobId: 1, designerId: 1 }` — one application per job per designer.

**collaborations**

```
_id
ownerId
title / description
skillTags[]
deadline
requests[]         { designerId, status: pending|accepted|rejected, requestedAt }
```

**conversations**

```
_id
participantIds[]   (indexed)
lastMessageAt
```

**messages**

```
_id
conversationId (indexed)
senderId
text
fileUrl (optional)
seenBy[]           (userIds)
createdAt
```

**notifications**

```
_id
recipientId (indexed)
type    enum: like|comment|job|message|collab
payload  (denormalized minimal data for rendering without a join)
isRead
createdAt
```

**reports**

```
_id
reporterId
targetType enum: user|post|portfolio|job
targetId
reason
status enum: open|resolved|dismissed
```

### 8.3 Indexing strategy

- All foreign-key-like fields (`ownerId`, `authorId`, `recruiterId`, `designerId`, `recipientId`, `conversationId`) are indexed — every list query filters by one of these.
- Text index on `portfolios.aiTags.keywords`, `jobs.requiredSkills`, `profiles.skills` to support search.
- TTL index considered for `notifications` (auto-expire after e.g. 90 days) to bound collection growth.

### 8.4 Why denormalized counters

`likesCount`, `commentsCount`, `followersCount` are stored directly on the parent document (updated via `$inc` in the same service call that writes the interaction) rather than computed with `COUNT` aggregations on every feed render. This is the standard MongoDB trade-off: slightly more complex write path, dramatically cheaper read path — and feed/list rendering is the hot path here, not the write.

---

## 9. API Planning

All routes prefixed `/api/v1`. Conventions: plural nouns, HTTP verbs map to CRUD, nested resources for ownership-scoped actions.

### 9.1 Auth

| Method | Route                         | Auth                   | Description                         |
| ------ | ----------------------------- | ---------------------- | ----------------------------------- |
| POST   | `/auth/register`              | Public                 | Create account                      |
| POST   | `/auth/login`                 | Public                 | Login, returns access+refresh token |
| POST   | `/auth/refresh`               | Public (refresh token) | Rotate access token                 |
| POST   | `/auth/logout`                | Authenticated          | Invalidate refresh token            |
| POST   | `/auth/forgot-password`       | Public                 | Send reset email                    |
| POST   | `/auth/reset-password/:token` | Public                 | Set new password                    |

### 9.2 Profile

| Method | Route                | Auth          | Description          |
| ------ | -------------------- | ------------- | -------------------- |
| GET    | `/profiles/me`       | Authenticated | Own profile          |
| GET    | `/profiles/:userId`  | Public        | Public profile view  |
| PATCH  | `/profiles/me`       | Authenticated | Update profile       |
| POST   | `/profiles/me/photo` | Authenticated | Upload profile photo |
| POST   | `/profiles/me/cover` | Authenticated | Upload cover image   |

### 9.3 Portfolio

| Method | Route                                         | Auth                 | Description                                  |
| ------ | --------------------------------------------- | -------------------- | -------------------------------------------- |
| POST   | `/portfolios`                                 | Designer             | Create project (triggers StyleSense)         |
| GET    | `/portfolios`                                 | Public               | List/search/filter (by tag, category, owner) |
| GET    | `/portfolios/:id`                             | Public               | Detail                                       |
| PATCH  | `/portfolios/:id`                             | Owner                | Update                                       |
| DELETE | `/portfolios/:id`                             | Owner/Admin          | Delete                                       |
| POST   | `/portfolios/:id/trend-score`                 | Owner                | Trigger TrendPulse recompute                 |
| POST   | `/portfolios/:id/interactions`                | Authenticated        | Like/comment/bookmark (body: `type`)         |
| DELETE | `/portfolios/:id/interactions/:interactionId` | Owner of interaction | Un-like/remove comment                       |

### 9.4 Feed

| Method | Route                     | Auth          | Description                     |
| ------ | ------------------------- | ------------- | ------------------------------- |
| POST   | `/posts`                  | Authenticated | Create post                     |
| GET    | `/posts/feed`             | Authenticated | Following-based feed, paginated |
| GET    | `/posts/:id`              | Public        | Single post                     |
| DELETE | `/posts/:id`              | Owner/Admin   | Delete                          |
| POST   | `/posts/:id/interactions` | Authenticated | Like/comment/save               |
| POST   | `/users/:id/follow`       | Authenticated | Follow/unfollow toggle          |

### 9.5 Job Board

| Method | Route                      | Auth                  | Description                                |
| ------ | -------------------------- | --------------------- | ------------------------------------------ |
| POST   | `/jobs`                    | Recruiter             | Create job                                 |
| GET    | `/jobs`                    | Public                | Search/filter jobs                         |
| GET    | `/jobs/:id`                | Public                | Job detail                                 |
| PATCH  | `/jobs/:id`                | Owner recruiter       | Edit                                       |
| DELETE | `/jobs/:id`                | Owner recruiter/Admin | Delete                                     |
| POST   | `/jobs/:id/apply`          | Designer              | Apply (triggers TalentMatch)               |
| POST   | `/jobs/:id/save`           | Designer              | Save/unsave                                |
| GET    | `/jobs/:id/applications`   | Owner recruiter       | Ranked applicant list (TalentMatch scores) |
| PATCH  | `/applications/:id/status` | Owner recruiter       | Shortlist/reject/hire                      |

### 9.6 Collaboration

| Method | Route                                 | Auth     | Description              |
| ------ | ------------------------------------- | -------- | ------------------------ |
| POST   | `/collaborations`                     | Designer | Create request           |
| GET    | `/collaborations`                     | Public   | List/filter by skill tag |
| POST   | `/collaborations/:id/join`            | Designer | Request to join          |
| PATCH  | `/collaborations/:id/requests/:reqId` | Owner    | Accept/reject            |

### 9.7 Messaging

| Method | Route                         | Auth          | Description                                  |
| ------ | ----------------------------- | ------------- | -------------------------------------------- |
| POST   | `/conversations`              | Authenticated | Start/get conversation with a user           |
| GET    | `/conversations`              | Authenticated | List own conversations                       |
| GET    | `/conversations/:id/messages` | Participant   | Paginated history                            |
| POST   | `/conversations/:id/messages` | Participant   | Send (REST fallback; primary path is socket) |

**Socket events:** `message:send`, `message:receive`, `typing:start`, `typing:stop`, `message:seen`.

### 9.8 Notifications

| Method | Route                     | Auth          | Description    |
| ------ | ------------------------- | ------------- | -------------- |
| GET    | `/notifications`          | Authenticated | Paginated list |
| PATCH  | `/notifications/:id/read` | Owner         | Mark read      |
| PATCH  | `/notifications/read-all` | Authenticated | Mark all read  |

**Socket event:** `notification:new`.

### 9.9 Admin

| Method | Route                                                              | Auth  | Description                 |
| ------ | ------------------------------------------------------------------ | ----- | --------------------------- |
| GET    | `/admin/users`                                                     | Admin | List/search users           |
| PATCH  | `/admin/users/:id/suspend`                                         | Admin | Suspend/unsuspend           |
| DELETE | `/admin/posts/:id` \| `/admin/portfolios/:id` \| `/admin/jobs/:id` | Admin | Moderation delete           |
| GET    | `/admin/analytics`                                                 | Admin | Aggregated platform metrics |
| GET    | `/admin/reports`                                                   | Admin | List reports                |
| PATCH  | `/admin/reports/:id`                                               | Admin | Resolve/dismiss             |

### 9.10 AI (internal-triggered, plus a manual recompute endpoint)

| Method | Route                              | Auth      | Description              |
| ------ | ---------------------------------- | --------- | ------------------------ |
| GET    | `/portfolios/:id/ai-tags`          | Public    | Read StyleSense result   |
| POST   | `/jobs/:id/talent-match/recompute` | Recruiter | Force re-rank applicants |

All list endpoints share a common query contract: `?page=&limit=&sort=&q=&filters...`, implemented once via the shared `pagination` utility (§7.2) rather than reimplemented per module.

---

## 10. AI Module Architecture

### 10.1 Design principle: one provider adapter, three services

All three AI features are **prompt/logic layers on top of a single `ai.provider.ts` adapter**, not three separate integrations. The adapter exposes two primitives:

```
analyzeImage(imageUrl): { labels, description }   // vision-capable call
generateStructured<T>(prompt, schema): T          // text/reasoning call, Zod-validated output
```

This means swapping the underlying model provider (e.g., moving between a hosted multimodal API and a self-hosted model later) touches one file, not three feature services.

**Model choice for a FYP:** use a single multimodal LLM API (vision + text in one call) accessed through this adapter. Keep the adapter provider-agnostic by typing its interface independent of any specific SDK, and inject the API key via `config/env.ts`. This document intentionally does not hardcode a vendor — pick based on available student/free credits at implementation time; the architecture does not change either way.

### 10.2 StyleSense AI

**Trigger:** portfolio media upload (async, post-response as shown in §6.3).

**Pipeline:**

```
Portfolio.create()
  → upload.service (Cloudinary)
  → portfolio.repository.save(status: 'pending')
  → stylesense.service.analyze(portfolioId, imageUrl)   [fire-and-forget]
        → ai.provider.generateStructured(prompt, StyleSenseSchema)
        → portfolio.repository.updateAiTags(portfolioId, result)
        → emit 'portfolio:analyzed' (socket room = ownerId)
```

**Output schema (Zod, enforced on the AI response before persisting):**

```
garmentType: string
style: string
colorPalette: string[]
fabric: string
occasion: string
season: string
keywords: string[]
```

Validating the model's output through the same Zod schema used for API DTOs means a malformed AI response fails loudly (logged, `aiStatus: 'failed'`, retry-able) instead of silently corrupting the document.

### 10.3 TrendPulse AI

**Trigger:** on-demand (`POST /portfolios/:id/trend-score`) or automatically after StyleSense completes.

**Pipeline:**

```
trendpulse.service.compute(portfolio)
  → load current trend reference set (trendpulse.reference-data.ts —
     a periodically-updated small dataset of current season trend descriptors;
     for FYP scope this can be a curated static/admin-editable list rather than a live scraper)
  → ai.provider.generateStructured(prompt: portfolio.aiTags + referenceSet, TrendScoreSchema)
  → persist { score, confidence, explanation, computedAt } on portfolio.trendScore
```

**Output schema:**

```
score: number (0-100)
confidence: number (0-100)
explanation: string (one line)
```

Keeping the reference dataset as an explicit, admin-manageable artifact (rather than a live web-scrape) is a deliberate scope decision for a FYP: it keeps the feature deterministic and demoable without depending on an external scraping pipeline, while leaving a clean extension point (`trendpulse.reference-data.ts` → later backed by a scheduled ingestion job) if time permits.

### 10.4 TalentMatch AI

**Trigger:** designer applies to a job, or recruiter requests re-ranking.

**Pipeline:**

```
talentmatch.service.scoreApplication(application)
  → gather inputs: designerProfile.skills, portfolio.aiTags (across designer's projects),
                    designerProfile.experience, portfolio.trendScore(s), job.requiredSkills
  → talentmatch.scoring.ts:
       a) deterministic pre-score (skill-overlap %, experience-years weighting) — pure function, no AI call
       b) ai.provider.generateStructured(prompt: structured inputs above, MatchResultSchema)
          for the qualitative explanation + final adjusted score
  → persist on application.matchScore { score, explanation, computedAt }
```

**Output schema:**

```
score: number (0-100)
explanation: string
```

**Why a hybrid deterministic + AI score:** a pure-LLM score is non-reproducible and hard to defend in a viva ("why did applicant A rank above B?"). Computing a deterministic skill-overlap component first, then letting the AI layer explain/adjust within a bounded range, gives an explainable, demoable ranking — a strong architectural talking point for project evaluation.

### 10.5 Where AI results are consumed

| AI Output         | Consumed by                                                                     |
| ----------------- | ------------------------------------------------------------------------------- |
| StyleSense tags   | Portfolio search/filter, TrendPulse input, TalentMatch input, portfolio card UI |
| TrendPulse score  | Portfolio card badge, designer profile "trending" sort, TalentMatch input       |
| TalentMatch score | Recruiter applicant ranking view, application status UI                         |

---

## 11. Frontend Architecture

### 11.1 Routing (React Router v6)

```
/                         → public landing
/login /signup /forgot-password /reset-password/:token
/feed                     → protected, any role
/profile/:userId          → public
/profile/me/edit          → protected
/portfolio/:id            → public
/portfolio/new            → protected, designer only
/jobs                     → public
/jobs/:id                 → public
/jobs/new                 → protected, recruiter only
/jobs/:id/applicants      → protected, owner recruiter only
/collaborations           → public
/messages                 → protected
/notifications            → protected
/admin/*                  → protected, admin only
```

Route guarding is implemented via a single `<ProtectedRoute roles={[...]}>` wrapper component reused across the tree — not duplicated per page.

### 11.2 State management strategy

- **Server state** (data fetched from the API): handled via a thin custom hook layer over Axios (`usePortfolios`, `useJobs`, etc.) with local component state for loading/error. Given project scope, a full server-state library (React Query) is a _recommended upgrade_ if time allows — it eliminates manual cache/refetch logic — but Context+hooks is the documented baseline per the given stack.
- **Global client state**: Context API, scoped narrowly:
  - `AuthContext` — current user, tokens, login/logout
  - `SocketContext` — single socket connection, exposed via `useSocket`
  - `ThemeContext` — light/dark, if implemented
- **Form state**: React Hook Form + Zod resolver everywhere forms exist — one pattern, no bespoke form handling per page.

### 11.3 Component hierarchy principle

Three tiers, matching the folder structure in §7.3:

1. **`components/ui`** — dumb, style-only primitives (Button, Input, Modal, Card, Avatar, Tag, Badge). No API calls, no business logic.
2. **`features/*/components`** — feature-aware components composed from tier 1 (e.g., `PortfolioCard` composes `Card` + `Avatar` + `AITagChips`).
3. **`features/*/pages`** — route-level components that fetch data and compose tier-2 components.

### 11.4 Shared AI-result UI components

- `AITagChips` — renders `aiTags.keywords`/style/fabric as chips; used on portfolio cards, portfolio detail, search filters.
- `TrendScoreBadge` — score + confidence ring; used on portfolio card and profile "top trending work."
- `MatchScoreCard` — score + explanation; used in recruiter applicant list.

Building these three once in `components/ai/` and reusing them everywhere AI output appears avoids three different ad-hoc renderings of "a number and some text" across the app.

---

## 12. Backend Architecture

### 12.1 Layer responsibilities (recap with contracts)

- **Route layer**: `router.post('/portfolios', authGuard, roleGuard(['designer']), validate(createPortfolioDto), portfolioController.create)`
- **Controller**: `async create(req, res) { const result = await portfolioService.create(req.user.id, req.body, req.files); return ApiResponse.created(res, result); }` — no try/catch needed per-controller because all routes are wrapped in `asyncHandler`, forwarding to the centralized error middleware.
- **Service**: owns transactions across repositories (e.g., save portfolio + enqueue AI analysis + prepare notification), and is the only layer allowed to call AI services or the upload service.
- **Repository**: `create()`, `findById()`, `findMany(filter, pagination)`, `updateById()`, `deleteById()` — thin wrappers around Mongoose, one repository per Mongoose model.

### 12.2 Middleware chain (applied globally in `app.ts`)

```
helmet() → cors(allowList) → rateLimiter → json/urlencoded parser
  → requestLogger (adds request id)
  → [route-specific: authGuard, roleGuard, validate]
  → route handlers
  → notFoundHandler
  → centralized errorHandler
```

### 12.3 Error handling contract

- `ApiError` class: `(statusCode, message, details?)` thrown anywhere in service/controller layers.
- `asyncHandler` wraps every controller so thrown/rejected errors reach `errorHandler` instead of crashing the process.
- `errorHandler` middleware: known `ApiError` → respond with its status/message; unknown errors → log full stack, respond `500` with a generic message (never leak internals to the client).

### 12.4 Real-time gateway

`config/socket.ts` initializes Socket.io on the same HTTP server, with a JWT-based handshake auth (token passed in connection `auth` payload, verified once at connection time, `socket.data.userId` set). Each user joins a personal room (`user:{id}`) on connect, enabling `io.to('user:{id}').emit(...)` for notifications and DMs without a broadcast-and-filter pattern.

---

## 13. Security Architecture

| Threat (OWASP-aligned)     | Mitigation                                                                                                                                                                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Broken authentication      | bcrypt (cost 12) password hashing; short-lived (15 min) access JWT + rotated refresh token stored hashed in DB; refresh reuse detection invalidates the whole token family.                                                            |
| Broken access control      | `roleGuard` middleware on every mutating route; ownership checks in services (e.g., only job owner can edit/delete) — never trust a client-supplied `ownerId`.                                                                         |
| Injection                  | Mongoose parameterizes queries by default; **never** build queries with raw string interpolation from user input; Zod validation rejects unexpected shapes before they reach a query.                                                  |
| XSS                        | React escapes output by default; any `dangerouslySetInnerHTML` usage banned unless content is sanitized (e.g., `DOMPurify`) — expected not to be needed given no rich-text HTML rendering is planned.                                  |
| CSRF                       | JWT delivered via `Authorization: Bearer` header (not cookies) for API calls, which is inherently CSRF-resistant since browsers don't auto-attach it; if refresh token is cookie-stored, mark `httpOnly`, `secure`, `sameSite=strict`. |
| Sensitive data exposure    | `.env`-driven secrets, never committed; Mongoose `select: false` on `passwordHash`/`refreshTokenHash`; HTTPS enforced by Vercel/Render by default.                                                                                     |
| Security misconfiguration  | `helmet()` for standard headers; explicit CORS allow-list (frontend origin only); no stack traces returned to clients in production.                                                                                                   |
| Insufficient rate limiting | `express-rate-limit` on `/auth/*` (tighter) and globally (looser), mitigating brute-force and scraping.                                                                                                                                |
| Insecure file upload       | Cloudinary **signed** uploads (server generates signature, never exposes raw API secret to client); file-type/size validated server-side before signing.                                                                               |
| Vulnerable dependencies    | `npm audit` in CI; pin major versions; avoid deprecated packages per project standards.                                                                                                                                                |
| SSRF via AI/webhooks       | AI provider adapter only calls the configured provider endpoint; no user-supplied URLs are ever passed to a server-side fetch.                                                                                                         |

Password reset tokens are single-use, hashed at rest, and expire in 15–30 minutes — mirroring the refresh-token-family pattern so a leaked reset email link can't be replayed.

---

## 14. Deployment Architecture

```mermaid
graph LR
    Dev[Local Dev] -->|git push| GH[GitHub]
    GH -->|CI: lint/typecheck/test| GH
    GH -->|auto-deploy on main| Vercel[Vercel: apps/client]
    GH -->|auto-deploy on main| Render[Render: apps/server]
    Render --> Atlas[(MongoDB Atlas)]
    Render --> Cloudinary[(Cloudinary)]
    Render --> AIProvider[(AI Provider API)]
    Vercel -->|HTTPS API calls + WSS| Render
```

- **Frontend → Vercel**: build command `npm run build --workspace=apps/client`, output `apps/client/dist`; environment variable `VITE_API_BASE_URL` points at the Render backend.
- **Backend → Render**: Web Service, build `npm run build --workspace=apps/server` (tsc compile), start `node dist/server.js`; environment variables for `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLOUDINARY_*`, `AI_PROVIDER_API_KEY`, `CORS_ORIGIN`, `EMAIL_*`. Render's free tier cold-starts must be accounted for in the demo (a "waking up" spinner state on first load is a reasonable, honest UX touch).
- **Database → MongoDB Atlas**: free M0 cluster, IP access list including Render's egress (or `0.0.0.0/0` scoped tightly by strong credentials, for a FYP demo), automated backups if tier allows.
- **CI** (`.github/workflows/ci.yml`): on PR — `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test` across both workspaces, blocking merge on failure.
- **Environments**: `development` (local `.env`), `production` (Vercel/Render dashboard env vars). No shared secrets between them.

---

## 15. Epic → Sprint → Task Roadmap

Ordered strictly by the dependency map in §1.3. Complexity: **S** (few hours) / **M** (0.5–1.5 days) / **L** (2–4 days). Estimates assume one developer working part-time alongside coursework.

### EPIC 0 — Project Scaffolding

**Sprint 0.1 — Monorepo & tooling** _(risk: low)_

- Init npm workspaces (`apps/client`, `apps/server`, `packages/shared-types`) — S
- Configure TypeScript (strict) for both apps + shared tsconfig base — S
- ESLint + Prettier shared config — S
- Vite + Tailwind setup (client) — S
- Express + ts-node-dev setup (server) — S
- MongoDB Atlas cluster + Mongoose connection (`config/db.ts`) — S
- `.env` handling + Zod-validated `config/env.ts` — S
- GitHub Actions CI skeleton (lint/typecheck) — S
- **Total: ~3–4 days**

### EPIC 1 — Authentication (root dependency for everything)

**Sprint 1.1 — Backend auth**

- `User` model + `auth.dto.ts` (Zod) — S
- Register + login (bcrypt, JWT access/refresh issuance) — M
- Refresh + logout (token rotation, hashed storage) — M
- Forgot/reset password (email send via provider, hashed single-use token) — M
- `authGuard` + `roleGuard` middleware — S
- **Risk:** token rotation/reuse-detection logic is easy to get subtly wrong — write unit tests for it explicitly.

**Sprint 1.2 — Frontend auth**

- `AuthContext` + token storage/refresh-on-401 Axios interceptor — M
- Login/Signup/ForgotPassword/ResetPassword pages + forms (RHF+Zod) — M
- `ProtectedRoute` + role-based redirect — S
- **Total Epic 1: ~5–6 days**

### EPIC 2 — User & Designer/Recruiter Profile

**Sprint 2.1 — Backend**

- `Profile` model (1:1 with User) + CRUD service/repository — M
- Photo/cover upload via Cloudinary signed upload (shared `upload.service.ts` built here, reused later) — M

**Sprint 2.2 — Frontend**

- Profile view page (public) — M
- Profile edit page (skills/experience/education dynamic form arrays) — M
- Reusable `Avatar`, `Tag`, `Card` UI primitives (used everywhere after this) — S
- **Total Epic 2: ~4–5 days**

### EPIC 3 — Portfolio (unlocks AI epics)

**Sprint 3.1 — Backend**

- `Portfolio` model + CRUD — M
- Media upload integration (reuses upload.service) — S
- Polymorphic `Interaction` schema + service (like/comment/bookmark) — M _(reused by Feed in Epic 4 — build it generically now)_

**Sprint 3.2 — Frontend**

- Portfolio upload flow (multi-file, progress) — M
- Portfolio grid/detail pages, `PortfolioCard` — M
- Like/comment/bookmark UI (reused later on Feed posts) — M
- **Total Epic 3: ~5–6 days**

### EPIC 4 — AI: StyleSense (first AI epic — depends on Epic 3)

- `ai.provider.ts` adapter (provider-agnostic) — M
- StyleSense prompt + Zod output schema + service — M
- Async trigger wiring from portfolio create (fire-and-forget + status field) — M
- Frontend: `AITagChips`, portfolio detail shows tags once analyzed, simple polling or socket listener for status update — M
- **Risk:** vision-model latency/cost; mitigate with a small test image set and response caching during dev to avoid burning API quota. **~4–5 days**

### EPIC 5 — Social Feed

- `Post` model + CRUD, follow/unfollow (denormalized counters on Profile) — M
- Feed query (following-based, paginated) — M
- Frontend feed page, `PostCard` reusing Interaction UI from Epic 3 — M
- **Total: ~4 days**

### EPIC 6 — AI: TrendPulse (depends on Epic 4 output)

- Curated trend reference dataset (`trendpulse.reference-data.ts`, admin-editable later) — S
- TrendPulse service + prompt + schema — M
- Trigger (auto after StyleSense, or manual endpoint) — S
- Frontend `TrendScoreBadge` — S
- **Total: ~2–3 days**

### EPIC 7 — Job Board

**Sprint 7.1 — Backend**

- `Job` + `Application` models, CRUD, search/filter (skills, location, type) — L
- Apply/save endpoints — M

**Sprint 7.2 — Frontend**

- Job list/search/filter page, job detail, create/edit (recruiter) forms — L
- Apply flow (attach portfolio, cover note) — M
- **Total Epic 7: ~6–7 days**

### EPIC 8 — AI: TalentMatch (depends on Epic 7 + Epic 4/6 outputs)

- Deterministic scoring function (skill overlap, experience weighting) — M
- AI-assisted explanation/adjustment layer via provider adapter — M
- Wire into apply + recruiter "view applicants" ranked list — M
- Frontend `MatchScoreCard`, recruiter applicants page — M
- **Risk:** designing a scoring function that's both explainable and demo-impressive is the trickiest design task in the project — prototype with mock data before wiring the real AI call. **~5 days**

### EPIC 9 — Collaboration

- `Collaboration` model, join-request accept/reject flow — M
- Frontend list/create/join pages — M
- **Total: ~3 days**

### EPIC 10 — Messaging (Socket.io)

- `Conversation`/`Message` models — S
- Socket gateway (JWT handshake, personal rooms), send/receive, typing, seen — L
- File sharing in chat (reuses upload.service) — M
- Frontend chat UI, `SocketContext` — L
- **Total: ~6–7 days** _(highest technical risk — budget slack here)_

### EPIC 11 — Notifications (depends on almost every prior epic emitting events)

- `Notification` model + dispatcher service, hooked into: interactions, jobs/applications, messages, collaborations — M
- Real-time push via existing socket personal-room pattern — S
- Frontend notification bell/list, mark-as-read — M
- **Total: ~3–4 days**

### EPIC 12 — Admin

- Admin-only guarded routes: user/post/job moderation, reports — M
- Analytics aggregation endpoint (Mongo aggregation pipelines) — M
- Frontend admin dashboard (tables + charts — apply the `dataviz` skill's palette/consistency guidance here) — L
- **Total: ~5 days**

### EPIC 13 — Hardening & Deployment

- Rate limiting, Helmet, CORS lockdown, security pass against §13 checklist — M
- CI: full lint/typecheck/test gate — S
- Vercel + Render deployment, env wiring, Atlas network access, cold-start UX — M
- End-to-end smoke test of every core flow in production — M
- **Total: ~4 days**

### Roadmap summary

| Epic                 | Depends on | Est.                |
| -------------------- | ---------- | ------------------- |
| 0. Scaffolding       | —          | 3–4d                |
| 1. Auth              | 0          | 5–6d                |
| 2. Profile           | 1          | 4–5d                |
| 3. Portfolio         | 2          | 5–6d                |
| 4. StyleSense AI     | 3          | 4–5d                |
| 5. Feed              | 2, 3       | 4d                  |
| 6. TrendPulse AI     | 4          | 2–3d                |
| 7. Job Board         | 2          | 6–7d                |
| 8. TalentMatch AI    | 6, 7       | 5d                  |
| 9. Collaboration     | 2          | 3d                  |
| 10. Messaging        | 2          | 6–7d                |
| 11. Notifications    | 3,5,7,9,10 | 3–4d                |
| 12. Admin            | all        | 5d                  |
| 13. Hardening/Deploy | all        | 4d                  |
| **Total**            |            | **~59–70 dev-days** |

This is a full FYP-scale timeline (roughly one semester at sustained part-time pace); Epics 4/6/8 (the AI differentiators) are sequenced so each has its data dependency ready and none blocks the social/job-board epics from proceeding in parallel if you choose to work two epics at once (e.g., Feed can run alongside StyleSense since both only depend on Epic 2/3).

---

## 16. Why This Architecture Is Optimal

1. **Matches team size to architecture style.** A modular monolith gives every benefit of separation of concerns (testability, clear ownership boundaries, independent reasoning about each module) without the operational tax of microservices (service discovery, distributed tracing, network failure handling) that a single-developer FYP has no capacity to run or defend in a viva.

2. **The dependency-ordered roadmap prevents rework.** Because Auth → Profile → Portfolio → AI is a strict chain, nothing gets built twice. The most common FYP failure mode is building UI against a data model that changes later; sequencing by real dependency (§1.3) instead of by "feature list order" avoids that.

3. **The AI layer is a service, not a feature.** By routing all three AI features through one provider adapter and treating their outputs as persisted, versioned document fields (not ephemeral API responses), every other module (search, ranking, admin analytics) can consume AI output the same way it consumes any other stored data — no special-casing, no re-calling the model to "check" something twice.

4. **Async-first AI design avoids the single most likely demo-breaking bug**: synchronous vision-model calls blocking HTTP responses and timing out on a free-tier host. Designing the upload flow to confirm immediately and populate tags shortly after is both more robust and a better user experience than making the user wait on a spinner tied to a third-party API's latency.

5. **The polymorphic Interaction model and shared upload/pagination utilities** mean the codebase doesn't have four near-identical copies of "like a thing" or "upload a file" — directly serving the "reusable components/shared services" requirement and reducing total code to review/maintain/demo.

6. **The hybrid deterministic + AI scoring in TalentMatch is defensible in an academic evaluation.** A purely opaque LLM score invites the question "how do you know this is correct?" with no good answer. A documented deterministic component plus an AI-generated explanation gives you a concrete, presentable methodology.

7. **Security and deployment are designed in from Epic 0**, not bolted on in Epic 13 — env validation, signed uploads, and role guards exist from the first backend sprint, so hardening in Epic 13 is a _review and tighten_ pass, not a redesign.

8. **The layered backend (routes→controllers→services→repositories) and tiered frontend (ui→feature→page)** are the two most standard, well-documented patterns in their respective ecosystems — meaning any examiner, contributor, or future-you reading the code six months from now can onboard using widely available mental models, rather than a bespoke structure that only makes sense to whoever wrote it.

---

_End of document. This file is the single source of truth for SAWAAR's architecture — update it (not ad-hoc chat decisions) whenever a sprint reveals a necessary deviation from this plan._
