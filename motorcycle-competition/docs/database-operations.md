# RAHAL database operations (Phase 2)

This is the operational runbook for the PostgreSQL database and Drizzle
migrations. It deliberately describes the repository as it is today; it does
not imply that a hosted backup service, point-in-time recovery (PITR), or
production migration has been configured.

## Architecture and current state

RAHAL uses PostgreSQL through Drizzle ORM. The schema source is
`lib/db/src/schema/index.ts` (including `lib/db/src/schema/rahal.ts`), the
Drizzle configuration is `lib/db/drizzle.config.ts`, and migration output is
`lib/db/migrations/`. `DATABASE_URL` is the only connection configuration
consumed by the Drizzle config; it must be supplied by the environment and
must never be committed or printed.

The ordered migration history is
`lib/db/migrations/0000_baseline.sql` followed by
`lib/db/migrations/0001_sync_foundation.sql`, with metadata in
`lib/db/migrations/meta/_journal.json` and snapshots
`0000_snapshot.json`/`0001_snapshot.json`. `0000_baseline` creates the
foundation tables, columns, indexes, and foreign keys. `0001_sync_foundation`
adds the Phase 1 `sync_operations`, `sync_changes`, `sync_owner_state`, and
`sync_entities` tables and additive motorcycle synchronization columns. The
journal's `idx` values (0 then 1) and snapshot chain define deterministic
ordering. Do not rewrite, delete, or renumber either applied migration; an
applied migration is immutable.

With this baseline in place, the committed history is intended to support a
from-zero rebuild: an empty PostgreSQL database receives `0000_baseline` and
then `0001_sync_foundation`. The clean rebuild still requires an actual
isolated execution and catalog/data verification; this documentation does not
claim that test has passed. Do not repair migration history by manually
editing production.

Application startup must not run migrations. Migrations are run by one
explicit, controlled deployment/operator process only. Multiple app instances
must not independently run `drizzle-kit migrate`. The mandatory Phase 2 test
entry point is `phase2:migrate`: it is test-target-only, acquires a PostgreSQL
advisory lock before invoking Drizzle, and releases it when the runner exits.
Direct concurrent `drizzle-kit` runners were observed to race and are not an
acceptable alternative. It is not a production migration command.

## Schema-change workflow

1. Change the Drizzle schema source, normally
   `lib/db/src/schema/rahal.ts`. Prefer nullable columns, defaults, new
   tables, and new indexes first so old and new application versions can
   coexist.
2. Generate a migration from the schema:

   ```sh
   pnpm --filter @workspace/db run db:generate
   ```

   Review the new SQL and the updated snapshot/journal under
   `lib/db/migrations/`. Never hand-edit an already-applied migration.
3. Inspect the generated SQL:

   ```sh
   git diff -- lib/db/migrations lib/db/src/schema
   sed -n '1,240p' lib/db/migrations/<new-migration>.sql
   ```

   Search specifically for `DROP`, `TRUNCATE`, `DELETE`, table recreation,
   `ALTER ... TYPE`, dropped indexes/constraints, and foreign-key changes:

   ```sh
   rg -n -i 'drop|truncate|delete|alter table|alter column|using|foreign key|constraint|index' \
     lib/db/migrations/<new-migration>.sql
   ```
4. Apply only to the development database:

   ```sh
   DATABASE_URL="$DEV_DATABASE_URL" \
     pnpm --filter @workspace/db run db:migrate
   ```

   `DATABASE_URL` above is illustrative shell indirection: set it to a
   separately provisioned development database, never production.
5. Verify schema and data (see [Integrity and validation](#integrity-and-validation)),
   run the relevant API and Phase 1 tests, and inspect the migration journal.
6. Run the clean-history and existing-data exercises against disposable,
   isolated PostgreSQL databases. The clean-history expectation is now that
   `0000_baseline` applies first and `0001_sync_foundation` applies second,
   with no migration failure and all expected objects present. Record the
   actual result; do not call it a pass without evidence.
7. Commit the schema, SQL, snapshot, and journal together. A schema change
   without its migration is incomplete.
8. Prepare production using the checklist below. Production application
   instances remain stopped or on a deployment mode that cannot migrate until
   the one migration runner finishes.

`push` and `push-force` exist in `lib/db/package.json` for development
convenience only. They are not production migration commands and must not
replace a committed migration.

`phase2:validate` rejects potentially destructive SQL by default. If a
reviewed migration intentionally requires such SQL, the reviewer must
explicitly run `PHASE2_ALLOW_DESTRUCTIVE=1 pnpm --filter @workspace/db run
phase2:validate` and retain the destructive-operation approval with the
release evidence. This variable is not a silent production bypass.

## Additive-first and destructive review

Treat `DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, destructive table recreation,
incompatible type changes, removed indexes or constraints, and foreign-key
changes as a stop-and-review event. The author must state affected tables,
estimated rows, compatibility impact, data-preservation plan, and rollback or
restore plan. Obtain explicit approval before production. Prefer an
expand/contract sequence: add a nullable/defaulted replacement, backfill and
verify, deploy readers/writers, then remove the old structure in a separately
reviewed migration. Never silently automate destructive production changes.

## Exact validation and test commands

The commands below use disposable URLs supplied by the operator. They do not
claim results until actually run.

```sh
# Validate migration metadata and ordering without applying a database change.
pnpm --filter @workspace/db run phase2:validate

# Drizzle's schema/migration consistency check (does not replace phase2:validate).
DATABASE_URL="$DEV_DATABASE_URL" \
  pnpm --filter @workspace/db exec drizzle-kit check --config ./drizzle.config.ts

# Generate (only after changing the schema source).
DATABASE_URL="$DEV_DATABASE_URL" \
  pnpm --filter @workspace/db run db:generate

# Inspect generated SQL and metadata.
git diff --check
git diff -- lib/db/migrations lib/db/src/schema
cat lib/db/migrations/meta/_journal.json

# Apply pending committed migrations to development.
DATABASE_URL="$DEV_DATABASE_URL" \
  pnpm --filter @workspace/db run db:migrate

# Strict Phase 2 migration and integrity checks use a disposable phase2_test_* database.
PHASE2_TEST_DATABASE_URL="$PHASE2_TEST_DATABASE_URL" \
  pnpm --filter @workspace/db run phase2:migrate
PHASE2_TEST_DATABASE_URL="$PHASE2_TEST_DATABASE_URL" \
  pnpm --filter @workspace/db run phase2:integrity

# Full Phase 2 suite: provisions isolated phase2_test_* databases from an
# admin database, then tests clean rebuild, existing data, restore, catalog,
# integrity, metadata, environment separation, and concurrency. The explicit
# acknowledgement authorizes create/drop of disposable test databases.
NODE_ENV=test \
PHASE2_TEST_ADMIN_DATABASE_URL="$PHASE2_TEST_ADMIN_DATABASE_URL" \
PHASE2_TEST_ADMIN_ACK=CREATE_DROP_PHASE2_TEST_DATABASES \
  pnpm --filter @workspace/db run phase2:test

# Phase 2 backup smoke test (isolated test database only; not production backup automation).
PHASE2_TEST_DATABASE_URL="$PHASE2_TEST_DATABASE_URL" \
PHASE2_BACKUP_FILE="/secure/test/rahal-phase2-test.dump" \
  pnpm --filter @workspace/db run phase2:backup

# Phase 1 integration tests use a disposable database named phase1_test_*.
NODE_ENV=test PHASE1_TEST_DATABASE_URL="$PHASE1_TEST_DATABASE_URL" \
  pnpm --filter @workspace/api-server run test:integration

# Workspace checks.
pnpm run typecheck
pnpm run build
```

For a clean rebuild, provision an empty disposable database whose name starts
with `phase2_test_`, set `PHASE2_TEST_DATABASE_URL`, and run
`pnpm --filter @workspace/db run phase2:migrate`. This invokes Drizzle against
that isolated target and must apply `0000_baseline` then
`0001_sync_foundation`; follow it with `phase2:integrity` and catalog checks
for every expected table, column, index, constraint, and synchronization
table. For existing-data testing, load representative rows for users,
motorcycles, rides, maintenance schedules and records, fuel logs, expenses,
parts, documents, and synchronization tables; record pre-migration counts and
relationship checks, run the migrations, and compare counts and identities
afterward. Do not use production or destroy the development database.

## Backup policy

The application repository does not provide or prove an automated backup.
PITR is not currently available merely because PostgreSQL is in use. A future
production provider/operator must implement and evidence the following:

* Take a complete logical PostgreSQL backup at least daily, and before every
  production migration or other destructive operation. For a material
  production workload, use provider-managed daily full backups plus WAL
  archiving for a documented RPO; do not call that active until configured.
* Retain daily backups for 35 days, weekly backups for 12 weeks, and monthly
  backups for 12 months, subject to legal/privacy requirements. Record the
  actual policy when a provider is selected.
* Encrypt in transit and at rest. Encrypt dump files with a managed key or
  equivalent before they leave the database host; keys must be separate from
  the backup and access audited.
* Permit backup/restore access only to named operators or a dedicated
  service identity using least privilege and MFA. Never put credentials in
  source, tickets, or shell history.
* Name files as
  `rahal-<environment>-full-YYYYMMDDTHHMMSSZ-<migration-tag>.dump.enc`.
  Store a companion SHA-256 file and immutable metadata containing UTC time,
  source environment, server/provider, format, migration tag, and retention
  expiry. Do not include passwords in names or metadata.
* Verify the checksum after upload and periodically restore a sample into an
  isolated database. A successful dump command alone is not backup
  verification.

Example operator commands (run only with an approved, non-production test
target for restore) are:

```sh
pg_dump --format=custom --no-owner --no-acl \
  --file="rahal-production-full-YYYYMMDDTHHMMSSZ-0001_sync_foundation.dump" \
  "$PRODUCTION_DATABASE_URL"
sha256sum rahal-production-full-*.dump > rahal-production-full-*.dump.sha256
sha256sum --check rahal-production-full-*.dump.sha256
```

The dump must be encrypted and transferred to the approved restricted store
before it is considered a production backup. The unencrypted example file is
temporary and must be removed according to the security policy.

## Restore test and recovery limits

To verify a backup, create a new isolated PostgreSQL database (never
production), restore with `pg_restore --clean --if-exists --no-owner`, run the
checksum and integrity checks, and compare representative row counts and
relationships. Verify users, motorcycles, rides, maintenance records,
`sync_operations`, `sync_changes`, `sync_owner_state`, and `sync_entities`,
plus indexes and constraints. Destroy only that isolated database after
evidence is captured. Never reset development or production for this test.

Currently recoverable, if an operator has actually created and retained a
valid dump, is the database state represented by that dump. Currently not
recoverable through this repository alone is an arbitrary timestamp between
dumps, deleted rows after the last dump, or a backup that was never created.
PITR requires provider WAL archiving, a restore target workflow, retention,
credentials, and a tested runbook; none is established here. RPO/RTO are
therefore not promised. Select and document a provider before production
launch, then test full restore and PITR separately.

## Integrity and validation

Run checks using a read-only diagnostic connection. Adapt table names only
when a reviewed schema change changes them:

```sql
-- Orphan checks (each query must return zero rows).
SELECT m.id FROM motorcycles m LEFT JOIN rahal_users u ON u.id=m.owner_id WHERE u.id IS NULL;
SELECT r.id FROM rides r LEFT JOIN motorcycles m ON m.id=r.motorcycle_id WHERE m.id IS NULL;
SELECT s.id FROM maintenance_schedules s LEFT JOIN motorcycles m ON m.id=s.motorcycle_id WHERE m.id IS NULL;
SELECT c.cursor FROM sync_changes c LEFT JOIN rahal_users u ON u.id=c.owner_id WHERE u.id IS NULL;
SELECT e.entity_id FROM sync_entities e LEFT JOIN rahal_users u ON u.id=e.owner_id WHERE u.id IS NULL;

-- Duplicate identifiers and invalid required values.
SELECT email, count(*) FROM rahal_users GROUP BY email HAVING count(*) > 1;
SELECT owner_id, operation_id, count(*) FROM sync_operations
  GROUP BY owner_id, operation_id HAVING count(*) > 1;
SELECT id FROM motorcycles WHERE owner_id IS NULL OR manufacturer IS NULL OR model IS NULL;
SELECT id FROM motorcycles WHERE revision < 1;
```

Also inspect PostgreSQL's catalog for expected tables, columns, indexes, and
foreign keys, and compare the result with the committed schema and migration
snapshot. Foreign-key enforcement and unique constraints must be tested with
invalid fixtures in an isolated test database, never by corrupting a shared
database. A check passes only when its actual result is recorded; no
always-success health check is acceptable.

## Schema drift detection

Use the strict Phase 2 workflow in CI or before release:

1. Run `pnpm --filter @workspace/db run phase2:validate` to verify migration
   files, journal indexes, and snapshot chaining.
2. Run `DATABASE_URL="$DEV_DATABASE_URL" pnpm --filter @workspace/db run
   db:generate` and require it to return **no schema changes**. Unexpected
   generated SQL or snapshot changes mean the committed schema and migration
   history are out of sync; inspect and commit the intended migration before
   continuing.
3. Run the exact catalog comparison suite:

   ```sh
    NODE_ENV=test \
    PHASE2_TEST_ADMIN_DATABASE_URL="$PHASE2_TEST_ADMIN_DATABASE_URL" \
    PHASE2_TEST_ADMIN_ACK=CREATE_DROP_PHASE2_TEST_DATABASES \
     pnpm --filter @workspace/db run phase2:test
   ```

   `phase2:test` provisions isolated `phase2_test_*` databases and compares
   tables, columns, keys, constraints, indexes, and foreign-key semantics
   against the committed snapshot. It also exercises migration metadata and
   concurrency. Any database change not represented by a committed migration
   is drift and must be investigated; do not “fix” it with `push-force`.
   Capture the database identifier and migration journal version, but never
   log a full `DATABASE_URL`.

## Environment separation and migration concurrency

Use distinct credentials and databases for development, test, staging, and
production. Phase 2 disposable databases and the databases provisioned by
`phase2:test` must use the `phase2_test_` prefix. The
`PHASE2_TEST_ADMIN_DATABASE_URL` value is an admin database used only to
create/drop those targets; it must not itself be a `phase2_test_` database, and
must not equal an application development or production target. The required
`PHASE2_TEST_ADMIN_ACK=CREATE_DROP_PHASE2_TEST_DATABASES` is an explicit
operator acknowledgement, not a production setting.

`DATABASE_URL` remains the application's normal development/runtime connection
configuration. The Phase 2 suite must not replace it with an admin URL, and
environment safety rejects a production URL (including a value equal to the
application's production `DATABASE_URL`) when used as a test/admin target.
Review host and database name before every command. Keep production
credentials out of local files and CI output.

The controlled runner's session-level PostgreSQL advisory lock serializes
`phase2:migrate` calls targeting the same disposable test database. This is
mandatory because direct concurrent Drizzle runners were observed to race.
Exactly one controlled test job/operator invokes `phase2:migrate`; application
instances and ad-hoc `drizzle-kit migrate` processes never do. Record the
runner output and migration journal. If a second direct runner is detected,
stop it rather than allowing a race. `phase2:migrate` remains test-target-only.

## Production migration procedure

Production remains untouched by Phase 2 documentation and testing. When an
approved migration is eventually scheduled:

1. Announce a maintenance window and confirm the exact production URL without
   printing it.
2. Create, encrypt, checksum, and verify a fresh backup; record its immutable
   location and restore-test status.
3. Verify the committed SQL, snapshot, journal, destructive-operation review,
   and successful development/staging tests.
4. Confirm migration status and the expected pending tag using the Replit
   Publish deployment's supported schema migration flow.
5. Quiesce incompatible writes or use a backward-compatible expand step.
6. For Replit-managed production, use the Replit **Publish** flow's
   provider-supported database schema migration step for the committed
   migrations. Do not set a production URL as
   `PHASE2_TEST_DATABASE_URL`, and do not use the test-target-only
   `phase2:migrate`, `db:migrate`, or a direct `drizzle-kit migrate` command as
   a custom production procedure.
7. Verify catalog objects, migration metadata, integrity queries, critical
   row counts, sync tables, and application health.
8. Monitor errors, latency, constraint violations, and synchronization behavior
   for the agreed observation window.
9. If verification fails, stop writes/deployment and invoke the incident
   response. Preserve logs and the backup; do not improvise SQL in production.

For a future external production provider, exclusive migration execution,
backup scheduling, WAL/PITR, restore targets, credentials, and their
verification are provider-specific. They must be implemented and tested
before launch; this repository does not claim to provide them.

Migration rollback means applying a specifically authored, reviewed down or
forward-fix migration. Drizzle does not make every migration automatically
reversible, and dropping data cannot be recovered by “rolling back” SQL.
Database restoration means replacing/rebuilding a database from a backup (or
future provider PITR) and can lose changes after that recovery point. Choose
rollback only when the migration is demonstrably reversible and data remains
safe; choose restore when data/schema corruption requires returning to a known
backup, with an explicit decision about writes made since that backup.

## Emergency response

Stop the deployment and prevent additional migration runners. Keep the
affected database available for evidence unless continuing writes would worsen
corruption; if necessary, put the application in a read-only/maintenance mode.
Record UTC time, migration tag, symptoms, affected tables, and last verified
backup without exposing secrets. Run read-only integrity checks, page the
database owner, and decide between a reviewed forward fix, migration rollback,
or isolated restore rehearsal. Do not delete rows, run `push-force`, reset a
shared database, or restore directly over production without approval and a
fresh verified backup. After recovery, compare critical counts and sync
invariants, test the application, monitor, and document the incident.

## Evidence and Phase 2 status

This file documents commands and procedures; it does not claim that any
command, backup, restore, clean rebuild, schema-drift check, or regression
test has passed, and it does not claim hosted backups or PITR. Execution
evidence and results belong in
`RAHAL_PHASE_2_IMPLEMENTATION_REPORT.md` once that report is created. The
report must include the exact command, environment (without secrets),
migration tag, database identifier, test name, and observed result. No
production database should be accessed or modified while performing this
documentation task.