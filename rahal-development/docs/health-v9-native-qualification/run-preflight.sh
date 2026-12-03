#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/docs/health-v9-native-qualification"
TMP="$(mktemp -d /tmp/rahal-native-temporal.XXXXXX)"
cleanup() {
  pg_ctl -D "$TMP/data" -m fast -w stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
initdb -D "$TMP/data" --username=postgres --auth=trust --no-locale > "$OUT/initdb.log"
pg_ctl -D "$TMP/data" -l "$TMP/postgres.log" \
  -o "-h 127.0.0.1 -p 55443 -k $TMP" -w start > "$OUT/cluster-start.log"
# Process-local fixture URL only. Never reads the workspace connection string.
NODE_ENV=test DATABASE_URL=postgresql://postgres@127.0.0.1:55443/postgres \
  node "$OUT/timestamp-probe.mjs" > "$OUT/timestamp-probe.json"
echo "Native decoder probe completed (exit 0). No staged migrations executed."