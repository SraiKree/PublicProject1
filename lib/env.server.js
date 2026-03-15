import { z } from "zod";
import { getPublicEnv } from "@/lib/env.public";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SPOTIFY_CLIENT_ID: z.string().min(1),
  SPOTIFY_CLIENT_SECRET: z.string().min(1),
  N8N_ENRICH_WEBHOOK_URL: z.string().url(),
});

let cachedServerEnv = null;

export function getServerEnv() {
  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SPOTIFY_CLIENT_ID: process.env.SPOTIFY_CLIENT_ID,
    SPOTIFY_CLIENT_SECRET: process.env.SPOTIFY_CLIENT_SECRET,
    N8N_ENRICH_WEBHOOK_URL: process.env.N8N_ENRICH_WEBHOOK_URL,
  });

  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment variables: ${message}`);
  }

  cachedServerEnv = {
    ...getPublicEnv(),
    ...parsed.data,
  };
  return cachedServerEnv;
}
