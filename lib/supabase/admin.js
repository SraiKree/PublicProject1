import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env.public";
import { getServerEnv } from "@/lib/env.server";

let adminClient;

export function getSupabaseAdminClient() {
  if (!adminClient) {
    const publicEnv = getPublicEnv();
    const serverEnv = getServerEnv();
    adminClient = createClient(
      publicEnv.NEXT_PUBLIC_SUPABASE_URL,
      serverEnv.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }

  return adminClient;
}
