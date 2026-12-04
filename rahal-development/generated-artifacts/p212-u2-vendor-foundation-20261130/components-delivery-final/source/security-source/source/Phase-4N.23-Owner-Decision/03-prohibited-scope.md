# Prohibited scope and frozen invariants

No production code, instrumentation, fixture, schema/migration or dependency change. No PostgreSQL startup, SQL/native qualification, test campaign, ACK-DROP/R1 rerun or other retry. No Apply to Main, push, deployment, activation or merge resolution.

Preserve without reinterpretation:

* Health, D1 transaction and ownership semantics.
* Operation identity and generations; receipt identity and keys; replay semantics.
* COMMIT UNKNOWN independently of observer-known database truth.
* One release attempt; no retry, timeout or recovery.
* No global PostgreSQL configuration and no U/I/Health or other Health coordination.
* IC-09 unchanged; no UNKNOWN/BLOCKED upgrade or mandatory-obligation waiver.
* No qualification fixture substituting for actual production behavior.

An eventual observability review would have to reject any claimed passive observer that changes transaction/admission/ownership/release behavior, introduces await/yield or scheduling changes, depends on driver-private internals, or weakens frozen obligations. An event record alone would not prove the causal native property.

Option 4 is explicitly not authorized. No semantic change is justified by this decision record.
