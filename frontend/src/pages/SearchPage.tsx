import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input } from '@components/ui/Input';
import { GlobalSearchOverview } from '@components/search/GlobalSearchOverview';
import { DesignerResults } from '@components/search/DesignerResults';
import { PortfolioResults } from '@components/search/PortfolioResults';
import { JobResults } from '@components/search/JobResults';
import { CollaborationResults } from '@components/search/CollaborationResults';
import { PostResults } from '@components/search/PostResults';
import { cn } from '@utils/cn';
import type { SearchCategory } from '@/types/search.types';

const TABS: Array<{ value: SearchCategory; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'designers', label: 'Designers' },
  { value: 'portfolios', label: 'Portfolios' },
  { value: 'jobs', label: 'Jobs' },
  { value: 'collaborations', label: 'Collaborations' },
  { value: 'posts', label: 'Feed posts' },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const [q, setQ] = useState(initialQuery);
  const [category, setCategory] = useState<SearchCategory>('all');

  function handleSearch(term: string): void {
    setQ(term);
    setSearchParams(term ? { q: term } : {});
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 font-display text-2xl text-ivory-50">Search SAWAAR</h1>
      <p className="mb-6 text-sm text-ivory-500">
        Designers, portfolios, jobs, collaborations, and feed posts — powered by StyleSense AI tagging.
      </p>

      <Input
        placeholder='Try "minimalist beige bridal gowns" or "fashion illustrators in Delhi"…'
        value={q}
        onChange={(e) => handleSearch(e.target.value)}
        className="mb-4"
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setCategory(tab.value)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition',
              category === tab.value ? 'bg-gold-500 text-obsidian-950' : 'bg-obsidian-800 text-ivory-300 hover:bg-obsidian-700',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {category === 'all' && <GlobalSearchOverview q={q} onSeeAll={setCategory} />}
      {category === 'designers' && <DesignerResults key={q} initialQuery={q} />}
      {category === 'portfolios' && <PortfolioResults key={q} initialQuery={q} />}
      {category === 'jobs' && <JobResults key={q} initialQuery={q} />}
      {category === 'collaborations' && <CollaborationResults key={q} initialQuery={q} />}
      {category === 'posts' && <PostResults key={q} initialQuery={q} />}
    </section>
  );
}
