#!/usr/bin/env bash
# Never uses ambient database credentials/targets. New owner-local PostgreSQL
# cluster, disposable fixture DB, real migrations; no production/provider calls.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PG_BIN="$(dirname "$(command -v initdb)")"
LAB="$(mktemp -d /tmp/scanner-consent-XXXXXX)"
cleanup() {
  "$PG_BIN/pg_ctl" -D "$LAB/data" -m fast stop >/dev/null 2>&1 || true
  rm -rf -- "$LAB"
}
trap cleanup EXIT
mkdir "$LAB/socket"
"$PG_BIN/initdb" -D "$LAB/data" -A trust -U scanner_test --no-locale >"$LAB/init.log"
# Unix sockets avoid guessing a free native TCP port or touching another server.
"$PG_BIN/pg_ctl" -D "$LAB/data" -l "$LAB/postgres.log" \
  -o "-h '' -k $LAB/socket -p 5432 -F" -w start >/dev/null
ENCODED_SOCKET="$(node -e 'console.log(encodeURIComponent(process.argv[1]))' "$LAB/socket")"
# phase1Harness selects /postgres for administration and creates its own fresh DB.
export DATABASE_URL="postgresql://scanner_test@${ENCODED_SOCKET}:5432/scanner_disposable"
export MIGRATION_DATABASE_URL="$DATABASE_URL"
export NODE_ENV=test RAHAL_DB_TARGET=default
unset PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY PGSSLNEGOTIATION
unset RAHAL_QUALIFICATION_DATABASE_URL RAHAL_QUALIFICATION_RDS_CA_PEM
unset OPENAI_API_KEY AI_INTEGRATIONS_OPENAI_API_KEY
if [ "$#" -eq 0 ]; then
  set -- src/test/scannerConsent.integration.test.ts src/routes/aiReceipt.test.ts \
    src/test/scannerUpload.integration.test.ts src/lib/storage/replitScannerWrite.test.ts src/lib/storage/r2Adapter.test.ts \
    src/test/scannerSecurityCorrections.integration.test.ts src/lib/storage/scannerObjectIdentity.test.ts src/lib/storage/r2ScannerTransport.test.ts \
    src/routes/aiMediaVision.test.ts src/routes/aiMediaVoice.test.ts src/lib/aiMediaCleanup.test.ts
fi
pnpm --filter @workspace/api-server exec vitest run --no-cache \
  --testTimeout=30000 --hookTimeout=120000 "$@"
