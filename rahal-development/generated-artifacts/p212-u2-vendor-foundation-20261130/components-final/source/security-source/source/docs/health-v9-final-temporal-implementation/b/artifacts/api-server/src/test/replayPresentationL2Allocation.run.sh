#!/usr/bin/env bash
# Explicit L2-only test selection; never original suite or saved output.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
TMP="$(mktemp -d /tmp/rahal-l2-allocation.XXXXXX)"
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
  src/test/replayPresentationL2Allocation.unit.test.ts \
  src/test/replayPresentationL2Allocation.focused.test.ts \
  --reporter=verbose --reporter=json \
  --outputFile=test-results/replay-presentation/l2-allocation-focused/runner.json