import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { AvailableMediaFile } from '../types';
import { Loader2, ArrowLeft } from 'lucide-react';

export function ManualIngest() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [releaseYear, setReleaseYear] = useState(new Date().getFullYear());
  const [overview, setOverview] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [backdropUrl, setBackdropUrl] = useState('');
  const [filePath, setFilePath] = useState('');
  const [directPlay, setDirectPlay] = useState(false);
  const [mediaType, setMediaType] = useState<'movie' | 'series'>('movie');

  const [availableFiles, setAvailableFiles] = useState<AvailableMediaFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.listAvailableFiles('movie')
      .then(setAvailableFiles)
      .catch(() => toast.error("Failed to load available files"));
  }, []);

  const filesByFolder = availableFiles.reduce((acc, file) => {
    if (!acc[file.folder]) acc[file.folder] = [];
    acc[file.folder].push(file);
    return acc;
  }, {} as Record<string, AvailableMediaFile[]>);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || (mediaType === 'movie' && !filePath)) {
      toast.error("Title and File Path are required for movies");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mediaType === 'movie') {
        await api.manualIngestMovie(
          title.trim(),
          releaseYear,
          overview.trim(),
          posterUrl.trim(),
          backdropUrl.trim(),
          filePath,
          directPlay
        );
        toast.success('Movie manually ingested successfully!');
        navigate('/');
      } else {
        const series = await api.manualIngestSeries(
          title.trim(),
          releaseYear,
          overview.trim(),
          posterUrl.trim(),
          backdropUrl.trim()
        );
        toast.success('Series created! Now map your episodes.');
        navigate(`/series/${series.id}/map-episodes`);
      }
    } catch (error: any) {
      toast.error(`Ingest failed: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-24">
      <div className="mb-8 flex items-center gap-4">
        <button 
          onClick={() => navigate('/')}
          className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-zinc-400" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-zinc-100">Manual Movie Ingest</h1>
          <p className="text-zinc-400 mt-1">Bypass TMDB and add a movie using a local file.</p>
        </div>
      </div>

      <form onSubmit={handleIngest} className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 space-y-6">
        
        <div className="flex gap-4 p-1 bg-zinc-950 border border-zinc-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setMediaType('movie')}
            className={`px-6 py-2 rounded-md font-medium transition-colors ${
              mediaType === 'movie' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Movie
          </button>
          <button
            type="button"
            onClick={() => setMediaType('series')}
            className={`px-6 py-2 rounded-md font-medium transition-colors ${
              mediaType === 'series' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            TV Series
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g. My Home Video"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">Release Year</label>
          <input
            type="number"
            value={releaseYear}
            onChange={(e) => setReleaseYear(parseInt(e.target.value) || new Date().getFullYear())}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">Overview / Description</label>
          <textarea
            rows={3}
            value={overview}
            onChange={(e) => setOverview(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="A brief summary of the movie..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Poster URL (Optional)</label>
            <input
              type="url"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Backdrop URL (Optional)</label>
            <input
              type="url"
              value={backdropUrl}
              onChange={(e) => setBackdropUrl(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="https://..."
            />
          </div>
        </div>

        {mediaType === 'movie' && (
          <>
            <div className="pt-4 border-t border-zinc-800">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Local File Path *</label>
              <select
                required
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
              >
                <option value="">-- Select a movie file from server_data/raw_movies --</option>
                {Object.entries(filesByFolder).map(([folder, files]) => (
                  <optgroup key={folder} label={folder === '.' ? 'Root Directory' : folder}>
                    {files.map(f => (
                      <option key={f.path} value={f.path}>{f.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-3 cursor-pointer p-4 rounded-lg bg-zinc-950/50 border border-zinc-800/50">
              <input
                type="checkbox"
                checked={directPlay}
                onChange={(e) => setDirectPlay(e.target.checked)}
                className="w-5 h-5 rounded border-zinc-700 text-indigo-600 focus:ring-indigo-500 bg-zinc-900"
              />
              <div>
                <div className="font-medium text-zinc-200">Direct Play (Skip Transcoding)</div>
                <div className="text-sm text-zinc-500">Check this if the MKV is already optimized for the TV hardware.</div>
              </div>
            </label>
          </>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-4 rounded-xl font-bold text-lg transition-colors flex items-center justify-center gap-2 mt-8"
        >
          {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : null}
          {mediaType === 'movie' ? 'Ingest Movie' : 'Create Series'}
        </button>
      </form>

    </div>
  );
}
