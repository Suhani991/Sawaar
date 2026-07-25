# SAWAAR Design System — "Atelier"

Quiet Luxury Editorial. Warm ivory paper, charcoal ink, one sparing dusty-rose
accent, generous whitespace. Descends from luxury fashion editorial (Vogue,
COS, Aesop, Jacquemus) — never SaaS/Material/Bootstrap dashboards. Hierarchy
comes from **type, scale and air**, not from boxes, borders, glass or gradients.

All tokens live in [`src/styles/index.css`](../src/styles/index.css) under the
Tailwind v4 `@theme` block (there is **no** `tailwind.config.js`). Components
consume tokens exclusively through Tailwind utilities — never hard-coded hex.

**Two representations, one source of truth.** The CSS `@theme` block above is
authoritative for anything styled with Tailwind utilities or `var(--color-*)`.
[`src/design-system/tokens/`](../src/design-system/tokens/) is a typed TS
mirror of the same values for code that needs a raw value in JavaScript
(chart fills, canvas, computed inline styles) and cannot use a Tailwind class.
There is no codegen between the two — when a value changes, update both. See
[COMPONENT-LIBRARY.md](./COMPONENT-LIBRARY.md) for the full component
reference built on top of these tokens (Sprint 17A).

---

## 1. Color tokens

| Role | Token(s) | Hex | Tailwind utility |
| --- | --- | --- | --- |
| Primary background | `ivory` | `#F8F5F0` | `bg-ivory` |
| Secondary background | `sand` | `#EFE7DC` | `bg-sand` |
| Raised card surface | `linen` | `#FCFAF6` | `bg-linen` |
| Primary text | `charcoal` | `#2D2D2D` | `text-charcoal` |
| Secondary / muted text | `stone` | `#6F6F6F` | `text-stone` |
| Borders / dividers | `beige` | `#DED7CC` | `border-beige` |
| Accent (fills) | `rose-200…600` | `#CFA5A5` @400 | `bg-rose-400` |
| Accent (text, AA on ivory) | `clay` | `#9C5F57` | `text-clay` |
| Support / botanical | `olive-300…600` | `#8C9473` @500 | `text-olive-500` |
| Success | `sage` | `#5F7355` | `text-sage` |
| Warning (muted gold) | `honey` | `#9A7A33` | `text-honey` |
| Error (muted terracotta) | `terracotta` | `#A24F38` | `text-terracotta` |

**Accent discipline.** Dusty rose is used sparingly — one accent per screen.
For accent **text** always use `clay` (darkened rose) so it passes WCAG AA on
`ivory`/`linen`; reserve the lighter `rose-*` shades for fills, tints and rings.
Primary actions are **charcoal fills with ivory text**, not rose — rose is an
editorial accent, not the default CTA color.

Every color token is also exposed as a CSS custom property (`--color-charcoal`,
`--color-rose-400`, …) for inline SVG/chart strokes.

## 2. Typography

- **Display / headings** — `Cormorant Garamond` (`font-display`). Applied by
  default to `h1–h4`. A high-contrast fashion serif for headlines and numerals.
- **Body / UI** — `Inter` (`font-body`, aliased as `font-sans`). Everything
  functional.

Fonts are loaded in [`index.html`](../index.html) via Google Fonts with
`preconnect`. `.text-eyebrow` gives the small tracked uppercase label used above
section titles.

## 3. Spacing & layout

- 8px base rhythm (Tailwind's default 4px scale, used in even steps).
- Generous section padding — whitespace is the luxury.
- Cards: `rounded-2xl` + `p-6` (see `Card`).
- Breakpoints: desktop-first, Tailwind defaults (`sm/md/lg/xl`).

## 3a. Elevation (added Sprint 17A)

Three shadow tiers, all soft/warm-tinted — real Tailwind utilities via the
`--shadow-*` theme namespace:

| Tier | Utility | Used by |
| --- | --- | --- |
| Whisper | `shadow-whisper` | Resting `Card` / `.surface` |
| Raised | `shadow-raised` | `.hover-lift:hover` |
| Floating | `shadow-floating` | `Modal`, `Drawer`, `Tooltip`, `Toast` |

## 3b. Z-index scale (added Sprint 17A)

Named tiers, used as plain `z-*` Tailwind classes: `stickyNav`(10) ·
`dropdown`(20) · `drawer`(30) · `modal`(40) · `toast`(50) · `tooltip`(60, via
`z-[60]`). See [`tokens/zIndex.ts`](../src/design-system/tokens/zIndex.ts).

## 4. Motion

200–300ms, ease-out only (`--ease-editorial`). Fade / scale / slide — never
bounce or elastic. Available as theme animations and helper classes:

| Utility | Effect |
| --- | --- |
| `animate-fade-in` | opacity 0→1 (240ms) — used on page `<main>` |
| `animate-scale-in` | subtle 0.98→1 pop (220ms) — modals/dialogs |
| `animate-slide-up` | 8px rise + fade (260ms) — toasts/menus |
| `hover-lift` | −2px + soft shadow on hover — interactive cards |
| `img-zoom` | gentle 1.04 image scale on container hover |

`prefers-reduced-motion` is respected globally.

## 5. Surfaces & decorative helpers

| Class | Purpose |
| --- | --- |
| `.surface` | Solid warm-linen panel + hairline beige border + whisper shadow (replaces the retired `.glass-panel`, which remains a deprecated alias) |
| `.surface-sunken` | Recessed sand panel |
| `.hairline` | Fashion-plate horizontal divider |
| `.text-eyebrow` | Tracked uppercase label |

## 6. Component library

The original seven primitives still live in `src/components/ui/` (Button,
Card, Input, TextArea, Select, Badge, Spinner) — unmoved, since ~120 existing
imports already point at them. Sprint 17A added a full library around them
under `src/design-system/`, importable as `@design-system` or
`@design-system/components`. **Full reference: [COMPONENT-LIBRARY.md](./COMPONENT-LIBRARY.md).**

## 7. Accessibility

- Global visible focus ring (`clay`, 2px, offset) on all interactive elements.
- Accent text uses `clay` for AA contrast on warm backgrounds.
- Semantic HTML preserved; headings use the serif display face.
- Motion gated behind `prefers-reduced-motion`.

## 8. Migration note (Sprint 17)

The previous "Dark Luxury" theme (obsidian/gold/ivory glassmorphism) was
migrated to this system by a deterministic token remap:
`obsidian-* → light surfaces`, `ivory-* (text) → charcoal/stone`,
`gold-* → rose/clay`, `red/emerald/sky → terracotta/sage/olive`,
`.glass-panel → .surface`, plus inline `var(--color-*)` chart references. The
shared primitives, layouts and navigation chrome were rewritten by hand.
