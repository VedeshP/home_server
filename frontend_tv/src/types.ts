export type ActiveZone = 'hidden' | 'controls' | 'settings';
export type ControlId = 'play' | 'scrubber' | 'settings';

export interface TVSettings {
  audio: string;
  subtitle: string;
  subtitleSize: 'Small' | 'Medium' | 'Large';
}

export type Direction = 'up' | 'down' | 'left' | 'right' | 'select' | 'back';

export interface Media {
  id: string;
  title: string;
  description: string;
  backgroundImage: string;
  posterImage: string;
  year: string;
  rating: string;
  type: 'movie' | 'series';
  // Optional runtime fields populated from API
  hlsUrl?: string;
  raw_url?: string; // Direct play URL for raw MKV (matches backend)
  subtitleUrl?: string | null;
}

export interface Episode {
  id: string;
  title: string;
  number: number;
  thumbnail: string;
  synopsis: string;
  progress: number;
}

export interface Season {
  id: string;
  title: string;
  episodes: Episode[];
}
