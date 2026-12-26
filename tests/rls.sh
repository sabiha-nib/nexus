#!/usr/bin/env bash
# Applies the real migrations and seed to a throwaway local Postgres, then checks tenant isolation. Prints "PASS|FAIL name".
set -euo pipefail
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); PORT=${PG_TEST_PORT:-54329}; cd "$(dirname "$0")/.."
run() { if [ "$(id -u)" = 0 ]; then chown -R postgres "$D"; su postgres -c "$*"; else bash -c "$*"; fi; }
trap 'run "$BIN/pg_ctl -D $D/db -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$D"' EXIT
run "$BIN/initdb -D $D/db -A trust -U postgres" >/dev/null; run "$BIN/pg_ctl -D $D/db -o '-p $PORT -k $D -c fsync=off' -w start" >/dev/null
P="psql -h $D -p $PORT -U postgres -v ON_ERROR_STOP=1 -qAt"
$P <<'S'
create role anon nologin; create role authenticated nologin; create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$; grant execute on function auth.uid() to anon, authenticated;
S
for f in supabase/migrations/*.sql supabase/seed.sql; do $P -f "$f" >/dev/null; done
$P -f supabase/seed.sql >/dev/null # re-runnable
$P -f tests/rls.sql
