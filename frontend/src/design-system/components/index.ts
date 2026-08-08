/**
 * The single entry point for the SAWAAR component library. Re-exports the
 * existing `@components/ui` primitives (already built to the Atelier
 * language in Sprint 17) alongside every component added in this sprint, so
 * `@design-system/components` is one documented surface without moving or
 * risking the ~120 existing imports of those primitives across the app.
 */

// Existing primitives (Sprint 17) — unmoved, just re-exported here.
export { Button } from '@components/ui/Button';
export { Card } from '@components/ui/Card';
export { Input } from '@components/ui/Input';
export { Select } from '@components/ui/Select';
export { TextArea } from '@components/ui/TextArea';
export { Badge } from '@components/ui/Badge';
export { Spinner } from '@components/ui/Spinner';

// Form + basic
export * from './Icon';
export * from './Checkbox';
export * from './Radio';
export * from './Toggle';
export * from './SearchBar';
export * from './Tag';
export * from './Avatar';

// Overlays
export * from './Modal';
export * from './Drawer';
export * from './Dialog';
export * from './Tooltip';
export * from './Toast';

// Navigation + data
export * from './Tabs';
export * from './Accordion';
export * from './Pagination';
export * from './Breadcrumb';
export * from './Table';
export * from './EmptyState';
export * from './Skeleton';

// Chrome
export * from './Navbar';
export * from './Sidebar';
export * from './Footer';
export * from './PageEnd';
export * from './SkipLink';
export * from './Logo';
export * from './Reveal';

// Content cards
export * from './cards/PortfolioCard';
export * from './cards/FeedCard';
export * from './cards/JobCard';
export * from './cards/InsightCard';

// Botanical decorative assets
export * from './botanical/BotanicalSpray';
export * from './botanical/FlowerSketch';
export * from './botanical/LeafSketch';
export * from './botanical/FabricTexture';
export * from './botanical/PaperTexture';
