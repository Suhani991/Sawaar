import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Clock, Handshake, Image, Newspaper, Search, TrendingUp, Users } from 'lucide-react';
import { useGlobalSearch } from '@hooks/useGlobalSearch';
import { useAuth } from '@hooks/useAuth';
import { searchApi } from '@/api/search.api';
import { SearchResultRow } from '@components/search/SearchResultRow';
import { Icon, Modal, SearchBar, Skeleton, Tag } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import type { AutocompleteSuggestion, SearchHistoryEntry } from '@/types/search.types';

/** The Universal Search Overlay — a Spotlight-style modal opened from the navbar trigger, open to both designers and recruiters. */
export function GlobalSearchBar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { query, setQuery, suggestions, results, isLoading } = useGlobalSearch();
  const [recent, setRecent] = useState<SearchHistoryEntry[]>([]);
  const [trending, setTrending] = useState<AutocompleteSuggestion[] | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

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

    // Focus without the browser's native scroll-into-view, which would otherwise
    // scroll the overlay's own header out of view the instant it opens.
    const input = containerRef.current?.querySelector<HTMLInputElement>('input[type="search"]');
    input?.focus({ preventScroll: true });
  }, [open, isAuthenticated]);

  function close(): void {
    setOpen(false);
    setQuery('');
  }

  function goToFullResults(term: string = query): void {
    if (!term.trim()) return;
    navigate(`${ROUTES.SEARCH}?q=${encodeURIComponent(term.trim())}`);
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const rows = Array.from(containerRef.current?.querySelectorAll<HTMLElement>('[data-search-row]') ?? []);
    if (rows.length === 0) return;
    event.preventDefault();
    const currentIndex = rows.indexOf(document.activeElement as HTMLElement);
    const nextIndex =
      event.key === 'ArrowDown' ? Math.min(currentIndex + 1, rows.length - 1) : Math.max(currentIndex - 1, 0);
    rows[nextIndex]?.focus();
  }

  const hasResults =
    results &&
    (results.designers.length > 0 ||
      results.portfolios.length > 0 ||
      results.jobs.length > 0 ||
      results.posts.length > 0 ||
      results.collaborations.length > 0);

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

      <Modal isOpen={open} onClose={close} title="Search" size="lg">
        <div
          ref={containerRef}
          onKeyDown={handleKeyDown}
          className="-mx-6 -mb-6 flex max-h-[65vh] flex-col px-6 pb-6"
        >
          <SearchBar
            value={query}
            onChange={setQuery}
            onSubmit={() => goToFullResults()}
            placeholder='Try "minimalist beige bridal gowns"…'
            aria-label="Search SAWAAR"
          />

          <div className="mt-4 flex-1 overflow-y-auto">
            {query.trim().length < 2 ? (
              <div className="flex flex-col gap-6">
                {recent.length > 0 && (
                  <div>
                    <p className="text-eyebrow mb-2 flex items-center gap-1.5 text-stone">
                      <Icon icon={Clock} size="xs" /> Recent Searches
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {recent.map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => goToFullResults(entry.query ?? '')}
                          data-search-row
                          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                        >
                          <Tag>{entry.query}</Tag>
                        </button>
                      ))}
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
                  ) : trending.length === 0 ? (
                    <p className="text-sm text-stone">Nothing trending yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {trending.map((t) => (
                        <button
                          key={t.text}
                          type="button"
                          onClick={() => goToFullResults(t.text)}
                          data-search-row
                          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                        >
                          <Tag>#{t.text}</Tag>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : isLoading && !results ? (
              <div className="flex flex-col gap-3 pt-1">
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
              <>
                {suggestions.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {suggestions.slice(0, 6).map((s) => (
                      <button
                        key={s.text}
                        type="button"
                        onClick={() => goToFullResults(s.text)}
                        data-search-row
                        className="rounded-full bg-sand px-2.5 py-1 text-xs text-stone transition-colors duration-150 hover:bg-beige focus-visible:bg-beige focus-visible:outline-none"
                      >
                        {s.text}
                      </button>
                    ))}
                  </div>
                )}

                {results?.matchedTerms && results.matchedTerms.length > 0 && (
                  <p className="mb-2 text-[11px] text-stone">
                    Matched: {results.matchedTerms.map((m) => m.term).join(', ')}
                  </p>
                )}

                {!hasResults ? (
                  <p className="py-10 text-center text-sm text-stone">No results yet — try a different term.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {results!.designers.length > 0 && (
                      <section>
                        <p className="text-eyebrow px-1 py-1 text-stone">Designers</p>
                        {results!.designers.map((d) => (
                          <SearchResultRow
                            key={d.userId}
                            to={`/profile/${d.username}`}
                            title={d.displayName}
                            subtitle={d.headline ?? `@${d.username}`}
                            imageUrl={d.photoUrl}
                            icon={Users}
                            onClick={close}
                          />
                        ))}
                      </section>
                    )}
                    {results!.portfolios.length > 0 && (
                      <section>
                        <p className="text-eyebrow px-1 py-1 text-stone">Portfolios</p>
                        {results!.portfolios.map((p) => (
                          <SearchResultRow
                            key={p.id}
                            to={`/portfolio/${p.id}`}
                            title={p.title}
                            subtitle={p.category}
                            imageUrl={p.thumbnailUrl}
                            icon={Image}
                            onClick={close}
                          />
                        ))}
                      </section>
                    )}
                    {results!.jobs.length > 0 && (
                      <section>
                        <p className="text-eyebrow px-1 py-1 text-stone">Jobs</p>
                        {results!.jobs.map((j) => (
                          <SearchResultRow
                            key={j.id}
                            to={`/jobs/browse/${j.id}`}
                            title={j.title}
                            subtitle={j.companyName ?? 'Independent studio'}
                            icon={Briefcase}
                            onClick={close}
                          />
                        ))}
                      </section>
                    )}
                    {results!.collaborations.length > 0 && (
                      <section>
                        <p className="text-eyebrow px-1 py-1 text-stone">Collaborations</p>
                        {results!.collaborations.map((c) => (
                          <SearchResultRow
                            key={c.id}
                            to={`/collaborations/${c.id}`}
                            title={c.title}
                            subtitle={c.category}
                            icon={Handshake}
                            onClick={close}
                          />
                        ))}
                      </section>
                    )}
                    {results!.posts.length > 0 && (
                      <section>
                        <p className="text-eyebrow px-1 py-1 text-stone">Feed posts</p>
                        {results!.posts.map((post) => (
                          <SearchResultRow
                            key={post.id}
                            to={ROUTES.FEED}
                            title={post.text ?? 'Shared media'}
                            subtitle={post.postType.replace('_', ' ')}
                            icon={Newspaper}
                            onClick={close}
                          />
                        ))}
                      </section>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => goToFullResults()}
            disabled={!query.trim()}
            data-search-row
            className="-mx-6 border-t border-beige px-6 pt-3 text-center text-sm text-clay transition-colors duration-150 hover:text-charcoal focus-visible:text-charcoal focus-visible:outline-none disabled:opacity-40"
          >
            View all results{query.trim() && ` for "${query}"`}
          </button>
        </div>
      </Modal>
    </>
  );
}
