import {
  SPOTIFY_ADD_TRACK_BATCH_SIZE,
  UNKNOWN_TRACK_BATCH_SIZE,
} from "@/lib/constants";
import { chunkArray } from "@/lib/utils";

const SPOTIFY_API_BASE = "https://api.spotify.com/v1";

async function spotifyRequest(path, accessToken, init = {}) {
  const url = path.startsWith("http") ? path : `${SPOTIFY_API_BASE}${path}`;

  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Spotify API request failed (${response.status}): ${errorText}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function normalizeSavedTrack(item) {
  const track = item.track;
  const releaseDate = track?.album?.release_date;
  const releaseYear = releaseDate ? Number.parseInt(releaseDate.slice(0, 4), 10) : null;

  return {
    spotify_id: track?.id ?? null,
    isrc: track?.external_ids?.isrc ?? null,
    title: track?.name ?? "Unknown",
    artist: track?.artists?.map((artist) => artist.name).join(", ") ?? "Unknown",
    album: track?.album?.name ?? null,
    year: Number.isFinite(releaseYear) ? releaseYear : null,
    artist_spotify_id: track?.artists?.[0]?.id ?? null,
    added_at: item.added_at ?? null,
  };
}

export async function fetchSpotifyCurrentUser(accessToken) {
  return spotifyRequest("/me", accessToken);
}

export async function fetchAllSavedTracks(accessToken) {
  let nextPath = `/me/tracks?limit=${UNKNOWN_TRACK_BATCH_SIZE}`;
  const normalized = [];

  while (nextPath) {
    const page = await spotifyRequest(nextPath, accessToken);
    normalized.push(...page.items.map(normalizeSavedTrack).filter((track) => track.spotify_id));
    nextPath = page.next ? page.next.replace(SPOTIFY_API_BASE, "") : null;
  }

  return normalized;
}

export async function createSpotifyPlaylist({
  accessToken,
  spotifyUserId,
  name,
  description,
  isPublic,
}) {
  return spotifyRequest(`/users/${spotifyUserId}/playlists`, accessToken, {
    method: "POST",
    body: JSON.stringify({
      name,
      description,
      public: isPublic,
    }),
  });
}

export async function addTracksToSpotifyPlaylist({
  accessToken,
  playlistId,
  spotifyTrackIds,
}) {
  const chunks = chunkArray(spotifyTrackIds, SPOTIFY_ADD_TRACK_BATCH_SIZE);

  for (const trackChunk of chunks) {
    await spotifyRequest(`/playlists/${playlistId}/tracks`, accessToken, {
      method: "POST",
      body: JSON.stringify({
        uris: trackChunk.map((trackId) => `spotify:track:${trackId}`),
      }),
    });
  }
}
