import { useState, useRef, useEffect, useCallback } from 'react';
import Hls from 'hls.js';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, Settings, Check, ChevronRight } from 'lucide-react';
import { useTVRemote } from '../hooks/useTVRemote';
import { Capacitor } from '@capacitor/core';
import { launchNativePlayer } from '../nativeVideo';
import { ActiveZone, ControlId, TVSettings, Direction, Media } from '../types';

const DEFAULT_AUDIO_TRACKS = ['Default'];
const SUBTITLE_SIZES = ['Small', 'Medium', 'Large'] as const;

type SettingsView = 'main' | 'audio' | 'subtitle' | 'subtitleSize';

interface TVVideoPlayerProps {
    media: Media;
    onBack: () => void;
}

const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
};

const subtitleCueFontSize = {
  Small: '1.25rem',
  Medium: '1.875rem',
  Large: '3rem',
} satisfies Record<TVSettings['subtitleSize'], string>;

/** Helper: convert VTT timestamp (mm:ss.mmm or hh:mm:ss.mmm) to seconds */
const parseVttTimestamp = (ts: string): number => {
  const parts = ts.split(':');
  // mm:ss.mmm => parts length 2, hh:mm:ss.mmm => length 3
  if (parts.length === 2) {
    const [m, s] = parts;
    return Number(m) * 60 + Number(s);
  }
  const [h, m, s] = parts;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
};

/** Load a VTT file, strip stray newlines, and create a custom TextTrack */
const loadSubtitleFile = async (url: string, index: number) => {
  const resp = await fetch(url);
  const raw = await resp.text();

  // Preserve cue separation (blank line) but squash single newlines inside a cue
  const cleaned = raw
    .replace(/\n{2,}/g, '\n\n') // keep blank lines
    .replace(/\n([^\n])/g, ' $1'); // replace single \n with space

  const cueBlocks = cleaned.split('\n\n').filter(b => b.trim() !== '');
  const video = videoRef.current;
  if (!video) return;

  // Remove any previously generated track for this index
  const prev = (video as any)._generatedTracks?.[index];
  if (prev) video.removeTrack?.(prev);

  const customTrack = video.addTextTrack('subtitles', `Subtitle ${index + 1}`, `sub-${index + 1}`);
  (customTrack as any)._generated = true;
  (customTrack as any)._index = index;

  // Store reference for later toggling
  (video as any)._generatedTracks = (video as any)._generatedTracks || {};
  (video as any)._generatedTracks[index] = customTrack;

  for (const block of cueBlocks) {
    const lines = block.split('\n').filter(l => l.trim() !== '');
    if (lines.length < 2) continue;
    const timeLine = lines[0];
    const text = lines.slice(1).join(' ');
    const match = timeLine.match(/(\d{2}:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})/);
    if (!match) continue;
    const start = parseVttTimestamp(match[1]);
    const end = parseVttTimestamp(match[2]);
    const cue = new VTTCue(start, end, text);
    customTrack.addCue(cue);
  }

  // Activate/deactivate according to current selection
  if (subtitleTrackIndex === index) {
    customTrack.mode = 'showing';
  } else {
    customTrack.mode = 'disabled';
  }

  // Update UI list of subtitles (once per load)
  setAvailableSubtitleTracks(prev => {
    const copy = [...prev];
    copy[index] = `Subtitle ${index + 1}`;
    return copy;
  });
};

export function TVVideoPlayer({ media, onBack }: TVVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  // Navigation State
  const [activeZone, setActiveZone] = useState<ActiveZone>('hidden');
  const [controlsFocus, setControlsFocus] = useState<ControlId>('play');
  
  const [settingsView, setSettingsView] = useState<SettingsView>('main');
  const [settingsFocusIdx, setSettingsFocusIdx] = useState(0);
  
  const [tvSettings, setTvSettings] = useState<TVSettings>({
    audio: 'Default',
    subtitle: 'Off',
    subtitleSize: 'Small',
  });

  const [subtitleUrls, setSubtitleUrls] = useState<string[]>([]);
  const [availableAudioTracks, setAvailableAudioTracks] = useState<string[]>(DEFAULT_AUDIO_TRACKS);
  const [availableSubtitleTracks, setAvailableSubtitleTracks] = useState<string[]>([]);
  const [audioTrackIndex, setAudioTrackIndex] = useState<number>(0);
  const [subtitleTrackIndex, setSubtitleTrackIndex] = useState<number>(-1);
  const hlsRef = useRef<Hls | null>(null);

  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    if (activeZone === 'controls') {
      inactivityTimerRef.current = setTimeout(() => {
        setActiveZone('hidden');
      }, 4000);
    }
  }, [activeZone]);

  useEffect(() => {
    resetInactivityTimer();
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [resetInactivityTimer, controlsFocus]);

  // Setup video source (HLS) and subtitles when media changes
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    let hls: Hls | null = null;

    async function probeSubtitles(hlsBase?: string | undefined) {
      if (!hlsBase) return [];
      const candidates = Array.from({ length: 10 }, (_, index) => `subtitle_${index}.vtt`);
      const found: string[] = [];
      for (const c of candidates) {
        const url = `${hlsBase}/${c}`;
        try {
          const res = await fetch(url, { method: 'GET' });
          if (res.ok) found.push(url);
        } catch (e) {
          // ignore
        }
      }
      return found;
    }

    const updateAvailableTracks = () => {
      const hls = hlsRef.current;
      if (!hls) return;

      const audioNames = hls.audioTracks.length > 0
        ? hls.audioTracks.map((track, index) => track.name || track.lang || `Track ${index + 1}`)
        : DEFAULT_AUDIO_TRACKS;
      setAvailableAudioTracks(audioNames);

      if (hls.subtitleTracks?.length > 0) {
        const subtitleNames = hls.subtitleTracks.map((track, index) => track.name || track.lang || `Subtitle ${index + 1}`);
        setAvailableSubtitleTracks(subtitleNames);
      } else {
        const video = videoRef.current;
        const textTrackNames = video?.textTracks
          ? Array.from(video.textTracks)
            .filter(track => track.kind === 'subtitles')
            .map((track, idx) => track.label || `Subtitle ${idx + 1}`)
          : [];
        setAvailableSubtitleTracks(textTrackNames.length > 0 ? textTrackNames : subtitleUrls.map((_, idx) => `Subtitle ${idx + 1}`));
      }
    };

    async function setup() {
      setSubtitleUrls([]);
      setAudioTrackIndex(0);
      setSubtitleTrackIndex(-1);
      setAvailableAudioTracks(DEFAULT_AUDIO_TRACKS);
      setAvailableSubtitleTracks([]);

      const hlsUrl = (media as any)?.hlsUrl;
      const rawUrl = (media as any)?.raw_url;
      const origin = `${window.location.protocol}//${window.location.host}`;
      // If a direct raw URL is available, launch native player immediately (prefer direct play)
      if (rawUrl) {
        const fullRawUrl = `${origin}${rawUrl}`;
        console.log('🔎 Direct raw URL →', fullRawUrl);
        launchNativePlayer(fullRawUrl);
        return;
      }
      // HLS fallback: only if no rawUrl was handled above
      if (hlsUrl) {
        const fullHlsUrl = `${origin}${hlsUrl}`;
        // For Android TV launch native player directly
        if (Capacitor.getPlatform() === 'android') {
          // On Android TV launch native player and skip in-app player
          launchNativePlayer(fullHlsUrl);
          return;
        }
        // initialize HLS.js when needed
        if (Hls.isSupported()) {
          hls = new Hls();
          hlsRef.current = hls;
          hls.loadSource(hlsUrl);
          hls.attachMedia(v);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            updateAvailableTracks();
            updateAudioTrack();
            if (tvSettings.subtitle === 'Off') {
              disableSubtitleTrack(v);
            } else {
              enableSubtitleTrack(v);
            }
          });
          hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
            updateAvailableTracks();
          });
          hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
            updateAvailableTracks();
          });
          hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () => {
            updateAvailableTracks();
            if (subtitleTrackIndex >= 0) {
              selectSubtitleTrack(subtitleTrackIndex);
            }
          });
          hls.on(Hls.Events.SUBTITLE_TRACK_SWITCH, () => {
            updateAvailableTracks();
          });
        } else {
          v.src = hlsUrl;
        }

        try {
          const base = hlsUrl.replace(/playlist\.m3u8$/, '');
          const subs = await probeSubtitles(base.replace(/\/$/, ''));
          setSubtitleUrls(subs);
          if (subs.length > 0) {
            setAvailableSubtitleTracks(subs.map((_, idx) => `Subtitle ${idx + 1}`));
          }
        } catch (e) {
          // ignore
        }
      } else {
        // fall back to existing mp4 (keeps old behavior)
        v.src = 'https://media.w3.org/2010/05/sintel/trailer_hd.mp4';
      }

      if (isPlaying) {
        try { await v.play(); } catch (e) { /* play may be blocked */ }
      }
    }

    setup();

    return () => {
      if (hls) {
        hls.destroy();
        hls = null;
      }
      hlsRef.current = null;
    };
  }, [media]);

  const disableSubtitleTrack = (video: HTMLVideoElement) => {
    const tracks = video.textTracks || [];
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = 'disabled';
    }
  };

  const enableSubtitleTrack = (video: HTMLVideoElement) => {
    const tracks = video.textTracks || [];
    for (let i = 0; i < tracks.length; i++) {
      if (tracks[i].kind === 'subtitles') {
        tracks[i].mode = 'showing';
      }
    }
  };

  const selectAudioTrack = (index: number) => {
    const hls = hlsRef.current;
    if (!hls) return;
    if (index >= 0 && index < hls.audioTracks.length) {
      hls.audioTrack = index;
    }
  };

  const selectSubtitleTrack = (index: number) => {
    const v = videoRef.current;
    const hls = hlsRef.current;
    // Ensure video text tracks reflect the selected subtitle
    if (v && v.textTracks) {
      for (let i = 0; i < v.textTracks.length; i++) {
        v.textTracks[i].mode = i === index ? 'showing' : 'disabled';
      }
    }
    // Update HLS subtitle track if valid index
    if (hls && index >= 0 && index < (hls.subtitleTracks?.length ?? 0)) {
      hls.subtitleTrack = index;
    } else if (v) {
      // No valid subtitle – disable all tracks
      disableSubtitleTrack(v);
    }
  };

  useEffect(() => {
    if (audioTrackIndex >= 0) {
      selectAudioTrack(audioTrackIndex);
    }
  }, [audioTrackIndex]);

  useEffect(() => {
    if (subtitleTrackIndex >= 0) {
      selectSubtitleTrack(subtitleTrackIndex);
    } else {
      const v = videoRef.current;
      if (v) disableSubtitleTrack(v);
    }
  }, [subtitleTrackIndex]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    if (tvSettings.subtitle === 'Off') {
      disableSubtitleTrack(v);
    } else if (subtitleTrackIndex >= 0) {
      selectSubtitleTrack(subtitleTrackIndex);
    } else {
      enableSubtitleTrack(v);
    }
  }, [tvSettings.subtitle, subtitleUrls]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 0);
      setProgress(videoRef.current.currentTime / (videoRef.current.duration || 1));
    }
  };

  const updateAudioTrack = () => {
    const hls = hlsRef.current;
    if (!hls) return;
    if (audioTrackIndex >= 0 && audioTrackIndex < hls.audioTracks.length) {
      hls.audioTrack = audioTrackIndex;
    }
  };

  const handleRemote = useCallback((dir: Direction) => {
    resetInactivityTimer();

    if (activeZone === 'hidden') {
      if (dir === 'back') {
          onBack();
      } else {
          setActiveZone('controls');
          setControlsFocus('play');
      }
      return;
    }

    if (activeZone === 'controls') {
      if (controlsFocus === 'scrubber') {
        if (dir === 'left' || dir === 'right') {
          if (videoRef.current) {
            const delta = dir === 'left' ? -10 : 10;
            videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime + delta);
          }
        } else if (dir === 'up') {
          setActiveZone('hidden');
        } else if (dir === 'down') {
          setControlsFocus('play');
        } else if (dir === 'back') {
           setActiveZone('hidden');
        }
        return;
      }

      if (dir === 'left') {
        if (controlsFocus === 'settings') setControlsFocus('play');
      } else if (dir === 'right') {
        if (controlsFocus === 'play') setControlsFocus('settings');
      } else if (dir === 'up') {
        setControlsFocus('scrubber');
      } else if (dir === 'down') {
        // stay
      } else if (dir === 'select') {
        if (controlsFocus === 'play') {
          if (videoRef.current) {
            if (isPlaying) videoRef.current.pause();
            else videoRef.current.play();
            setIsPlaying(!isPlaying);
          }
        } else if (controlsFocus === 'settings') {
          setActiveZone('settings');
          setSettingsView('main');
          setSettingsFocusIdx(0);
        }
      } else if (dir === 'back') {
        setActiveZone('hidden');
      }
      return;
    }

    if (activeZone === 'settings') {
      if (dir === 'back') {
        if (settingsView === 'main') {
          setActiveZone('controls');
          setControlsFocus('settings');
        } else {
          setSettingsView('main');
          setSettingsFocusIdx(0);
        }
        return;
      }

      let listLength = 0;
      if (settingsView === 'main') listLength = 3;
      else if (settingsView === 'audio') listLength = Math.max(1, availableAudioTracks.length);
      else if (settingsView === 'subtitle') listLength = Math.max(1, availableSubtitleTracks.length + 1);
      else if (settingsView === 'subtitleSize') listLength = SUBTITLE_SIZES.length;

      if (dir === 'up') {
        setSettingsFocusIdx((prev) => Math.max(0, prev - 1));
      } else if (dir === 'down') {
        setSettingsFocusIdx((prev) => Math.min(listLength - 1, prev + 1));
      } else if (dir === 'left') {
         if (settingsView === 'main') {
             setActiveZone('controls');
             setControlsFocus('settings');
         } else {
             setSettingsView('main');
             setSettingsFocusIdx(0);
         }
      } else if (dir === 'right') {
        if (settingsView === 'main' && settingsFocusIdx === 0) {
            setSettingsView('audio');
            setSettingsFocusIdx(Math.min(audioTrackIndex, availableAudioTracks.length - 1));
        } else if (settingsView === 'main' && settingsFocusIdx === 1) {
            setSettingsView('subtitle');
            setSettingsFocusIdx(subtitleTrackIndex >= 0 ? subtitleTrackIndex + 1 : 0);
        } else if (settingsView === 'main' && settingsFocusIdx === 2) {
            setSettingsView('subtitleSize');
            setSettingsFocusIdx(0);
        }
      } else if (dir === 'select') {
        if (settingsView === 'main') {
          if (settingsFocusIdx === 0) setSettingsView('audio');
          if (settingsFocusIdx === 1) setSettingsView('subtitle');
          if (settingsFocusIdx === 2) setSettingsView('subtitleSize');
          setSettingsFocusIdx(0);
        } else if (settingsView === 'audio') {
          const selectedAudio = availableAudioTracks[settingsFocusIdx] || tvSettings.audio;
          setTvSettings(prev => ({ ...prev, audio: selectedAudio }));
          setAudioTrackIndex(settingsFocusIdx);
          setSettingsView('main');
          setSettingsFocusIdx(0);
        } else if (settingsView === 'subtitle') {
          const selection = settingsFocusIdx === 0 ? 'Off' : availableSubtitleTracks[settingsFocusIdx - 1] || 'Off';
          setTvSettings(prev => ({ ...prev, subtitle: selection }));
          setSubtitleTrackIndex(settingsFocusIdx === 0 ? -1 : settingsFocusIdx - 1);
          setSettingsView('main');
          setSettingsFocusIdx(1);
        } else if (settingsView === 'subtitleSize') {
          setTvSettings(prev => ({ ...prev, subtitleSize: SUBTITLE_SIZES[settingsFocusIdx] }));
          setSettingsView('main');
          setSettingsFocusIdx(2);
        }
      }
    }
  }, [activeZone, controlsFocus, settingsView, settingsFocusIdx, isPlaying, resetInactivityTimer, onBack]);

  useTVRemote(handleRemote);

  return (
    <div className="w-screen h-screen bg-black overflow-hidden relative font-sans text-white">
      {/* Base Layer: Engine */}
      <video
        ref={videoRef}
        className="tv-video-player w-full h-full object-contain absolute inset-0 bg-black"
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
        loop
        playsInline
        autoPlay
        controls={false}
      >
        {subtitleUrls.map((url, index) => (
          <track
            key={url}
            kind="subtitles"
            src={url}
            srcLang={`sub-${index + 1}`}
            label={`Subtitle ${index + 1}`}
            type="text/vtt"
            onLoad={() => {
              loadSubtitleFile(url, index);
            }}
            default={subtitleTrackIndex === index}
          />
        ))}
      </video>

      <style>
          {`
            .tv-video-player::cue {
              font-size: ${subtitleCueFontSize[tvSettings.subtitleSize]};
              background: rgba(0, 0, 0, 0.65);
              color: white;
              line-height: 1.4;
              text-shadow: 2px 2px 4px #000;
              font-family: 'Helvetica', 'Arial', sans-serif;
              padding: 0.25em 0.5em;
            }
          `}
      </style>

      <div 
        className="absolute inset-0 z-10" 
        onClick={() => {
            if(activeZone === 'hidden') {
                setActiveZone('controls');
                setControlsFocus('play');
            } else {
                if (videoRef.current) {
                  if (isPlaying) videoRef.current.pause();
                  else videoRef.current.play();
                  setIsPlaying(!isPlaying);
                }
            }
        }} 
      />
      
      {/* Overlay Layer: Controls */}
      <AnimatePresence>
        {(activeZone === 'controls' || activeZone === 'settings') && (
          <>
            {/* Header Title */}
            <motion.div
                initial={{ y: '-100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '-100%', opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black/80 to-transparent z-30 flex flex-col items-start px-12 pt-8 pointer-events-none"
            >
                <h1 className="text-3xl font-bold tracking-tight text-white drop-shadow-md">{media.title}</h1>
                <div className="mt-3 flex gap-4 text-sm text-gray-300">
                  <span className="px-3 py-1 rounded-full bg-black/50">Audio: {tvSettings.audio}</span>
                  <span className="px-3 py-1 rounded-full bg-black/50">Subtitles: {tvSettings.subtitle}</span>
                  <span className="px-3 py-1 rounded-full bg-black/50">Size: {tvSettings.subtitleSize}</span>
                </div>
            </motion.div>

            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black via-black/80 to-transparent z-30 flex flex-col justify-end px-12 pb-12 gap-6"
            >
              {/* Scrubber */}
              <div className="w-full flex flex-col gap-2">
                <div className="w-full flex items-center justify-center">
                  <motion.div
                    animate={{
                      scale: controlsFocus === 'scrubber' && activeZone === 'controls' ? 1.05 : 1,
                      boxShadow: controlsFocus === 'scrubber' && activeZone === 'controls' ? '0 0 0 2px white' : '0 0 0 0px transparent'
                    }}
                    className={`w-full h-2 bg-gray-600 rounded-full overflow-hidden transition-colors ${controlsFocus === 'scrubber' && activeZone === 'controls' ? 'bg-gray-400' : ''}`}
                  >
                    <div 
                      className="h-full bg-red-600 transition-all duration-300 ease-linear"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </motion.div>
                </div>
                <div className="flex justify-between text-sm font-medium text-gray-300 px-1">
                   <span>{formatTime(currentTime)}</span>
                   <div className="flex gap-2 text-gray-400">
                       <span className="text-white">-{formatTime(Math.max(0, duration - currentTime))}</span>
                       <span>/</span>
                       <span>{formatTime(duration)}</span>
                   </div>
                </div>
              </div>

              {/* Buttons Row */}
              <div className="flex items-center justify-center gap-16 relative h-16">
                <motion.div
                  animate={{
                    scale: controlsFocus === 'play' && activeZone === 'controls' ? 1.15 : 1,
                    boxShadow: controlsFocus === 'play' && activeZone === 'controls' ? '0 0 0 3px white' : '0 0 0 0px transparent'
                  }}
                  className={`w-16 h-16 rounded-full flex items-center justify-center ${controlsFocus === 'play' && activeZone === 'controls' ? 'bg-white text-black' : 'bg-gray-800/80 text-white'}`}
                >
                  {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                </motion.div>
                
                <motion.div
                   animate={{
                      scale: controlsFocus === 'settings' && activeZone === 'controls' ? 1.15 : 1,
                      boxShadow: controlsFocus === 'settings' && activeZone === 'controls' ? '0 0 0 3px white' : '0 0 0 0px transparent'
                    }}
                   className={`absolute right-0 w-14 h-14 rounded-full flex items-center justify-center ${controlsFocus === 'settings' && activeZone === 'controls' ? 'bg-white text-black' : 'bg-gray-800/80 text-white'}`}
                >
                    <Settings size={28} />
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Side Panel: Settings */}
      <AnimatePresence>
        {activeZone === 'settings' && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute top-0 right-0 bottom-0 w-96 bg-gray-900/95 backdrop-blur-md border-l border-gray-700/50 z-40 p-6 flex flex-col shadow-2xl"
          >
             <h2 className="text-2xl font-bold mb-8 tracking-tight">Settings</h2>
             
             {settingsView === 'main' && (
                 <div className="flex flex-col gap-3">
                     <SettingsRow 
                        label="Audio Track" 
                        value={tvSettings.audio} 
                        isFocused={settingsFocusIdx === 0} 
                     />
                     <SettingsRow 
                        label="Subtitles" 
                        value={tvSettings.subtitle} 
                        isFocused={settingsFocusIdx === 1} 
                     />
                     <SettingsRow 
                        label="Subtitle Size" 
                        value={tvSettings.subtitleSize} 
                        isFocused={settingsFocusIdx === 2} 
                     />
                 </div>
             )}

             {settingsView === 'audio' && (
                 <SettingsList 
                    title="Audio Tracks"
                    items={availableAudioTracks}
                    focusedIdx={settingsFocusIdx}
                    selectedValue={availableAudioTracks[audioTrackIndex] || tvSettings.audio}
                 />
             )}

             {settingsView === 'subtitle' && (
                 <SettingsList 
                    title="Subtitles"
                    items={['Off', ...availableSubtitleTracks]}
                    focusedIdx={settingsFocusIdx}
                    selectedValue={tvSettings.subtitle}
                 />
             )}

             {settingsView === 'subtitleSize' && (
                 <SettingsList 
                    title="Subtitle Size"
                    items={[...SUBTITLE_SIZES]}
                    focusedIdx={settingsFocusIdx}
                    selectedValue={tvSettings.subtitleSize}
                 />
             )}

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SettingsRow({ label, value, isFocused }: { label: string, value: string, isFocused: boolean }) {
    return (
        <motion.div 
            animate={{
                scale: isFocused ? 1.02 : 1,
                backgroundColor: isFocused ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.05)',
                color: isFocused ? '#000' : '#fff',
                borderColor: isFocused ? 'rgba(0,0,0,0.15)' : 'transparent',
            }}
            className="flex items-center justify-between px-4 py-4 rounded-xl cursor-default transition-all duration-150 border border-transparent"
        >
            <span className="font-medium">{label}</span>
            <div className="flex items-center gap-2">
                <span className={`text-sm ${isFocused ? 'text-gray-700' : 'text-gray-400'}`}>{value}</span>
                <ChevronRight size={18} className={isFocused ? 'text-black' : 'text-gray-500'} />
            </div>
        </motion.div>
    );
}

function SettingsList({ title, items, focusedIdx, selectedValue }: { title: string, items: string[], focusedIdx: number, selectedValue: string }) {
    return (
        <div className="flex flex-col h-full">
            <h3 className="text-gray-400 text-sm uppercase tracking-wider font-semibold mb-4">{title}</h3>
            <div className="flex flex-col gap-2 overflow-y-auto pb-8">
                {items.map((item, idx) => {
                    const isFocused = idx === focusedIdx;
                    const isSelected = item === selectedValue;
                    return (
                        <motion.div 
                            key={`${item}-${idx}`}
                            animate={{
                                scale: isFocused ? 1.02 : 1,
                                backgroundColor: isFocused ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.05)',
                                color: isFocused ? '#000' : '#fff',
                                borderColor: isFocused ? 'rgba(0,0,0,0.15)' : 'transparent',
                            }}
                            className="flex items-center justify-between px-4 py-4 rounded-xl cursor-default transition-all duration-150 border border-transparent"
                        >
                            <span className={`font-medium ${isSelected && !isFocused ? 'text-blue-500' : ''}`}>{item}</span>
                            {isSelected && <Check size={18} className={isFocused ? 'text-black' : 'text-blue-500'} />}
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
