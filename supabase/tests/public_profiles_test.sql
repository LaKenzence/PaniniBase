-- Vérifie la migration 003 (après rls_test.sql : alice et bob existent).
grant select on all tables in schema public to anon;
\set ON_ERROR_STOP on

set role authenticated;
-- Alice rend son profil public
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
update public.profiles set is_public = true where id = auth.uid();

-- Bob ne peut pas rendre public le profil d'Alice... ni modifier le sien en celui d'un autre
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  update public.profiles set is_public = false where id = '11111111-1111-1111-1111-111111111111';
  assert (select count(*) from public.profiles) = 1, 'bob ne voit que son profil';
end $$;
reset role;
do $$ begin
  assert (select is_public from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'profil alice resté public';
end $$;

-- Un visiteur anonyme lit la collection publique d'Alice (casse ignorée)
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$
declare r record;
begin
  select * into r from public.get_public_collection('  ALICE ');
  assert r.username = 'alice', 'username';
  assert jsonb_array_length(r.stickers) = 2, 'deux stickers possédés';
  assert r.stickers @> '[["26","FRA10",2]]'::jsonb, 'FRA10 avec 2 doublons';
  -- Profil privé : rien
  assert (select count(*) from public.get_public_collection('bob')) = 0, 'bob privé';
  assert (select count(*) from public.get_public_collection('inconnu')) = 0, 'inconnu';
end $$;
-- Et ne lit toujours pas la table directement
do $$ begin
  -- Selon les droits, soit refus, soit RLS qui ne renvoie rien
  begin
    if (select count(*) from public.collection) > 0 then
      raise exception 'anon lit la table collection';
    end if;
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
-- Pseudo pris (casse ignorée) : refusé par username_available, et le trigger ne bloque pas l'inscription
do $$ begin
  assert not public.username_available('ALICE'), 'alice pris';
  assert public.username_available('charlie'), 'charlie libre';
end $$;
insert into auth.users (id, raw_user_meta_data) values ('44444444-4444-4444-4444-444444444444', '{"username":"Alice"}');
do $$ begin
  assert (select username from public.profiles where id = '44444444-4444-4444-4444-444444444444') is null, 'profil créé sans pseudo';
end $$;
\echo 'PROFILS PUBLICS OK'
