import { DEFAULT_QUERY_LIMIT } from "@/lib/constants";

function toRpcRange(range) {
  if (!range) return { min: null, max: null };
  return {
    min: typeof range.min === "number" ? range.min : null,
    max: typeof range.max === "number" ? range.max : null,
  };
}

function sanitizeStringArray(values) {
  if (!values?.length) return null;
  const cleaned = values
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return cleaned.length ? cleaned : null;
}

export function filtersToRpcParams({ userId, filters }) {
  const bpm = toRpcRange(filters.bpm);
  const energy = toRpcRange(filters.energy);
  const danceability = toRpcRange(filters.danceability);
  const valence = toRpcRange(filters.valence);
  const year = toRpcRange(filters.year);
  const limit =
    typeof filters.limit === "number"
      ? Math.min(Math.max(filters.limit, 1), DEFAULT_QUERY_LIMIT)
      : DEFAULT_QUERY_LIMIT;

  return {
    p_user_id: userId,
    p_genres: sanitizeStringArray(filters.genres),
    p_languages: sanitizeStringArray(filters.languages),
    p_bpm_min: bpm.min,
    p_bpm_max: bpm.max,
    p_energy_min: energy.min,
    p_energy_max: energy.max,
    p_danceability_min: danceability.min,
    p_danceability_max: danceability.max,
    p_valence_min: valence.min,
    p_valence_max: valence.max,
    p_year_min: year.min,
    p_year_max: year.max,
    p_limit: limit,
  };
}

export async function searchUserTracks({ adminClient, userId, filters }) {
  const rpcParams = filtersToRpcParams({ userId, filters });
  const { data, error } = await adminClient.rpc("search_user_tracks", rpcParams);

  if (error) {
    throw new Error(`Failed to execute track search: ${error.message}`);
  }

  return data ?? [];
}

export async function ensureTrackIdsBelongToUser({ adminClient, userId, trackIds }) {
  if (!trackIds.length) return [];

  const { data, error } = await adminClient
    .from("user_tracks")
    .select("track:tracks!inner(spotify_id)")
    .eq("user_id", userId)
    .in("tracks.spotify_id", trackIds);

  if (error) {
    throw new Error(`Failed validating selected tracks: ${error.message}`);
  }

  const allowed = new Set();
  for (const row of data ?? []) {
    const spotifyId = row.track?.spotify_id;
    if (spotifyId) allowed.add(spotifyId);
  }

  return [...allowed];
}
