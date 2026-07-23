import { useState } from 'react';
import { TVHome } from './components/TVHome';
import { TVMediaDetails } from './components/TVMediaDetails';
import { TVVideoPlayer } from './components/TVVideoPlayer';
import { Media } from './types';

type View = 'home' | 'details' | 'player';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('home');
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);

  const handleSelectMedia = (media: Media) => {
    setSelectedMedia(media);
    if (media.type === 'movie') {
      setCurrentView('player');
    } else {
      setCurrentView('details');
    }
  };

  const handlePlay = (media: Media) => {
    setSelectedMedia(media);
    setCurrentView('player');
  };

  const handleBack = () => {
    if (currentView === 'player') {
      if (selectedMedia?.type === 'series') setCurrentView('details');
      else setCurrentView('home');
    } else if (currentView === 'details') {
      setCurrentView('home');
    }
  };

  return (
    <>
      {currentView === 'home' && (
        <TVHome onSelectMedia={handleSelectMedia} />
      )}
      {currentView === 'details' && selectedMedia && (
        <TVMediaDetails 
            media={selectedMedia} 
            onBack={handleBack}
            onPlay={handlePlay}
        />
      )}
      {currentView === 'player' && selectedMedia && (
        <TVVideoPlayer media={selectedMedia} onBack={handleBack} />
      )}
      

    </>
  );
}

