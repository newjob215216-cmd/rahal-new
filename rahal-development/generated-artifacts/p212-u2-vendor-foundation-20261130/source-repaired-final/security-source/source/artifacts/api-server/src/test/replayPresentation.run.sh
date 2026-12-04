#!/usr/bin/env bash
# Test-only private cluster; never inherits the application's database target.
set -euo pipefail
case "${1:---harness-validation}" in
  --harness-validation)
    TESTS=(src/test/replayPresentationHarness.focused.test.ts src/test/replayPresentationHarness.validation.test.ts)
    RESULTS=test-results/replay-presentation/harness-correction ;;
  --bounded-execution)
    TESTS=(src/test/replayPresentation.integration.test.ts)
    RESULTS=test-results/replay-presentation ;;
  *) echo "Use --harness-validation or separately authorized --bounded-execution" >&2; exit 2 ;;
esac
ROOT="$(git rev-parse --show-toplevel)"
TMP="$(mktemp -d /tmp/rahal-replay-presentation.XXXXXX)"
cleanup() {
  pg_ctl -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
initdb -D "$TMP/data" --username=postgres --auth=trust --no-locale >/dev/null
pg_ctl -D "$TMP/data" -l "$TMP/postgres.log" \
  -o "-h 127.0.0.1 -p 55439 -k $TMP" -w start >/dev/null
mkdir -p "$ROOT/artifacts/api-server/$RESULTS"
cd "$ROOT/artifacts/api-server"
# These are subprocess-only fixture values, not workspace/deployment settings.
NODE_ENV=test DATABASE_URL=postgresql://postgres@127.0.0.1:55439/postgres \
  pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1 \
  --testTimeout=120000 --hookTimeout=120000 \
  "${TESTS[@]}" \
  --reporter=verbose --reporter=json \
  --outputFile="$RESULTS/runner.json"