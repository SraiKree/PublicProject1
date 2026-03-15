import { NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { LIBRARY_STATUS } from "@/lib/constants";
import { jsonError } from "@/lib/http";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user } = await requireAuthContext();
    const adminClient = getSupabaseAdminClient();

    const { data, error } = await adminClient
      .from("library_status")
      .select("total_tracks,processed_tracks,state,last_error,updated_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch library status: ${error.message}`);
    }

    const totalTracks = data?.total_tracks ?? 0;
    const processedTracks = data?.processed_tracks ?? 0;
    const percentComplete =
      totalTracks > 0 ? Math.min(100, Math.round((processedTracks / totalTracks) * 100)) : 0;

    return NextResponse.json({
      total_tracks: totalTracks,
      processed_tracks: processedTracks,
      percent_complete: percentComplete,
      state: data?.state ?? LIBRARY_STATUS.IDLE,
      last_error: data?.last_error ?? null,
      updated_at: data?.updated_at ?? null,
    });
  } catch (error) {
    return jsonError(error, "Unable to retrieve library status");
  }
}
