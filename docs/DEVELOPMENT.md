# Development setup

## Ownership and prerequisites

Use Node **22.23.5** and pnpm **10.26.1** (the tools used for the checks in this
delivery). These are ordinary build tools, **not** a P2.12 qualified runtime.
Other runtime versions were not verified here.

Run commands below from the repository root unless explicitly stated.
Do not install at the repository root: its package file contains only command
shortcuts, no application dependencies. Do not add a root pnpm workspace.

```sh
pnpm --dir rahal-development install --frozen-lockfile --ignore-scripts
pnpm --dir motorcycle-competition install --frozen-lockfile --ignore-scripts
node scripts/development.mjs build-api
```

Each workspace retains its own lockfile, catalog, overrides and package names.
The same `@workspace/*` names resolve only within the owning workspace.
Lifecycle scripts are deliberately not needed for the verified API/web builds.
Do not run schema-push, migration, native-prebuild or broad recursive scripts
as an installation shortcut.

## Configure development safely

Set these values through your development environment's secure configuration,
not in committed files. The launchers do not load `.env` files automatically.
Do not reuse production or qualification credentials/data. This task did not
use the inherited Clerk or qualification secrets.

### Development API

| Variable | Requirement |
|---|---|
| `DATABASE_URL` | Your separately provisioned, disposable local PostgreSQL development database; loopback host only, no URL query options |
| `CLERK_PUBLISHABLE_KEY` | Development test-tenant publishable key (`pk_test_…`) |
| `CLERK_SECRET_KEY` | Secret key from that same test tenant (`sk_test_…`); server only |
| `PORT` | Optional, defaults to `5000` |
| `CORS_ORIGINS` | Exact comma-separated browser origins; for local web use `http://localhost:8080`; for proxied web use its actual HTTPS origin, including an external port when present |

The database must already have the Development backend's expected schema and
migration ledger. See `rahal-development/lib/db/migrations` and the existing
database documentation. No schema was created or migrated by this delivery.
`GET /api/healthz` is liveness only; `GET /api/readyz` checks database/migration
readiness and returns 503 if not ready. Most business requests also need
database-backed request protection and account state.

The launcher sets `NODE_ENV=development` and `RAHAL_DB_TARGET=default`, rejects
qualification targets, non-loopback database URLs and live Clerk keys, and
does not forward inherited provider credentials. It does not provision a
database, create accounts, seed success data or enable mock authentication.
For an external non-production database or optional providers, use the existing
source-specific operational instructions only after separate authorization;
the constrained root launcher intentionally does not support them.

### Companion frontend

| Variable | Requirement |
|---|---|
| `EXPO_PUBLIC_API_URL` | Explicit API **origin**, e.g. `http://localhost:5000` for a local browser; no `/api` suffix, credentials, query or fragment |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Publishable key from the backend's **same development test tenant** |
| `EXPO_PUBLIC_WEB_ORIGIN` | Browser-visible frontend origin, e.g. `http://localhost:8080` |
| `EXPO_PUBLIC_CLERK_PROXY_URL` | Optional existing HTTPS Clerk proxy URL ending exactly `/api/__clerk`, if the environment requires it |
| `FRONTEND_PORT` | Optional, defaults to `8080` |

Only publishable client values go in `EXPO_PUBLIC_*`. Never put a secret key,
database URL or provider credential there. Both apps already use Clerk;
this delivery does not migrate auth or provision a new tenant.

An explicit API URL now wins over stale `EXPO_PUBLIC_DOMAIN` values.
The legacy development-domain fallback remains when no explicit URL is given.
The root launcher omits the inherited domain altogether.

For Replit or a device, `localhost` is **not** the remote backend: set the
actual reachable **development** API HTTPS origin and frontend web origin.
Use the development runtime's supplied API domain, not a guessed published
URL. Set the API's CORS allowlist to the actual browser origin. Native bearer
clients do not send browser CORS headers. Authentication still requires a valid
test-tenant session and existing backend authorization.

## Run

Terminal 1, after configuring the API variables:

```sh
node scripts/development.mjs api
```

Terminal 2, after configuring the frontend variables:

```sh
node scripts/development.mjs frontend
```

The frontend command first compiles the existing workspace `expo-location`
fork and then starts the **existing Companion app** with Expo web.
CI mode prevents its module compiler from entering an indefinite watch loop.
The API command runs the generated Development API bundle; it does not
automatically rebuild or migrate anything.

Equivalent root script shortcuts are `pnpm run build:api`,
`pnpm run dev:api`, `pnpm run dev:frontend`, `pnpm run build:frontend`
and `pnpm run check:compat`. Explicit `node scripts/development.mjs …`
commands avoid ambiguity in parent workspaces.

## Basic checks and output locations

```sh
node --experimental-strip-types --test \
  scripts/development.test.mjs \
  motorcycle-competition/artifacts/rahal/lib/runtimeConfig.test.ts
node scripts/development.mjs build-api
# Requires the frontend public development settings above:
node scripts/development.mjs build-frontend
```

- API output: `rahal-development/.development-output/api/`. The opt-in
  `--development-output` build mode leaves the exported, tracked `dist/`
  snapshots untouched. Existing standalone build behavior is retained.
- Frontend web output: `motorcycle-competition/artifacts/rahal/dist/`.
- Location fork output: `motorcycle-competition/lib/expo-location/build/`.
- These new output directories are ignored by Git and deployment packaging.

Do not run the historical all-project build/type/test campaigns as baseline
acceptance. See `VERIFICATION.md` for exactly what was and was not checked.
Android/iOS source is preserved, but device builds, native prebuild cleanup and
native qualification were not run. Do not clean tracked or nonignored native
inputs.

## Expected diagnostics

- Missing API/database/Clerk settings: root launcher exits 1 with the missing
  **variable name**, before spawning a service.
- A malformed API origin or production/qualification settings: launcher refuses
  them; it does not silently fall back to the original application's backend.
- Missing/unready database: existing API readiness/request-protection errors,
  including `NOT_READY` or `RATE_LIMIT_UNAVAILABLE`; never a fake success.
- Unknown/mismatched Clerk tenant, browser origins or native application
  configuration: real auth setup must be corrected in the chosen development
  environment. Sign-in was not validated in this delivery.
- Missing provider configuration: affected storage/maps/AI/billing features
  remain unavailable. The root launchers do not enable those external services.
