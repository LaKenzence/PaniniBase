#!/usr/bin/env bash
# Teste les migrations SQL et les politiques RLS sur un Postgres local (pas sur Supabase).
# Usage : PGURL=postgres://postgres@localhost:5432 ./scripts/test-db.sh
set -euo pipefail
PGURL="${PGURL:-postgres://postgres:postgres@localhost:5432}"
DB=paninibase_test
psql "$PGURL/postgres" -q -v ON_ERROR_STOP=1 -c "drop database if exists $DB" -c "create database $DB"
psql "$PGURL/$DB" -q -v ON_ERROR_STOP=1 \
  -f supabase/tests/supabase_stub.sql \
  -f supabase/migrations/000_schema.sql \
  -f supabase/migrations/001_text_codes_trades_rpc.sql \
  -f supabase/migrations/001_text_codes_trades_rpc.sql \
  -f supabase/migrations/002_trade_matching.sql \
  -f supabase/migrations/002_trade_matching.sql \
  -f supabase/migrations/003_public_profiles.sql \
  -f supabase/migrations/003_public_profiles.sql \
  -f supabase/migrations/004_delete_account.sql \
  -f supabase/migrations/004_delete_account.sql \
  -f supabase/tests/rls_test.sql \
  -f supabase/tests/trade_matching_test.sql \
  -f supabase/tests/public_profiles_test.sql \
  -f supabase/tests/delete_account_test.sql
