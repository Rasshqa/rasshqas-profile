import { describe, expect, it } from 'vitest';
import {
  buildSpotifySearchUrl,
  getSpotifyEmbedHeight,
  parseSpotifyResource,
} from '../src/lib/spotify';
import {
  ContentValidationError,
  sanitizeContentSectionPayload,
} from '../src/lib/content-store';
import { DEFAULT_BASEMENT_PROFILE } from '../src/data/portfolio';

describe('parseSpotifyResource', () => {
  it('parses standard track, playlist, album, artist, episode, and show URLs', () => {
    const id = '0KzAbK6nItSqNh8q70tb0K';
    for (const type of ['track', 'playlist', 'album', 'artist', 'episode', 'show'] as const) {
      const parsed = parseSpotifyResource(`https://open.spotify.com/${type}/${id}?si=abc123`);
      expect(parsed).toEqual({
        type,
        id,
        canonicalUrl: `https://open.spotify.com/${type}/${id}`,
        embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
        uri: `spotify:${type}:${id}`,
      });
    }
  });

  it('parses localized /intl-id, /embed, legacy /user/<name>/playlist, and spotify: URIs', () => {
    const trackId = '6S3JlDAGk3uu3NtZbPnuhS';
    const playlistId = '37i9dQZF1DXcBWIGoYBM5M';

    expect(parseSpotifyResource(`https://open.spotify.com/intl-id/track/${trackId}?si=xyz`)).toEqual({
      type: 'track',
      id: trackId,
      canonicalUrl: `https://open.spotify.com/track/${trackId}`,
      embedUrl: `https://open.spotify.com/embed/track/${trackId}?utm_source=generator&theme=0`,
      uri: `spotify:track:${trackId}`,
    });

    expect(parseSpotifyResource(`https://open.spotify.com/embed/playlist/${playlistId}`)).toEqual({
      type: 'playlist',
      id: playlistId,
      canonicalUrl: `https://open.spotify.com/playlist/${playlistId}`,
      embedUrl: `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`,
      uri: `spotify:playlist:${playlistId}`,
    });

    expect(
      parseSpotifyResource(`https://open.spotify.com/user/rashqa/playlist/${playlistId}?si=123`),
    ).toMatchObject({
      type: 'playlist',
      id: playlistId,
      canonicalUrl: `https://open.spotify.com/playlist/${playlistId}`,
    });

    expect(parseSpotifyResource(`spotify:track:${trackId}`)).toMatchObject({
      type: 'track',
      id: trackId,
      canonicalUrl: `https://open.spotify.com/track/${trackId}`,
    });
  });

  it('extracts src safely from pasted Spotify iframe snippets and discards raw HTML', () => {
    const playlistId = '37i9dQZF1DXcBWIGoYBM5M';
    const snippet = `<iframe src="https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator" width="100%" height="352" onload="alert(1)"></iframe>`;
    const parsed = parseSpotifyResource(snippet);
    expect(parsed).toEqual({
      type: 'playlist',
      id: playlistId,
      canonicalUrl: `https://open.spotify.com/playlist/${playlistId}`,
      embedUrl: `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`,
      uri: `spotify:playlist:${playlistId}`,
    });
  });

  it('rejects non-Spotify hosts, dangerous protocols, and malformed IDs', () => {
    expect(parseSpotifyResource('')).toBeNull();
    expect(parseSpotifyResource('   ')).toBeNull();
    expect(parseSpotifyResource(null)).toBeNull();
    expect(parseSpotifyResource('https://evil.com/track/0KzAbK6nItSqNh8q70tb0K')).toBeNull();
    expect(
      parseSpotifyResource('https://open.spotify.com.evil.com/track/0KzAbK6nItSqNh8q70tb0K'),
    ).toBeNull();
    expect(parseSpotifyResource('javascript:alert(1)')).toBeNull();
    expect(parseSpotifyResource('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(parseSpotifyResource('https://open.spotify.com/track/too-short')).toBeNull();
    expect(parseSpotifyResource('https://open.spotify.com/search/pixies')).toBeNull();
    expect(parseSpotifyResource('spotify:track:not22chars')).toBeNull();
    expect(parseSpotifyResource('<iframe>no src</iframe>')).toBeNull();
  });
});

describe('Spotify helpers', () => {
  it('returns proper embed heights by entity type', () => {
    expect(getSpotifyEmbedHeight('track')).toBe(152);
    expect(getSpotifyEmbedHeight('episode')).toBe(152);
    expect(getSpotifyEmbedHeight('playlist')).toBe(352);
    expect(getSpotifyEmbedHeight('album')).toBe(352);
    expect(getSpotifyEmbedHeight('artist')).toBe(352);
    expect(getSpotifyEmbedHeight('show')).toBe(352);
  });

  it('builds encoded Spotify search URLs', () => {
    expect(buildSpotifySearchUrl('Where Is My Mind?', 'Pixies')).toBe(
      'https://open.spotify.com/search/Where%20Is%20My%20Mind%3F%20Pixies',
    );
  });
});

describe('sanitizeContentSectionPayload (basement Spotify fields)', () => {
  it('canonicalizes valid spotifyPlaylistUrl and track spotifyUrl values', () => {
    const result = sanitizeContentSectionPayload(
      'basement',
      {
        ...DEFAULT_BASEMENT_PROFILE,
        spotifyPlaylistUrl:
          'https://open.spotify.com/intl-id/playlist/37i9dQZF1DXcBWIGoYBM5M?si=test',
        playlistTracks: [
          {
            title: 'Baby Blue',
            artist: 'Badfinger',
            spotifyUrl: 'spotify:track:6S3JlDAGk3uu3NtZbPnuhS',
          },
        ],
      },
      { strict: true },
    );

    expect(result.spotifyPlaylistUrl).toBe(
      'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
    );
    expect(result.playlistTracks).toEqual([
      {
        title: 'Baby Blue',
        artist: 'Badfinger',
        spotifyUrl: 'https://open.spotify.com/track/6S3JlDAGk3uu3NtZbPnuhS',
      },
    ]);
  });

  it('throws ContentValidationError in strict mode for invalid Spotify URLs', () => {
    expect(() =>
      sanitizeContentSectionPayload(
        'basement',
        {
          ...DEFAULT_BASEMENT_PROFILE,
          spotifyPlaylistUrl: 'https://evil.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
        },
        { strict: true },
      ),
    ).toThrow(ContentValidationError);

    expect(() =>
      sanitizeContentSectionPayload(
        'basement',
        {
          ...DEFAULT_BASEMENT_PROFILE,
          playlistTracks: [
            { title: 'Test', artist: 'Artist', spotifyUrl: 'https://example.com/nope' },
          ],
        },
        { strict: true },
      ),
    ).toThrow(ContentValidationError);
  });

  it('drops invalid Spotify URLs to null in relaxed mode', () => {
    const result = sanitizeContentSectionPayload(
      'basement',
      {
        ...DEFAULT_BASEMENT_PROFILE,
        spotifyPlaylistUrl: 'https://evil.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
        playlistTracks: [
          { title: 'Test', artist: 'Artist', spotifyUrl: 'not-a-spotify-url' },
        ],
      },
      { strict: false },
    );

    expect(result.spotifyPlaylistUrl).toBeNull();
    expect(result.playlistTracks[0].spotifyUrl).toBeNull();
  });

  it('backfills default verified Spotify track URLs when legacy tracks omit spotifyUrl', () => {
    const result = sanitizeContentSectionPayload(
      'basement',
      {
        ...DEFAULT_BASEMENT_PROFILE,
        playlistTracks: [
          { title: 'Where Is My Mind?', artist: 'Pixies' },
          { title: 'Baby Blue', artist: 'Badfinger', spotifyUrl: null },
        ],
      },
      { strict: false },
    );

    expect(result.playlistTracks[0].spotifyUrl).toBe(
      'https://open.spotify.com/track/0KzAbK6nItSqNh8q70tb0K',
    );
    expect(result.playlistTracks[1].spotifyUrl).toBeNull();
  });
});
