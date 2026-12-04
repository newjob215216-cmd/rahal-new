#!/usr/bin/env bash
set -euo pipefail

# Do not allow dependency lifecycle hooks to perform database or runtime work.
pnpm install --frozen-lockfile --ignore-scripts
pnpm --filter @workspace/api-server run build
printf '%s\n' 'Post-merge setup complete. Database migrations were not run; they require a separate, explicitly authorized operation.'