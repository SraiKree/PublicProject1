import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { LIBRARY_STATUS } from "@/lib/constants";
import { jsonError } from "@/lib/http";
import {
  createUnknownBatches,
  ensureAppUser,
  getProgressState,
  linkKnownTracksToUser,
  partitionKnownAndUnknownTracks,
  updateLibraryStatus,
} from "@/lib/library";
import { sendUnknownTrackBatchToN8n } from "@/lib/n8n";
import {
  fetchAllSavedTracks,
  fetchSpotifyCurrentUser,
} from "@/lib/spotify";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  let userId = null;
  try {
    const { user, spotifyAccessToken } = await requireAuthContext();
    userId = user.id;
    const adminClient = getSupabaseAdminClient();

    const spotifyUser = await fetchSpotifyCurrentUser(spotifyAccessToken);
    await ensureAppUser({
      adminClient,
      authUserId: user.id,
      spotifyUserId: spotifyUser.id,
    });

    const savedTracks = await fetchAllSavedTracks(spotifyAccessToken);
    await updateLibraryStatus({
      adminClient,
      userId: user.id,
      totalTracks: savedTracks.length,
      processedTracks: 0,
      state:
        savedTracks.length > 0 ? LIBRARY_STATUS.IMPORTING : LIBRARY_STATUS.COMPLETE,
    });

    const { knownLinks, unknownTracks } = await partitionKnownAndUnknownTracks({
      adminClient,
      tracks: savedTracks,
    });

    await linkKnownTracksToUser({
      adminClient,
      userId: user.id,
      knownLinks,
    });

    if (unknownTracks.length > 0) {
      const importId = randomUUID();
      const batches = createUnknownBatches(unknownTracks);

      for (const batch of batches) {
        await sendUnknownTrackBatchToN8n({
          userId: user.id,
          importId,
          totalTracks: savedTracks.length,
          batch,
        });
      }
    }

    await updateLibraryStatus({
      adminClient,
      userId: user.id,
      totalTracks: savedTracks.length,
      processedTracks: knownLinks.length,
      state: getProgressState(savedTracks.length, unknownTracks.length),
    });

    return NextResponse.json({
      total_tracks: savedTracks.length,
      known_tracks: knownLinks.length,
      unknown_tracks: unknownTracks.length,
      status:
        unknownTracks.length > 0 ? LIBRARY_STATUS.ENRICHING : LIBRARY_STATUS.COMPLETE,
    });
  } catch (error) {
    if (userId) {
      try {
        const adminClient = getSupabaseAdminClient();
        await updateLibraryStatus({
          adminClient,
          userId,
          totalTracks: 0,
          processedTracks: 0,
          state: LIBRARY_STATUS.ERROR,
          lastError: error.message,
        });
      } catch {
        // Ignore status write failures in error path.
      }
    }

    return jsonError(error, "Library import failed");
  }
}
