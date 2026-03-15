import { NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { querySearchRequestSchema } from "@/lib/contracts";
import { jsonError } from "@/lib/http";
import { searchUserTracks } from "@/lib/query";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request) {
  try {
    const { user } = await requireAuthContext();
    const body = await request.json();
    const { filters } = querySearchRequestSchema.parse(body);
    const adminClient = getSupabaseAdminClient();

    const tracks = await searchUserTracks({
      adminClient,
      userId: user.id,
      filters,
    });

    return NextResponse.json({
      count: tracks.length,
      tracks,
    });
  } catch (error) {
    return jsonError(error, "Track search failed");
  }
}
