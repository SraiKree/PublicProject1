"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const POLL_INTERVAL_MS = 4000;

export default function LibraryStatusPage() {
  const router = useRouter();
  const [status, setStatus] = useState({
    total_tracks: 0,
    processed_tracks: 0,
    percent_complete: 0,
    state: "idle",
    last_error: null,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    let intervalId;

    async function loadStatus() {
      const response = await fetch("/api/library/status", { cache: "no-store" });
      const payload = await response.json();

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to load status.");
      }

      setStatus(payload);
    }

    loadStatus().catch((cause) => {
      setError(cause.message ?? "Unable to load status.");
    });

    intervalId = window.setInterval(() => {
      loadStatus().catch((cause) => {
        setError(cause.message ?? "Unable to load status.");
      });
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [router]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header>
        <h1 className="text-3xl font-semibold">Library Status</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Polling every 4 seconds to show ingestion and enrichment progress.
        </p>
      </header>

      {error ? (
        <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <section className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <div className="grid gap-2 text-sm">
          <p>
            State: <strong>{status.state}</strong>
          </p>
          <p>
            Processed tracks:{" "}
            <strong>
              {status.processed_tracks} / {status.total_tracks}
            </strong>
          </p>
          <p>
            Progress: <strong>{status.percent_complete}%</strong>
          </p>
          {status.last_error ? (
            <p className="text-red-600 dark:text-red-400">Error: {status.last_error}</p>
          ) : null}
        </div>

        <div className="mt-4 h-3 w-full rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className="h-3 rounded-full bg-emerald-500 transition-all"
            style={{ width: `${Math.min(100, Math.max(0, status.percent_complete))}%` }}
          />
        </div>
      </section>
    </main>
  );
}
