# Phase 1 PostgreSQL integration tests

These tests start the real Express application and use its real Clerk
middleware boundary, routes, Drizzle client, and PostgreSQL transactions.
There are no database or synchronization mocks.

1. Provision an empty disposable PostgreSQL database whose name starts with
   `phase1_test_` (never the workspace development or production database).
2. Run with `NODE_ENV=test`,
   `PHASE1_TEST_DATABASE_URL=postgres://.../throwaway_db`, and optionally
   `PHASE1_TEST_AUTH_SECRET`.
3. Execute `pnpm --filter @workspace/api-server run test:integration`.

The fixture rejects a missing URL, the configured `DATABASE_URL`, database
URLs whose host/name contains `dev`, `development`, `prod`, or `production`,
and database names without the `phase1_test_` prefix. It runs Drizzle push in
that empty database and closes the pool during teardown. The command that
provisions the test database must drop it afterward, preferably with a shell
`trap`, even when tests fail. No development or production rows are touched.

Test identity injection is only accepted when `NODE_ENV=test` and is protected
by an HMAC signature (`x-phase1-test-user` and
`x-phase1-test-signature`). Production retains Clerk authentication unchanged.