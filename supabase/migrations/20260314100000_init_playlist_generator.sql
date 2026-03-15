create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  spotify_id text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  isrc text,
  spotify_id text not null unique,
  title text not null,
  artist text not null,
  album text,
  bpm double precision,
  energy double precision,
  danceability double precision,
  valence double precision,
  year integer,
  created_at timestamptz not null default now()
);

create unique index if not exists tracks_isrc_unique_idx
  on public.tracks (isrc)
  where isrc is not null;

create index if not exists tracks_spotify_id_idx on public.tracks (spotify_id);
create index if not exists tracks_bpm_idx on public.tracks (bpm);
create index if not exists tracks_year_idx on public.tracks (year);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  created_at timestamptz not null default now(),
  constraint tags_type_name_unique unique (type, name)
);

create table if not exists public.track_tags (
  track_id uuid not null references public.tracks(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (track_id, tag_id)
);

create table if not exists public.user_tracks (
  user_id uuid not null references public.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create index if not exists user_tracks_user_id_track_id_idx
  on public.user_tracks (user_id, track_id);

create table if not exists public.library_status (
  user_id uuid primary key references public.users(id) on delete cascade,
  total_tracks integer not null default 0 check (total_tracks >= 0),
  processed_tracks integer not null default 0 check (processed_tracks >= 0),
  state text not null default 'idle' check (state in ('idle', 'importing', 'enriching', 'complete', 'error')),
  last_error text,
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists library_status_updated_at on public.library_status;
create trigger library_status_updated_at
before update on public.library_status
for each row
execute function public.set_updated_at();

alter table public.users enable row level security;
alter table public.tracks enable row level security;
alter table public.tags enable row level security;
alter table public.track_tags enable row level security;
alter table public.user_tracks enable row level security;
alter table public.library_status enable row level security;

drop policy if exists users_select_own on public.users;
create policy users_select_own on public.users
for select
using (id = auth.uid());

drop policy if exists users_insert_own on public.users;
create policy users_insert_own on public.users
for insert
with check (id = auth.uid());

drop policy if exists users_update_own on public.users;
create policy users_update_own on public.users
for update
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists tracks_read_all_authenticated on public.tracks;
create policy tracks_read_all_authenticated on public.tracks
for select
to authenticated
using (true);

drop policy if exists tags_read_all_authenticated on public.tags;
create policy tags_read_all_authenticated on public.tags
for select
to authenticated
using (true);

drop policy if exists track_tags_read_all_authenticated on public.track_tags;
create policy track_tags_read_all_authenticated on public.track_tags
for select
to authenticated
using (true);

drop policy if exists user_tracks_select_own on public.user_tracks;
create policy user_tracks_select_own on public.user_tracks
for select
using (user_id = auth.uid());

drop policy if exists user_tracks_insert_own on public.user_tracks;
create policy user_tracks_insert_own on public.user_tracks
for insert
with check (user_id = auth.uid());

drop policy if exists user_tracks_update_own on public.user_tracks;
create policy user_tracks_update_own on public.user_tracks
for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists user_tracks_delete_own on public.user_tracks;
create policy user_tracks_delete_own on public.user_tracks
for delete
using (user_id = auth.uid());

drop policy if exists library_status_select_own on public.library_status;
create policy library_status_select_own on public.library_status
for select
using (user_id = auth.uid());

drop policy if exists library_status_insert_own on public.library_status;
create policy library_status_insert_own on public.library_status
for insert
with check (user_id = auth.uid());

drop policy if exists library_status_update_own on public.library_status;
create policy library_status_update_own on public.library_status
for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

create or replace function public.search_user_tracks(
  p_user_id uuid,
  p_genres text[] default null,
  p_languages text[] default null,
  p_bpm_min double precision default null,
  p_bpm_max double precision default null,
  p_energy_min double precision default null,
  p_energy_max double precision default null,
  p_danceability_min double precision default null,
  p_danceability_max double precision default null,
  p_valence_min double precision default null,
  p_valence_max double precision default null,
  p_year_min integer default null,
  p_year_max integer default null,
  p_limit integer default 100
)
returns table (
  track_id uuid,
  spotify_id text,
  title text,
  artist text,
  album text,
  bpm double precision,
  energy double precision,
  danceability double precision,
  valence double precision,
  year integer
)
language sql
security definer
stable
as $$
  select distinct
    t.id as track_id,
    t.spotify_id,
    t.title,
    t.artist,
    t.album,
    t.bpm,
    t.energy,
    t.danceability,
    t.valence,
    t.year
  from public.user_tracks ut
  join public.tracks t on t.id = ut.track_id
  where ut.user_id = p_user_id
    and (p_bpm_min is null or t.bpm >= p_bpm_min)
    and (p_bpm_max is null or t.bpm <= p_bpm_max)
    and (p_energy_min is null or t.energy >= p_energy_min)
    and (p_energy_max is null or t.energy <= p_energy_max)
    and (p_danceability_min is null or t.danceability >= p_danceability_min)
    and (p_danceability_max is null or t.danceability <= p_danceability_max)
    and (p_valence_min is null or t.valence >= p_valence_min)
    and (p_valence_max is null or t.valence <= p_valence_max)
    and (p_year_min is null or t.year >= p_year_min)
    and (p_year_max is null or t.year <= p_year_max)
    and (
      p_genres is null
      or exists (
        select 1
        from public.track_tags tt
        join public.tags tg on tg.id = tt.tag_id
        where tt.track_id = t.id
          and tg.type = 'genre'
          and lower(tg.name) = any (
            array(select lower(genre_name) from unnest(p_genres) as genre_name)
          )
      )
    )
    and (
      p_languages is null
      or exists (
        select 1
        from public.track_tags tt
        join public.tags tg on tg.id = tt.tag_id
        where tt.track_id = t.id
          and tg.type = 'language'
          and lower(tg.name) = any (
            array(select lower(language_name) from unnest(p_languages) as language_name)
          )
      )
    )
  order by t.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 100));
$$;

grant execute on function public.search_user_tracks(
  uuid,
  text[],
  text[],
  double precision,
  double precision,
  double precision,
  double precision,
  double precision,
  double precision,
  double precision,
  double precision,
  integer,
  integer,
  integer
) to authenticated;
