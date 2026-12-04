#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT/artifacts/api-server"
# Saved evidence only. No database, server, allocation controller or other suite.
NODE_ENV=test pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1 \
  src/test/replayPresentationOwnershipAudit.focused.test.ts \
  --reporter=verbose --reporter=json \
  --outputFile=test-results/replay-presentation/l2-audit-extension-focused/runner.json