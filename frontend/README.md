# SAWAAR — Frontend

React 19 + Vite + TypeScript client. See the repo root [README.md](../README.md) for full setup instructions and [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for the design rationale.

## Stack

- React 19, React Router (`react-router-dom`), React Hook Form
- Tailwind CSS v4 (via `@tailwindcss/vite` — no separate `tailwind.config.js`/PostCSS setup needed)
- Axios for API calls (`src/services/axiosClient.ts`)
- ESLint (flat config) + Prettier
- Path aliases (`@/`, `@components/`, `@pages/`, ...) — see `vite.config.ts` and `tsconfig.app.json`

## Scripts

| Script              | Description                       |
| ------------------- | --------------------------------- |
| `npm run dev`       | Start the Vite dev server (:5173) |
| `npm run build`     | Type-check + production build     |
| `npm run preview`   | Preview the production build      |
| `npm run typecheck` | Type-check only                   |
| `npm run lint`      | ESLint                            |

## Folder structure

See `src/` — each currently-empty folder (`hooks/`, `contexts/`, `utils/`, `types/`, `components/ui/`, `components/layout/`) has a `README.md` explaining what belongs there and which epic populates it first.
