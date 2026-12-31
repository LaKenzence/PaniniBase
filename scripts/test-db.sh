#!/usr/bin/env bash
# Teste les migrations SQL et les politiques RLS sur un Postgres local (pas sur Supabase).
# Usage : PGURL=postgres://postgres@localhost:5432 ./scripts/test-db.sh
set -euo pipefail
PGURL="${PGURL:-postgres://postgres:postgres@localhost:5432}"
DB=paninibase_test

# Chaque fichier de test tourne sur une base neuve : les jeux de données ne se mélangent pas.
# rls_test.sql passe toujours en premier : il crée les comptes utilisés par les autres.
for test in trade_matching public_profiles delete_account legacy_access; do
  psql "$PGURL/postgres" -q -v ON_ERROR_STOP=1 -c "drop database if exists $DB" -c "create database $DB"
  # Les migrations sont jouées deux fois : elles doivent pouvoir être relancées sans casse
  args=(-f supabase/tests/supabase_stub.sql)
  for pass in 1 2; do
    for migration in supabase/migrations/*.sql; do args+=(-f "$migration"); done
  done
  psql "$PGURL/$DB" -q -v ON_ERROR_STOP=1 "${args[@]}" \
    -f supabase/tests/rls_test.sql -f "supabase/tests/${test}_test.sql"
done
