# TEST / NATIVE QUALIFICATION — PREFLIGHT

Status: **INCOMPLETE — staged disposable-fixture approval required.**
No Health closure, Main application, production qualification or population result is claimed.

## Executed in this phase

- Focused Vitest runner: 37 tests, four files, exit 0. Evidence:
  `focused-runner.log`, `focused-runner.json`. These cover DTO/timestamp/math,
  mocked transaction protocol, mocked action branches and cache validation.
  Mock SQL is not native transaction evidence.
- Scoped compiler: exit 0; `scoped-typecheck.log` is empty. Command:
  `node node_modules/typescript/bin/tsc -p docs/health-v9-final-temporal-implementation/tsconfig.verify.json --pretty false`.
  This is the disclosed selected dependency graph, not a full API/mobile build.
- Native decoder probe: PostgreSQL 16.10 in a newly initialized private,
  loopback-only local cluster; node-postgres 8.22.0, pg-types 2.2.0,
  postgres-date 1.0.7. `timestamp-probe.json` contains nine checked boundaries.
  Direct `2025-12-01 00:00:00.123456+00` decodes to Date instant
  `2025-12-01T00:00:00.123Z`; JSONB retains
  `2025-12-01T00:00:00.123456+00:00`. Equivalent offset direct values have
  equal decoded milliseconds. UTC/ISO MDY and actual OID descriptors were
  checked. Infinity is nonfinite; BC produces a finite year-zero Date.
  No inference of full Health admission is made from those decoder facts.
  The transaction rolled back and the private cluster stopped.
- Integrity: all 1,775 protected application hashes unchanged; all 21 delivered
  candidate delta hashes match the implementation manifest; frozen calculator
  unchanged. Evidence: `integrity.json`.

## Failed attempt retained

The first native preflight attempt exited 1 before connecting to PostgreSQL:
the test script tried to resolve transitive `pg-types` from the API package.
Classified **TEST HARNESS SETUP FAILURE**, not a Health product defect.
The script was corrected to resolve it from the installed `pg` package.
The second complete attempt exited 0. The original failure is not counted as
a successful native run. No application dependency or candidate code changed.

## Blocking approval boundary

The delivered native integration test explicitly applies staged
`0064_health_identity_format_additive.sql` and
`0065_health_identity_format_cutover.sql` to its disposable fixture.
The second creates format-specific unique indexes, removes the old unique
index and removes the identity-format default.

These migrations have NOT been executed in this phase. The earlier prohibition
on silently applying staged migrations remains effective. Running this suite
requires approval limited to fixture databases in a newly initialized private
cluster. That approval would not authorize development/production migration,
activation in the running application or applying the candidate to Main.

## Native work not yet executed

Real Health operation freshness and reauthorization; immutable stored/live
selection; native 51/50 witness; different-instant concurrency; category
rollback; writer/index/REINDEX contention; uniqueness arbitration; subscription
horizon; lost/late COMMIT acknowledgement; bounded disposal; endpoint/history
and replacement integrity. Provider transport behaviour is separately
unqualified by local PostgreSQL evidence. Full API/mobile compilation and
signed-in UI also remain unverified. Population testing has not begun.

Source inspection also found producer assertions in the delivered native suite
that still mention raw direct text, and a BC-date rejection case. These require
test-oracle review against the decoded-Date contract before interpreting
failures. They have not been executed or silently corrected.

## Changes in this phase

Only qualification scripts and evidence were added under this directory.
The implementation candidate, calculator, canonical identity, migrations,
protected application source, workspace settings and running workflows were
not modified.