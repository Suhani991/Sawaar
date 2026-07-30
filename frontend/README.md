<p align="center">
  <img src="public/brand/logo-stacked.svg" alt="SAWAAR" width="180" />
</p>

# SAWAAR — Frontend

React 19 + Vite + TypeScript client. See the repo root [README.md](../README.md) for full setup instructions and [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for the design rationale.

Brand assets (logo, favicon, app icons, OG image) live in [public/brand/](public/brand/) and [public/](public/); usage rules are in [docs/DESIGN-SYSTEM.md § 5a](docs/DESIGN-SYSTEM.md#5a-brand-mark--logo-replaced-post-sprint-18).

## Stack

- React 19, React Router (`react-router-dom`), React Hook Form + Zod
- Tailwind CSS v4 (via `@tailwindcss/vite` — no separate `tailwind.config.js`/PostCSS setup needed)
- Axios for API calls (`src/services/axiosClient.ts`), Socket.io client for real-time features
- ESLint (flat config) + Prettier + Vitest/Testing Library
- Path aliases (`@/`, `@components/`, `@pages/`, `@design-system/`, ...) — see `vite.config.ts` and `tsconfig.app.json`

## Scripts

| Script              | Description                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start the Vite dev server (:5173) |
| `npm run build`     | Type-check + production build     |
| `npm run preview`   | Preview the production build      |
| `npm run typecheck` | Type-check only                   |
| `npm run lint`      | ESLint (`--max-warnings=0`)       |
| `npm run test`      | Vitest                            |

## Design system

Every screen is built on one shared "Atelier" editorial design system — see [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) (tokens: color/type/spacing/motion) and [docs/COMPONENT-LIBRARY.md](docs/COMPONENT-LIBRARY.md) (the full component reference). Import shared UI from `@design-system/components` rather than hand-rolling new chrome — `Table`, `Modal`, `Dialog`, `Drawer`, `Tabs`, `Pagination`, `EmptyState`, `Skeleton`, `Badge`, `Tag`, `Avatar`, `Checkbox`, `Toggle`, `SearchBar`, and more are already built.

## Folder structure

```
src/
├── api/            One module per backend resource (e.g. job.api.ts, admin.api.ts) — thin Axios wrappers
├── components/      Feature-scoped components (feed/, jobs/, messaging/, admin/, collaborations/, ...)
│   └── ui/          Original primitives (Button, Card, Input, ...) re-exported through @design-system
├── constants/        ROUTES and other app-wide constants
├── contexts/          AuthContext, SocketContext
├── design-system/     tokens/, components/, layouts/, hooks/, animations/, utilities/ — the shared Atelier library
├── hooks/             Cross-feature hooks (useAuth, useSocket, useNotifications, ...)
├── layouts/           MainLayout, AuthLayout, AdminLayout — the three page shells
├── pages/             One component per route (see src/routes/AppRoutes.tsx for the full route table)
│   └── admin/         Admin-only pages, mounted under AdminLayout
├── routes/            AppRoutes.tsx (route table, all pages lazy-loaded), ProtectedRoute.tsx (role guard)
├── services/          axiosClient, tokenStore, socket client
├── types/             Domain types (mirrors backend DTOs where relevant)
└── utils/             Small shared helpers (cn, apiError, formatDate, parseCommaList)
```

## Code splitting

Every route in `src/routes/AppRoutes.tsx` is loaded via `React.lazy()`, with each layout's `<Outlet/>` wrapped in its own `<Suspense>` so the persistent sidebar/navbar stay mounted while a page chunk loads. A top-level `ErrorBoundary` (`src/components/ErrorBoundary.tsx`, wired in `src/App.tsx`) catches any uncaught render error with a designed fallback instead of a blank screen.
