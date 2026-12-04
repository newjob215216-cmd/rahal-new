#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/docs/health-v9-native-qualification"
TMP="$(mktemp -d /tmp/rahal-native-health.XXXXXX)"
cleanup() {
  pg_ctl -D "$TMP/data" -m fast -w stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
initdb -D "$TMP/data" --username=postgres --auth=trust --no-locale > "$OUT/native-initdb.log"
pg_ctl -D "$TMP/data" -l "$TMP/postgres.log" \
  -o "-h 127.0.0.1 -p 55444 -k $TMP" -w start > "$OUT/native-cluster-start.log"
cd "$ROOT"
# Owner-approved staged migrations run ONLY inside per-test phase1_test DBs.
# No workspace secret/connection target is read by this runner.
NODE_ENV=test DATABASE_URL=postgresql://postgres@127.0.0.1:55444/postgres \
  artifacts/api-server/node_modules/.bin/vitest run --no-cache \
  --config "$OUT/native.vitest.config.ts" \
   --reporter=verbose --reporter=json --outputFile="$OUT/${HEALTH_NATIVE_DIAGNOSTIC:-native}-runner.json" "$@"