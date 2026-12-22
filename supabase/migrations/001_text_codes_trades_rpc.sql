-- PaniniBase — migration 001
-- À exécuter une fois dans Supabase : Dashboard > SQL Editor > New query > Run.
-- Idempotente : peut être relancée sans casse.

begin;

-- ─── 1. Codes stickers en texte ────────────────────────────────────────────
-- Les codes 2026 sont alphanumériques ('FRA10', 'FWC3'…) : une colonne
-- numérique rejetait toutes les sauvegardes de l'album 2026.
alter table public.collection
  alter column sticker_number type text using sticker_number::text;

-- Contrainte nécessaire à l'upsert (onConflict user_id,edition_id,sticker_number)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.collection'::regclass
      and conname = 'collection_user_edition_sticker_key'
  ) and not exists (
    select 1 from pg_indexes
    where schemaname = 'public' and tablename = 'collection'
      and indexdef ilike '%unique%(user_id, edition_id, sticker_number)%'
  ) then
    alter table public.collection
      add constraint collection_user_edition_sticker_key unique (user_id, edition_id, sticker_number);
  end if;
end $$;

-- ─── 2. RLS collection : chacun ne voit et ne modifie que la sienne ────────
alter table public.collection enable row level security;
drop policy if exists "collection_owner_all" on public.collection;
create policy "collection_owner_all" on public.collection
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── 3. RLS trades : plus de lecture publique de la table ──────────────────
-- On supprime toutes les politiques existantes (dont une éventuelle lecture
-- publique qui permettait de lister toutes les annonces), puis on n'autorise
-- que le propriétaire. La lecture par code passe par la fonction ci-dessous.
alter table public.trades enable row level security;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'trades' loop
    execute format('drop policy %I on public.trades', p.policyname);
  end loop;
end $$;
create policy "trades_owner_all" on public.trades
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── 4. Lecture d'une annonce par son code ─────────────────────────────────
create or replace function public.get_trade_by_token(token text)
returns table (have_stickers jsonb, want_stickers jsonb, username text)
language sql
stable
security definer
set search_path = public
as $$
  select t.have_stickers::jsonb, t.want_stickers::jsonb, p.username
  from public.trades t
  left join public.profiles p on p.id = t.user_id
  where t.share_token = token
  limit 1;
$$;
revoke all on function public.get_trade_by_token(text) from public;
grant execute on function public.get_trade_by_token(text) to anon, authenticated;

-- ─── 5. Profil créé automatiquement à l'inscription ────────────────────────
-- Le pseudo est passé dans les metadata (signUp options.data.username).
-- Avant, l'insert côté client échouait car il n'y a pas de session tant que
-- l'email n'est pas confirmé.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rattrapage : profils manquants pour les comptes existants
insert into public.profiles (id, username)
select u.id, u.raw_user_meta_data ->> 'username'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

commit;
