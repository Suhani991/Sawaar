<p align="center">
  <img src="frontend/public/brand/logo-stacked.svg" alt="SAWAAR" width="200" />
</p>

# SAWAAR

**"Stitch Your Story"** — an AI-powered professional networking platform for fashion designers and the recruiters/brands who hire them. A B.Tech Final Year Project, built incrementally to a production-quality standard.

Brand assets and usage guidelines: [frontend/docs/DESIGN-SYSTEM.md § 5a](frontend/docs/DESIGN-SYSTEM.md#5a-brand-mark--logo-replaced-post-sprint-18) · exports live in [frontend/public/brand/](frontend/public/brand/).

Full architecture, roadmap, and design rationale: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
Frontend design system reference: [frontend/docs/DESIGN-SYSTEM.md](frontend/docs/DESIGN-SYSTEM.md) and [frontend/docs/COMPONENT-LIBRARY.md](frontend/docs/COMPONENT-LIBRARY.md)

## What's built

SAWAAR is feature-complete across three coupled systems:

- **Professional social network** — auth, designer/recruiter profiles, portfolios with AI tagging, a community feed (posts/likes/comments/bookmarks/follows), real-time messaging (Socket.io — typing indicators, read receipts, file/image sharing, group conversations), notifications, and global search/discovery.
- **Recruitment marketplace** — job board, applications, an applicant/candidate pipeline, recruiter dashboards, and per-job analytics.
- **AI inference layer** — **StyleSense** (portfolio image tagging), **TrendPulse** (trend-alignment scoring against the current fashion cycle), **TalentMatch** (job↔designer recommendation), and **Style Mentor** (a portfolio-grounded AI chat/advice surface) — each a first-class backend service whose outputs (tags, scores, recommendations) are versioned and reused across search, ranking, and matching.
- **Designer collaboration** — a peer-to-peer project board (Kanban tasks, team management, invitations, AI-recommended collaborators).
- **Admin panel** — platform dashboard, user/job/content moderation, report queue, AI-pipeline monitoring, audit log, and platform settings, gated behind `admin`/`super_admin` roles.

The frontend ships one unified editorial design system ("Atelier" — see the design-system docs above) across every screen, is fully code-split per route, and includes a top-level error boundary and accessible focus/skip-navigation handling.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <b>Landing / Home</b><br/>
      <img src="docs/screenshots/landing.png" width="420" alt="SAWAAR landing page" />
    </td>
    <td align="center" width="50%">
      <b>Login / Authentication</b><br/>
      <img src="docs/screenshots/login.png" width="420" alt="SAWAAR login page" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Feed</b><br/>
      <img src="docs/screenshots/feed.png" width="420" alt="SAWAAR community feed dashboard" />
    </td>
    <td align="center" width="50%">
      <b>Portfolio</b><br/>
      <img src="docs/screenshots/portfolio.png" width="420" alt="SAWAAR new portfolio project form" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Job Board</b><br/>
      <img src="docs/screenshots/jobs.png" width="420" alt="SAWAAR job board" />
    </td>
    <td align="center" width="50%">
      <b>AI Insights</b><br/>
      <img src="docs/screenshots/ai-insights.png" width="420" alt="SAWAAR Style Mentor AI" />
    </td>
  </tr>
</table>

## Monorepo layout

```
sawaar/
├── frontend/     React 19 + Vite + TypeScript client (Tailwind v4, the "Atelier" design system)
├── backend/      Node.js + Express + TypeScript API + Socket.io (MongoDB via Mongoose)
├── shared/       TypeScript types/enums shared between frontend and backend
├── docs/         Architecture and planning documents
├── scripts/      Repo-wide automation scripts (env setup, etc.)
├── docker/       Dockerfiles for each app
├── .github/      Issue templates, PR template, CI workflow
└── docker-compose.yml
```

This is an **npm workspaces** monorepo — one `npm install` at the repo root installs and links all three packages (`frontend`, `backend`, `shared`).

## Prerequisites

- Node.js >= 20
- npm >= 10
- A MongoDB connection string (local via Docker, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- A [Cloudinary](https://cloudinary.com/) account (free tier is enough) for portfolio/profile/chat media uploads
- A free [Gemini API key](https://aistudio.google.com/apikey) (`GEMINI_API_KEY`) — powers StyleSense/TrendPulse/TalentMatch/Style Mentor; left blank, AI analysis fails closed per item without blocking the rest of the app

## Getting started

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy environment templates (creates .env, backend/.env, frontend/.env)
npm run setup:env
# then fill in real values (MONGO_URI, JWT secrets, Cloudinary keys, AI provider key, ...)

# 3. Start MongoDB locally (if not using Atlas)
docker compose up mongo -d

# 4. Run both apps in dev mode concurrently
npm run dev

# ...or run one at a time
npm run dev:backend
npm run dev:frontend
```

- Backend dev server: **http://localhost:5050** (health check at `/api/v1/health`) — the port comes from `backend/.env`'s `PORT`; the Dockerized backend (below) instead listens on `5000`.
- Frontend dev server: **http://localhost:5173**

## Common scripts (run from repo root)

| Script              | Description                                |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Run backend + frontend concurrently        |
| `npm run build`     | Build shared, then backend, then frontend  |
| `npm run lint`      | Lint backend + frontend                    |
| `npm run typecheck` | Type-check backend + frontend              |
| `npm run test`      | Run backend + frontend test suites         |
| `npm run format`    | Format the whole repo with Prettier        |

Each workspace also exposes its own scripts (`npm run lint --workspace=frontend`, etc.) — see [frontend/README.md](frontend/README.md) and the `backend/package.json` scripts block.

## Docker

```bash
docker compose up --build
```

Spins up MongoDB, the backend API, and the frontend (built and served via Nginx) as three containers:

- Frontend: **http://localhost:8080**
- Backend: **http://localhost:5000** (`API_PREFIX=/api/v1`)
- MongoDB: `localhost:27017`

Cloudinary and JWT secrets are read from the shell environment (or a `.env` file at the repo root) with safe local-dev defaults for JWT secrets — override `CLOUDINARY_*` for uploads to work, and never reuse the default JWT secrets outside local development.

## Project status

All planned feature sprints are complete — see [docs/ARCHITECTURE.md § Epic → Sprint → Task Roadmap](docs/ARCHITECTURE.md#15-epic--sprint--task-roadmap) for the full history, and the design-system docs for how the UI was progressively migrated onto one shared component library. The application is in its final production-readiness/audit pass (code-splitting, accessibility, documentation, and cross-page consistency).
