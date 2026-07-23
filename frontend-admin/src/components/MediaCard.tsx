import { Trash2, ListVideo, RotateCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Media } from '../types';

interface MediaCardProps {
  media: Media;
  onDelete: (id: string) => void;
  onRetranscode: (id: string) => void;
}

export function MediaCard({ media, onDelete, onRetranscode }: MediaCardProps) {
  return (
    <div className="relative group bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-colors">
      <div className="aspect-[2/3] w-full relative">
        {media.poster_url ? (
          <img src={media.poster_url} alt={media.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
            <span className="text-zinc-600">No Image</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        
        <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {media.type === 'series' && (
            <Link
              to={`/series/${media.id}/map-episodes?tmdb_id=${media.tmdb_id}`}
              className="bg-indigo-500 hover:bg-indigo-600 text-white p-2 rounded-full shadow-lg flex items-center justify-center"
              title="Map Episodes"
            >
              <ListVideo className="w-4 h-4" />
            </Link>
          )}
          <button
            onClick={(event) => {
              event.stopPropagation();
              onRetranscode(media.id);
            }}
            className="bg-amber-500 hover:bg-amber-600 text-white p-2 rounded-full shadow-lg flex items-center justify-center"
            title="Retranscode Media"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              if (window.confirm(`Are you sure you want to delete "${media.title}"?`)) {
                onDelete(media.id);
              }
            }}
            className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg flex items-center justify-center"
            title="Delete Media"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-medium text-zinc-100 truncate" title={media.title}>
          {media.title}
        </h3>
        <p className="text-xs text-zinc-500 uppercase tracking-wider mt-1">{media.type}</p>
      </div>
    </div>
  );
}
