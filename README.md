# SAWAAR

AI-powered professional networking platform for fashion designers — a B.Tech Final Year Project.

Full architecture, roadmap, and design rationale: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Monorepo layout

```
sawaar/
├── frontend/     React 19 + Vite + TypeScript (client app)
├── backend/      Node.js + Express + TypeScript (API + Socket.io)
├── shared/       TypeScript types/enums shared between frontend and backend
├── docs/         Architecture and planning documents
├── scripts/      Repo-wide automation scripts
├── docker/       Dockerfiles for each app
├── .github/      Issue templates, PR template, CI workflow
└── docker-compose.yml
```

This is an **npm workspaces** monorepo — one `npm install` at the repo root installs and links all three packages (`frontend`, `backend`, `shared`).

## Prerequisites

- Node.js >= 20
- npm >= 10
- A MongoDB connection string (local via Docker, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- (Optional, for later sprints) Cloudinary account credentials

## Getting started

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy environment templates (creates .env, backend/.env, frontend/.env)
npm run setup:env
# then fill in real values (MONGO_URI, JWT secrets, Cloudinary keys, ...)

# 3. Run both apps in dev mode concurrently
npm run dev

# ...or run one at a time
npm run dev:backend
npm run dev:frontend
```

- Backend dev server: http://localhost:5000 (health check at `/api/v1/health`)
- Frontend dev server: http://localhost:5173

## Common scripts (run from repo root)

| Script              | Description                               |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Run backend + frontend concurrently       |
| `npm run build`     | Build shared, then backend, then frontend |
| `npm run lint`      | Lint backend + frontend                   |
| `npm run typecheck` | Type-check backend + frontend             |
| `npm run format`    | Format the whole repo with Prettier       |

## Docker

```bash
docker compose up --build
```

Spins up MongoDB, the backend API, and the frontend (served via a static preview build) as three containers. See [docker-compose.yml](docker-compose.yml).

## Project status

Sprint 1 (project foundation) — scaffolding only. No business features (auth, portfolios, AI, jobs, chat) are implemented yet. See [docs/ARCHITECTURE.md § Epic → Sprint → Task Roadmap](docs/ARCHITECTURE.md#15-epic--sprint--task-roadmap) for what comes next.
