NATIVE QUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# N10-ACCOUNTING reconciliation

**Independent transaction/client accounting qualification = BLOCKED.** Administrative environment and teardown evidence agree, but the executor accounting scope was not reached.

## Actual identities

* Native postmaster: PID 4046.
* Initial database-creation connection: PID 4053, native log.
* Parent independent observer: PID 4054, identity query.
* Child fixture identity observer: PID 4082, native log.
* Product PoolClient identity / lease / backend: **not created**. Do not substitute either observer PID.

The child stack fails before binding import and fixture attachment. Therefore the public pool ledger and callback/transaction journals are not available. No product BEGIN/COMMIT/ROLLBACK appears in the complete native statement log. That statement-log evidence is corroboration of the unreached boundary, not an absence-of-error PASS.

## Fourteen-field evidence completeness

`evidence/N10-F1/adjudication.json` records the immutable case identifier, fixture/binding hashes, PostgreSQL/database identity, explicit null client/backend/lease fields with reasons, available journals, missing disposition/ledger/observer boundaries, terminal classification, status and teardown references.

Exact native administrative events are in postgres.log; the retained fixture journal could not be captured because prepareTransport never returned. The invocation intentionally preserves the raw child stderr and parent failure rather than fabricating a case.json or pool snapshot. Child exit 1 is recorded in the parent's exit-event error; invocation exit is 2.

Parent pg_stat_activity/pg_locks observation before teardown was scheduled after successful child case capture and was **not reached**. The failed case therefore has no independent runtime client reconciliation. That limitation is part of BLOCKED.

## Teardown

After failure, the parent closed its observer and requested private pg_ctl fast shutdown. `native-tool-3.json` reports exit 0 and “server stopped.” Native log confirms “database system is shut down” at 12:48:51.494 UTC; the postmaster PID file is absent in teardown-integrity.json.

This proves private environment cleanup, not safe release of an executor-owned client or successful transaction completion. No restart or second cluster was created.

## Preservation

Evidence files are case-specific and created without overwriting an earlier case. Hashes of the captured evidence are in `evidence/captured-evidence-hashes.json`; the full protected source inventory is retained separately. No later case reuses this database.
