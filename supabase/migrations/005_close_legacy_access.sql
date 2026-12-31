-- PaniniBase — migration 005 : ferme d'anciens accès qui contournaient le profil public (003)
-- À exécuter après 003. Idempotente. Ne touche à aucune donnée.
--
-- Restes d'une ancienne version, que l'app n'utilise plus :
--  - get_user_collection(uuid) : tout compte connecté lisait la collection de n'importe qui ;
--  - find_trade_matches(uuid)  : appelable sans compte, avec l'identifiant de quelqu'un d'autre ;
--  - lecture de tous les profils (donc des identifiants) par tout compte connecté.
-- Les remplaçants restent en place : get_public_collection (profils publics seulement)
-- et find_trade_matches(text, integer) (inscrits aux suggestions seulement).

begin;

drop function if exists public.get_user_collection(uuid);
drop function if exists public.find_trade_matches(uuid);
drop policy if exists "Profiles readable by authenticated users" on public.profiles;

commit;
