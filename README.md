# Playlist Generator MVP
Spotify playlist generator that builds ultra-specific playlists from a user’s own saved library using structured filters.
## Stack
- Next.js App Router (frontend + API routes)
- Supabase (Postgres + Auth)
- n8n (async enrichment workflow)
- Spotify API
## Current MVP Scope
- Spotify OAuth via Supabase
- Library import (`/api/library/import`)
- Library status polling (`/api/library/status`)
- Query preview (`/api/query/search`)
- Playlist creation (`/api/playlist/generate`)
- UI pages: `/login`, `/dashboard`, `/query-builder`, `/playlist-preview`, `/library-status`
## Setup
1. Install dependencies:
```bash path=null start=null
npm install
```
2. Copy `.env.example` to `.env.local` and fill required values.
3. Run development server:
```bash path=null start=null
npm run dev
```
4. Apply Supabase migration in `supabase/migrations/20260314100000_init_playlist_generator.sql`.
## Environment Variables
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `N8N_ENRICH_WEBHOOK_URL`
- `NEXT_PUBLIC_APP_URL` (optional; defaults to request origin)
## Notes
- n8n enrichment must use Spotify Client Credentials flow for metadata APIs.
- Metadata is globally cached and should not be enriched twice for known tracks.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
