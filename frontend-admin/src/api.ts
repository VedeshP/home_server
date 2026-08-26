import { Media, TMDBResult, TMDBEpisode, EpisodeMapping, AvailableMediaFile } from './types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
const API_ROOT_URL = API_BASE_URL === '/api' ? '' : API_BASE_URL.replace(/\/api$/, '');
const PUBLIC_IMAGE_BASE_URL = (import.meta.env.VITE_IMAGE_BASE_URL ?? `https://${window.location.hostname}`).replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let detail: unknown = await response.text();
    try {
      detail = JSON.parse(detail as string);
    } catch {
      // ignore invalid JSON
    }

    const message = typeof detail === 'string'
      ? detail
      : detail && typeof detail === 'object' && 'detail' in detail
        ? String((detail as { detail?: unknown }).detail)
        : 'Request failed';

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function normalizeMedia(item: any): Media {
  const type = String(item.type ?? '').toLowerCase();

  return {
    id: item.id,
    tmdb_id: item.tmdb_id,
    title: item.title,
    type: type === 'series' || type === 'tv' ? 'series' : 'movie',
    poster_url: normalizePosterUrl(item.poster_url ?? item.poster_path),
  };
}

function normalizePosterUrl(value?: string | null): string {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;

  const normalized = String(value).replace(/\\/g, '/');
  const fileName = normalized.split('/').pop();
  if (!fileName) return '';

  return `${PUBLIC_IMAGE_BASE_URL}/images/${encodeURIComponent(fileName)}`;
}

function normalizeTMDBResult(item: any): TMDBResult {
  return {
    id: item.tmdb_id,
    title: item.title,
    release_year: item.release_year ? String(item.release_year) : '',
    poster_url: normalizePosterUrl(item.poster_url),
  };
}

function normalizeTMDBEpisode(item: any): TMDBEpisode {
  return {
    id: item.id,
    episode_number: item.episode_number,
    season_number: item.season_number,
    title: item.name || item.title || `Episode ${item.episode_number}`,
  };
}

export const api = {
  getMedia: async (): Promise<Media[]> => {
    const data = await request<any[]>('/admin/media');
    return data.map(normalizeMedia);
  },

  deleteMedia: async (media_id: string): Promise<void> => {
    await request(`/admin/media/${media_id}`, { method: 'DELETE' });
  },

  retranscodeMedia: async (media_id: string): Promise<void> => {
    await request(`/admin/media/${media_id}/retranscode`, { method: 'POST' });
  },

  searchTMDB: async (query: string, type: 'movie' | 'series'): Promise<TMDBResult[]> => {
    if (!query.trim()) return [];

    const data = await request<any[]>(`/admin/search?query=${encodeURIComponent(query)}&type=${type}`);
    return data.map(normalizeTMDBResult);
  },

  listAvailableFiles: async (type: 'movie' | 'series' = 'movie'): Promise<AvailableMediaFile[]> => {
    const data = await request<any[]>(`/admin/files?type=${type}`);
    return data.map((item) => ({
      name: item.name,
      path: item.path,
      folder: item.folder,
    }));
  },

  ingestMovie: async (tmdb_id: number, local_file_path: string, direct?: boolean): Promise<void> => {
    await request('/admin/ingest/movie', {
      method: 'POST',
      body: JSON.stringify({ tmdb_id, file_path: local_file_path, ...(direct !== undefined ? { direct } : {}) }),
    });
  },

  manualIngestMovie: async (
    title: string,
    release_year: number,
    overview: string,
    poster_url: string,
    backdrop_url: string,
    local_file_path: string,
    direct?: boolean
  ): Promise<void> => {
    await request('/admin/ingest/manual-movie', {
      method: 'POST',
      body: JSON.stringify({
        title,
        release_year,
        overview,
        poster_url,
        backdrop_url,
        file_path: local_file_path,
        ...(direct !== undefined ? { direct } : {})
      }),
    });
  },

  manualIngestSeries: async (
    title: string,
    release_year: number,
    overview: string,
    poster_url: string,
    backdrop_url: string
  ): Promise<Media> => {
    return request<Media>('/admin/ingest/manual-series', {
      method: 'POST',
      body: JSON.stringify({
        title,
        release_year,
        overview,
        poster_url,
        backdrop_url
      }),
    });
  },

  ingestSeriesBase: async (tmdb_id: number): Promise<Media> => {
    const data = await request<any>('/admin/ingest/series', {
      method: 'POST',
      body: JSON.stringify({ tmdb_id }),
    });
    return normalizeMedia(data);
  },

  getTMDBSeason: async (tmdb_id: number, season_number: number): Promise<TMDBEpisode[]> => {
    const data = await request<any>(`/admin/tmdb/${tmdb_id}/season/${season_number}`);
    const episodes = data.episodes ?? [];
    return episodes.map(normalizeTMDBEpisode);
  },

  bulkMapEpisodes: async (media_id: string, mappings: any[], direct: boolean): Promise<any> => {
    // mappings format for the backend: {'S01E01': 'path/to/file.mkv'}
    const mappingDict: Record<string, string> = {};
    mappings.forEach(m => {
      const s = String(m.season_number).padStart(2, '0');
      const e = String(m.episode_number).padStart(2, '0');
      mappingDict[`S${s}E${e}`] = m.local_file_path;
    });

    return request<any>(`/admin/series/${media_id}/episodes/bulk-map`, {
      method: 'POST',
      body: JSON.stringify({ mapping: mappingDict, direct }),
    });
  },
};
