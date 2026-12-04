# F-02–F-07 — preparation dependency decisions

These classifications authorize no execution in this adjudication. “Now” means eligible for a subsequent bounded fixture-preparation continuation under the valid Option 2 scope, not work performed here.

| Defect | Classification | Safe correction/review boundary |
|---|---|---|
| F-02 outcome/identity accounting | CAN CORRECT NOW — PURE FIXTURE WORK | Enforce separate callerKnowledge, databaseTruth, connectionDisposition and poolOwnership; identity/epoch/operation/receipt/hash/client/lease/backend/transaction/command linkage and global single-attempt invariant |
| F-03 PI descriptor/oracle | CAN CORRECT NOW — PURE FIXTURE WORK | Validate roles, stage/command, exact key/hash derivation, holder/waiter relationships, evidence obligations, stop conditions and primitive-proof status; never manufacture observations |
| F-04 null response fidelity | CAN CORRECT NOW — PURE FIXTURE WORK | Preserve supplied JSON null rather than actor.response ?? {}; distinguish missing, null, empty and malformed representations; test serialization without a DB query |
| F-05 callback matrix/domain accounting | CAN PREPARE NOW — EXECUTION DEFERRED | Build per-route applicability and domain delta schemas; review observer query definitions without calling them; native captures and route behavior remain deferred |
| F-06 multi-actor accounting | CAN PREPARE NOW — EXECUTION DEFERRED | Prepare independent per-actor lease/correlation adapter and in-memory event oracle; no live pool, borrower or native observer; runtime ownership/disposition remains unproved |
| F-07 prototype-safe case IDs | CAN CORRECT NOW — PURE FIXTURE WORK | Own-property-safe, closed enumeration; reject toString, constructor, valueOf and __proto__; pure regression checks |

## Eight dependency questions

“Later” below refers to complete route qualification, not a dependency for writing a pure correction. Authenticated identities in pure inputs are synthetic labels, never asserted to be provider-issued.

| Defect | Real Clerk execution? | Genuine Clerk identity? | Production authorization? | Garage middleware? | Static correction? | Review without Clerk? | Pure/in-memory validation? | Real route later? |
|---|---|---|---|---|---|---|---|---|
| F-01 | Yes for proof | Yes for proof | Yes | Preserve stack; scoped check where applicable | Structure only | Yes, source only | Ordering/source assertions only | Yes |
| F-02 | Later | Later | Later | Later, route-dependent | Yes | Yes | Yes, schema/reconciliation | Yes for observed linkage |
| F-03 | Later for route actors | Later for route actors | Later | Later, route-dependent | Yes | Yes | Yes, descriptor/oracle | Yes, plus native primitive evidence |
| F-04 | Not for serializer | Not for serializer | Not for serializer | Not for serializer | Yes | Yes | Yes, value fidelity | Yes for end-to-end replay |
| F-05 | Later | Later | Later | Later, route-dependent | Matrix/query definitions | Yes | Yes, applicability/deltas | Yes |
| F-06 | Not for event model | Not for event model | Later for route actors | Later, route-dependent | Adapter/model | Yes | Yes, independent simulated events | Yes, plus native lease proof |
| F-07 | No | No | No | No | Yes | Yes | Yes | Not for validator defect; containing PI campaign still requires it |

Source basis: Phase 25 review reports 01/04/06; current `evidence.cjs:17–36`, `plan.cjs:42–85`, `primitive-holder.cjs:47`, `native-observer.cjs:39–45`, `pool-accounting.cjs:3–11` and retained single-lease limitation documented in Phase 25 report 04.

Future pure cases: UNKNOWN/COMMITTED, UNKNOWN/ROLLED_BACK, confirmed rollback/UNKNOWN disposition, COMMITTED/REMOVED, UNKNOWN pool ownership, explicit null, inherited case IDs, two independent leases, route-specific N/A, malformed primitive status, mismatched roles and mismatched operation/receipt identity. Expected rejections and state preservation are model tests, not evidence these native states occurred.

Primitive status remains PROVEN_FROM_RETAINED_EVIDENCE, REQUIRES_NATIVE_VERIFICATION, UNPROVEN or NOT_APPLICABLE with a cited basis. No descriptive status is silently promoted to proven.
