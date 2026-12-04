FIXTURE PREPARATION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# F1 external-safety fixture

Prepared `cases.f1`, independent advisory-lock witness/termination, public errorMonitor observation and external callback gate.

Future sequence: independent observer takes a private advisory lock; actual executor callback issues native pg_advisory_xact_lock on that key. The fixture captures operation start and client/lease/PID. A one-shot independent pg_stat_activity plus pg_locks query must show the target waiting on an ungranted advisory lock. Only then does the observer call the retained supported pg_terminate_backend condition.

No sleep, polling retry, timeout, fake client error or internal executor Promise instrumentation is used. If the one-shot witness is too early or otherwise absent, the fixture throws BLOCKED with its snapshot and stops; it does not terminate an unproved target or pretend a scheduling witness.

The test callback's finally block waits on an external gate. Native SQL may reject before errorMonitor, but the executor-observed callback remains pending until the controller explicitly opens the gate. Records distinguish native-operation settlement, callback gate release, fixture-callback settlement and executor terminal result.

At fatal observation the ledger must show no release event. Afterwards the case requires one callback, infrastructure rejection, REMOVAL_REQUESTED, one release event, public removal, independently absent old backend and a healthy different borrower/PID.

Literal invocation-local notification remains NOT DIRECTLY OBSERVABLE. The capability targets external safety, not a native PASS for that internal signal. It does not claim that the SQL promise necessarily remains pending until client-error delivery.

No native execution occurred. The deterministic gate is prepared; actual native wait-witness availability and runtime event ordering remain unqualified. A stopped case may retain a blocked callback/native lock; the future launcher must persist evidence and tear down its private process/cluster, never label teardown as successful request disposition.
