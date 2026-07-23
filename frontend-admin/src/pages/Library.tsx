import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api';
import { Media } from '../types';
import { MediaCard } from '../components/MediaCard';
import { Loader2 } from 'lucide-react';

export function Library() {
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMedia = async () => {
    try {
      const data = await api.getMedia();
      setMedia(data);
    } catch (error) {
      toast.error("Failed to load library");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await api.deleteMedia(id);
      setMedia(prev => prev.filter(m => m.id !== id));
      toast.success("Media deleted successfully");
    } catch (error) {
      toast.error("Failed to delete media");
    }
  };

  const handleRetranscode = async (id: string) => {
    try {
      await api.retranscodeMedia(id);
      toast.success("Retranscode started");
    } catch (error) {
      toast.error("Failed to start retranscode");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-100">Library</h1>
        <p className="text-zinc-400 mt-2">Manage your ingested movies and series.</p>
      </div>

      {media.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-zinc-400 mb-4">Your library is empty.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {media.map(m => (
            <MediaCard key={m.id} media={m} onDelete={handleDelete} onRetranscode={handleRetranscode} />
          ))}
        </div>
      )}
    </div>
  );
}
