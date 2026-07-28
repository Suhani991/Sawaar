import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GlobalSearchOverview } from '@components/search/GlobalSearchOverview';
import { DesignerResults } from '@components/search/DesignerResults';
import { PortfolioResults } from '@components/search/PortfolioResults';
import { JobResults } from '@components/search/JobResults';
import { CollaborationResults } from '@components/search/CollaborationResults';
import { PostResults } from '@components/search/PostResults';
import { SearchBar, Tabs } from '@design-system/components';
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
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-eyebrow">Discovery</p>
      <h1 className="font-display text-3xl text-charcoal">Search SAWAAR</h1>
      <p className="mt-1 text-sm text-stone">
        Designers, portfolios, jobs, collaborations, and feed posts — powered by StyleSense AI tagging.
      </p>

      <SearchBar
        value={q}
        onChange={handleSearch}
        placeholder='Try "minimalist beige bridal gowns" or "fashion illustrators in Delhi"…'
        className="mt-6 max-w-xl"
      />

      <Tabs tabs={TABS} value={category} onChange={(value) => setCategory(value as SearchCategory)} className="mt-6" />

      <div className="mt-8">
        {category === 'all' && <GlobalSearchOverview q={q} onSeeAll={setCategory} />}
        {category === 'designers' && <DesignerResults key={q} initialQuery={q} />}
        {category === 'portfolios' && <PortfolioResults key={q} initialQuery={q} />}
        {category === 'jobs' && <JobResults key={q} initialQuery={q} />}
        {category === 'collaborations' && <CollaborationResults key={q} initialQuery={q} />}
        {category === 'posts' && <PostResults key={q} initialQuery={q} />}
      </div>
    </section>
  );
}
