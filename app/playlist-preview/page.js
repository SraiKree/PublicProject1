import { Suspense } from "react";
import PlaylistPreviewClient from "@/app/playlist-preview/playlist-preview-client";

export default function PlaylistPreviewPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-6 py-10">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            Loading playlist preview...
          </p>
        </main>
      }
    >
      <PlaylistPreviewClient />
    </Suspense>
  );
}
