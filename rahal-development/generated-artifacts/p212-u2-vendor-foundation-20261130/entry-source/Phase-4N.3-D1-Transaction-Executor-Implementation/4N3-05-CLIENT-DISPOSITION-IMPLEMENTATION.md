IMPLEMENTATION ONLY · SOURCE-LEVEL VALIDATION · NO NATIVE QUALIFICATION · NO ACTIVATION

# Client disposition implementation

## Exactly-once ownership

Local helper `transactionDisposition.ts:70–91` owns both paths. Its boolean argument denotes **clean eligibility**: helper `release(true)` calls argument-less `client.release()`, while helper `release(false)` calls destructive `client.release(true)`. Distinguish the helper argument from the public API argument.

The release-attempted latch is set before either public call (`:73`). There is no generic finally and no second release branch after an attempted release. Exceptions from release/observer transfer set DISPOSITION_UNCONFIRMED; the outer catch cannot retry.

## Implemented state outcomes

| Case | State/action |
|---|---|
| No acquired client | NO_LEASE; terminal failure; no release |
| Setup/BEGIN failure | UNSAFE_OWNED → one destructive release attempt |
| Callback rejected, full rollback/I acknowledged | ROLLBACK_CONFIRMED → CLEAN_OWNED → normal release |
| Callback succeeded, COMMIT/I acknowledged | COMMIT_CONFIRMED → CLEAN_OWNED → normal release |
| Rollback rejection/queryable aborted client | UNSAFE_OWNED → `client.release(true)` once; private callback identity suppressed |
| Lost ACK surfaced as error | Same destructive branch; no final |
| Fatal/unusable transport | Fatal latch prevents another SQL command; destructive disposition after awaited work settlement |
| Successful destructive release call | REMOVAL_REQUESTED, not shutdown confirmed |
| Finalization/release exception | DISPOSITION_UNCONFIRMED; no normal fallback, second release, end/reset or final |
| No authoritative settlement/silent connection | Retain lease while awaiting; no fabricated timeout/success |

No plain release is possible from the infrastructure catch. A still-queryable client does not qualify for reuse; the API selection depends on proven termination, not queryability.

## Public-library boundary

Installed pg-pool 3.14.0 `index.js:368–397` installs its once-only release guard and chooses removal for a supplied truthy argument. `:172–187` removes accounting entries before connection end; `:427–428` is the idle enqueue branch. Actual completion/waiter progress must still be observed during native qualification.

The public release method returns void. This implementation therefore reports only REMOVAL_REQUESTED after destructive release returns, not “cleaned up,” “recovered,” or backend shutdown ACK.

## Ambiguous finalization

A release exception might occur before or after handoff/removal. The executor cannot establish authoritative per-client ownership from public counters alone. It preserves that uncertainty, stops the original request and never closes a client that might belong to another borrower.

On a release exception its active observer remains available rather than removing existing pool listeners. There is no recovery SQL, pool flush, shutdown, reset heuristic, private collection access or best-effort second disposition.

Mandatory accounting/finalization cases remain native proof obligations. If the supported removal path cannot satisfy a required state, qualification must STOP and seek exact lower-layer scope; this implementation does not waive that requirement.
