import { HttpError } from "@/lib/http";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireAuthContext() {
  const supabase = await createSupabaseServerClient();

  const [{ data: userData, error: userError }, { data: sessionData }] =
    await Promise.all([supabase.auth.getUser(), supabase.auth.getSession()]);

  if (userError || !userData.user) {
    throw new HttpError(401, "You must be logged in.");
  }

  const spotifyAccessToken = sessionData.session?.provider_token;
  if (!spotifyAccessToken) {
    throw new HttpError(
      401,
      "Spotify access token unavailable. Please reconnect your account.",
    );
  }

  return {
    user: userData.user,
    spotifyAccessToken,
    supabase,
  };
}
