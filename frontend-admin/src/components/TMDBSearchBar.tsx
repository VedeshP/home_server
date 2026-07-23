import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { api } from '../api';
import { TMDBResult } from '../types';

interface TMDBSearchBarProps {
  type: 'movie' | 'series';
  onSelect: (result: TMDBResult) => void;
}

export function TMDBSearchBar({ type, onSelect }: TMDBSearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setHasSearched(true);
    try {
      const data = await api.searchTMDB(query, type);
      setResults(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={handleSearch} className="relative flex items-center mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search TMDB for a ${type}...`}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-l-lg py-3 pl-12 pr-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-r-lg font-medium transition-colors flex items-center justify-center min-w-[100px]"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
        </button>
      </form>

      {hasSearched && (
        <div className="space-y-3">
          {results.length === 0 && !loading ? (
            <p className="text-zinc-500 text-center py-4">No results found.</p>
          ) : (
            results.map((result) => (
              <div
                key={result.id}
                onClick={() => onSelect(result)}
                className="flex items-center gap-4 p-3 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-indigo-500/50 cursor-pointer transition-colors"
              >
                {result.poster_url ? (
                  <img src={result.poster_url} alt={result.title} className="w-12 h-18 object-cover rounded" />
                ) : (
                  <div className="w-12 h-18 bg-zinc-800 rounded flex items-center justify-center">
                    <span className="text-xs text-zinc-600">No Img</span>
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-zinc-100">{result.title}</h3>
                  <p className="text-sm text-zinc-400">{result.release_year}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
