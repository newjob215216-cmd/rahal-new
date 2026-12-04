# Application and historical Health compilation

## Authority and purpose

The Owner's Development Workflow Correction authorizes a separate historical
qualification compilation boundary, legitimate fixture/declaration repairs,
and preservation of archived Health source and frozen oracles. It does not
authorize changing Health calculations, locking, expected responses or
historical evidence to obtain a passing check.

`pnpm --filter @workspace/api-server run typecheck` runs
`artifacts/api-server/scripts/typecheck.mjs`. The original API `tsconfig.json`
and workspace strictness settings remain unchanged.

## Compilation contract

- Read the original API config and retain every root source input exactly once.
  Only the two `healthV9Oracle/currentOperationDriver` entry points move to the
  historical program. Their transitive source dependencies are still checked.
- Check current application and test source with the configured workspace
  dependencies. Do not apply historical DB aliases to the application.
- Check historical qualification separately, with its archived schema and
  the installed API/DB dependency context used by the existing native Vitest
  driver. Resolve relative imports at their original paths, never at a copied
  source tree or current replacement.
- `scripts/qualificationDb.d.ts` describes the existing qualification-only
  DB adapter's `Pool` and `NodePgDatabase<archived schema>` exports. The immutable
  adapter uses untyped `createRequire`; the declaration adds no runtime adapter,
  database connection, schema change or invented implementation.
- Preserve inherited compiler checks. For no-emit checks only, use the common
  workspace source root and permit `.ts` import extensions used by the
  existing qualification checker. Neither setting suppresses type diagnostics.
- Do not emit JavaScript, build-info files or execute imports. Run both programs
  even if the first fails; any diagnostic makes the overall command fail.
- Never filter an archived diagnostic or turn an unused suppression into PASS.

## Remaining archived-source blocker

After dependency-context correction, the archived
`docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts:13`
has an obsolete `@ts-expect-error` before its `pg` import. The installed,
explicitly declared `@types/pg` now resolves correctly, so TypeScript reports
TS2578 (unused directive). The historical source remains byte-for-byte intact.

The supported engineering correction is to remove only that obsolete directive
in a separately Owner-approved maintained qualification descendant, preserving
the frozen archive and recording its provenance. The current directive does
not establish such a descendant or authorize editing the archived fixture.
Until that boundary is explicitly approved, historical compilation and the
combined API command remain FAILED, even when current-source compilation passes.

## Protected integration finding

The matching development run `45628924359`, commit
`b4ede99290c0a30f80857e175eedcc9a9f6fa871`, still reports two failures at
`artifacts/api-server/src/test/phase9.integration.test.ts:354` and `:555`.
Those assertions expect all concurrent recalculation responses to be 200.

`src/lib/healthPublicationOwner.ts` documents existing-owner locking with
`FOR UPDATE NOWAIT`, no retry and caller-owned rollback/disposition.
The route's generic Health failure handling returns 503. The original raw
integration log records 503 responses and the failing owner-lock query. This
supports an expectation/contract conflict; it does not establish a particular
PostgreSQL SQLSTATE or authorize changing either contract.

No locking, calculation, assertion, retry, serialization, timeout or oracle
change is included in this repair. An accepted Owner concurrency decision is
still required before changing that protected behavior.

## Validation

Run only relevant changed-path checks. `scripts/typecheck.test.mjs` verifies
input partitioning, retained live roots, dependency-context isolation, strict
type failures, missing-relative-import failure and non-execution of fixtures.
Successful unchanged deletion/integration receipts are reused with their exact
source bindings, not repeatedly rerun or described as new local results.

Development publication never implies native qualification: U2 stays OPEN,
U3/U4 inactive. Missing provider contracts, lawful retention authority and backup
expiry evidence continue to block final external account erasure independently.
