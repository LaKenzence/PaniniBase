-- Vérifie RLS et fonctions après 000 + 001. Échoue (ERROR) au premier écart.
\set ON_ERROR_STOP on
grant select, insert, update, delete on all tables in schema public to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@x', '{"username":"alice"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@x', '{"username":"bob"}');

do $$ begin
  assert (select username from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 'alice', 'trigger profil';
end $$;

-- Alice écrit sa collection (codes texte) et son annonce
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into public.collection (user_id, edition_id, sticker_number, owned, duplicates)
  values (auth.uid(), '26', 'FRA10', true, 2), (auth.uid(), '70', '12', true, 0)
  on conflict (user_id, edition_id, sticker_number) do update set duplicates = excluded.duplicates;
insert into public.trades (user_id, have_stickers) values (auth.uid(), '[{"editionId":"26","number":"FRA10"}]');

-- Bob ne voit ni la collection ni la table trades d'Alice
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select count(*) from public.collection) = 0, 'collection isolée';
  assert (select count(*) from public.trades) = 0, 'trades non listables';
end $$;
-- ...et ne peut pas écrire pour elle
do $$ begin
  begin
    insert into public.collection (user_id, edition_id, sticker_number) values ('11111111-1111-1111-1111-111111111111', '26', 'X');
    raise exception 'insert pour un autre utilisateur accepté';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Mais Bob lit l'annonce avec le code
do $$
declare tok text; r record;
begin
  reset role;
  select share_token into tok from public.trades limit 1;
  set local role authenticated;
  select * into r from public.get_trade_by_token(tok);
  assert r.username = 'alice', 'rpc username';
  assert r.have_stickers -> 0 ->> 'number' = 'FRA10', 'rpc have';
  assert (select count(*) from public.get_trade_by_token('inexistant')) = 0, 'rpc code inconnu';
end $$;
reset role;
\echo 'RLS OK'
