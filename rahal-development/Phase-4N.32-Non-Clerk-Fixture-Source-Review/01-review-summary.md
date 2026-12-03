# Adversarial source review

**BLOCKED — EVIDENCE/ORACLE DEFECT**

Review only. No existing file or source was modified. Only these reports and documentary evidence were created, as explicitly requested.

The package has internal fixture defects in addition to the external Clerk dependency. Phase 31's 77 pure checks reproduce successfully, but do not establish that the corrected oracle is sound.

## Ranked findings

All fixture paths below are relative to `.qualification/phase4n24/`.

| Finding | Severity | Evidence, impact and safest later remedy |
|---|---|---|
| R-01: synthetic declarations can enter native-named evidence records | HIGH | `evidence.cjs:9–42` accepts supplied positive PIDs, expected outcomes and arbitrary extra provenance fields, then stores them under native-wait/backend/etc. No event-specific source/wait/result requirements. Pure counterexample accepts observed=true and evidenceSource=NATIVE without observations. Separate expected/synthetic/observed schemas and require evidence references plus verified ingestion before accepting native records |
| R-02: unverified text can carry PROVEN status | HIGH | `pi-schema.cjs:16–18` accepts a nonexistent reference with PROVEN_FROM_RETAINED_EVIDENCE. `nativeProofVerified=false` is a valuable safeguard but contradicts the unverified PROVEN label. Keep status unproven until source evidence is actually resolved/validated |
| R-03: PI requirements remain partly prose rather than enforced oracles | HIGH | `plan.cjs:12–21,69,75–81`; `pi-schema.cjs:37–40`. Probe-stage PI-05 accepts a confirmed COMMIT expectation. MATCH/MISMATCH, INSERT-result ownership and wait-edge proof are not structured required fields. Add case-specific discriminated evidence/outcome rules and counterexamples |
| R-04: non-string case IDs bypass case-specific validation | HIGH | `plan.cjs:45,62–68`: array `['PI-01']` passes own-property coercion but bypasses strict-string includes tests; a different-hash PI-01 is accepted. Require canonical string IDs at every exported validation boundary |
| R-05: domain labels do not enforce domain effects | HIGH | `domain-matrix.cjs:79–100` accepts duplicate legacy ride mileage +99 and an invented history-event write disguised under raw ride resource-state. Bind selectors/conditions/scenarios to callback-specific typed expectations, not free-form strings |
| R-06: incomplete transaction/context lifecycle protection | MEDIUM | `evidence.cjs:17–26` permits two concurrent actors to share transaction identity, rejects legitimate null-to-assigned transaction identity progression, and permits terminal truth reversal. Define scoped transaction identities and monotonic evidence reconciliation without conflating outcome dimensions |
| R-07: static binding check is incomplete and text-fragile | MEDIUM | `static-binding.cjs:7–12`; `self-check.cjs:108–116` omit pre-auth/parser/error middleware and use substring positions, including an unchecked -1 case. Make coverage explicit and validate actual registrations/route links statically; retain runtime BLOCKED |

These are fixture/evidence defects, not observed PostgreSQL or production failures. No forged record was submitted to an application or external service.

## Original finding disposition

F-01: honestly runtime-blocked, static coverage partial. F-02: independent enums improved; provenance/lifecycle incomplete. F-03: improved structural checks, oracle defects remain. F-04: PASS for exact supported JSON fidelity. F-05: five distinct definitions exist; domain enforcement incomplete. F-06: independent contexts improved, lifecycle/collision gaps remain. F-07: four named prototype keys rejected, but closed canonical case identity still fails.

D1 INCOMPLETE; RELEASE/F2 unresolved; authenticated traversal blocked; native qualification NOT AUTHORIZED. No repair was performed.
