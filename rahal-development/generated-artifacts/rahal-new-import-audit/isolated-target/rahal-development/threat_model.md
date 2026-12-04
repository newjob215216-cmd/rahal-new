# RAHAL Health input integrity threat model

## Closure addendum

The historical findings below are superseded where applicable by
docs/health-integrity-closure-gate.md. Deterministic provider-in-flight tests now
exercise transfer, lock, delete, epoch replacement, replay, failure and recovery.
Credit downgrade preserves existing value under a retained-value bound without
minting another cycle allowance on re-upgrade.

New upload completion copies a pinned generation to a create-only server-owned
destination, distinct from the signed PUT path. Reads are pinned; private GET
also checks saved generations. Deletion uses a generation precondition.
Cleanup rechecks canonical/history references while holding known owner locks;
unknown provenance defers deletion. Staging sources use the existing durable
cleanup queue after URL expiry.

Residuals: missing historical generations cannot establish original bytes;
ambiguous provider-copy/DB failure can retain an unpublished orphan; terminal
cleanup failures require operator attention; production permissions were not
tested. These are not silently classified as successful cleanup or authenticity.

## Assets and trust boundaries

Assets: canonical motorcycle identity, ownership epochs, maintenance/history,
evidence provenance, immutable Health snapshots, private receipt/media bytes,
account credit balances and operation receipts.

Untrusted mobile/browser commands cross authenticated API boundaries.
Provider OCR/text is untrusted content, not an authority verdict. PostgreSQL
domain commands decide writes. Commercial entitlements decide access, not truth.
Object storage and provider calls cross separate authorization/time boundaries.

## Scan Anchors

Production: api-server routes/aiReceipt.ts, routes/aiMedia.ts, routes/ai.ts,
lib/scannerAccess.ts, lib/aiCredits.ts, lib/creditRecovery.ts.
Frozen: lib/healthEngine.ts and routes/healthIntelligence.ts.
Public/Admin surfaces are separate from this gate. Integration harnesses create
disposable databases and must run only with NODE_ENV=test.

## Spoofing / privilege escalation

HIGH: Scanner's /ai prefix previously bypassed the motorcycle-prefix guard.
Owner ID alone did not reject commercial locking. Shared current access and
captured epoch resolution now protect proposal operations and finalization.
No client-selected motorcycle, tier, balance or Health value grants authority.
Legacy unbound proposals fail closed rather than acquiring today's epoch.

## Tampering / replay

HIGH: concurrent credit terminal calls previously depended on caller locks.
All wallet entry points now acquire owner serialization before operation reads;
one request/hash produces one reservation and one terminal ledger transition.
Scanner proposal locking, epoch, revision, expiry and operation identity protect
canonical insertion. Account-scoped requests cannot duplicate maintenance.
Explicit AI result command values are rejected. Frozen Health recalculation
ignores submitted results and derives them from authorized server inputs.
AI text is not executable.

HIGH: OCR extraction previously defaulted to DOCUMENT_VERIFIED provenance.
New Scanner acceptance records owner confirmation without independent verification.
Legacy labels remain explicitly non-authoritative; historical records are retained.

## Information disclosure

Cross-owner/bike references are checked before extraction. A content digest
identifies extracted bytes without publishing them. Current access is rechecked
at result persistence and commit, including ownership changes during provider work.
Already-dispatched provider bytes cannot be recalled after revocation.
Old media replay and provider retention require wider privacy/retention review;
no claim of instantaneous distributed erasure is made.

## Availability / recovery

MEDIUM: crashed requests could retain credits indefinitely until cycle changes.
A bounded recovery worker releases expired processing leases and rejects late
commit. It requires running API/database infrastructure; monitoring and retry
availability are operational requirements, not guaranteed by a passing unit test.
No account-wide storage budget is implemented here. Signed PUT overwrite and
provider generation constraints remain residual storage hardening work.

## Repudiation / auditability

Canonical Scanner acceptance retains sync/audit records and source metadata.
Wallet transitions retain ledger entries and replay receipts. Explicit protected
write rejection and recovery failure log bounded categories, not private payloads.
Not every rejection has a durable database audit row; production security
observability and retention policy remain separate approvals.

## Required guarantees / nonclaims

Payment cannot increase verification or alter a score for identical eligible
inputs/version. V9 bytes and historical snapshots are preserved. A future V2
model is not selected, calibrated or activated by this gate. Physical service,
artifact authenticity and true odometer mileage are not established by OCR.
No system is claimed unhackable or exhaustively verified.