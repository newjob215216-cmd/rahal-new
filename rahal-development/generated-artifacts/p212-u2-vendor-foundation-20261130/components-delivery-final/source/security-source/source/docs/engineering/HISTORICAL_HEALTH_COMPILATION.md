# Application and historical Health compilation

## Authority and purpose

The Owner's Development Workflow Correction authorizes a separate historical
qualification compilation boundary, legitimate fixture/declaration repairs,
and preservation of archived Health source and frozen oracles. It does not
authorize changing Health calculations, locking, expected responses or
historical evidence to obtain a passing check.

The current Owner stabilization directive explicitly separates ordinary current
validation from historical qualification. The original API `tsconfig.json`
and workspace strictness settings remain unchanged:

| API package command | Compilation scope |
|---|---|
| `typecheck` | Current application, then current tests |
| `typecheck:application` | Current application roots only |
| `typecheck:tests` | Current test roots only |
| `typecheck:historical-health` | Explicit historical qualification drivers and their dependencies |
| `typecheck:all` | All three boundaries; any failed boundary fails the command |

These commands use `scripts/typecheck.mjs`. No historical diagnostic is reported
as PASS merely because ordinary current-source validation passes. Compilation
is not execution or acceptance of historical/native qualification.

## Compilation contract

- Read the original API config and retain every root source input exactly once.
  Only the two `healthV9Oracle/currentOperationDriver` entry points belong to the
  explicit historical program. Their transitive dependencies are still checked
  when historical or combined validation is selected.
- Check current application and test source separately with the configured
  workspace dependencies. Test roots are `src/test/` and `.test`/`.spec` source
  files; the remaining current roots form the application boundary. No root is
  dropped, and current boundaries fail if a transitive source import reaches
  `docs/`. Do not apply historical DB aliases to either current boundary.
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
- Do not emit JavaScript, build-info files or execute imports. Run every selected
  program even if an earlier one fails; any diagnostic in a selected boundary
  makes that command fail. The default command selects both current boundaries,
  not historical evidence. Unknown scope arguments are rejected.
- Never filter an archived diagnostic or turn an unused suppression into PASS.

## Original frozen source and approved maintained descendant

The original
`docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts`
contained an obsolete `@ts-expect-error` before its `pg` import. In the verified
installed declaration context, TypeScript reported TS2578 (unused directive).
Original failed receipts remain valid for those original source bytes.

The Owner separately approved removal of exactly this one comment, with no
other fixture-line changes:

```diff
-// @ts-expect-error pg has no package-local declaration in this fixture.
```

The working file at the same path is now the **approved maintained descendant**,
not the original frozen version. `HISTORICAL_HEALTH_SOURCE_PROVENANCE.json`
records both identities, the retained original before-image and archive,
compiler inputs, authority and gate limits:

| Version | SHA-256 |
|---|---|
| Original frozen bytes | `d674ae486065b363aefa02b4e6b210611608d3394bfb8947df2282c93d2bf83a` |
| Approved maintained descendant | `503f5407e31a263b0df5784efad6e8cbfcc6a9181c693c5872ae19e4d1752006` |

The original bytes remain preserved in checksum-bound historical evidence;
historical manifests and failed receipts are not rewritten. New manifests and
compiler receipts identify the descendant separately. A read-only evidence
copy and ZIP provide preservation, not a claim of hardware-enforced WORM storage.

The historical TypeScript command is rerun against the actual descendant,
using the existing TypeScript 5.9.3 context without a virtual source override,
type withholding, exclusion or diagnostic filtering. The approved correction
resolves TS2578; comment-free emitted JavaScript is byte-identical. This is a
compile-only result, not historical/native qualification. `typecheck:all` is
not rerun or relabeled by this focused validation.

## Historical retirement inventory

The accompanying source-bound inventory covers every tracked `docs/`,
`test-results/` and evidence/archive/historical path in the inspected baseline.
It records relative import/export/require edges, literal path references,
directory references, exact-current-source duplicates and unresolved computed
or context-dependent references. A separate active-consumer table uses the
Owner's current-runtime/current-test/historical-qualification categories.

No historical file was deleted or consolidated by this wave. Exact duplicate
bytes are consolidation candidates, not proof of accepted behavioral,
dependency, qualification and evidence replacement. Source retirement requires
that proof plus an immutable-evidence disposition; zero textual references
alone is insufficient. The inventory documents what remains unresolved rather
than marking unproved material obsolete.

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
