"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const defaultStatus = {
  total_tracks: 0,
  processed_tracks: 0,
  percent_complete: 0,
  state: "idle",
  last_error: null,
};

export default function DashboardPage() {
  const router = useRouter();
  const [status, setStatus] = useState(defaultStatus);
  const [importSummary, setImportSummary] = useState(null);
  const [error, setError] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  const loadStatus = useCallback(async () => {
    const response = await fetch("/api/library/status", { cache: "no-store" });

    if (response.status === 401) {
      router.replace("/login");
      return;
    }

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error ?? "Unable to fetch library status.");
    }

    setStatus(payload);
  }, [router]);

  useEffect(() => {
    loadStatus().catch((cause) => {
      setError(cause.message ?? "Unable to fetch library status.");
    });
  }, [loadStatus]);

  async function handleImport() {
    setError("");
    setIsImporting(true);
    setImportSummary(null);

    try {
      const response = await fetch("/api/library/import", {
        method: "GET",
        cache: "no-store",
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Library import failed.");
      }

      setImportSummary(payload);
      await loadStatus();
    } catch (cause) {
      setError(cause.message ?? "Library import failed.");
    } finally {
      setIsImporting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Import your Spotify library, monitor enrichment, and build playlists.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Logout
        </button>
      </header>

      {error ? (
        <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <section className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="text-lg font-medium">Library Status</h2>
        <div className="mt-3 grid gap-2 text-sm">
          <p>
            State: <strong>{status.state}</strong>
          </p>
          <p>
            Processed:{" "}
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

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleImport}
            disabled={isImporting}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isImporting ? "Importing..." : "Import Library"}
          </button>
          <Link
            href="/library-status"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Open Detailed Status
          </Link>
        </div>
      </section>

      {importSummary ? (
        <section className="rounded-lg border border-zinc-200 p-5 text-sm dark:border-zinc-800">
          <h2 className="text-lg font-medium">Last Import Summary</h2>
          <p className="mt-2">Total tracks: {importSummary.total_tracks}</p>
          <p>Known tracks linked: {importSummary.known_tracks}</p>
          <p>Unknown tracks sent for enrichment: {importSummary.unknown_tracks}</p>
          <p>Status: {importSummary.status}</p>
        </section>
      ) : null}

      <section className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="text-lg font-medium">Next Steps</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/query-builder"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-700 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            Open Query Builder
          </Link>
          <Link
            href="/playlist-preview"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Open Playlist Preview
          </Link>
        </div>
      </section>
    </main>
  );
}
