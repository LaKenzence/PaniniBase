-- 004 : suppression de compte par l'utilisateur lui-même (RGPD).
-- À exécuter dans le SQL Editor de Supabase après 000 et 001 (indépendante de 002 et 003).
--
-- Supprime le profil, la collection, l'annonce d'échange (et l'inscription aux suggestions
-- d'échange si 002 est en place), puis la ligne auth.users de l'appelant.
-- security definer : seul le propriétaire de la fonction a le droit de toucher auth.users,
-- et la fonction ne peut viser que auth.uid() (aucun paramètre).

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Connexion requise' using errcode = '28000';
  end if;
  -- Suppression explicite : sur une base créée avant la migration 000, les clés
  -- étrangères n'ont pas forcément « on delete cascade ».
  delete from public.collection where user_id = me;
  delete from public.trades where user_id = me;
  if to_regclass('public.trade_matching') is not null then
    delete from public.trade_matching where user_id = me;
  end if;
  delete from public.profiles where id = me;
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
