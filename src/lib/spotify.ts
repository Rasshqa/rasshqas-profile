export type SpotifyEntityType =
  | 'track'
  | 'playlist'
  | 'album'
  | 'artist'
  | 'episode'
  | 'show';

export interface SpotifyResource {
  type: SpotifyEntityType;
  id: string;
  canonicalUrl: string;
  embedUrl: string;
  uri: string;
}

const SPOTIFY_ENTITY_TYPES = new Set<string>([
  'track',
  'playlist',
  'album',
  'artist',
  'episode',
  'show',
]);

const SPOTIFY_ID_RE = /^[A-Za-z0-9]{22}$/;
const SPOTIFY_URI_RE =
  /^spotify:(track|playlist|album|artist|episode|show):([A-Za-z0-9]{22})$/;
const IFRAME_SRC_RE = /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/i;
const INTL_SEGMENT_RE = /^intl-[a-z]{2}(?:-[a-z]{2})?$/i;

function buildResource(type: SpotifyEntityType, id: string): SpotifyResource {
  return {
    type,
    id,
    canonicalUrl: `https://open.spotify.com/${type}/${id}`,
    embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
    uri: `spotify:${type}:${id}`,
  };
}

export function parseSpotifyResource(raw: unknown): SpotifyResource | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const uriMatch = SPOTIFY_URI_RE.exec(trimmed);
  if (uriMatch) {
    return buildResource(uriMatch[1] as SpotifyEntityType, uriMatch[2]);
  }

  let candidate = trimmed;
  if (candidate.toLowerCase().includes('<iframe')) {
    const srcMatch = IFRAME_SRC_RE.exec(candidate);
    if (!srcMatch) return null;
    candidate = srcMatch[1].trim();
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  if (parsed.hostname.toLowerCase() !== 'open.spotify.com') {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  let idx = 0;

  if (segments[idx] && INTL_SEGMENT_RE.test(segments[idx])) {
    idx += 1;
  }
  if (segments[idx]?.toLowerCase() === 'embed') {
    idx += 1;
  }
  if (segments[idx]?.toLowerCase() === 'user' && segments.length - idx >= 4) {
    idx += 2;
  }

  const remaining = segments.slice(idx);
  if (remaining.length !== 2) return null;

  const [rawType, rawId] = remaining;
  const type = rawType.toLowerCase();
  if (!SPOTIFY_ENTITY_TYPES.has(type) || !SPOTIFY_ID_RE.test(rawId)) {
    return null;
  }

  return buildResource(type as SpotifyEntityType, rawId);
}

export function getSpotifyEmbedHeight(type: SpotifyEntityType): number {
  return type === 'track' || type === 'episode' ? 152 : 352;
}

export function buildSpotifySearchUrl(title: string, artist: string): string {
  const query = `${title} ${artist}`.trim();
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
}
