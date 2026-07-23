export type MediaType = 'movie' | 'series';

export interface Media {
  id: string;
  tmdb_id: number;
  title: string;
  type: MediaType;
  poster_url: string;
}

export interface TMDBResult {
  id: number;
  title: string;
  release_year: string;
  poster_url: string;
}

export interface TMDBEpisode {
  id: number;
  episode_number: number;
  season_number: number;
  title: string;
}

export interface EpisodeMapping {
  tmdb_episode_id: number;
  local_file_path: string;
  season_number: number;
  episode_number: number;
}

export interface AvailableMediaFile {
  name: string;
  path: string;
  folder: string;
}
