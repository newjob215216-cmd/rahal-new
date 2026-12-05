# Environment setup

Use separate development-only configuration. No inherited Clerk, provider,
qualification or production secrets were read or reused in the handoff checks.
Never commit `.env`, credentials, database dumps or private keys.
The root launcher does not automatically load `.env` files.

## Requirements

- Node 22.23.5 and pnpm 10.26.1 were tested; other runtimes/platforms are unverified.
- Independent frozen installs in both exported pnpm workspaces.
- For real API operation: disposable, local PostgreSQL with the expected
  Development schema and migration ledger; migration/application is a separate
  authorized operation, not a startup shortcut.
- For sign-in: same development Clerk test tenant in frontend and backend,
  configured allowed origins/redirects and test users. No tenant/user was
  provisioned or authenticated here.
- Native development additionally needs the existing SDK/toolchain/platform
  prerequisites. Native builds and P2.12 qualification were not attempted.

## API variables (server only unless marked public)

| Name | Requirement |
|---|---|
| `DATABASE_URL` | Explicit disposable loopback PostgreSQL URL; `postgres:`/`postgresql:`, host `localhost`, `127.0.0.1` or `[::1]`; no query/fragment. No production/qualification DB. |
| `CLERK_PUBLISHABLE_KEY` | Test tenant publishable key, prefix `pk_test_`; public by design but configure securely. |
| `CLERK_SECRET_KEY` | Secret from that same test tenant, prefix `sk_test_`; never client-side. |
| `PORT` | Optional integer 1–65535; root API default 5000. |
| `CORS_ORIGINS` | Exact comma-separated browser origins; local example `http://localhost:8080`. A remote origin must match the actual visible scheme, host and port. |
| `NODE_ENV` / `RAHAL_DB_TARGET` | Launcher sets `development` / `default`; rejects production and qualification selection. Do not override guardrails. |

The API has destructive expiry/cleanup/recovery workers at entry startup.
An existing live DB URL must not be used for a “quick test”.
The database package `rahal-development/lib/db/src/databaseConfig.ts` has a
separate qualification branch; this guide **does not authorize using it**.

## Companion variables (public)

| Name | Requirement |
|---|---|
| `EXPO_PUBLIC_API_URL` | Explicit HTTP(S) API origin, no `/api`, path, credentials, query or fragment. Local browser example `http://localhost:5000`. |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Same backend test tenant's publishable key, prefix `pk_test_`. |
| `EXPO_PUBLIC_WEB_ORIGIN` | Optional actual web origin; local example `http://localhost:8080`. |
| `EXPO_PUBLIC_CLERK_PROXY_URL` | Optional existing Clerk proxy; frontend validates HTTPS and exact `/api/__clerk` path. No proxy provisioned here. |
| `FRONTEND_PORT` | Optional launcher port; default 8080. |
| `EXPO_PUBLIC_APP_ENV` | Launcher sets `development`; explicit preview/production inputs are refused. |

`EXPO_PUBLIC_*` values are bundled client-side. Never put a secret Clerk key,
database URL, storage credential or provider token there.

A nonempty explicit API URL intentionally wins over legacy ambient development
domain fallback. Malformed explicit input refuses; preview/production selection
in the source runtime resolver is unchanged. Root development commands are
not preview/production launchers.

## Environment filtering and external features

`scripts/development.mjs` copies a small allowlist (PATH, HOME, temporary/TLS
certificate paths, locale/terminal/CI/browser and development domain variables),
then only the settings relevant to each command. It does not pass inherited
provider/qualification credentials or arbitrary `NODE_OPTIONS`. This is a
development convenience boundary, not an authentication or secret scanner.

Storage defaults to the existing Replit adapter; R2 is an existing alternative.
AWS/Google packages still must resolve even with no provider configured because
the bundle statically imports the adapters. This handoff repaired dependency
lookup only. It did not bind a bucket, call storage, use metadata credentials,
reserve capacity, contact R2 or verify optional provider features.

Maps, AI/voice/media, billing and other optional services retain their own
source-specific configuration/refusal behavior. The constrained root launcher
does not configure them. Consult retained source docs under each workspace
and obtain separate scope before enabling providers or external databases.

No migration, schema-push, native prebuild, provider, production credential,
deployment or qualification command is part of this guide's verified startup.
