import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_BASE as string) || '/api';
const MEDIA_BASE = (import.meta.env.VITE_MEDIA_BASE as string) || '';
console.log('[DEBUG] API_BASE (axios) =', API_BASE);
export const apiClient = axios.create({ baseURL: API_BASE });

function basename(p: string) {
  if (!p) return '';
  return p.replace(/\\/g, '/').split('/').pop() || '';
}

export async function fetchMediaList(): Promise<Media[]> {
  const res = await fetch(`${API_BASE}/admin/media`);
  if (!res.ok) throw new Error('Failed to fetch media list');
  const data = await res.json();
  return (data || []).map((m: any) => {
    const posterBasename = basename(m.poster_path || m.poster_path);
    const backdropBasename = basename(m.backdrop_path || m.backdrop_path);
    const hlsUrl = m.hls_ready ? `${MEDIA_BASE}/media/${m.id}/playlist.m3u8` : undefined;
    // guess a subtitle file; TV player will probe availability
    const subtitleGuess = m.hls_ready ? `${MEDIA_BASE}/media/${m.id}/playlist0.vtt` : null;

    return ({
      id: m.id,
      title: m.title,
      description: m.overview || '',
      backgroundImage: backdropBasename ? `${MEDIA_BASE}/images/${backdropBasename}` : '',
      posterImage: posterBasename ? `${MEDIA_BASE}/images/${posterBasename}` : '',
      year: m.release_year ? String(m.release_year) : '',
      rating: m.rating !== undefined ? String(m.rating) : 'NR',
      type: (m.type || '').toLowerCase() === 'series' ? 'series' : 'movie',
      hlsUrl,
      subtitleUrl: subtitleGuess,
    } as Media);
  });
}
