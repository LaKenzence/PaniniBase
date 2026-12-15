-- PaniniBase — schéma de base (référence + installation d'un nouveau projet Supabase)
-- Sur la base existante, toutes les instructions sont sans effet ("if not exists").
-- Ordre d'exécution : 000 puis 001.

begin;

create extension if not exists pgcrypto;

-- ─── Profils ───────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text unique check (username is null or char_length(username) between 2 and 30),
  avatar_url  text,
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "profiles_owner_select" on public.profiles;
create policy "profiles_owner_select" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_owner_insert" on public.profiles;
create policy "profiles_owner_insert" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles_owner_update" on public.profiles;
create policy "profiles_owner_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ─── Collection ────────────────────────────────────────────────────────────
create table if not exists public.collection (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  edition_id      text not null,
  sticker_number  text not null,
  owned           boolean not null default false,
  duplicates      integer not null default 0 check (duplicates >= 0),
  updated_at      timestamptz not null default now(),
  constraint collection_user_edition_sticker_key unique (user_id, edition_id, sticker_number)
);
create index if not exists collection_user_idx on public.collection (user_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists collection_touch on public.collection;
create trigger collection_touch before update on public.collection
  for each row execute function public.touch_updated_at();

-- ─── Annonces d'échange ────────────────────────────────────────────────────
create table if not exists public.trades (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null unique references auth.users (id) on delete cascade,
  share_token    text not null unique default substr(encode(gen_random_bytes(6), 'hex'), 1, 8),
  have_stickers  jsonb not null default '[]'::jsonb,
  want_stickers  jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now()
);

commit;

-- Storage : bucket public "stickers" pour les images (Dashboard > Storage).
