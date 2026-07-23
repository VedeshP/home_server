import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { TMDBResult } from '../types';
import { TMDBSearchBar } from '../components/TMDBSearchBar';
import { Loader2 } from 'lucide-react';

export function AddSeries() {
  const [selectedSeries, setSelectedSeries] = useState<TMDBResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleIngestBase = async () => {
    if (!selectedSeries) return;

    setIsSubmitting(true);
    try {
      const newSeries = await api.ingestSeriesBase(selectedSeries.id);
      toast.success(`Created shell for "${selectedSeries.title}"`);
      navigate(`/series/${newSeries.id}/map-episodes?tmdb_id=${selectedSeries.id}`);
    } catch (error) {
      toast.error("Failed to ingest series base");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-100">Add Series</h1>
        <p className="text-zinc-400 mt-2">Search TMDB to create a series shell, then map episodes.</p>
      </div>

      {!selectedSeries ? (
        <TMDBSearchBar type="series" onSelect={setSelectedSeries} />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-6 p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
            {selectedSeries.poster_url ? (
              <img src={selectedSeries.poster_url} alt={selectedSeries.title} className="w-24 rounded-lg shadow-lg" />
            ) : (
              <div className="w-24 h-36 bg-zinc-800 rounded-lg flex items-center justify-center">
                <span className="text-xs text-zinc-600">No Img</span>
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-zinc-100">{selectedSeries.title}</h2>
              <p className="text-zinc-400">{selectedSeries.release_year}</p>
              <button 
                onClick={() => setSelectedSeries(null)}
                className="mt-4 text-sm text-indigo-400 hover:text-indigo-300"
              >
                Choose a different series
              </button>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center">
             <p className="text-zinc-300 mb-6">
               Step 1: Create the series shell in the database. You'll map local files to episodes in the next step.
             </p>
            <button
              onClick={handleIngestBase}
              disabled={isSubmitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Ingest Series Base
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
