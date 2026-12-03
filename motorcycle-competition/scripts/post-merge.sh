#!/bin/bash
set -e
pnpm install --frozen-lockfile
# Apply only committed, reviewed migrations. Never use schema push here: it can
# silently mutate or drop production objects and bypasses the migration ledger.
pnpm --filter @workspace/db run db:migrate
pnpm run typecheck:libs
pnpm --filter @workspace/api-server run typecheck
