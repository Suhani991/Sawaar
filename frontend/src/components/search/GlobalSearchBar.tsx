import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  Briefcase,
  Clock,
  Handshake,
  Image,
  Newspaper,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useGlobalSearch } from '@hooks/useGlobalSearch';
import { useAuth } from '@hooks/useAuth';
import { searchApi } from '@/api/search.api';
import { SearchResultRow } from '@components/search/SearchResultRow';
import { Icon, Skeleton } from '@design-system/components';
import { useEscapeKey } from '@design-system/hooks';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@design-system/utilities';
import type { AutocompleteSuggestion, SearchHistoryEntry } from '@/types/search.types';

type RowCategory = 'designers' | 'portfolios' | 'jobs' | 'collaborations' | 'posts';

const SECTION_LABEL: Record<RowCategory, string> = {
  designers: 'Designers',
  portfolios: 'Portfolios',
  jobs: 'Jobs',
  collaborations: 'Collaborations',
  posts: 'Feed posts',
};
const SECTION_ORDER: RowCategory[] = ['designers', 'portfolios', 'jobs', 'collaborations', 'posts'];

interface TagFlatItem {
  kind: 'tag';
  group: 'recent' | 'trending' | 'suggestion';
  term: string;
  label: string;
}

interface RowFlatItem {
  kind: 'row';
  category: RowCategory;
  to: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  icon: LucideIcon;
}

type FlatItem = (TagFlatItem | RowFlatItem) & { id: string; index: number };

/**
 * The global search experience — a floating panel anchored below the
 * navbar, portaled to `document.body`.
 *
 * The portal is load-bearing, not decorative: this component is rendered as
 * a descendant of the `<header>` in `Navbar`, and that header carries
 * `backdrop-blur-sm`. Per the CSS spec, any ancestor with a `filter` or
 * `backdrop-filter` other than `none` becomes the containing block for its
 * `position: fixed` descendants — so a plain `fixed inset-0` overlay here
 * would size and position itself against the ~64px navbar box instead of
 * the viewport. That was the actual root cause of every "layout glitch"
 * this panel used to have: a panel squeezed into the header's box, a
 * backdrop too small to catch outside clicks below/beside it, and reflow
 * that looked like it was "jumping" as content height changed against that
 * tiny containing block. Portaling to `document.body` sidesteps the whole
 * class of bug rather than patching each symptom.
 */
export function GlobalSearchBar() {
  const [open, setOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { query, setQuery, suggestions, results, isLoading } = useGlobalSearch();
  const [recent, setRecent] = useState<SearchHistoryEntry[]>([]);
  const [trending, setTrending] = useState<AutocompleteSuggestion[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEscapeKey(close, open);

  useEffect(() => {
    if (open) setShouldRender(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (isAuthenticated) {
      searchApi
        .getRecentSearches({ limit: 6 })
        .then((r) => setRecent(r.items))
        .catch(() => undefined);
    }
    searchApi
      .getTrendingKeywords(undefined, 8)
      .then(setTrending)
      .catch(() => setTrending([]));

    // `preventScroll` stops the browser's native focus scroll-into-view,
    // which would otherwise fight the panel's own entrance position.
    inputRef.current?.focus({ preventScroll: true });
  }, [open, isAuthenticated]);

  // A fresh keystroke invalidates whatever the arrow keys had highlighted —
  // re-highlighting the item that happened to land in the same slot in the
  // new list would silently select the wrong thing.
  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  function close(): void {
    setOpen(false);
    setQuery('');
  }

  function goToFullResults(term: string = query): void {
    if (!term.trim()) return;
    navigate(`${ROUTES.SEARCH}?q=${encodeURIComponent(term.trim())}`);
    close();
  }

  const isBrowsing = query.trim().length < 2;

  const flatItems = useMemo<FlatItem[]>(() => {
    const raw: Array<TagFlatItem | RowFlatItem> = [];

    if (isBrowsing) {
      for (const entry of recent) {
        if (!entry.query) continue;
        raw.push({ kind: 'tag', group: 'recent', term: entry.query, label: entry.query });
      }
      for (const t of trending ?? []) {
        raw.push({ kind: 'tag', group: 'trending', term: t.text, label: `#${t.text}` });
      }
    } else if (results) {
      for (const s of suggestions.slice(0, 6)) {
        raw.push({ kind: 'tag', group: 'suggestion', term: s.text, label: s.text });
      }
      for (const d of results.designers) {
        raw.push({
          kind: 'row',
          category: 'designers',
          to: `/profile/${d.username}`,
          title: d.displayName,
          subtitle: d.headline ?? `@${d.username}`,
          imageUrl: d.photoUrl,
          icon: Users,
        });
      }
      for (const p of results.portfolios) {
        raw.push({
          kind: 'row',
          category: 'portfolios',
          to: `/portfolio/${p.id}`,
          title: p.title,
          subtitle: p.category,
          imageUrl: p.thumbnailUrl,
          icon: Image,
        });
      }
      for (const j of results.jobs) {
        raw.push({
          kind: 'row',
          category: 'jobs',
          to: `/jobs/browse/${j.id}`,
          title: j.title,
          subtitle: j.companyName ?? 'Independent studio',
          icon: Briefcase,
        });
      }
      for (const c of results.collaborations) {
        raw.push({
          kind: 'row',
          category: 'collaborations',
          to: `/collaborations/${c.id}`,
          title: c.title,
          subtitle: c.category,
          icon: Handshake,
        });
      }
      for (const post of results.posts) {
        raw.push({
          kind: 'row',
          category: 'posts',
          to: ROUTES.FEED,
          title: post.text ?? 'Shared media',
          subtitle: post.postType.replace('_', ' '),
          icon: Newspaper,
        });
      }
    }

    return raw.map((item, index) => ({ ...item, id: `search-item-${index}`, index }));
  }, [isBrowsing, recent, trending, suggestions, results]);

  const activeItem = activeIndex >= 0 ? (flatItems[activeIndex] ?? null) : null;

  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`search-item-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function activate(item: FlatItem): void {
    if (item.kind === 'tag') {
      goToFullResults(item.term);
    } else {
      navigate(item.to);
      close();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((i) => Math.min(i + 1, flatItems.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (event.key === 'Enter' && activeItem) {
      event.preventDefault();
      activate(activeItem);
    }
  }

  const rowsByCategory = (category: RowCategory): Array<FlatItem & RowFlatItem> =>
    flatItems.filter(
      (item): item is FlatItem & RowFlatItem => item.kind === 'row' && item.category === category,
    );
  const tagsByGroup = (group: TagFlatItem['group']): Array<FlatItem & TagFlatItem> =>
    flatItems.filter(
      (item): item is FlatItem & TagFlatItem => item.kind === 'tag' && item.group === group,
    );

  const hasResults = SECTION_ORDER.some((c) => rowsByCategory(c).length > 0);

  function renderTag(item: FlatItem & TagFlatItem, className?: string) {
    const active = item.index === activeIndex;
    return (
      <button
        key={item.id}
        id={item.id}
        type="button"
        role="option"
        aria-selected={active}
        data-search-row
        onClick={() => activate(item)}
        onMouseEnter={() => setActiveIndex(item.index)}
        className={cn(
          'rounded-full px-3 py-1 text-xs text-charcoal transition-colors duration-100',
          active ? 'bg-beige' : 'bg-sand hover:bg-beige',
          className,
        )}
      >
        {item.label}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search SAWAAR"
        className="flex w-full max-w-xs items-center gap-2 rounded-full border border-beige bg-linen/80 px-4 py-1.5 text-left text-sm text-stone transition-colors duration-150 hover:border-clay/40"
      >
        <Icon icon={Search} size="sm" />
        Search designers, jobs, portfolios…
      </button>

      {shouldRender &&
        createPortal(
          <div
            className={cn(
              'fixed inset-0 z-40 flex justify-center overflow-y-auto bg-ivory/70 px-4 pb-10 pt-20 transition-opacity duration-200 sm:pt-24',
              open ? 'opacity-100' : 'opacity-0',
            )}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) close();
            }}
            onTransitionEnd={() => {
              if (!open) setShouldRender(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Search SAWAAR"
              onKeyDown={handleKeyDown}
              className={cn(
                'surface flex h-fit max-h-[70vh] w-full max-w-2xl flex-col rounded-2xl shadow-floating transition-all duration-200',
                open
                  ? 'translate-y-0 scale-100 opacity-100'
                  : '-translate-y-2 scale-[0.98] opacity-0',
              )}
            >
              <form
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (activeItem) activate(activeItem);
                  else goToFullResults();
                }}
                className="flex shrink-0 items-center gap-3 border-b border-beige px-5 py-4"
              >
                <Icon icon={Search} size="md" className="text-stone" />
                <input
                  ref={inputRef}
                  type="search"
                  role="combobox"
                  aria-expanded={open}
                  aria-controls="global-search-listbox"
                  aria-activedescendant={activeItem?.id}
                  aria-autocomplete="list"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder='Try "minimalist beige bridal gowns"…'
                  aria-label="Search SAWAAR"
                  className="min-w-0 flex-1 bg-transparent text-base text-charcoal placeholder:text-stone/70 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="text-stone transition-colors duration-150 hover:text-charcoal"
                  >
                    <Icon icon={X} size="sm" />
                  </button>
                )}
              </form>

              <div
                id="global-search-listbox"
                role="listbox"
                ref={listRef}
                className="flex-1 overflow-y-auto px-3 py-3"
              >
                {isBrowsing ? (
                  <div className="flex flex-col gap-6 px-2 py-1">
                    {tagsByGroup('recent').length > 0 && (
                      <div>
                        <p className="text-eyebrow mb-2 flex items-center gap-1.5 text-stone">
                          <Icon icon={Clock} size="xs" /> Recent Searches
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {tagsByGroup('recent').map((item) => renderTag(item))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-eyebrow mb-2 flex items-center gap-1.5 text-stone">
                        <Icon icon={TrendingUp} size="xs" /> Trending Searches
                      </p>
                      {trending === null ? (
                        <div className="flex flex-wrap gap-2">
                          {[0, 1, 2, 3, 4].map((i) => (
                            <Skeleton key={i} className="h-7 w-20 rounded-full" />
                          ))}
                        </div>
                      ) : tagsByGroup('trending').length === 0 ? (
                        <p className="text-sm text-stone">Nothing trending yet.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {tagsByGroup('trending').map((item) => renderTag(item))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : isLoading && !results ? (
                  <div className="flex flex-col gap-3 px-2 py-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                        <div className="flex flex-1 flex-col gap-1.5">
                          <Skeleton className="h-3 w-1/3" />
                          <Skeleton className="h-2.5 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-2 py-1">
                    {tagsByGroup('suggestion').length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {tagsByGroup('suggestion').map((item) => renderTag(item, 'py-1 text-xs'))}
                      </div>
                    )}

                    {results?.matchedTerms && results.matchedTerms.length > 0 && (
                      <p className="mb-2 text-[11px] text-stone">
                        Matched: {results.matchedTerms.map((m) => m.term).join(', ')}
                      </p>
                    )}

                    {!hasResults ? (
                      <p className="py-10 text-center text-sm text-stone">
                        No results yet — try a different term.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {SECTION_ORDER.map((category) => {
                          const rows = rowsByCategory(category);
                          if (rows.length === 0) return null;
                          return (
                            <section key={category}>
                              <p className="text-eyebrow px-1 py-1 text-stone">
                                {SECTION_LABEL[category]}
                              </p>
                              {rows.map((row) => (
                                <SearchResultRow
                                  key={row.id}
                                  id={row.id}
                                  to={row.to}
                                  title={row.title}
                                  subtitle={row.subtitle}
                                  imageUrl={row.imageUrl}
                                  icon={row.icon}
                                  active={row.index === activeIndex}
                                  onMouseEnter={() => setActiveIndex(row.index)}
                                  onClick={close}
                                />
                              ))}
                            </section>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => goToFullResults()}
                disabled={!query.trim()}
                className="shrink-0 border-t border-beige px-5 py-3 text-center text-sm text-clay transition-colors duration-150 hover:text-charcoal focus-visible:text-charcoal focus-visible:outline-none disabled:opacity-40"
              >
                View all results{query.trim() && ` for "${query}"`}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
