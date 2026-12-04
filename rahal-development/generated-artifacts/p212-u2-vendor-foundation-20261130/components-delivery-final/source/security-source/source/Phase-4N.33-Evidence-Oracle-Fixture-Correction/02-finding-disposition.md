# R-01 through R-07 disposition

Paths are relative to `.qualification/phase4n24/`.

| Finding | Implemented | Remaining / disposition |
|---|---|---|
| R-01 | `proof-boundary.cjs` separates EXPECTED/SYNTHETIC, requires observed=false, rejects caller evidenceSource, native class and proof claims. Ledger validates input before cloning | PARTIAL: no authoritative observed-native admission path. Positive PID remains a synthetic identifier, not proof |
| R-02 | Descriptor rejects PROVEN_FROM_RETAINED_EVIDENCE; native resolution always returns explicit UNPROVEN/false with unavailable reason | Fail-closed protection implemented. Validated positive proof resolution is not implemented; no fabricated resolver added |
| R-03 | `pi-oracle.cjs` has discriminated requirements for all ten cases, result/truth/disposition/observation/ownership/proof-state fields, holder/waiter witness structure. PI-05 confirmed probe COMMIT rejected | PARTIAL: structured expectations are not observed witness/result validation. Full case-specific native reconciliation remains absent |
| R-04 | Canonical string, own data-property case IDs checked before cloning and at descriptor/ledger/oracle boundaries. Generic own-record validation also rejects any supplied noncanonical caseId | Implemented for inspected case-bearing boundaries. Coercible/prototype alternatives tested. Generic helpers without a case do not invent case identity |
| R-05 | Closed callback/domain/selector tables, duplicate no-write, mileage branch/delta and clear epoch constraints; invented/cross-callback selectors rejected | INCOMPLETE: complex row effects throw ROW_EFFECT_CONTRACT_NOT_IMPLEMENTED. This includes valid creation/service/privacy/generated/Y effects; refusal is not a complete oracle |
| R-06 | Distinct scoped transaction IDs, isolated client/lease/backend/invocation/command checks, terminal monotonicity, validation before mutation, synthetic null→known xid progression | PARTIAL: no verified native observation path. Synthetic progression is explicitly not native progression proof |
| R-07 | `static-check.cjs` uses ASTs, direct registration/import/mount checks, callback/D1 binding, parser/error order, legacy route owner/createRideOnce checks and guard identity-before-lock | STATIC_BINDING_PASS for implemented static contract. It is not control-flow equivalence, route execution or authenticated traversal |

F-04 response/primitive files remain byte-identical. The prior four literal prototype rejections remain valid. No finding is described as native-qualified.
