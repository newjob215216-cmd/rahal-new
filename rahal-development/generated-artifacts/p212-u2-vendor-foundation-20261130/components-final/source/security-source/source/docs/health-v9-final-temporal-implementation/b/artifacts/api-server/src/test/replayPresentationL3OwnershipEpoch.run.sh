#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT/artifacts/api-server"
# Only L3 saved-evidence tests. Never execute the 15-scenario/live harness.
NODE_ENV=test pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1 \
  src/test/replayPresentationL3OwnershipEpoch.focused.test.ts \
  --reporter=verbose --reporter=json \
  --outputFile=test-results/replay-presentation/l3-epoch-extension-focused/runner.json