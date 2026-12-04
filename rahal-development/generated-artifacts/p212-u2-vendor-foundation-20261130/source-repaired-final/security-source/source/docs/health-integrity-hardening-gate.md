# Health integrity hardening gate

Historical handoff: its PARTIAL status is superseded by
[the closure gate](health-integrity-closure-gate.md). Counts and blockers below
record the earlier checkpoint, not the current environment.

## Scope and baseline

Implementation baseline: `ad9ce28d8e59ca27a414bf20802eaac8f1fefcbd`,
the single `/home/runner/workspace` worktree on `main`, clean before edits.
This is the active task checkout, not a claim about deployed canonical state.
The locally cached main-repl/main was 48 commits behind. No remote fetch or
production operation was performed.

The four approved frozen files matched before editing and are regression-hash
protected without modification:

| File | SHA-256 |
| --- | --- |
| artifacts/api-server/src/lib/healthEngine.ts | 38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b |
| artifacts/api-server/src/routes/healthIntelligence.ts | d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026 |
| artifacts/rahal/context/HealthContext.tsx | 0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab |
| artifacts/rahal/lib/healthPhase9.ts | 1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1 |

Current full, unchanged healthEngine.test.ts hash:
`ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2`.
The supplied incomplete historical test hash is not a verified baseline.

## Authority contract

Source/domain commands → evidence and provenance → frozen deterministic
calculator → immutable versioned snapshot → presentation/explanation.
AI cannot call a domain write tool. Its operational writes are conversations,
messages, grounding audits, media processing and wallet accounting.
The new AI command guard rejects explicit top-level protected values; it is
defense in depth, not a claim that arbitrary text can be safely executed.
No model text is executed as a domain command.
The frozen Health route ignores submitted scores/versions and calculates from
authorized server inputs. Its historical ignore-and-recalculate contract is
preserved and regression tested rather than replaced with a new rejection.
Neither the frozen route nor calculator is edited.

Scanner acceptance uses the existing canonical maintenance command, not Health.
New Scanner maintenance retains legacy `VERIFIED_OCR` as an extraction label,
but uses `SELF_REPORTED` provenance and `owner_recorded` verification. Stored
OCR metadata records owner confirmation and unestablished artifact/workshop
verification. Existing rows, alternate producers and snapshots are not rewritten.
The bytes actually extracted are SHA-256 identified; that identifies content,
not issuer authenticity or physical service.

## Access and compatibility

`resolveScannerAccess` reuses the existing Garage decision under its owner lock,
requires nondeleted current ownership, and compares a captured ownership epoch.
It protects preparation/replay, dispatch, provider-result persistence, retrieval,
cancellation and commit. Vision/voice also repeat current epoch/access checks
after provider work. Commercial state changes cannot race a canonical Scanner
commit protected by the same owner serialization.

The proposal's existing JSON holds the server-captured epoch; OCR output cannot
replace it. No migration or inferred backfill is needed. Legacy proposals without
an epoch fail closed and require re-extraction. This includes replay of legacy
committed proposals; the saved maintenance record is unchanged. Locked or
wrong-epoch proposals cannot be cancelled interactively; recovery releases their
uncommitted reservation after its lease. This is a deliberate compatibility
restriction rather than inventing historical ownership.

Provider work is not held inside a long database transaction. Revocation cannot
recall bytes already dispatched to a provider, but finalization and domain commit
must pass current authorization. Generic unavailable-media paths repeat access
before replay. Existing completed media results are not upgraded into evidence.

## Credit contract

Every reserve, account refresh, reservation increase, commit and refund takes the
same owner lock before reading operation/account state. Callers no longer need to
supply serialization for correctness. The same-transaction query after a unique
violation was removed: an unexpected database conflict aborts atomically.

A one-minute bounded worker releases RESERVED operations older than 30 minutes.
This is a processing lease, not a commercial credit expiry. Duplicate sweeps are
serialized. Late commit is rejected after refund. Associated pending/processing
Scanner proposals expire; no maintenance is inserted by recovery. Worker failure
is logged without private values. Recovery depends on a running API and database.

Existing conversational fallback is an explicitly successful, chargeable
general-guidance operation: provider failure can produce a bounded deterministic
answer, no invented manufacturer evidence, persisted replay receipt and
`executionOutcome: SUCCESSFUL_FALLBACK`. Existing operation pricing is retained,
not finalized. Retrieval, persistence and other terminal failures use refund.
Scanner has no successful fallback: extraction failure releases credits.
Future purchased-credit policy and full commercial economics remain out of scope.

## Threats and limits

See threat_model.md. The main fixed defects are off-prefix Scanner access,
uncaptured Scanner epoch, stale media finalization, OCR provenance promotion,
caller-dependent credit serialization, invalid conflict recovery and indefinitely
abandoned reservations while the API is running.

V9 replay remains incomplete: historical inputs/configuration/profile manifests
were not fully persisted. Frozen snapshots are not reinterpreted.
V2/10.x remains scientifically and production-wise unapproved.

No tier registry, storage quota ledger, subscription migration, UI redesign,
Passport redesign, odometer-authority change or new scoring model is included.
The UI's existing request/error handling remains unchanged; signed-in UI was not
visually verified. Storage provider create-only/generation enforcement and
cross-provider retention guarantees remain future hardening work; a hash is not
a replacement for those guarantees.

## Verification

Tests use real disposable PostgreSQL databases and the committed migration chain,
applied twice per fixture. They do not mutate application data.
The first focused run had two fixture failures (invalid permanent ID and absent
foreign account); both fixtures were corrected. A later combined run exposed two
old OCR provenance expectations; these now explicitly distinguish new Scanner
records from unchanged alternate/legacy producers.

The six-suite intermediate run passed 68 tests, exit 0. It is not the final count
after subsequent coverage additions. Final results are reported in the handoff.
Typecheck and build passed at that checkpoint; final commands must cover later edits.

An expanded run exposed an over-strict proposed outer Health guard: the existing
V9 integration contract deliberately ignores submitted scores and recalculates.
That guard was removed, preserving compatibility. A misplaced fallback assertion
was moved to the actual provider-failure fixture. Neither failure was hidden.

Read-only development migration inspection found 63 declared migrations but 62
applied, with a different head. No application migration was applied by this gate;
disposable test databases use the complete chain. Deployment readiness therefore
requires reconciling the pre-existing missing migration separately.

New coverage includes protected input rejection; frozen hashes; tier-neutral
determinism; real duplicate reserve/commit/refund races; Scanner duplicate request
and acceptance; locked/trash/wrong-owner/wrong-epoch/legacy access; stale revision;
expiry/cancel; concurrent deletion; abandoned lease recovery.
Existing Phase 9/OCR/Phase 15 suites cover snapshot immutability, version and epoch
behavior, old history presentation, AI operational writes, provider/retrieval
failure and commercial access.

This gate is bounded engineering hardening, not scientific production approval.
Next: review residuals and authorize the Capability/Entitlement foundation
separately; do not proceed automatically.

## A–K final engineering handoff

### A. Exact revision
`ad9ce28d8e59ca27a414bf20802eaac8f1fefcbd`, active task checkout `main`.
No assertion of production parity.

### B. Exact files changed
All paths below are relative to the repository:

- artifacts/api-server/src/index.ts — start bounded credit recovery.
- artifacts/api-server/src/lib/aiCredits.ts — serialize wallet entry points.
- artifacts/api-server/src/lib/creditRecovery.ts — abandoned reservation recovery.
- artifacts/api-server/src/lib/scannerAccess.ts — shared access/epoch resolver.
- artifacts/api-server/src/middlewares/aiTruthBoundary.ts — protected AI command guard.
- artifacts/api-server/src/routes/ai.ts — distinguish successful fallback responses.
- artifacts/api-server/src/routes/aiMedia.ts — access/replay/finalization checks.
- artifacts/api-server/src/routes/aiReceipt.ts — Scanner lifecycle/provenance/content identity.
- artifacts/api-server/src/routes/index.ts — install AI boundary middleware.
- artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts — ten DB regressions.
- artifacts/api-server/src/test/healthIntegrityGate.test.ts — eight deterministic/hash checks.
- artifacts/api-server/src/test/ocr-assurance-presentation.integration.test.ts — explicit prospective/legacy provenance expectations.
- artifacts/api-server/src/test/phase15.integration.test.ts — assert successful provider-failure fallback classification.
- docs/health-integrity-hardening-gate.md — this handoff.
- threat_model.md — threat boundaries and remaining risks.

Local agent memory also records the compatibility lesson; it is not runtime code.

### C. Intentionally unchanged
The four frozen paths and healthEngine.test.ts listed above; all files under
lib/db/migrations; lib/db/src/schema/rahal.ts; routes/billing.ts;
lib/garageAccess.ts; lib/maintenanceCommand.ts; routes/components.ts;
routes/ownership.ts; routes/storage.ts; lib/objectStorage.ts; routes/ride.ts;
routes/sync.ts; all mobile/control-center UI. No commercial registry, pricing,
quota, schema or historical-data rewrite.

### D. V9 preservation
Four exact approved SHA-256 checks pass. The unchanged pure calculator and Phase 9
suite pass, including ignored submitted scores, immutable persistence, historical
view isolation and current-epoch exposure. Added regression verifies explicit
authorized purge, with unauthorized update/delete rejected.

### E. V2
Not activated, calibrated, approved or assigned a production formula. Historical
reproducibility gaps are not retroactively repaired.

### F. Security fixes
Protected AI command fields rejected; wallet mutations serialized; media
finalization reauthorized. AI explanation remains outside domain writes.
The current authority boundary is explicit, not based on prompt compliance.

### G. Scanner fixes
Shared lifecycle/commercial access resolution, captured epoch across all proposal
operations, safe failure on legacy unbound proposals, provider finalization guard,
owner-reported prospective provenance, extracted-content digest, and no deletion
of an existing maintenance receipt merely because it also has an old upload claim.

### H. Credit fixes
Direct helper races no longer depend on caller locks. Conflict recovery no longer
queries an aborted transaction. Recovery is idempotent and prevents late commit
after refund. Successful deterministic conversational fallback is explicitly
marked and charged under existing pricing; Scanner failures are not successes.

### I. Final executed evidence

```sh
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/api-server run build
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run \
  --no-cache --testTimeout=120000 --hookTimeout=120000 \
  src/test/healthIntegrityGate.integration.test.ts \
  src/test/healthIntegrityGate.test.ts \
  src/test/ocr-assurance-presentation.integration.test.ts \
  src/test/phase15.integration.test.ts \
  src/test/phase9.integration.test.ts \
  src/lib/healthEngine.test.ts \
  src/test/odometer-authority.integration.test.ts \
  src/test/phase1-garage-foundation.integration.test.ts
```

All three commands exited 0. The combined test command executed **103 passing
tests in 8 files**, not a sum of separate runs. API rebuilt and restarted once
after the final code batch; startup log reports listening on 5000. Preview
screenshot shows `/api/healthz` returning `{"status":"ok"}`. Proxied `/api/readyz`
returns **503 NOT_READY**, consistent with the migration ledger mismatch.
Signed-in UI and live OCR/provider/storage dispatch were not visually/end-to-end
verified; no claim of full adversarial or production coverage.

### J. Remaining blockers — overall gate PARTIAL

1. **Deployment/readiness blocker:** development has 62/63 declared migrations,
   unmatched head. No application migration or production deployment performed.
2. **Verification gap:** Scanner provider-in-flight ownership changes and live
   storage generation/overwrite behavior are enforced/reasoned about in code but
   not demonstrated by a live provider test. New tests cover DB acceptance races,
   not the external provider lifecycle exhaustively.
3. **Credit residual:** existing mid-cycle downgrade arithmetic with reservations
   greater than the new cap has not been redesigned/tested. The lease bounds
   abandoned reservations while API/database recovery is operating, but does not
   prove every plan-transition invariant. Resolve before broad commercial rollout.
4. **Operational residual:** recovery needs a running worker/database; cleanup
   failures remain best-effort in existing object cleanup paths. Full durable
   storage cleanup/generation policy is outside this implementation.
5. Legacy proposals without captured epoch require re-extraction; uncommitted
   credits release by lease, not inferred authorization. Previously dispatched
   provider data cannot be recalled.

Green tests do not make these gaps PASS. V9 is preserved; scientific V2 approval
is not granted.

### K. Recommended next gate
First close readiness and the listed provider/credit regression gaps. Then seek
separate approval for Capability/Entitlement foundation work. Do not activate V2,
implement storage quotas or advance to the next major phase automatically.