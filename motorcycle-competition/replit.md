# RAHAL Motorcycle Companion

RAHAL is a dark-first mobile companion for motorcycle owners to manage a garage, motorcycle profiles, mileage, and a trusted digital history.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env for database push: `DATABASE_URL` — Postgres connection string
- Managed auth secrets are provisioned by the workspace auth setup: `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Mobile app: `artifacts/rahal`
- Shared garage state and local persistence: `artifacts/rahal/context/GarageContext.tsx`
- Mobile theme tokens: `artifacts/rahal/constants/colors.ts`
- PostgreSQL-ready schema: `lib/db/src/schema/rahal.ts`
- API server: `artifacts/api-server`

## Architecture decisions

- Phase 1 keeps the mobile garage usable offline with AsyncStorage while the PostgreSQL schema is prepared for server synchronization.
- The active motorcycle is explicit and persisted separately so every future maintenance, ride, expense, and AI query can be scoped to one bike.
- Official technical data and AI features are intentionally not invented in the first build; future AI responses must distinguish verified facts from recommendations and unknowns.
- Auth uses the Replit-managed Clerk foundation; the mobile UI is custom and native-friendly rather than using hosted auth screens.

## Product

Phase 1 includes a persistent garage with motorcycle creation, photo selection, switching, profile details, maintenance-distance overview, pre-ride checklist, ride timer with local mileage updates, optional location permission entry, and an auth-ready account surface.

Deferred to later phases: verified knowledge ingestion, deterministic maintenance schedules, saved service history, route-based ride tracking and offline sync, maps provider integration, fuel and expense analytics, AI retrieval/conversations, documents/passport, workshops, ownership transfers, subscriptions, and full localization/RTL.

## User preferences

- RAHAL should feel premium and motorcycle-focused without looking like a banking dashboard.

## Gotchas

- The Expo workflow provides the development domain and Clerk publishable key through the package dev script; do not hardcode either in mobile code.
- The database schema is foundation-only until API routes and migrations are explicitly added in a later phase.

## Phase 2 validation gate

- Phase 2 code is ready for validation, but Phase 2 is **not signed off**. Camera configuration is verified; the API foundation is verified with existing tests. Authenticated Edit cold load and two-account UI checks await real disposable development Clerk accounts; iOS and Android photo/camera flows await manual device validation and native build credentials.
- Freeze Garage production changes unless a real device/account test exposes a reproducible implementation defect; fix only that defect and rerun its affected checks. Do not change the protected mileage API, legacy Phase 11 test, auth/Clerk boundary, ownership/capacity, private storage, Phase 1, or Navigation SDK configuration. The Phase 11 legacy mileage expectation remains failed and out of scope.
- On every manual/browser result, record platform, OS version, build/version, account, test, result, failure details, and whether data persisted. Final sign-off requires passing iOS and Android photo/camera flows, authenticated direct Edit cold load, authenticated profile/photo mutations, cross-account isolation, and no unexplained Garage regression. Do not start Phase 3 without explicit user approval of final Phase 2 sign-off.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
