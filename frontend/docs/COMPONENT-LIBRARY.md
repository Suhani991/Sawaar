# SAWAAR Component Library (Sprint 17A)

Foundational sprint — reusable design-system pieces only. **No existing page
was redesigned or rewired in this sprint.** Everything below is available at
`@design-system` but not yet imported by any route/page; see [§ Migration
strategy](#migration-strategy) for how that changes in a later sprint.

Grounded in the reference image supplied for this sprint: a hybrid
icon-sidebar + top-nav shell, warm ivory canvas, rounded-2xl/3xl imagery,
one accent used with total restraint (rose = actions/identity, olive =
AI-surface accent — see `InsightCard`).

## Folder tree

```
src/design-system/
├── index.ts                 barrel: tokens + components + layouts + hooks + animations + utilities
├── tokens/                  typed TS mirror of the CSS @theme scale
│   ├── colors.ts  typography.ts  spacing.ts  radius.ts  elevation.ts
│   ├── borders.ts  opacity.ts  motion.ts  breakpoints.ts  zIndex.ts
│   └── index.ts
├── components/
│   ├── index.ts              re-exports @components/ui primitives + everything below
│   ├── Icon.tsx               Checkbox.tsx   Radio.tsx     Toggle.tsx
│   ├── SearchBar.tsx          Tag.tsx        Avatar.tsx
│   ├── Modal.tsx  Drawer.tsx  Dialog.tsx     Tooltip.tsx   Toast.tsx
│   ├── Tabs.tsx  Accordion.tsx  Pagination.tsx  Breadcrumb.tsx
│   ├── Table.tsx  EmptyState.tsx  Skeleton.tsx
│   ├── Navbar.tsx  Sidebar.tsx  Footer.tsx
│   ├── cards/     PortfolioCard.tsx  FeedCard.tsx  JobCard.tsx  InsightCard.tsx
│   └── botanical/ FlowerSketch.tsx  LeafSketch.tsx  FabricTexture.tsx  PaperTexture.tsx
├── layouts/        HeroContainer.tsx  SectionWrapper.tsx  GridLayout.tsx
├── hooks/          useDisclosure  useOutsideClick  useEscapeKey  useMediaQuery  useToast(+Context)
├── animations/      motion tokens re-export + useReducedMotion + staggerDelay
└── utilities/       cn (re-export) + a11y helpers (visuallyHidden, focusRing)
```

## Component reference

### Form + basic
| Component | Props (key ones) | Notes |
| --- | --- | --- |
| `Icon` | `icon: LucideIcon`, `size: 'xs'\|'sm'\|'md'\|'lg'`, `strokeWidth` | The **only** way Lucide enters the app — 1.5 stroke default, sizes 14/16/20/24px. Auto `aria-hidden` unless `aria-label` given. |
| `Checkbox` / `Radio` | native input props + `label` | `appearance-none` + custom visual; native semantics preserved (keyboard, form submission, screen readers). |
| `Toggle` | `checked`, `onChange`, `label` | A switch (`role="switch"`) — settings/preferences, not multi-select. |
| `SearchBar` | `value`, `onChange`, `onSubmit`, `placeholder` | Presentational only. Distinct from `@components/search/GlobalSearchBar`, which is wired to the live API. |
| `Tag` | `children`, `onRemove?` | Sand pill for categories/filters (removable). Distinct from `Badge` (status, tone-based). |
| `Avatar` | `src`, `name`, `size`, `status?` | Falls back to initials; optional online/offline dot. |

### Overlays
| Component | Notes |
| --- | --- |
| `Modal` | Same inline-overlay shape existing feature modals already hand-roll (`fixed inset-0 … bg-ivory/80`) — now reusable. `z-40`. Escape-to-close, body-scroll lock. |
| `Drawer` | Slide-in panel, `left`/`right`. `z-30`. Exit animation via a `shouldRender` delay pattern (no animation library). |
| `Dialog` | Confirm/alert built on `Modal` + the existing `Button`. The reusable replacement for the admin pages' `window.confirm(...)` calls. |
| `Tooltip` | Hover/focus label, 4 placements. No portal — fine for in-flow triggers. `z-[60]`. |
| `Toast` (`ToastProvider` + `useToast()`) | Mount `ToastProvider` once near the root; call `useToast().toast({ title, tone, duration })` anywhere beneath it. `z-50`. |

### Navigation + data
| Component | Notes |
| --- | --- |
| `Tabs` | Underlined active tab — the "Following / Trending / Latest" pattern. |
| `Accordion` | Single- or multi-open (`allowMultiple`). Hairline-divided rows, no nested card boxing. |
| `Pagination` | Compact page-number list with ellipses. |
| `Breadcrumb` | Uses `react-router-dom`'s `Link` (the app is fully SPA-routed). |
| `Table<T>` | Generic typed table — the reusable version of the ad-hoc tables built inline across the Sprint 16 admin pages. |
| `EmptyState` | Icon + title + description + optional action. |
| `Skeleton` / `SkeletonText` | Loading placeholders — `animate-pulse` + `bg-sand`. |

### Chrome (generic — not wired into the app)
| Component | Notes |
| --- | --- |
| `Navbar` / `NavbarBrand` | Presentational top nav shell. Distinct from `@components/layout/Navbar`, which reads live auth state. |
| `Sidebar` | Icon+label vertical nav, rose-tinted active state, optional badge counts and a `footer` slot (for an upsell card / botanical accent). |
| `Footer` | Wordmark + tagline + optional link columns. |

### Content cards (`components/cards/`)
| Component | Notes |
| --- | --- |
| `PortfolioCard` | Rounded-2xl imagery, serif title, category caption. Generic — takes plain props, unlike `@components/portfolio/PortfolioCard` (wired to `PortfolioProject`). |
| `FeedCard` | Avatar/byline header, capped 3-image grid with a "+N" overlay, serif title, tag pills, minimal engagement row. Presentational — handlers are optional callbacks, no API calls. |
| `JobCard` | Logo tile, title/company/location, tags, salary, posted date. |
| `InsightCard` | The "AI Style Insight" pattern — an **olive** progress ring (olive is reserved for AI-surface accents; rose stays the action/identity accent elsewhere), score summary, "Top Strengths" tag list, optional botanical `decoration` slot. This is the template every AI feature (StyleSense, TrendPulse, TalentMatch, Style Mentor) should present through once migrated — an editorial card, never a technical dashboard widget. |

### Botanical (`components/botanical/`)
`FlowerSketch`, `LeafSketch` — fine-line SVG illustrations, `currentColor`-driven, always `aria-hidden`. `FabricTexture`, `PaperTexture` — full-bleed decorative overlays (diagonal weave / `feTurbulence` grain) at very low opacity. All four are decorative-only; never load-bearing content, per the brief ("never overpower the content").

### Layouts (`layouts/`)
`HeroContainer` — the "Create. Inspire. Elevate." pattern (eyebrow + serif headline + CTA over a legibility scrim, which is functional, not a decorative gradient). `SectionWrapper` — a section's vertical rhythm + heading/action row. `GridLayout` — a responsive card grid (2/3/4 columns, mobile always single-column).

### Hooks (`hooks/`)
`useDisclosure` (open/close boolean), `useOutsideClick`, `useEscapeKey`, `useMediaQuery`/`useBreakpoint`, `useToast` (+ `ToastContext`, split into its own file so `Toast.tsx` stays component-only for React Fast Refresh — same reason `AuthContext`/`AuthContextBase` are split).

### Animations (`animations/`)
Re-exports the token-level motion constants, plus `useReducedMotion` and `staggerDelay` (a small transition-delay helper for card grids, capped at 6 steps so it never reads as lag).

## A cascade-layer rule every new component must follow

`.surface` / `.hover-lift` / `.img-zoom` / `.surface-sunken` (defined in
`src/styles/index.css`) are **unlayered** plain CSS — verified by inspecting
the compiled stylesheet: Tailwind's own `@layer utilities` block closes well
before `.surface` appears in the file. Per the CSS Cascade Layers spec,
unlayered rules always beat layered ones for the same property, regardless of
specificity or source order. Practically: **never pair `.surface` with a
Tailwind utility meant to override the border/background/shadow it already
sets — the utility will silently do nothing.** `Toast` needs a tone-colored
border, so it deliberately does not use `.surface` and composes the
equivalent look from plain Tailwind utilities instead.

This also means Sprint 17's `PortfolioCard` (`@components/portfolio/PortfolioCard.tsx`)
has an inert `hover:border-clay/40` — the hover border never actually applies,
masked by `.surface`'s hardcoded beige border. Left as-is (fixing it edits a
page-level component, out of scope for this foundational sprint); the new
`design-system/components/cards/PortfolioCard` doesn't repeat the mistake,
relying on `.hover-lift`'s own shadow/translate effect instead.

## Migration strategy

This sprint intentionally ships a library with zero call sites. A future
sprint migrates existing pages onto it, screen by screen:

1. **Start with net-new or low-risk screens** — anything not yet built, or a
   screen already due for other changes — so the first migrations don't
   collide with unrelated work.
2. **Swap primitives 1:1 first**: `Table`, `Pagination`, `EmptyState`,
   `Skeleton` replace hand-rolled equivalents (the admin pages from Sprint 16
   are the clearest targets — they built ad-hoc tables and
   `window.confirm`/`window.prompt` flows that `Table`/`Dialog` now cover).
3. **Replace inline modals** (`ApplyJobModal`, `CreatePostModal`,
   `GroupSettingsModal`, …) with `Modal`/`Dialog` one at a time — same
   `bg-ivory/80` overlay convention, so nothing visually jars mid-migration.
4. **Chrome last**: `@components/layout/Navbar` and `MainLayout` carry live
   auth/routing logic the generic `Navbar`/`Sidebar` don't have — migrate
   these only once the surrounding pages already use the design system, by
   composing the generic shell with the app's real data via `brand`/`items`/
   `right`/`footer` slots.
5. **Cards last of all**: `FeedCard`/`JobCard`/`PortfolioCard`/`InsightCard`
   require mapping real domain types (`Post`, `Job`, `PortfolioProject`,
   `AIImageAnalysis`/`TrendScore`/etc.) onto the generic props — do this
   screen by screen, verifying visually against the reference image each time
   rather than in one large sweep.

At every step: keep the CSS-cascade rule above in mind, and prefer deleting
the old ad-hoc implementation once a screen fully migrates rather than
leaving two parallel versions.
