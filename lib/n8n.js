import { getServerEnv } from "@/lib/env.server";

export async function sendUnknownTrackBatchToN8n({
  userId,
  importId,
  totalTracks,
  batch,
}) {
  const env = getServerEnv();
  const response = await fetch(env.N8N_ENRICH_WEBHOOK_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: userId,
      import_id: importId,
      total_tracks: totalTracks,
      unknown_tracks: batch,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `n8n enrichment webhook failed (${response.status}): ${text || "unknown error"}`,
    );
  }
}
