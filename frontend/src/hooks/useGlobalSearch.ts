import { useEffect, useState } from 'react';
import { searchApi } from '@/api/search.api';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import type { AutocompleteSuggestion, GlobalSearchResult } from '@/types/search.types';

interface UseGlobalSearchResult {
  query: string;
  setQuery: (value: string) => void;
  suggestions: AutocompleteSuggestion[];
  results: GlobalSearchResult | null;
  isLoading: boolean;
  error: string | null;
}

const MIN_QUERY_LENGTH = 2;

/** Drives the navbar's global search bar: debounced autocomplete while typing, and a full cross-entity preview once the query settles. */
export function useGlobalSearch(): UseGlobalSearchResult {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [results, setResults] = useState<GlobalSearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setResults(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([searchApi.autocomplete(trimmed), searchApi.globalSearch(trimmed)])
      .then(([suggestionList, globalResult]) => {
        if (cancelled) return;
        setSuggestions(suggestionList);
        setResults(globalResult);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Could not load search results.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  return { query, setQuery, suggestions, results, isLoading, error };
}
