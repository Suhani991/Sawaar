# SAWAAR Component Library (built Sprint 17A, migrated in Sprints 17B–17L)

Originally shipped as a foundational, zero-call-site library — every
subsequent Sprint 17 migrated one feature area onto it screen by screen (see
[§ Migration status](#migration-status)). As of the Sprint 17M
production-readiness pass, every page in the app is built on these
components; there is no remaining screen using an ad-hoc `<table>`,
`window.confirm`/`window.prompt`, or a hand-rolled modal overlay.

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

### Chrome
| Component | Notes |
| --- | --- |
| `Navbar` / `NavbarBrand` | Presentational top nav shell. Distinct from `@components/layout/Navbar`, which reads live auth state — generic version not wired into the app. |
| `Sidebar` | Icon+label vertical nav, rose-tinted active state, optional badge counts and a `footer` slot. The nav list is the only scrollable region — given a height by its parent it takes the leftover space and scrolls on its own, keeping `footer` pinned to the bottom; with no height constraint (the mobile drawer) it just sizes to content. Distinct from `@components/layout/Sidebar` (`AppSidebar`), the real role-aware nav — generic version not wired into the app. |
| `Footer` | Wordmark + tagline + optional link columns. Not currently wired into any layout — the app has no site footer today. |
| `PageEnd` (added in the layout-polish pass) | A silent 10px `mocha` finishing edge that closes an authenticated page — **not** a footer: no links, no copyright, no text, `aria-hidden`. Rendered below `<main>` in `MainLayout` (signed-in only) and `AdminLayout`, so pages inherit it without opting in. Signed-out pages get the real `Footer` instead. |
| `SkipLink` (added Sprint 17M) | "Skip to main content" — visually hidden until focused. Wired into all three layouts (`MainLayout`, `AuthLayout`, `AdminLayout`), pairing with each layout's `id="main-content"` landmark. |
| `Logo` (replaced post-Sprint 18) | A supplied fashion-figure illustration + "SAWAAR" wordmark — `icon`/`wordmark`/`horizontal`/`stacked` variants, each a fixed image crop (no vector paths to render). Wired into `Navbar`, `AppSidebar`, `AuthLayout`, `AdminLayout`, `RouteFallback`, `ErrorBoundary`, and this file's own `NavbarBrand`/`Footer`. See [DESIGN-SYSTEM.md § 5a](./DESIGN-SYSTEM.md#5a-brand-mark--logo-replaced-post-sprint-18) for usage/clear-space/minimum-size rules — the illustration does not stay legible below ~48px, a real constraint of the source art. |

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

## Migration status

Complete. Every feature area was migrated in its own Sprint 17 pass — Home
(17D), Portfolio (17E), Feed/Discovery (17F), Jobs/Recruiter (17G),
Messaging/Collaboration (17H), Notifications (17I), Search/Discover (17J),
Analytics (17K), Admin (17L), with a final cross-app consistency/accessibility
pass in 17M. Notably: `Table`/`Pagination` replaced every hand-rolled admin
`<table>`; `Dialog` replaced every `window.confirm`/`window.prompt` call in
the app (admin actions, task/comment/collaboration deletes, application
withdrawal, group deletion); `Modal` underlies every inline overlay
(`ApplyJobModal`, `CreatePostModal`, `GroupSettingsModal`, `NewConversationModal`,
`ForwardModal`, …); the domain cards (`ProfileCard`, `PortfolioCard` under
`@components/portfolio`, `JobCard` under `@components/jobs`,
`CollaborationCard`, `PostCard`) each map their own real domain type and
intentionally stay separate from the generic `@design-system/cards/*`
variants of the same name (documented in each pair's own file).

**Known, intentionally-deferred debt:** a handful of design-system pieces
built in Sprint 17A have no real call site yet — `Breadcrumb`, `Radio`,
`Accordion`, `FabricTexture`, `PaperTexture`, the generic `Footer`, and the
generic `cards/FeedCard` (the app's feed uses the domain-wired `PostCard`
instead). None are duplicates of something in active use; they're left
in place rather than deleted or force-wired into a page, since either would
be scope creep for a "polish, don't redesign" pass. A future sprint that adds
breadcrumbs to detail pages, a site footer, or a radio-based form control is
the natural place to pick them up — or to remove them if they're confirmed
unneeded.
