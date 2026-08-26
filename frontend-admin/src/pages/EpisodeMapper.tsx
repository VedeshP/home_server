import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { TMDBEpisode, AvailableMediaFile } from '../types';
import { Loader2, ArrowLeft } from 'lucide-react';

export function EpisodeMapper() {
  const { media_id } = useParams<{ media_id: string }>();
  const [searchParams] = useSearchParams();
  const tmdb_id_str = searchParams.get('tmdb_id');
  const tmdb_id = tmdb_id_str ? parseInt(tmdb_id_str) : 0;
  const navigate = useNavigate();

  const [seasonNumber, setSeasonNumber] = useState<number>(1);
  const [episodes, setEpisodes] = useState<TMDBEpisode[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [availableFiles, setAvailableFiles] = useState<AvailableMediaFile[]>([]);
  
  // Maps episode id to file path
  const [paths, setPaths] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [directPlay, setDirectPlay] = useState(false);

  useEffect(() => {
    api.listAvailableFiles('series')
      .then(setAvailableFiles)
      .catch(() => toast.error("Failed to load available files"));
  }, []);

  const filesByFolder = availableFiles.reduce((acc, file) => {
    if (!acc[file.folder]) acc[file.folder] = [];
    acc[file.folder].push(file);
    return acc;
  }, {} as Record<string, AvailableMediaFile[]>);

  const fetchEpisodes = async () => {
    if (!tmdb_id) return;
    setIsFetching(true);
    try {
      const data = await api.getTMDBSeason(tmdb_id, seasonNumber);
      setEpisodes(data);
      // Reset paths when changing seasons
      setPaths({});
    } catch (error) {
      toast.error("Failed to fetch episodes");
    } finally {
      setIsFetching(false);
    }
  };

  const handlePathChange = (episodeId: number, value: string) => {
    setPaths(prev => ({
      ...prev,
      [episodeId]: value
    }));
  };

  const handleAddManualEpisode = () => {
    const epNum = episodes.length + 1;
    const newEp: TMDBEpisode = {
      id: Date.now() + epNum,
      season_number: seasonNumber,
      episode_number: epNum,
      title: `Episode ${epNum}`,
      overview: '',
      still_path: null
    };
    setEpisodes(prev => [...prev, newEp]);
  };



  const handleBulkMap = async () => {
    if (!media_id) return;

    const mappings = episodes
      .map(ep => {
        const rawPath = paths[ep.id];
        if (!rawPath?.trim()) return null;
        
        return {
          tmdb_episode_id: ep.id,
          local_file_path: rawPath,
          season_number: ep.season_number,
          episode_number: ep.episode_number
        };
      })
      .filter(Boolean) as any[]; // TypeScript non-null filter

    if (mappings.length === 0) {
      toast.error("No file paths entered");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.bulkMapEpisodes(media_id, mappings, directPlay);
      toast.success(`Successfully mapped ${mappings.length} episodes`);
      navigate('/');
    } catch (error) {
      toast.error("Failed to map episodes");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!media_id) {
    return <div className="text-red-400">Missing media ID</div>;
  }

  return (
    <div className="max-w-4xl mx-auto pb-24">
      <div className="mb-8 flex items-center gap-4">
        <button 
          onClick={() => navigate('/')}
          className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-zinc-400" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-zinc-100">Bulk Episode Mapper</h1>
          <p className="text-zinc-400 mt-1">Fetch a season and quickly paste your file paths.</p>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-8 flex items-end gap-4">
        <div className="w-32">
          <label className="block text-sm font-medium text-zinc-300 mb-2">Season</label>
          <input
            type="number"
            min="1"
            value={seasonNumber}
            onChange={(e) => {
              setSeasonNumber(parseInt(e.target.value) || 1);
              if (tmdb_id === 0) setEpisodes([]); // reset manual episodes when season changes
            }}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-3 px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        {tmdb_id === 0 ? (
          <button
            onClick={handleAddManualEpisode}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            + Add Episode Row
          </button>
        ) : (
          <button
            onClick={fetchEpisodes}
            disabled={isFetching}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            {isFetching ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            Fetch Episodes
          </button>
        )}
      </div>

      {episodes.length > 0 && (
        <div className="space-y-6">


          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-12 gap-4 p-4 border-b border-zinc-800 bg-zinc-950/50 font-medium text-zinc-400 text-sm">
              <div className="col-span-2">Episode</div>
              <div className="col-span-4">Title</div>
              <div className="col-span-6">File Name / Path</div>
            </div>
            
            <div className="divide-y divide-zinc-800/50">
              {episodes.map(ep => (
                <div key={ep.id} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-zinc-800/20 transition-colors">
                  <div className="col-span-2 text-zinc-300 font-mono">
                    S{String(ep.season_number).padStart(2, '0')}E{String(ep.episode_number).padStart(2, '0')}
                  </div>
                  <div className="col-span-4 text-zinc-100 truncate pr-4" title={ep.title}>
                    {ep.title}
                  </div>
                  <div className="col-span-6">
                    <select
                      value={paths[ep.id] || ''}
                      onChange={(e) => handlePathChange(ep.id, e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                    >
                      <option value="">-- Select File --</option>
                      {Object.entries(filesByFolder).map(([folder, files]) => (
                        <optgroup key={folder} label={folder === '.' ? 'Root Directory' : folder}>
                          {files.map(f => (
                            <option key={f.path} value={f.path}>{f.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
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
              <div className="text-sm text-zinc-500">Check this if the MKVs are already optimized for the TV hardware.</div>
            </div>
          </label>

          <button
            onClick={handleBulkMap}
            disabled={isSubmitting}
            className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-4 rounded-xl font-bold text-lg transition-colors flex items-center justify-center gap-2 shadow-lg"
          >
            {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : null}
            Bulk Map Episodes
          </button>
        </div>
      )}
    </div>
  );
}
