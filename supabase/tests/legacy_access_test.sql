-- Recrée les anciens accès présents sur la vraie base, puis vérifie que 005 les ferme.
\set ON_ERROR_STOP on
create function public.get_user_collection(target_user_id uuid) returns setof public.collection
  language sql security definer set search_path = public as $$ select * from public.collection where user_id = target_user_id $$;
create function public.find_trade_matches(current_user_id uuid) returns setof uuid
  language sql security definer set search_path = public as $$ select user_id from public.trades $$;
create policy "Profiles readable by authenticated users" on public.profiles for select to authenticated using (true);

\i supabase/migrations/005_close_legacy_access.sql

do $$ begin
  assert to_regprocedure('public.get_user_collection(uuid)') is null, 'get_user_collection supprimée';
  assert to_regprocedure('public.find_trade_matches(uuid)') is null, 'ancienne find_trade_matches supprimée';
  assert to_regprocedure('public.find_trade_matches(text, integer)') is not null, 'nouvelle find_trade_matches gardée';
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select array_agg(username) from public.profiles) = array['bob'], 'chacun ne lit que son profil';
  assert (select count(*) from public.collection) = 0, 'collection privée';
end $$;
reset role;
\echo 'Anciens accès OK'
