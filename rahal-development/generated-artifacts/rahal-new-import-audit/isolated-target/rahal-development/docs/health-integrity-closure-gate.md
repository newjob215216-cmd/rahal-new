# Health Integrity Closure Gate — A–O handoff

## A. Exact revision

Inspected `main` at `dceeed01b283b23b1813007ddb5d72a53b6e0974`, clean,
in the sole worktree `/home/runner/workspace`. One commit follows the previous
baseline `ad9ce28d8e59ca27a414bf20802eaac8f1fefcbd`: the bounded Health
Integrity hardening implementation. Local main was 57 commits ahead of cached
`main-repl/main` (`85b119e`); cached origin/main was `f53eabb`.
No remote fetch or production-parity assertion was made.
The prior hardening is retained; this report supersedes its remaining-blocker
status, not its recorded historical test results.

## B. Migration diagnosis and result

Initial recorded head: `0061_component_transfer_free_text_redaction`,
SHA-256 `57f6a0a9fbdc7895acf6c2c74fe9a2d58648913ddd5b23a54e8fab04ad0cbeb0`.
Initial declared head: `0062_component_historical_profile_lifecycle`,
SHA-256 `0c908c69d5a8e61210c72c6410667ddc2b704d53c9e728ee697fec9c7844f353`.

All 62 recorded hashes matched the filesystem prefix exactly. Only 0062 was
missing: a missing application, not a damaged ledger or intentional exclusion.
There is no evidence identifying which earlier operational step omitted it.
Readiness was correct to reject the incomplete chain. The missing function
replacement permits retirement of saved historical profile pins without
requiring their obsolete assignment to remain active; it does not rewrite rows.

The complete chain was applied twice in a disposable database, with 18 component
lifecycle tests passing. The configured database was verified as local
development before applying 0062 using the established `db:migrate` command.
Readiness then became 200.

This closure adds `0063_credit_retained_value.sql`: two nonnegative accounting
fields and a replacement balance-bound constraint. It adds no commercial
entitlements, changes no historical migration, and restores no conjectured
historical balance. The schema matches the additive SQL. It too was verified
through disposable fixtures applying the chain twice before development use.

Final development ledger: **64 declared / 64 applied; all 64 hashes match**.
Final head: `0063_credit_retained_value`, SHA-256
`27dd2db168070f80a6996a18b25c08da2e00a2c40118589c7b432b2ad2e5bd7d`.
Repeat application was a no-op. Production was neither queried nor modified.

## C. Provider lifecycle fixes

`routes/aiReceipt.ts::setReceiptExtractorForTests` provides a test-only external
OCR boundary; it throws outside NODE_ENV=test. The real route, authorization,
transactions, credit ledger and maintenance command still execute in tests.
File retrieval/stream/deletion are controlled external storage seams; neither
authentication nor database behavior is mocked.

The prior shared resolver already reauthorized after provider return. What was
missing was evidence for the interval between dispatch and return. Seven
parameterized tests in `healthIntegrityGate.integration.test.ts` pause extraction,
change state in real PostgreSQL, then release the result:

| Scenario | Observed result |
| --- | --- |
| Ownership transfer | No maintenance; reservation refunded |
| Garage lock | No maintenance; reservation refunded |
| Deletion | No maintenance; reservation refunded |
| New ownership epoch, same owner | Old proposal cannot finalize; refund |
| Duplicate request during extraction + concurrent acceptance | One reservation and one maintenance effect; commit responses 201/200 |
| Recovery wins before provider return | Proposal remains expired; late result cannot resurrect it; retry does not reserve again |
| Provider failure + request replay | Failed candidate, one refunded operation, no maintenance |

The provider API returns a promise, not a public callback ingestion endpoint.
Repeated delivery cannot invoke its continuation twice; duplicate client requests
return the existing proposal rather than initiating another extraction.
Concurrent canonical commits are separately exercised through the real route.
No paid provider calls were used. Revocation cannot recall bytes already sent.

## D. Credit downgrade fixes

Before: `ensureCreditAccount` subtracted the allowance difference on downgrade,
discarding existing value; if reserved alone exceeded 40, the new cap violated
the database constraint. A failed refresh could prevent later wallet use.

After:

- The plan cap remains the existing grant/carry ceiling, not permission to erase
  value already present. `retainedCeiling` bounds the preserved existing total.
- Invariant: available >= 0, reserved >= 0, and
  available + reserved <= max(plan cap, retained ceiling).
- Downgrade keeps both balances unchanged and creates no credit grant.
- Commit removes only reserved value; refund moves the identical value from
  reserved to available. Neither operation mints value.
- `cycleAllowance` tracks the allowance already funded this cycle, preventing
  repeated tier transitions from issuing the same allowance again.
- Renewal preserves held value above the new cap rather than truncating it.
  Existing renewal behavior releases unfinished operations before refreshing.
- Owner serialization remains ahead of account/operation reads and writes.

There is one aggregate wallet, not provenance-separated purchased/subscription/
carry balances. Existing sources are allowance, carry, welcome grants and the
restricted development mock grant. No purchased-credit policy was invented.
New metadata initializes from current recorded allowance where absent; no
historical lost credits or prior tier are inferred.

Proof: a 140-credit account reserves 50, downgrades while four additional
reservations race the refresh, reaches available=86/reserved=54/cap=40, then
releases, commits and recovers reservations twice. Final total is 135 after one
5-credit successful operation. Re-upgrade grants nothing again. Existing Phase
15 tests cover the smaller reservation case and cycle transitions; their former
destructive 40-credit expectations were explicitly replaced with preservation.
This is accounting preservation, not final commercial pricing.

## E. Storage generation/cleanup fixes

| Location | Before | After and evidence |
| --- | --- | --- |
| `storage/replitAdapter.ts::file` | Unversioned handle | Metadata-selected generation-pinned handle; overwrite does not change returned bytes; stale generation fails |
| `ReplitObjectStorageAdapter::seal` | No seal operation | Copy pinned source generation to random server-only destination with `ifGenerationMatch:0` |
| `routes/storage.ts` upload completion | Publishes signed-PUT target | Validates metadata, seals, then persists new path and generation atomically; duplicate completion returns same row |
| `objectStorage.ts::file` and private GET | No expected-generation comparison | Compare saved claim generation, fail closed on mismatch |
| `ReplitObjectStorageAdapter::delete` | Unconditional delete | Match observed generation; concurrent replacement causes failure; missing object is idempotent success |
| `routes/storage.ts::cleanupObject` | Unconditional wrapper | Require tracked claim/job; lock live owner scopes; recheck all canonical references and reusable claims before deletion |
| Upload staging cleanup | No separate immutable destination | Source cleanup enqueued in existing durable queue after signed-URL expiry; source and canonical destination are different paths |

Canonical checks include active assets, documents, receipts, parts, bike image
mirrors and history attachment arrays. A live reference causes explicit deferral,
not successful deletion. Existing durable jobs retain lease-token, bounded retry
and terminal-failure behavior. Untracked paths are not silently deleted.
The mobile upload helper already uses the completion response's objectPath;
no client change was required.

`storage-closure.test.ts` executes the actual Replit adapter against a faithful
generation/precondition provider double. It proves stale signed-PUT overwrite
cannot alter the sealed copy, stale source/copy failure cannot publish, a deletion
race fails without deleting the replacement, repeated deletion succeeds, and
saved-generation mismatch rejects reads. Database integration additionally proves
completion path/generation persistence, one copy on replay, no COMPLETED state
after copy failure, and protection of usable claims/canonical references.

The sidecar signer was not assumed to support conditional PUT headers. Isolation
uses the GCS SDK operations actually exposed by the adapter instead.

## F. Health regression result

V9 calculation, adapters, client version behavior and historical rows were not
changed. Four frozen SHA-256 values match the approved baseline:

| File | SHA-256 |
| --- | --- |
| healthEngine.ts | 38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b |
| healthIntelligence.ts | d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026 |
| HealthContext.tsx | 0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab |
| healthPhase9.ts | 1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1 |

Passing regressions cover ignored submitted scores, deterministic tier-neutral
results, immutable snapshots, explicit purge authority, protected AI input,
Scanner provenance, stale/locked/deleted/wrong-owner proposals and duplicate
acceptance. **V2 remains non-production and scientifically unapproved.**

## G. Exact files changed

Relative to the revision in A:

1. artifacts/api-server/src/lib/aiCredits.ts
2. artifacts/api-server/src/lib/objectStorage.ts
3. artifacts/api-server/src/lib/storage/replitAdapter.ts
4. artifacts/api-server/src/lib/storage/types.ts
5. artifacts/api-server/src/routes/aiReceipt.ts
6. artifacts/api-server/src/routes/storage.ts
7. artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts
8. artifacts/api-server/src/test/phase1-garage-foundation.integration.test.ts
9. artifacts/api-server/src/test/phase15.integration.test.ts
10. artifacts/api-server/src/test/storage-closure.test.ts
11. lib/db/src/schema/rahal.ts
12. lib/db/migrations/meta/_journal.json
13. lib/db/migrations/0063_credit_retained_value.sql
14. docs/health-integrity-closure-gate.md
15. docs/health-integrity-hardening-gate.md (superseding-report pointer)
16. threat_model.md (closure addendum)

Local project memory records the non-destructive-value and storage rationale.

## H. Exact files intentionally unchanged

artifacts/api-server/src/lib/healthEngine.ts;
artifacts/api-server/src/routes/healthIntelligence.ts;
artifacts/rahal/context/HealthContext.tsx;
artifacts/rahal/lib/healthPhase9.ts;
artifacts/api-server/src/lib/healthEngine.test.ts;
artifacts/api-server/src/lib/scannerAccess.ts;
artifacts/api-server/src/lib/garageAccess.ts;
artifacts/api-server/src/lib/creditRecovery.ts;
artifacts/api-server/src/lib/privateObjectCleanup.ts;
artifacts/api-server/src/routes/billing.ts;
artifacts/api-server/src/routes/ownership.ts;
artifacts/api-server/src/routes/ai.ts;
artifacts/rahal/lib/privateUpload.ts.
All historical migration SQL through 0062, all UI, and all production data remain
unchanged. No Capability/Entitlement Registry or quotas were implemented.

## I. Tests added

Eight additions in Health integrity integration: one multistep credit invariant
test and seven provider lifecycle cases. Two Garage foundation additions:
reference-aware cleanup and sealed completion/provider-copy failure.
Four adapter generation tests in a new suite. Existing deletion fixture now
has a tracked expired claim; existing wallet expectations explicitly preserve
value. No historical V9 assertion was weakened.

Intermediate failures were resolved rather than excluded: obsolete destructive
credit expectations; provider double returning strings instead of byte chunks;
untracked deletion fixture; staging cleanup collision from a legacy identity
seal fixture. The final combined command includes all affected suites.

## J. Exact final test commands

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run \
  --no-cache --testTimeout=120000 --hookTimeout=120000 \
  src/test/healthIntegrityGate.integration.test.ts \
  src/test/healthIntegrityGate.test.ts \
  src/test/ocr-assurance-presentation.integration.test.ts \
  src/test/phase15.integration.test.ts \
  src/test/phase9.integration.test.ts \
  src/lib/healthEngine.test.ts \
  src/test/odometer-authority.integration.test.ts \
  src/test/phase1-garage-foundation.integration.test.ts \
  src/test/storage-closure.test.ts \
  src/test/phase16.storage-data.test.ts \
  src/lib/objectStorage.portability.test.ts \
  src/test/component-lifecycle.integration.test.ts \
  src/test/privateObjectCleanup.integration.test.ts
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/api-server run build
pnpm run verify:migrations
pnpm --filter @workspace/db run db:migrate
pnpm --filter @workspace/db run db:migrate
```

## K. Exact test counts

Final single combined execution: **150 passed, 0 failed, 13 files**, exit 0.
Counts respectively in the command's order: 18, 8, 4, 27, 17, 4, 14, 21, 4, 4,
4, 18, 7. These are not totals assembled from separate runs.

## L. Typecheck/build/readiness

Typecheck and build exited 0; migration verification found 64 ordered journaled
files. Development migration repeat was a no-op; full ledger comparison found
no hash mismatch. API restarted after the production code batch; logs show it
listening on 5000. Both proxied HTTP and preview screenshot show
`/api/readyz` **200**, `{"status":"ready"}`. No signed-in UI verification was
performed; no UI was changed.

## M. Remaining risks and precise bounds

- **Legacy objects without a stored original generation:** the read route cannot
  reconstruct original bytes or authenticity. New completion is sealed; recorded
  legacy generations are compared. Missing original versions cannot be recovered
  by inventing metadata. Prerequisite for stronger historical guarantees is a
  trustworthy provider inventory/version archive; otherwise retain explicit
  unknown authenticity. No historical byte-repair claim.
- **Ambiguous provider copy failure:** if a copy succeeds but metadata retrieval
  or the DB transaction fails, an unpublished destination may remain orphaned.
  No canonical asset is committed. Its unknown/untracked identity is never
  destructively guessed by cleanup. Inventory reconciliation with generation
  provenance is the prerequisite for reclaiming such bytes; this is a storage
  retention/cost residual, not authority or reference corruption.
- **Terminal cleanup failures:** existing queue limits retries to five and
  records terminal state. Provider outage, retained references or missing
  ownership provenance defer deletion rather than remove valid bytes. Operators
  must inspect terminal jobs and restore provider access/reference eligibility
  before retrying; successful universal erasure is not claimed.
- **Deployment permissions:** provider tests use deterministic doubles, not paid
  external calls. Live copy/delete permissions must be verified when deploying.
  Missing permission yields failed completion, not a false committed asset.
  No production readiness claim follows from development readiness.
- **Wallet historical provenance:** the aggregate wallet cannot reconstruct
  credits previously discarded by the old downgrade code. This gate preserves
  value present now; restoring hypothetical lost value requires an independently
  approved, ledger-grounded policy, not silent conversion.

These residuals do not permit stale results to write domain truth or cleanup to
ignore known canonical references. Storage has been bounded to actual adapter
generation guarantees, not claimed to provide provider-wide undeletability.

## N. Gate status

**PASS for this bounded engineering closure gate.** Migration readiness is
reconciled; provider-in-flight cases are deterministic; downgrade/reservation
invariants are regression tested; storage authority and reference integrity are
hardened with the explicit provider/legacy retention bounds in M. This is not
scientific V2 approval, exhaustive security certification, or production approval.

## O. Recommended next gate

Capability Registry + Entitlement Registry may be proposed for separate review.
Do not begin it automatically. Carry the retained-value distinction and the
explicit provider/legacy storage bounds into that review.