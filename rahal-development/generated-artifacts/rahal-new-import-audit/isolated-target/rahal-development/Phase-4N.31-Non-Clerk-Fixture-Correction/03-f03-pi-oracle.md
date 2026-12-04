# F-03 — structured PI descriptors

`plan.cjs` now invokes `pi-schema.cjs` before freezing a case. Every descriptor requires:

- One expected holder and an explicit nonempty, unique waiter-ID list matching actor roles.
- Distinct actor IDs, actual-route/native-primitive kinds, exact account/owner aliases, motorcycle, operation/receipt, ownership epoch, callback and request hash.
- Per-actor transaction stage and expected command/outcome, caller knowledge, DB truth, disposition and pool ownership.
- Nonempty expected accounting evidence and stop conditions.
- Expected native primitive and a validated primitiveStatus.

Status vocabulary is exactly PROVEN_FROM_RETAINED_EVIDENCE, REQUIRES_NATIVE_VERIFICATION, UNPROVEN, NOT_APPLICABLE. PI pending-uniqueness cases reject NOT_APPLICABLE because the primitive is required. PROVEN_FROM_RETAINED_EVIDENCE requires references, but references are **not verified proof**: all prepared outputs explicitly retain nativeProofVerified=false.

Receipt keys are checked against operation IDs: raw for sync/clear/raw ride, motorcycle-create prefix for motorcycle create, ride-create prefix for legacy ride. The original shared owner/receipt, hash variants, stage and actor-count checks remain. At least one waiter must be an actual route participant; an all-primitive replacement cannot satisfy the descriptor.

PI-01/03 require a confirmed holder COMMIT expectation; PI-02/04 require confirmed ROLLBACK. PI-05/06 preserve probe/final restrictions. PI-07 requires matching and different-hash waiter subgroups. PI-08 requires a designated legitimate committing route waiter in final, never a committed probe placeholder. PI-09 names rollback waiters and caps retained fresh commits at one. PI-10 names the loss actor and requires UNKNOWN caller knowledge.

All ten IDs across five callbacks pass structural checks; mismatched keys/roles, arbitrary statuses, missing outcomes and wrong holder command are rejected. Request-hash provenance still requires later comparison to actual production request bytes. Structural checks neither execute the case nor prove reachability, native waits, outcomes or readiness.
