-- Vérifie 004 : un utilisateur supprime son propre compte, et seulement le sien.
\set ON_ERROR_STOP on
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'c@x', '{"username":"carol"}'),
  ('44444444-4444-4444-4444-444444444444', 'd@x', '{"username":"dave"}');
insert into public.collection (user_id, edition_id, sticker_number, owned) values
  ('33333333-3333-3333-3333-333333333333', '26', 'FRA10', true),
  ('44444444-4444-4444-4444-444444444444', '26', 'FRA10', true);
insert into public.trades (user_id, have_stickers) values ('33333333-3333-3333-3333-333333333333', '[]');

-- Un visiteur non connecté ne peut pas l'appeler
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  begin
    perform public.delete_my_account();
    raise exception 'anon a pu appeler delete_my_account';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Carol supprime son compte
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select public.delete_my_account();
reset role;
do $$ begin
  assert not exists (select 1 from auth.users where id = '33333333-3333-3333-3333-333333333333'), 'compte supprimé';
  assert not exists (select 1 from public.profiles where id = '33333333-3333-3333-3333-333333333333'), 'profil supprimé';
  assert not exists (select 1 from public.collection where user_id = '33333333-3333-3333-3333-333333333333'), 'collection supprimée';
  assert not exists (select 1 from public.trades where user_id = '33333333-3333-3333-3333-333333333333'), 'annonce supprimée';
  assert exists (select 1 from auth.users where id = '44444444-4444-4444-4444-444444444444'), 'dave intact';
  assert exists (select 1 from public.collection where user_id = '44444444-4444-4444-4444-444444444444'), 'collection de dave intacte';
end $$;
\echo 'Suppression de compte OK'
