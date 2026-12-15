-- Vérifie la mise en relation (migration 002). À lancer après rls_test.sql.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'c@x', '{"username":"chloe"}'),
  ('44444444-4444-4444-4444-444444444444', 'd@x', '{"username":"dan"}');

reset role;
delete from public.collection;
-- Alice (1) : doublon 26/FRA10, possède 26/FRA1, il lui manque 26/BRA5
-- Bob   (2) : doublon 26/BRA5, possède 26/BRA1, il lui manque 26/FRA10
-- Chloé (3) : doublon 26/BRA5 mais ne collectionne pas assez pour recevoir (rien à demander à Alice)
-- Dan   (4) : pas inscrit, a les doublons parfaits pour Alice
insert into public.collection (user_id, edition_id, sticker_number, owned, duplicates) values
  ('11111111-1111-1111-1111-111111111111', '26', 'FRA10', true, 1),
  ('11111111-1111-1111-1111-111111111111', '26', 'FRA1',  true, 0),
  ('11111111-1111-1111-1111-111111111111', '70', '5',     true, 3),
  ('22222222-2222-2222-2222-222222222222', '26', 'BRA5',  true, 2),
  ('22222222-2222-2222-2222-222222222222', '26', 'BRA1',  true, 0),
  ('22222222-2222-2222-2222-222222222222', '26', 'FRA1',  false, 0),
  ('33333333-3333-3333-3333-333333333333', '26', 'BRA5',  true, 1),
  ('33333333-3333-3333-3333-333333333333', '26', 'FRA10', true, 0),
  ('44444444-4444-4444-4444-444444444444', '26', 'BRA5',  true, 4),
  ('44444444-4444-4444-4444-444444444444', '26', 'BRA9',  true, 0);

set role authenticated;

-- Alice non inscrite : aucune suggestion
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  assert (select count(*) from public.find_trade_matches()) = 0, 'non inscrit : rien';
end $$;

insert into public.trade_matching (user_id, contact) values (auth.uid(), '@alice');
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
insert into public.trade_matching (user_id, contact) values (auth.uid(), 'bob@exemple.fr');
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
insert into public.trade_matching (user_id) values (auth.uid());

-- Bob ne voit pas les inscriptions des autres
do $$ begin
  assert (select count(*) from public.trade_matching) = 1, 'trade_matching isolée';
end $$;
-- ...ni ne peut inscrire quelqu'un d'autre
do $$ begin
  begin
    insert into public.trade_matching (user_id) values ('44444444-4444-4444-4444-444444444444');
    raise exception 'inscription pour un autre acceptée';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Alice : seul Bob est un échange dans les deux sens
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$
declare r record;
begin
  assert (select count(*) from public.find_trade_matches()) = 1, 'une seule suggestion (ni Chloé, ni Dan)';
  select * into r from public.find_trade_matches();
  assert r.username = 'bob', 'bob proposé';
  assert r.contact = 'bob@exemple.fr', 'contact de bob';
  assert r.get_count = 1 and r.they_give -> 0 ->> 'number' = 'BRA5', 'bob donne BRA5';
  assert r.give_count = 1 and r.i_give -> 0 ->> 'number' = 'FRA10', 'alice donne FRA10';
  -- édition 70 : Bob ne la collectionne pas, le doublon 70/5 n'est pas proposé
  assert not (r.i_give @> '[{"editionId":"70"}]'), 'édition non collectionnée ignorée';
  assert (select count(*) from public.find_trade_matches('70')) = 0, 'filtre édition';
  assert (select count(*) from public.find_trade_matches('26')) = 1, 'filtre édition 26';
end $$;

-- Désinscription : plus de suggestion, ni pour elle ni pour les autres
delete from public.trade_matching where user_id = auth.uid();
do $$ begin
  assert (select count(*) from public.find_trade_matches()) = 0, 'désinscrite : rien';
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select count(*) from public.find_trade_matches()) = 0, 'alice désinscrite invisible pour bob';
end $$;

-- Anonyme : pas d'accès à la fonction
reset role;
set role anon;
do $$ begin
  begin
    perform public.find_trade_matches();
    raise exception 'anon a pu appeler find_trade_matches';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
\echo 'Mise en relation OK'
