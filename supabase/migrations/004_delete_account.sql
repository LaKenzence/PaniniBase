-- 004 : suppression de compte par l'utilisateur lui-même (RGPD).
-- À exécuter dans le SQL Editor de Supabase après 000 et 001 (indépendante de 002 et 003).
--
-- Supprime la ligne auth.users de l'appelant ; profil, collection, annonce d'échange
-- (et inscription aux suggestions d'échange si 002 est en place) partent en cascade
-- grâce aux clés étrangères « on delete cascade ».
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
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
