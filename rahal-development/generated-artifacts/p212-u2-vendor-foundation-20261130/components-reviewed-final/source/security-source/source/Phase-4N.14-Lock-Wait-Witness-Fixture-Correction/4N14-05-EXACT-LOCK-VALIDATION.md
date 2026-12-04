# Exact lock identity validation

The pre-operation metadata query verifies the target belongs to the current verified private database/user, has an active transaction, and captures database OID, backend_start and xact_start. Timestamps are selected as text to preserve PostgreSQL microsecond precision rather than round through JavaScript Date.

After the matching native event, exactly one validation SQL statement checks:

* Original target PID, backend_start and xact_start.
* Target database OID equal to the captured verified private database OID; current verified role.
* Active state, non-null transaction, Lock/advisory wait.
* An ungranted ExclusiveLock on advisory classid=0, objid=4121001, objsubid=1 in that database.
* The independent observer/holder PID retaining a granted ExclusiveLock on the identical database/tag.
* The holder appearing in pg_blocking_pids(target).

All returned rows are persisted before the acceptance decision. Exactly one row is required; identity, mode, tag, wait, epoch, holder and blocker fields are also checked in JavaScript. Missing/mismatched/duplicate rows block injection.

Feed health and failure-only deadline state are checked again after the SQL result is durably recorded. Only then is the deadline cleared and the existing single fatal query permitted.

No repeated observer validation occurs. Identity/admission metadata queries are not readiness validation and cannot authorize injection.

This is not an atomic lock-and-terminate primitive. Native state may change after observation; retained fatal/result/accounting checks still govern that outcome. Nothing here claims guaranteed scheduling or native PASS.
