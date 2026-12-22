-- PaniniBase — migration 002 : mise en relation pour les échanges
-- À exécuter après 000 et 001 (Dashboard > SQL Editor > New query > Run).
-- Idempotente : peut être relancée sans casse.
--
-- Principe : un collectionneur s'inscrit (opt-in) avec un moyen de contact.
-- La fonction find_trade_matches lui propose les autres inscrits avec qui un
-- échange est possible dans les deux sens : leurs doublons qui lui manquent,
-- et ses doublons qui leur manquent. Personne ne lit la collection d'un autre :
-- la table `collection` garde sa RLS « propriétaire seulement », seule la
-- fonction (security definer) croise les données, et uniquement entre inscrits.

begin;

-- ─── 1. Inscription à la mise en relation ──────────────────────────────────
create table if not exists public.trade_matching (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  contact     text check (contact is null or char_length(contact) <= 120),
  created_at  timestamptz not null default now()
);

alter table public.trade_matching enable row level security;
drop policy if exists "trade_matching_owner_all" on public.trade_matching;
create policy "trade_matching_owner_all" on public.trade_matching
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Accélère la recherche des doublons
create index if not exists collection_dups_idx
  on public.collection (edition_id, sticker_number) where owned and duplicates > 0;

-- ─── 2. Suggestions d'échanges ─────────────────────────────────────────────
-- Un sticker « manque » à quelqu'un s'il collectionne l'édition (au moins un
-- sticker possédé) mais ne possède pas ce sticker. Seules les paires où les
-- deux côtés ont quelque chose à donner sont renvoyées, triées par nombre
-- d'échanges équilibrés possibles.
create or replace function public.find_trade_matches(edition text default null, max_results integer default 20)
returns table (
  username   text,
  contact    text,
  they_give  jsonb,
  i_give     jsonb,
  give_count integer,
  get_count  integer
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select m.user_id as id from public.trade_matching m where m.user_id = auth.uid()
  ),
  members as (
    select m.user_id from public.trade_matching m where exists (select 1 from me)
  ),
  owned as (
    select c.user_id, c.edition_id, c.sticker_number, c.duplicates
    from public.collection c
    join members mb on mb.user_id = c.user_id
    where c.owned and (edition is null or c.edition_id = edition)
  ),
  editions as (
    select distinct o.user_id, o.edition_id from owned o
  ),
  -- Ce que les autres peuvent me donner
  to_me as (
    select o.user_id as other, o.edition_id, o.sticker_number
    from owned o, me
    where o.user_id <> me.id and o.duplicates > 0
      and exists (select 1 from editions e where e.user_id = me.id and e.edition_id = o.edition_id)
      and not exists (select 1 from owned w where w.user_id = me.id and w.edition_id = o.edition_id and w.sticker_number = o.sticker_number)
  ),
  -- Ce que je peux leur donner
  from_me as (
    select mb.user_id as other, o.edition_id, o.sticker_number
    from owned o
    join me on me.id = o.user_id
    join members mb on mb.user_id <> me.id
    where o.duplicates > 0
      and exists (select 1 from editions e where e.user_id = mb.user_id and e.edition_id = o.edition_id)
      and not exists (select 1 from owned w where w.user_id = mb.user_id and w.edition_id = o.edition_id and w.sticker_number = o.sticker_number)
  ),
  get_agg as (
    select t.other, count(*)::int as n,
           jsonb_agg(jsonb_build_object('editionId', t.edition_id, 'number', t.sticker_number) order by t.edition_id, t.sticker_number) as list
    from to_me t group by t.other
  ),
  give_agg as (
    select f.other, count(*)::int as n,
           jsonb_agg(jsonb_build_object('editionId', f.edition_id, 'number', f.sticker_number) order by f.edition_id, f.sticker_number) as list
    from from_me f group by f.other
  )
  select p.username, tm.contact, g.list, gv.list, gv.n, g.n
  from get_agg g
  join give_agg gv on gv.other = g.other
  join public.trade_matching tm on tm.user_id = g.other
  left join public.profiles p on p.id = g.other
  order by least(g.n, gv.n) desc, g.n + gv.n desc, p.username
  limit greatest(1, least(coalesce(max_results, 20), 50));
$$;
revoke all on function public.find_trade_matches(text, integer) from public, anon;
grant execute on function public.find_trade_matches(text, integer) to authenticated;

commit;
