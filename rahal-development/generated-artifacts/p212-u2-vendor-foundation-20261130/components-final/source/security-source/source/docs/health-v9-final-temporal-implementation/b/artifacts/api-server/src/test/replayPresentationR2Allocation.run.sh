#!/usr/bin/env bash
# Only new R2 tests. Never the 15-scenario integration file or original output.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
TMP="$(mktemp -d /tmp/rahal-r2-allocation.XXXXXX)"
cleanup() {
  pg_ctl -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT
initdb -D "$TMP/data" --username=postgres --auth=trust --no-locale >/dev/null
pg_ctl -D "$TMP/data" -l "$TMP/postgres.log" \
  -o "-h 127.0.0.1 -p 55439 -k $TMP" -w start >/dev/null
cd "$ROOT/artifacts/api-server"
NODE_ENV=test DATABASE_URL=postgresql://postgres@127.0.0.1:55439/postgres \
  pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1 \
  --testTimeout=120000 --hookTimeout=120000 \
  src/test/replayPresentationR2Allocation.unit.test.ts \
  src/test/replayPresentationR2Allocation.focused.test.ts \
  --reporter=verbose --reporter=json \
  --outputFile=test-results/replay-presentation/r2-allocation-focused/runner.json