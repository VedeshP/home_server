import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api';
import { AvailableMediaFile, TMDBResult } from '../types';
import { TMDBSearchBar } from '../components/TMDBSearchBar';
import { Loader2 } from 'lucide-react';

export function AddMovie() {
  const [selectedMovie, setSelectedMovie] = useState<TMDBResult | null>(null);
  const [filePath, setFilePath] = useState('');
  const [availableFiles, setAvailableFiles] = useState<AvailableMediaFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [directIngest, setDirectIngest] = useState(false);

  useEffect(() => {
    let active = true;

    const loadFiles = async () => {
      setIsLoadingFiles(true);
      try {
        const files = await api.listAvailableFiles('movie');
        if (active) {
          setAvailableFiles(files);
          if (files.length > 0 && !filePath) {
            setFilePath(files[0].path);
          }
        }
      } catch (error) {
        console.error('Failed to load available media files', error);
      } finally {
        if (active) {
          setIsLoadingFiles(false);
        }
      }
    };

    loadFiles();
    return () => {
      active = false;
    };
  }, []);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovie || !filePath.trim()) return;

    setIsSubmitting(true);
    try {
      await api.ingestMovie(selectedMovie.id, filePath, directIngest);
      toast.success(`Successfully ingested "${selectedMovie.title}"`);
      // Reset form
      setSelectedMovie(null);
      setFilePath('');
    } catch (error) {
      toast.error("Failed to ingest movie");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-100">Add Movie</h1>
        <p className="text-zinc-400 mt-2">Search TMDB and map your local movie file.</p>
      </div>

      {!selectedMovie ? (
        <TMDBSearchBar type="movie" onSelect={setSelectedMovie} />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-6 p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
            {selectedMovie.poster_url ? (
              <img src={selectedMovie.poster_url} alt={selectedMovie.title} className="w-24 rounded-lg shadow-lg" />
            ) : (
              <div className="w-24 h-36 bg-zinc-800 rounded-lg flex items-center justify-center">
                <span className="text-xs text-zinc-600">No Img</span>
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-zinc-100">{selectedMovie.title}</h2>
              <p className="text-zinc-400">{selectedMovie.release_year}</p>
              <button 
                onClick={() => setSelectedMovie(null)}
                className="mt-4 text-sm text-indigo-400 hover:text-indigo-300"
              >
                Choose a different movie
              </button>
            </div>
          </div>

          <form onSubmit={handleIngest} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <div className="mb-6">
              <label htmlFor="filePath" className="block text-sm font-medium text-zinc-300 mb-2">
                Select a file visible to the backend
              </label>
              {isLoadingFiles ? (
                <div className="text-sm text-zinc-500">Loading available files...</div>
              ) : availableFiles.length > 0 ? (
                <select
                  id="filePath"
                  value={filePath}
                  onChange={(e) => setFilePath(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                >
                  {availableFiles.map((file) => (
                    <option key={file.path} value={file.path}>
                      {file.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="filePath"
                  type="text"
                  value={filePath}
                  onChange={(e) => setFilePath(e.target.value)}
                  placeholder="e.g., /app/media/raw_movies/movie.mkv"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              )}
              <p className="mt-2 text-xs text-zinc-500">
                These paths are the ones the backend can see inside Docker, so they should start with /app/media/...
                <label className="flex items-center mt-4 space-x-2">
                  <input
                    type="checkbox"
                    checked={directIngest}
                    onChange={(e) => setDirectIngest(e.target.checked)}
                  />
                  <span className="text-sm text-zinc-300">Direct ingest (skip transcoding)</span>
                </label>
              </p>
            </div>
            
            <button
              type="submit"
              disabled={isSubmitting || !filePath.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Ingest Movie
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
