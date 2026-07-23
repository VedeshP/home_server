import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Plus, Check } from 'lucide-react';
import { useTVRemote } from '../hooks/useTVRemote';
import { Direction, Media } from '../types';
import { MOCK_SEASONS } from '../data';

interface TVMediaDetailsProps {
  media: Media;
  onBack: () => void;
  onPlay: (media: Media) => void;
}

export function TVMediaDetails({ media, onBack, onPlay }: TVMediaDetailsProps) {
  // Focus Zones: 'hero', 'seasons', 'episodes'
  const [activeZone, setActiveZone] = useState<'hero' | 'seasons' | 'episodes'>('hero');
  
  const [heroIdx, setHeroIdx] = useState(0); // 0: Play, 1: Add to List
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [episodeIdx, setEpisodeIdx] = useState(0);

  const currentSeason = MOCK_SEASONS[seasonIdx] || MOCK_SEASONS[0];

  const handleRemote = useCallback((dir: Direction) => {
    if (dir === 'back') {
      onBack();
      return;
    }

    if (activeZone === 'hero') {
      if (dir === 'down') {
        if (media.type === 'series') {
            setActiveZone('episodes');
        }
      }
      if (dir === 'left') {
        if (heroIdx > 0) setHeroIdx(0);
      }
      if (dir === 'right') {
        if (heroIdx < 1) setHeroIdx(1);
      }
      if (dir === 'select') {
        if (heroIdx === 0) onPlay(media);
      }
      return;
    }

    if (activeZone === 'seasons') {
      if (dir === 'up') {
        if (seasonIdx > 0) setSeasonIdx(prev => prev - 1);
        else setActiveZone('hero');
      }
      if (dir === 'down') {
        if (seasonIdx < MOCK_SEASONS.length - 1) setSeasonIdx(prev => prev + 1);
      }
      if (dir === 'right') {
        setActiveZone('episodes');
      }
      return;
    }

    if (activeZone === 'episodes') {
      if (dir === 'up') {
        setActiveZone('hero');
      }
      if (dir === 'left') {
        if (episodeIdx > 0) {
          setEpisodeIdx(prev => prev - 1);
        } else {
          setActiveZone('seasons');
        }
      }
      if (dir === 'right') {
        if (episodeIdx < currentSeason.episodes.length - 1) {
          setEpisodeIdx(prev => prev + 1);
        }
      }
      if (dir === 'select') {
         onPlay(media); // Ideally play specific episode, but good enough for now
      }
      return;
    }
  }, [activeZone, heroIdx, seasonIdx, episodeIdx, currentSeason, media, onBack, onPlay]);

  useTVRemote(handleRemote);

  return (
    <div className="w-screen h-screen bg-[#141414] text-white overflow-hidden relative flex flex-col">
      {/* Top Hero Section */}
      <div className="relative h-[50vh] shrink-0">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${media.backgroundImage})` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/50 to-transparent" />
        
        <div className="relative z-10 pt-24 px-16 flex flex-col h-full justify-end pb-8">
          <h1 className="text-5xl font-bold mb-4 tracking-tight">{media.title}</h1>
          <div className="flex items-center gap-4 text-gray-300 font-medium mb-6">
            <span className="text-green-500 font-bold">98% Match</span>
            <span>{media.year}</span>
            <span className="px-2 border border-gray-500 rounded text-sm">{media.rating}</span>
            <span className="px-2 border border-gray-500 rounded text-sm">HD</span>
          </div>
          <p className="text-xl text-gray-300 max-w-3xl mb-8 leading-relaxed line-clamp-3">
            {media.description}
          </p>
          
          <div className="flex items-center gap-4">
            <motion.div
              animate={{
                scale: activeZone === 'hero' && heroIdx === 0 ? 1.05 : 1,
                backgroundColor: activeZone === 'hero' && heroIdx === 0 ? 'white' : 'rgba(255,255,255,0.2)',
                color: activeZone === 'hero' && heroIdx === 0 ? 'black' : 'white',
              }}
              className="flex items-center gap-2 px-8 py-3 rounded text-lg font-bold transition-colors"
            >
              <Play size={24} fill="currentColor" /> Play
            </motion.div>
            <motion.div
              animate={{
                scale: activeZone === 'hero' && heroIdx === 1 ? 1.05 : 1,
                backgroundColor: activeZone === 'hero' && heroIdx === 1 ? 'white' : 'rgba(255,255,255,0.2)',
                color: activeZone === 'hero' && heroIdx === 1 ? 'black' : 'white',
              }}
              className="flex items-center justify-center w-14 h-14 rounded transition-colors"
            >
              <Plus size={32} />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Episode Browser */}
      {media.type === 'series' && (
        <div className="flex-1 flex px-16 py-8 gap-12 overflow-hidden">
          {/* Seasons Tab */}
          <div className="w-64 shrink-0 flex flex-col gap-2">
            {MOCK_SEASONS.map((season, idx) => {
              const isFocused = activeZone === 'seasons' && seasonIdx === idx;
              const isSelected = seasonIdx === idx;
              return (
                <motion.div
                  key={season.id}
                  animate={{
                    backgroundColor: isFocused ? 'white' : isSelected ? 'rgba(255,255,255,0.1)' : 'transparent',
                    color: isFocused ? 'black' : isSelected ? 'white' : 'rgba(255,255,255,0.5)',
                    scale: isFocused ? 1.05 : 1,
                  }}
                  className={`px-4 py-3 rounded text-xl font-medium transition-colors ${!isFocused && !isSelected ? 'hover:bg-white/5' : ''}`}
                >
                  {season.title}
                </motion.div>
              );
            })}
          </div>

          {/* Episode List */}
          <div className="flex-1 flex gap-6 overflow-hidden">
             {currentSeason.episodes.map((ep, idx) => {
               const isFocused = activeZone === 'episodes' && episodeIdx === idx;
               return (
                 <motion.div
                   key={ep.id}
                   animate={{
                     scale: isFocused ? 1.05 : 1,
                     borderColor: isFocused ? 'white' : 'transparent',
                   }}
                   className="w-80 shrink-0 flex flex-col rounded-md border-[3px] overflow-hidden bg-gray-900/50"
                 >
                   <div className="relative aspect-video">
                     <img src={ep.thumbnail} alt={ep.title} className="w-full h-full object-cover" />
                     {isFocused && (
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                          <Play size={48} className="text-white drop-shadow-md" />
                        </div>
                     )}
                     <div className="absolute bottom-2 left-2 text-3xl font-black text-white drop-shadow-lg">
                       {ep.number}
                     </div>
                   </div>
                   <div className="p-4 flex-1 flex flex-col">
                     <div className="flex items-center justify-between mb-2">
                       <h3 className="font-bold text-lg line-clamp-1">{ep.title}</h3>
                       <span className="text-gray-400 text-sm">24m</span>
                     </div>
                     <p className="text-gray-400 text-sm line-clamp-3 mb-4 flex-1">
                       {ep.synopsis}
                     </p>
                     
                     {/* Progress Bar */}
                     {ep.progress > 0 && (
                         <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
                             <div className="h-full bg-red-600" style={{ width: `${ep.progress * 100}%` }} />
                         </div>
                     )}
                   </div>
                 </motion.div>
               );
             })}
          </div>
        </div>
      )}
    </div>
  );
}
