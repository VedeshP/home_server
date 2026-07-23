import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Search, Settings, Tv, Film, Play } from 'lucide-react';
import { useTVRemote } from '../hooks/useTVRemote';
import { Direction, Media } from '../types';
import { MOCK_MEDIA } from '../data';
import { fetchMediaList } from '../api';

interface TVHomeProps {
  onSelectMedia: (media: Media) => void;
}

const NAV_ITEMS = [
  { id: 'search', icon: Search, label: 'Search' },
  { id: 'home', icon: Home, label: 'Home' },
  { id: 'series', icon: Tv, label: 'Series' },
  { id: 'movies', icon: Film, label: 'Movies' },
  { id: 'settings', icon: Settings, label: 'Settings' }
];

// Rows will be derived from the media list (fetched from API or fall back to mocks)

export function TVHome({ onSelectMedia }: TVHomeProps) {
  const [navFocused, setNavFocused] = useState(false);
  const [navIdx, setNavIdx] = useState(1); // Default to home
  
  // Row and Col focus
  const [rowIdx, setRowIdx] = useState(0);
  const [colIdx, setColIdx] = useState(0);
  const [activeTab, setActiveTab] = useState('home');
  const [mediaList, setMediaList] = useState<Media[]>(MOCK_MEDIA);

  const ROWS = useMemo(() => {
    return [
      { id: 'continue', title: 'Continue Watching', items: mediaList.slice(0, 4) },
      { id: 'added', title: 'Recently Added', items: [...mediaList].reverse() },
      { id: 'trending', title: 'Trending Now', items: [...mediaList].sort(() => Math.random() - 0.5) },
      { id: 'action', title: 'Action & Adventure', items: [...mediaList].sort(() => Math.random() - 0.5) },
      { id: 'comedy', title: 'Comedies', items: [...mediaList].sort(() => Math.random() - 0.5) }
    ];
  }, [mediaList]);

  const displayRows = useMemo(() => {
    if (activeTab === 'home') return ROWS;
    if (activeTab === 'search' || activeTab === 'settings') return [];
    return ROWS.map(row => ({
      ...row,
      items: row.items.filter(item => {
        if (activeTab === 'series') return item.type === 'series';
        if (activeTab === 'movies') return item.type === 'movie';
        return false;
      })
    })).filter(row => row.items.length > 0);
  }, [activeTab, ROWS]);

  const [focusedMedia, setFocusedMedia] = useState<Media | null>(null);

  useEffect(() => {
    if (displayRows.length > 0 && displayRows[0].items.length > 0) {
      setFocusedMedia(prev => prev ?? displayRows[0].items[0]);
    } else {
      setFocusedMedia(null);
    }
  }, [displayRows]);

  useEffect(() => {
    let cancelled = false;
    fetchMediaList().then(list => {
      if (!cancelled && list && list.length > 0) setMediaList(list);
    }).catch(() => {
      // keep mocks on error
    });
    return () => { cancelled = true; };
  }, []);

  const handleRemote = useCallback((dir: Direction) => {
    if (navFocused) {
      if (dir === 'up') setNavIdx(prev => Math.max(0, prev - 1));
      if (dir === 'down') setNavIdx(prev => Math.min(NAV_ITEMS.length - 1, prev + 1));
      if (dir === 'right') {
        if (displayRows.length > 0) {
          setNavFocused(false);
        }
      }
      if (dir === 'select') {
        setActiveTab(NAV_ITEMS[navIdx].id);
        setRowIdx(0);
        setColIdx(0);
        if (NAV_ITEMS[navIdx].id === 'home' || NAV_ITEMS[navIdx].id === 'series' || NAV_ITEMS[navIdx].id === 'movies') {
          setNavFocused(false);
        }
      }
      return;
    }

    if (displayRows.length === 0) return;

    // Inside carousel
    if (dir === 'left') {
      if (colIdx > 0) {
        setColIdx(prev => prev - 1);
        setFocusedMedia(displayRows[rowIdx].items[colIdx - 1]);
      } else {
        setNavFocused(true);
      }
    }
    if (dir === 'right') {
      if (colIdx < displayRows[rowIdx].items.length - 1) {
        setColIdx(prev => prev + 1);
        setFocusedMedia(displayRows[rowIdx].items[colIdx + 1]);
      }
    }
    if (dir === 'up') {
      if (rowIdx > 0) {
        setRowIdx(prev => prev - 1);
        const newRow = displayRows[rowIdx - 1];
        const newCol = Math.min(colIdx, newRow.items.length - 1);
        setColIdx(newCol);
        setFocusedMedia(newRow.items[newCol]);
      }
    }
    if (dir === 'down') {
      if (rowIdx < displayRows.length - 1) {
        setRowIdx(prev => prev + 1);
        const newRow = displayRows[rowIdx + 1];
        const newCol = Math.min(colIdx, newRow.items.length - 1);
        setColIdx(newCol);
        setFocusedMedia(newRow.items[newCol]);
      }
    }
    if (dir === 'select') {
      onSelectMedia(displayRows[rowIdx].items[colIdx]);
    }
  }, [navFocused, navIdx, rowIdx, colIdx, onSelectMedia, displayRows]);

  useTVRemote(handleRemote);

  return (
    <div className="w-screen h-screen bg-[#141414] text-white overflow-hidden relative flex">
      {/* Side Navigation */}
      <motion.div
        animate={{ width: navFocused ? 260 : 80, backgroundColor: navFocused ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0)' }}
        className="h-full z-50 flex flex-col items-start pt-32 shrink-0 border-r border-transparent"
        style={{ borderColor: navFocused ? 'rgba(255,255,255,0.1)' : 'transparent' }}
      >
        <div className="flex flex-col gap-6 w-full px-6">
          {NAV_ITEMS.map((item, idx) => {
            const isFocused = navFocused && navIdx === idx;
            return (
              <div key={item.id} className="flex items-center gap-4 h-12 w-full">
                <motion.div
                  animate={{
                    color: isFocused ? '#fff' : '#888',
                    scale: isFocused ? 1.1 : 1
                  }}
                  className="shrink-0 flex items-center justify-center w-8 h-8"
                >
                  <item.icon size={28} />
                </motion.div>
                <AnimatePresence>
                  {navFocused && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className={`text-xl font-medium tracking-wide whitespace-nowrap ${isFocused ? 'text-white' : 'text-gray-400'}`}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Main Content Area */}
      <div className="flex-1 relative h-full flex flex-col">
        {/* Dynamic Hero Section */}
        <div className="absolute top-0 left-0 right-0 h-[75vh] z-0">
          <AnimatePresence mode="wait">
            {focusedMedia && (
              <motion.div
                key={focusedMedia.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${focusedMedia.backgroundImage})` }}
              />
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/60 to-transparent" />
        </div>

        {/* Scrollable Content */}
        <motion.div 
          animate={{ y: rowIdx > 0 ? -(rowIdx * 260) : 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          className="relative z-10 flex flex-col w-full h-full"
        >
          {/* Hero Content */}
          <div className="pt-48 px-12 flex flex-col h-[60vh] justify-end pb-8 shrink-0">
            <AnimatePresence mode="wait">
              {focusedMedia ? (
                <motion.div
                  key={focusedMedia.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-2xl"
                >
                  <h1 className="text-6xl font-bold mb-4 tracking-tighter shadow-black/50 text-shadow-xl">{focusedMedia.title}</h1>
                  <div className="flex items-center gap-4 text-gray-300 font-medium mb-6 text-lg">
                    <span className="text-green-500 font-bold">{Math.floor(Math.random() * 20 + 80)}% Match</span>
                    <span>{focusedMedia.year}</span>
                    <span className="px-2 border border-gray-500 rounded text-sm">{focusedMedia.rating}</span>
                    <span>{focusedMedia.type === 'movie' ? 'Movie' : 'Series'}</span>
                  </div>
                  <p className="text-xl text-gray-200 line-clamp-3 leading-relaxed text-shadow">
                    {focusedMedia.description}
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="empty-state"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full flex items-center justify-center pt-32"
                >
                  <h2 className="text-3xl text-gray-400 font-medium">
                    {activeTab === 'search' ? 'Search functionality coming soon' : 'Settings coming soon'}
                  </h2>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Carousels */}
          <div className="px-12 flex flex-col gap-10 pb-32">
            {displayRows.map((row, rIdx) => (
              <div key={row.id} className="flex flex-col gap-4">
                <h2 className="text-xl font-bold text-gray-300 px-2 tracking-wide">{row.title}</h2>
                <div className="relative w-full overflow-visible">
                  <motion.div 
                    className="flex gap-4 items-center pl-2"
                    animate={{ x: rowIdx === rIdx ? -(Math.max(0, colIdx - 1) * 208) : 0 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 120 }}
                  >
                    {row.items.map((item, cIdx) => {
                      const isFocused = !navFocused && rowIdx === rIdx && colIdx === cIdx;
                      return (
                        <motion.div
                          key={`${row.id}-${item.id}`}
                          animate={{
                            scale: isFocused ? 1.05 : 1,
                            borderColor: isFocused ? 'white' : 'transparent',
                          }}
                          className="shrink-0 w-48 aspect-[2/3] rounded-3xl border-[3px] overflow-hidden relative shadow-2xl"
                        >
                          <img src={item.posterImage} alt={item.title} className="w-full h-full object-cover" />
                          {isFocused && (
                            <div className="absolute inset-0 bg-black/15 flex items-center justify-center">
                              <Play size={48} className="text-white drop-shadow-md" />
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </motion.div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
