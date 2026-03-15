import { LIBRARY_STATUS, UNKNOWN_TRACK_BATCH_SIZE } from "@/lib/constants";
import { chunkArray } from "@/lib/utils";

export async function ensureAppUser({ adminClient, authUserId, spotifyUserId }) {
  const { error } = await adminClient.from("users").upsert(
    {
      id: authUserId,
      spotify_id: spotifyUserId,
    },
    {
      onConflict: "id",
    },
  );

  if (error) {
    throw new Error(`Failed to upsert user profile: ${error.message}`);
  }
}

export async function updateLibraryStatus({
  adminClient,
  userId,
  totalTracks,
  processedTracks,
  state,
  lastError = null,
}) {
  const { error } = await adminClient.from("library_status").upsert(
    {
      user_id: userId,
      total_tracks: totalTracks,
      processed_tracks: processedTracks,
      state,
      last_error: lastError,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "user_id",
    },
  );

  if (error) {
    throw new Error(`Failed to update library status: ${error.message}`);
  }
}

export async function partitionKnownAndUnknownTracks({ adminClient, tracks }) {
  const isrcs = [...new Set(tracks.map((track) => track.isrc).filter(Boolean))];
  const spotifyIds = [...new Set(tracks.map((track) => track.spotify_id).filter(Boolean))];

  const knownByIsrc = new Map();
  const knownBySpotify = new Map();

  for (const isrcChunk of chunkArray(isrcs, 500)) {
    const { data, error } = await adminClient
      .from("tracks")
      .select("id,isrc,spotify_id")
      .in("isrc", isrcChunk);

    if (error) {
      throw new Error(`Failed querying known tracks by ISRC: ${error.message}`);
    }

    for (const track of data ?? []) {
      if (track.isrc) knownByIsrc.set(track.isrc, track.id);
      if (track.spotify_id) knownBySpotify.set(track.spotify_id, track.id);
    }
  }

  for (const spotifyChunk of chunkArray(spotifyIds, 500)) {
    const { data, error } = await adminClient
      .from("tracks")
      .select("id,isrc,spotify_id")
      .in("spotify_id", spotifyChunk);

    if (error) {
      throw new Error(`Failed querying known tracks by Spotify id: ${error.message}`);
    }

    for (const track of data ?? []) {
      if (track.isrc) knownByIsrc.set(track.isrc, track.id);
      if (track.spotify_id) knownBySpotify.set(track.spotify_id, track.id);
    }
  }

  const knownLinks = [];
  const unknownTracks = [];

  for (const track of tracks) {
    const knownTrackId = (track.isrc && knownByIsrc.get(track.isrc)) || knownBySpotify.get(track.spotify_id);

    if (knownTrackId) {
      knownLinks.push({
        track_id: knownTrackId,
      });
    } else {
      unknownTracks.push(track);
    }
  }

  return {
    knownLinks,
    unknownTracks,
  };
}

export async function linkKnownTracksToUser({ adminClient, userId, knownLinks }) {
  if (!knownLinks.length) return;

  const rows = knownLinks.map((item) => ({
    user_id: userId,
    track_id: item.track_id,
    added_at: new Date().toISOString(),
  }));

  const { error } = await adminClient.from("user_tracks").upsert(rows, {
    onConflict: "user_id,track_id",
    ignoreDuplicates: true,
  });

  if (error) {
    throw new Error(`Failed to link known tracks to user: ${error.message}`);
  }
}

export function createUnknownBatches(unknownTracks) {
  return chunkArray(unknownTracks, UNKNOWN_TRACK_BATCH_SIZE);
}

export function getProgressState(totalTracks, unknownTracksCount) {
  if (totalTracks === 0) return LIBRARY_STATUS.COMPLETE;
  if (unknownTracksCount > 0) return LIBRARY_STATUS.ENRICHING;
  return LIBRARY_STATUS.COMPLETE;
}
