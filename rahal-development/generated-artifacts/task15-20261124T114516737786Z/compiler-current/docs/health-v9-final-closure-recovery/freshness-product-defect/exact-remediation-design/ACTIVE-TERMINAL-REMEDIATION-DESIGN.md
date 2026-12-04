# Active terminal integration remedy

Change active `artifacts/api-server/src/routes/healthIntelligence.ts`:

- Split `loadCalculation` (80–165) into protected source-frame loading/admission and detached calculation; do not alter evidence mapping or calculator.
- Replace `calculateAndPersistUnshared` (173–207) ordinary Drizzle transaction with owned capture/current phases.
- Preserve `calculateAndPersist` (216–223) coalescing only for identical bound scope/context; each waiter retains its own authorized delivery guard and cannot change T.
- Update `handleCurrent` (268–293) and all four route projections (298–301) to relay a discriminated terminal result, not infer no persistence from a 503.
- Keep `persisted` (167–171) strictly downstream of admitted equality; validate canonical format/epoch/winner and complete category set.

## Executor adaptation, not blind promotion

Review-only `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthPhaseExecutor.ts` supplies useful `ownedHealthPhase` and outcome types (15–21,167 onward). It cannot safely be wired unchanged: explicitly select READ COMMITTED; integrate raw-origin receipts; adopt the resolved protection order; bind only a qualified policy; cover BEGIN/acquisition/terminal cleanup with a single owned lifetime; verify COMMIT/ROLLBACK command tags.

Pool client is leased exclusively; no nested ordinary Drizzle transaction. Release only when protocol is idle and known-safe; destroy/revoke unsafe leases. A deadline poisons dispatch capability, not terminal knowledge. Late connect/query completion may only dispose/reconcile the owned operation, never publish success or dispatch more SQL.

Proposed relay union: `SUCCESS {terminal: COMMITTED, evaluation: STORED|LIVE_ONLY, dto}`, `FAILURE {terminal: NOT_STARTED|ROLLED_BACK|COMMITTED, code}`, `UNKNOWN {terminal: UNKNOWN, code}`. COMMITTED failure covers known commit followed by denied delivery; never relabel it rollback.

Proposed API errors retain existing access/configuration statuses. Freshness/admission rejection uses a documented conflict response with no health DTO. Busy/55P03/57014/40P01 and database failure use unavailable responses with explicit terminal field; UNKNOWN uses unavailable plus `HEALTH_OUTCOME_UNKNOWN`, no success payload, no retry instruction. These names/fields are proposed contract additions, not existing behavior.

COMMIT sent but ACK missing → UNKNOWN even if rollback later returns. Rollback ACK missing → UNKNOWN unless a prior definitive terminal remains authoritative. SQLSTATE describes cause, not persistence certainty. Disposal errors do not erase known COMMITTED. Client disconnect may prevent any response; it does not prove rollback.

Winner rules: equality first, then canonical arbitration/lookup. Same-T eligible winner can be STORED. An older-instant eligible canonical winner may produce approved LIVE_ONLY using this request's original T and detached result, never by changing the old snapshot. Mismatch never becomes LIVE_ONLY. Both success forms require current authorization/epoch/access and authoritative phase completion.

Local budgets must come from separately qualified policy for acquisition, statements, total phase and disposal; absence means fail closed before starting. No numeric budgets or retry semantics invented. The source-only task cannot certify native cancellation/release bounds; integration must test them later.
