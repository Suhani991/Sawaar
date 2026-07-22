import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobalSearch } from '@hooks/useGlobalSearch';
import { SearchResultRow } from '@components/search/SearchResultRow';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';

/** The unified global search bar — lives in the navbar, open to both designers and recruiters. */
export function GlobalSearchBar() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const { query, setQuery, suggestions, results, isLoading } = useGlobalSearch();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function goToFullResults(term: string = query): void {
    if (!term.trim()) return;
    navigate(`${ROUTES.SEARCH}?q=${encodeURIComponent(term.trim())}`);
    setOpen(false);
  }

  const hasResults =
    results &&
    (results.designers.length > 0 ||
      results.portfolios.length > 0 ||
      results.jobs.length > 0 ||
      results.posts.length > 0 ||
      results.collaborations.length > 0);

  return (
    <div ref={containerRef} className="relative w-full max-w-xs">
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') goToFullResults();
        }}
        placeholder="Search designers, jobs, portfolios…"
        className="w-full rounded-full border border-obsidian-600 bg-obsidian-800/80 px-4 py-1.5 text-sm text-ivory-50 placeholder:text-ivory-600 focus:border-gold-500 focus:outline-none"
      />

      {open && query.trim().length >= 2 && (
        <div className="glass-panel absolute left-0 top-10 z-20 max-h-[28rem] w-96 overflow-y-auto rounded-2xl p-2 shadow-xl">
          {isLoading && !results ? (
            <div className="py-6">
              <Spinner label="Searching…" />
            </div>
          ) : (
            <>
              {suggestions.length > 0 && (
                <div className="mb-1 flex flex-wrap gap-1.5 px-2 py-1">
                  {suggestions.slice(0, 5).map((s) => (
                    <button
                      key={s.text}
                      type="button"
                      onClick={() => goToFullResults(s.text)}
                      className="rounded-full bg-obsidian-700 px-2.5 py-1 text-xs text-ivory-300 hover:bg-obsidian-600"
                    >
                      {s.text}
                    </button>
                  ))}
                </div>
              )}

              {results?.matchedTerms && results.matchedTerms.length > 0 && (
                <p className="px-2 pb-1 text-[11px] text-ivory-600">
                  Matched: {results.matchedTerms.map((m) => m.term).join(', ')}
                </p>
              )}

              {!hasResults ? (
                <p className="px-2 py-6 text-center text-xs text-ivory-500">No results yet.</p>
              ) : (
                <div className="space-y-2">
                  {results!.designers.length > 0 && (
                    <section>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-ivory-600">Designers</p>
                      {results!.designers.map((d) => (
                        <SearchResultRow
                          key={d.userId}
                          to={`/profile/${d.username}`}
                          title={d.displayName}
                          subtitle={d.headline ?? `@${d.username}`}
                          imageUrl={d.photoUrl}
                          onClick={() => setOpen(false)}
                        />
                      ))}
                    </section>
                  )}
                  {results!.portfolios.length > 0 && (
                    <section>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-ivory-600">Portfolios</p>
                      {results!.portfolios.map((p) => (
                        <SearchResultRow
                          key={p.id}
                          to={`/portfolio/${p.id}`}
                          title={p.title}
                          subtitle={p.category}
                          imageUrl={p.thumbnailUrl}
                          onClick={() => setOpen(false)}
                        />
                      ))}
                    </section>
                  )}
                  {results!.jobs.length > 0 && (
                    <section>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-ivory-600">Jobs</p>
                      {results!.jobs.map((j) => (
                        <SearchResultRow
                          key={j.id}
                          to={`/jobs/browse/${j.id}`}
                          title={j.title}
                          subtitle={j.companyName ?? 'Independent studio'}
                          icon="💼"
                          onClick={() => setOpen(false)}
                        />
                      ))}
                    </section>
                  )}
                  {results!.collaborations.length > 0 && (
                    <section>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-ivory-600">Collaborations</p>
                      {results!.collaborations.map((c) => (
                        <SearchResultRow
                          key={c.id}
                          to={`/collaborations/${c.id}`}
                          title={c.title}
                          subtitle={c.category}
                          icon="🤝"
                          onClick={() => setOpen(false)}
                        />
                      ))}
                    </section>
                  )}
                  {results!.posts.length > 0 && (
                    <section>
                      <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-ivory-600">Feed posts</p>
                      {results!.posts.map((post) => (
                        <SearchResultRow
                          key={post.id}
                          to={ROUTES.FEED}
                          title={post.text ?? 'Shared media'}
                          subtitle={post.postType.replace('_', ' ')}
                          icon="📷"
                          onClick={() => setOpen(false)}
                        />
                      ))}
                    </section>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => goToFullResults()}
                className="mt-1 block w-full rounded-lg px-2 py-2 text-center text-xs text-gold-400 hover:bg-obsidian-800 hover:text-gold-300"
              >
                View all results for &quot;{query}&quot;
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
