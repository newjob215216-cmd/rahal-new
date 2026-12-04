NATIVE REQUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# N10-ACCOUNTING reconciliation

**BLOCKED for complete end-to-end qualification. Available pre-teardown accounting agrees.**

| Required item | Evidence |
|---|---|
| Client / lease / backend | 1 / 1 / 4909 consistently in relay, ledger and native observations |
| Checkout | One acquire, membership LEASED |
| Checkin / removal | Neither observed; releaseEvents 0 |
| Pool | total 1, idle 0, waiting 0 |
| Commands | BEGIN 1, COMMIT 0, ROLLBACK 0; two SQL statements including advisory query |
| Callback | Entered once; still pending at last capture |
| Fatal injection | Not reached; no permitted termination issued |
| Executor terminal / disposition | Not observed; executorTerminal null |
| Original backend before teardown | Present in child and independent parent observations |
| Replacement borrower | Not attempted |

The child snapshot and parent snapshot are successive observations, not simultaneous assertions. ClientRead/no advisory wait at the earlier gate and Lock/advisory at the later parent snapshot agree with the native statement log's execution timing. Parent observer PID 4876 is independent of the fixture observer PID 4907 and executor backend PID 4909.

All 44 event records, the public pool ledger, relay command counts, mandatory-witness snapshot, post-stop child snapshot and independent parent snapshot are preserved. No client was observed returned to an idle pool, but absence of reuse in an aborted fixture is not proof of post-fatal safe reuse.

## Terminal and teardown

Before authorizing teardown, the parent persisted its own activity/lock observation. The child then persisted child-teardown.json, still ending at STOP sequence 44, and exited 2. No fixture callback settlement or executor-terminal event had been recorded.

Native log records backend 4909's EOF with an open transaction at 13:19:28.636 UTC. The parent then closed its observer and stopped the private cluster. pg_ctl exit 0, “database system is shut down,” and absent postmaster.pid confirm environmental cleanup.

No post-disconnect backend query was performed before shutdown. The last independently queried executor-backend state was present/waiting. Do not substitute cluster shutdown for missing executor disposition/removal evidence.

## Evidence map

All case evidence is under `evidence/N12-N10-F1/`:

* manifest.json: immutable identifier, fixture/binding hashes, versions and database identity.
* case.json: client/lease/PID, complete events, transaction counts, ledger, failed witness, later child observation and null executor terminal.
* parent-observer-before-teardown.json: independent native state.
* adjudication.json: explicit BLOCKED status and unreached safety boundaries.
* child-exit.json, child-teardown.json, native-tool-3.json, postgres.log and teardown-integrity.json: teardown/exit evidence.

Raw evidence is created without overwrite; captured-evidence-hashes.json records its hashes. No failed evidence was discarded.
