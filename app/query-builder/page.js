"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

function parseCommaSeparated(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function toNumber(value) {
  if (value === "") return undefined;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function buildFilters(form) {
  const filters = {};
  const genres = parseCommaSeparated(form.genres);
  const languages = parseCommaSeparated(form.languages);

  if (genres.length) filters.genres = genres;
  if (languages.length) filters.languages = languages;

  const bpmMin = toNumber(form.bpmMin);
  const bpmMax = toNumber(form.bpmMax);
  if (typeof bpmMin === "number" || typeof bpmMax === "number") {
    filters.bpm = { min: bpmMin, max: bpmMax };
  }

  const energyMin = toNumber(form.energyMin);
  const energyMax = toNumber(form.energyMax);
  if (typeof energyMin === "number" || typeof energyMax === "number") {
    filters.energy = { min: energyMin, max: energyMax };
  }

  const danceabilityMin = toNumber(form.danceabilityMin);
  const danceabilityMax = toNumber(form.danceabilityMax);
  if (typeof danceabilityMin === "number" || typeof danceabilityMax === "number") {
    filters.danceability = { min: danceabilityMin, max: danceabilityMax };
  }

  const valenceMin = toNumber(form.valenceMin);
  const valenceMax = toNumber(form.valenceMax);
  if (typeof valenceMin === "number" || typeof valenceMax === "number") {
    filters.valence = { min: valenceMin, max: valenceMax };
  }

  const yearMin = toNumber(form.yearMin);
  const yearMax = toNumber(form.yearMax);
  if (typeof yearMin === "number" || typeof yearMax === "number") {
    filters.year = { min: yearMin, max: yearMax };
  }

  return filters;
}

const inputClassName =
  "w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900";

export default function QueryBuilderPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    genres: "",
    languages: "",
    bpmMin: "120",
    bpmMax: "150",
    energyMin: "0.6",
    energyMax: "1",
    danceabilityMin: "",
    danceabilityMax: "",
    valenceMin: "",
    valenceMax: "",
    yearMin: "",
    yearMax: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [resultCount, setResultCount] = useState(0);
  const [activeFilters, setActiveFilters] = useState(null);

  const hasResults = useMemo(() => resultCount > 0, [resultCount]);

  function updateField(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function handlePreview(event) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    const filters = buildFilters(form);

    try {
      const response = await fetch("/api/query/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filters }),
      });
      const payload = await response.json();

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to preview playlist.");
      }

      setResults(payload.tracks ?? []);
      setResultCount(payload.count ?? 0);
      setActiveFilters(filters);
    } catch (cause) {
      setError(cause.message ?? "Unable to preview playlist.");
      setResults([]);
      setResultCount(0);
      setActiveFilters(null);
    } finally {
      setIsLoading(false);
    }
  }

  function openPlaylistPreview() {
    if (!activeFilters) return;
    const encoded = encodeURIComponent(JSON.stringify(activeFilters));
    router.push(`/playlist-preview?filters=${encoded}`);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-6 py-10">
      <header>
        <h1 className="text-3xl font-semibold">Query Builder</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Build structured filters to generate playlists from your own library.
        </p>
      </header>

      <form onSubmit={handlePreview} className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span>Genres (comma-separated)</span>
            <input
              className={inputClassName}
              value={form.genres}
              onChange={(event) => updateField("genres", event.target.value)}
              placeholder="rock, post-punk"
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Languages (comma-separated)</span>
            <input
              className={inputClassName}
              value={form.languages}
              onChange={(event) => updateField("languages", event.target.value)}
              placeholder="hindi, english"
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>BPM Min</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              value={form.bpmMin}
              onChange={(event) => updateField("bpmMin", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>BPM Max</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              value={form.bpmMax}
              onChange={(event) => updateField("bpmMax", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Energy Min (0-1)</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.energyMin}
              onChange={(event) => updateField("energyMin", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Energy Max (0-1)</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.energyMax}
              onChange={(event) => updateField("energyMax", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Danceability Min (0-1)</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.danceabilityMin}
              onChange={(event) => updateField("danceabilityMin", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Danceability Max (0-1)</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.danceabilityMax}
              onChange={(event) => updateField("danceabilityMax", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Valence Min (0-1)</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.valenceMin}
              onChange={(event) => updateField("valenceMin", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Valence Max (0-1)</span>
            <input
              className={inputClassName}
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={form.valenceMax}
              onChange={(event) => updateField("valenceMax", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Year Min</span>
            <input
              className={inputClassName}
              type="number"
              min="1900"
              value={form.yearMin}
              onChange={(event) => updateField("yearMin", event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span>Year Max</span>
            <input
              className={inputClassName}
              type="number"
              min="1900"
              value={form.yearMax}
              onChange={(event) => updateField("yearMax", event.target.value)}
            />
          </label>
        </div>

        {error ? (
          <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {isLoading ? "Loading preview..." : "Preview Matching Tracks"}
          </button>

          <button
            type="button"
            disabled={!hasResults || !activeFilters}
            onClick={openPlaylistPreview}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Open Playlist Preview
          </button>
        </div>
      </form>

      <section className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="text-lg font-medium">Preview Results</h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Matches: <strong>{resultCount}</strong>
        </p>

        <ul className="mt-4 grid gap-2">
          {results.slice(0, 20).map((track) => (
            <li
              key={track.spotify_id}
              className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
            >
              <div className="font-medium">{track.title}</div>
              <div className="text-zinc-600 dark:text-zinc-300">{track.artist}</div>
            </li>
          ))}
          {!results.length ? (
            <li className="text-sm text-zinc-600 dark:text-zinc-300">
              No results yet. Run a preview query.
            </li>
          ) : null}
        </ul>
      </section>
    </main>
  );
}
