# Health eligibility, sparse evidence and conflict boundary

**Semantic foundation only. D05, D08 and D09 remain OPEN.** No approved
production Health V2 requirements/formula/authority contract exists. Authorized
production responses explicitly say `decision: undecided`,
`productionFormula: not_established`; they do **not** classify current rows as
eligible for a physical Health calculation. There is no score, wear/risk estimate,
new production Health version, UI, verifier workflow, approval endpoint, migration
or retained evidence copy.

## 1. Files changed and inspection scope

Implementation:

- `artifacts/api-server/src/lib/healthEligibility.ts`
- `artifacts/api-server/src/lib/measurementAdjudication.ts` — additive composition;
  existing measurement predicates and outputs are unchanged.
- `artifacts/api-server/src/lib/odometerAuthority.ts` — compose new command denial
  after existing odometer/measurement denials.
- `artifacts/api-server/src/routes/{garage,sync,index,maintenance}.ts` — deny new
  claims before parsing/replay, preserve immutable-service precedence, guard
  recalculation without editing V9, and project completion responses after storage.

Tests:

- `artifacts/api-server/src/lib/healthEligibility.test.ts`
- `artifacts/api-server/src/lib/{configurationTruth,evidenceAuthority,odometerAuthority}.test.ts`
- `artifacts/api-server/src/test/{odometer-authority,component-response-contract,ocr-assurance-presentation,phase7}.integration.test.ts`
- `artifacts/rahal/lib/historySync.test.ts`
- `lib/history-sync/src/index.test.ts`

Contracts and documentation:

- `lib/api-spec/openapi.yaml`
- `lib/api-client-react/src/generated/api.schemas.ts`
- `lib/api-zod/src/generated/api.ts`
- `lib/api-zod/src/generated/types/`: `healthEligibility.ts`,
  `healthEligibilityDecision.ts`, `healthEligibilityProductionFormula.ts`,
  `healthEligibilityRequirementPolicy.ts`,
  `healthEligibilityRequirementPolicyAuthority.ts`,
  `healthEligibilityRequirementPolicyFreshness.ts`,
  `healthEligibilityRequirementPolicyRequiredInputs.ts`,
  `healthEligibilityRequirementPolicySufficiency.ts`, `healthEligibilityScope.ts`,
  `healthEligibilityState.ts`, `healthEligibilityStates.ts`,
  `aiReceiptProposal.ts`, `aiReceiptProposalActionResponseRecord.ts`,
  `evidenceResourceResponse.ts`, `garageResourceMutationResponse.ts`,
  `historyEvent.ts`, `maintenanceCompletionResponseRecord.ts`,
  `maintenanceHistoryEntry.ts`, `maintenanceItem.ts`, `mileageCorrection.ts`,
  `mileageEvent.ts`, `motorcycle.ts`, `motorcycleComponent.ts`,
  `motorcycleComponentDetail.ts`, `rideStateResponseMotorcycle.ts`,
  `rideStateResponseOfficialRide.ts`, `rideStateResponseSession.ts`,
  `syncChangePayload.ts`, `index.ts`.
- This document.

Read-only inspection included the actual D05 sparse-evidence audit (especially
§§1–5, 14–20, 24–28), D08 §§49–50, D09 §§1, 14–16, existing configuration,
evidence, odometer and measurement boundaries, `healthEngine.ts`,
`routes/healthIntelligence.ts`, maintenance/history inputs, component ownership
redaction, saved snapshots and fingerprint construction, mobile
`HealthContext.tsx`, `healthPhase9.ts`, `healthCacheLifecycle.ts`, migration
allowlists and production durable-outbox builders/sender. The two required
command-boundary/mobile-compiler memory notes were read.

V9 still derives schedule/service proxies and generic incident uncertainty,
deduplicates with its existing source keys, uses its existing numerical
insufficient-evidence gates, and snapshots within its existing time bucket and
ownership epoch. Those rules are **not** imported into this evaluator. Mobile
account/generation fencing, cache invalidation and storage locks are untouched.

## 2. Exact eligibility model

`healthEligibility` is optional, response-only metadata. `states` has exactly ten
coexisting nullable booleans; it is not a promotion ladder:

| State | Established true means |
| --- | --- |
| `eligible` | Every explicit semantic prerequisite was met with no known blocker or undecided prerequisite. This never means healthy and never approves a production formula. |
| `insufficient_evidence` | A present required input lacks evidence, is explicitly insufficient, or includes unverified support. Repetition cannot remedy this. |
| `missing_required_input` | A named required input is absent, missing, deleted or redacted. It is not supplied as zero/false or reconstructed. |
| `unresolved_conflict` | A relevant input has an explicitly based unresolved disagreement. Production may expose the existing proposal disagreement without claiming relevance to an unapproved formula. |
| `unsupported_configuration` | Support is explicitly known to be unsupported; an absent configuration is not automatically this state. |
| `unsupported_component` | Support is explicitly known to be unsupported; a missing profile is not inferred from another model. |
| `stale_input` | The requirements explicitly require freshness and the supplied assessment is stale at the explicit matching as-of coordinate. |
| `unauthorized_input` | A required input or its ownership scope is explicitly unauthorized. Its content is not examined. |
| `contradictory_input` | A required input has an explicitly based, internally contradictory semantic assessment, distinct from disagreement among otherwise relevant claims. |
| `not_applicable` | Applicability is explicitly established as not applicable, not merely unknown, missing or unsupported. |

`null` means unknown/not evaluated, **not false**. Known blockers remain true even
when another required input is unknown. False describes the evaluated semantic
predicate, not proof of physical absence. `eligible: false` means this invocation
does not authorize evaluation; it is not a mechanical-condition claim.

`decision` is `eligible`, `ineligible`, `undecided`, or `not_applicable`:
explicit not-applicable subjects are not evaluated; otherwise established
blockers yield ineligible, remaining unknowns yield undecided, and only fully
justified semantic inputs yield eligible. `blockingStates` contains all known
required blockers in canonical state order. `undecidedReasons` is sorted,
deduplicated, bounded-vocabulary explanation text from code, never private
source text or IDs. These are not severity rankings.

`requirementPolicy` separately reports `requiredInputs`, `authority`,
`sufficiency` and `freshness` as `established` or `not_established`.
`productionFormula` is always `not_established`, including in tests.

The pure engine accepts motorcycle/component/category scopes (and input scope
for source rows). Its trusted caller must provide a nonempty, unambiguous
`explicit_semantic_contract`, its reference, named required inputs, authority,
sufficiency and freshness rule references, and explicit freshness
required/not-required/unestablished status. Per-input rule references must
match. Supplied applicability/support, configuration revision, mileage context
and calculation generation cannot silently be absent; an explicitly inapplicable
coordinate can be represented by the caller's contract, not guessed here.
Freshness assessments require matching explicit `asOf`/`assessedAsOf` when
freshness is required. No clock or elapsed-age threshold is read.

The engine consumes already normalized, justified semantic assessments; it does
not authenticate evidence or implement the future domain rules behind those
references. A future production adapter still requires independent policy,
authority and domain review. **The fully sufficient fixture is deliberately
labeled `SEMANTIC_TEST_ONLY`, not production Health V2 authority.**

Every currently wired HTTP adapter instead passes **no requirements contract**.
It cannot convert stored configuration/profile/source labels into support,
freshness, sufficiency or authority. Future category scope is supported by the
semantic engine only; no existing V9 category is reinterpreted or decorated.

## 3. Exact sparse-data behavior

| Case | Semantic behavior |
| --- | --- |
| Zero evidence | A present required claim with no support is insufficient; a wholly absent required input is missing. Production requirements remain unestablished rather than inventing a minimum count. |
| One weak source | Unverified support cannot meet an authority requirement. |
| Several weak sources | No voting, aggregation or authority inflation. |
| Strong-looking legacy source | Workshop/manufacturer/document/OCR labels remain original claims; production stays undecided. |
| Duplicate evidence | Canonical identities are grouped in memory; repetitions do not increase support. Adverse variants are retained, never replaced by favorable ones. No ID or duplicate copy enters the projection. |
| Missing mileage | Missing only when the explicit contract requires that coordinate; unknown mileage context remains undecided. No new zero default. |
| Missing configuration dimensions | Unknown support/applicability, or a missing explicitly required input; never wildcard/similar-model support. |
| Missing component profile | Unknown support or missing required input, not an invented unsupported verdict or fallback profile. |
| Partial maintenance history | Only explicitly required claims can block; no completeness, no-incident or physical-inspection inference. |
| Conflicting values | Preserve existing material-disagreement semantics and provenance; no winner. |
| Transferred ownership | An unauthorized prior-owner input blocks a dependent semantic evaluation; unknown scope stays unknown. Current ownership cannot supply a historical epoch. |
| Deleted/redacted evidence | Treat an explicitly required unavailable input as missing; do not inspect or reconstruct its former contents. |
| Old history | Original dates/provenance remain on authorized outer records. Old is not automatically stale: freshness needs an established rule and explicit as-of assessment. |

No number of unverified assertions becomes verified. No sample-size, age, mileage
or physical-condition cutoff is selected. An explicit sufficiency judgment is
required independently of evidence presence.

## 4. Exact conflict behavior

The only automatic new response indication uses the **existing**
`measurementAdjudication` predicate: a mileage correction's two present, finite,
numerically different proposed values establish `proposal_value_disagreement`.
Null, empty, absent or equal values do not. It is not comparison of independently
authenticated readings or an accepted odometer correction.

The projection reports `states.unresolved_conflict: true` on that existing
disagreement, but `blockingStates: []` and `decision: undecided` because no
production formula establishes whether that input is required. It does not fetch
other rows or broadcast a proposal into bike/component/category judgments.

In the explicit semantic engine, only a named required input with a justified,
nonempty conflict basis can block as unresolved. Unknown relevance is not guessed;
an optional input cannot block unrelated required claims. Contradiction likewise
needs an explicit basis. Neither detector compares arbitrary numbers, readings
at different times, notes, source labels, install dates or physical measurements.
Existing maintenance independent-source conflict semantics and all existing 409
rules remain untouched.

There is no accepted-decision workflow here. No newest/highest/lowest/owner/
workshop/manufacturer winner, no conflict cancellation by a newer row, and no
implicit resolution by OCR confirmation, ordinary history correction, purchase,
subscription, transfer or sync acknowledgement.

## 5. Inputs that can block or require abstention

Under an **explicit justified requirements contract**, required input absence,
evidence insufficiency/unverified support, unauthorized access/ownership scope,
material unresolved disagreement, explicit contradiction, required stale inputs,
and explicit unsupported configuration/component can block.

Unknown applicability/support, undefined/ambiguous required-input definitions,
unestablished or mismatched authority/sufficiency/freshness rules, unknown
ownership authorization, unassessed coherence/conflict, missing pinned revision,
mileage context or generation, and missing/mismatched freshness as-of coordinates
require abstention. They are not coerced into negative findings.

The actual formula's exact dimensions, component/profile/generation/installation
anchors, required mileage, inspections, maintenance completeness, measurement
metadata and family-specific environmental inputs are **not established** by
this phase. Production adapters do not designate any of them sufficient.

## 6. Inputs that cannot improve eligibility or block unrelated claims

Commercial affiliation, partner/workshop/manufacturer labels, subscription,
owner assertions, `isVerified`, OCR extraction/confirmation, AI output, GPS/ride
distance, generic evidence IDs and a component record's mere existence cannot
establish authority or sufficient physical input.

Irrelevant optional claims cannot block an independently scoped semantic
evaluation. Staleness cannot block when the explicit contract says freshness is
not required. Missing unrelated records are not evidence of failed maintenance,
no incidents, repaired damage or healthy condition. Current production
registration, current-mileage authority, configuration selection and V9 score
are not approved V2 eligibility evidence.

## 7. Authorization, privacy and response contracts

After existing authentication/ownership checks, explicit server-owned
eligibility/state/status/override/approval, Health authority, sufficient-evidence
approval and adjudication-outcome aliases (camel/snake) return
`403 HEALTH_ELIGIBILITY_FORBIDDEN`. Null and false remain explicit attempts.
Existing conflict-resolution aliases retain
`403 MEASUREMENT_ADJUDICATION_FORBIDDEN`. Existing configuration, evidence,
odometer and measurement denial codes keep their established precedence;
immutable Phase 7 maintenance retains its 409 precedence.

Guards inspect only known `data`, `component`, `initialService`, `ride` envelopes
and the four existing migration collections. Opaque notes, source strings, OCR
objects, parameter overrides, route points and device metadata are not
recursively interpreted. New claims are checked before parsing/stripping and
before old receipt/hash replay; malformed generic resource mutations are
preflighted only for these new claims, after bike authorization and with
immutable-service precedence. Ordinary command validation remains unchanged.
V9 recalculation receives a separate router guard, not an edit to V9.

Projection is attached after existing access/redaction to motorcycle/component
responses (including detail/replacement), mileage reports/proposals, supported
generic resources, documents, history, maintenance history/completion and nested
last-completion anchors, OCR proposals/commit, ride state and non-delete
sync/pull/mutation responses. Stored receipts, sync payloads and delete
tombstones are not decorated. V9 snapshots/history, Passport, sale and AI Health
outputs are not decorated. No cross-row evidence fetch is introduced by a read
projection; the command preflight reads only the already-authorized target row
to preserve immutability precedence.

The projection contains no actor, owner, epoch, evidence identifier, source
narrative, input value, private reason, path or retained proof. Existing outer
response fields and their access rules remain unchanged; deletion and transfer
do not cause lookups or reconstruction.

OpenAPI/client/Zod additions are optional. The separate component-detail model
is covered. `MaintenanceItem.lastCompletion` now explicitly types its existing
optional raw object, including additive metadata, rather than letting a
generated parser strip it. Generic response objects preserve legacy properties.
Tests compare parsed **values**, including nulls and nested projections, not
only parser success. No output metadata becomes a request DTO permission.

## 8. Tests and results

Coverage of the brief's fifteen scenarios:

1. Fully sufficient explicit semantic fixture for motorcycle/component/category,
   explicitly not production Health V2 authority.
2. Missing required mileage/configuration/profile/history and unknown-vs-missing.
3. Zero/weak/multiple/strong-legacy sparse support; real PostgreSQL sparse rows.
4. Required versus irrelevant unresolved conflicts; real competing pending
   proposals, no mileage winner.
5. Explicit unsupported configuration versus unknown support.
6. Explicit unsupported component versus missing profile; actual profile-null
   component response remains undecided.
7. Explicit-as-of freshness; old actual maintenance date retained, no invented age
   cutoff.
8. Contradiction distinct from disagreement; absent basis remains undecided.
9. Evidence duplication/permutation without inflation or private-ID output.
10. Deleted/redacted semantic inputs; actual document deletion and bike purge.
11. Unknown/unauthorized ownership scope; actual transfer, former-owner denials,
    prior-owner proof rejection and existing component privacy integration.
12. Null/false/true authority attempts across meaningful routes, nested envelopes,
    migration collections, malformed requests and denial/409 precedence.
13. Actual mobile migration builders, both `isVerified` booleans, linked records;
    actual durable outbox/sender, lost acknowledgement, compatible receipts,
    unchanged operation IDs and visible old-hash 409.
14. Frozen V9 tests, actual saved snapshot **and category-row equality** across
    read projections/proposals and unchanged active current-mileage writers.
15. Repeated/permuted requirements/authorized inputs/evidence with the same
    revision, mileage context and generation; no mutation, clock or randomness.

Backend tests use disposable real PostgreSQL fixtures, never production mock
evidence. Semantic fully-sufficient/unsupported/stale/contradictory cases are
explicit normalized fixtures, **not claims that production has established
those requirements or physical authority**.

Focused/relevant backend run: **21 files, 262 tests passed**. The new semantic
unit suite has 22 tests; the extended odometer/eligibility PostgreSQL suite has
14 tests. Final unit/typecheck/hash/whitespace checks were also repeated after
explicitly testing that a mismatched freshness rule cannot establish staleness.

Exact focused/relevant command:

```sh
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts
```

Additional exact checks:

```sh
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/rahal exec tsc --version
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync run typecheck
pnpm run verify:generated
pnpm --filter @workspace/history-sync test
(cd artifacts/rahal && pnpm dlx tsx --test lib/historySync.test.ts)
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:maintenance
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/healthEligibility.test.ts
sha256sum -c /tmp/eligibility-boundary-health-before.sha256
git diff --check
```

Mobile compiler provenance is package-local TypeScript **6.0.3**, not a root
compiler substitution. Generated verification also runs library `tsc --build`.
History-sync package: **14 passed**; mobile production journal/sender:
**11 passed**; mobile history: **5 passed**; mobile maintenance: **13 passed**.
Backend/generated/mobile/history-sync typechecks, generated verification,
all five hashes and whitespace checks passed.

Final owning-agent validation also passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API workflow restart and `/api/healthz` returning `{"status":"ok"}`.
The existing missing-`libglib-2.0.so.0` React Native DevTools warning was nonfatal;
export completed. No deployment was performed. Zero temporary integration-test
databases remain. No independent review or decision-gate closure is claimed.

## 9. Health V9 byte-identical confirmation

All five parent baseline entries in
`/tmp/eligibility-boundary-health-before.sha256` match:

- `artifacts/api-server/src/lib/healthEngine.ts`
- `artifacts/api-server/src/lib/healthEngine.test.ts`
- `artifacts/api-server/src/routes/healthIntelligence.ts`
- `artifacts/rahal/context/HealthContext.tsx`
- `artifacts/rahal/lib/healthPhase9.ts`

The calculator, scoring weights/thresholds, fingerprint inputs, snapshots,
ownership epoch selection and cache lifecycle are untouched. The response
boundary is never fed into calculation/storage. Tests compare complete saved V9
snapshot/category rows; no historical rewrite or recalculation-version change.

## 10. Remaining D05 blockers

[D05 §28](health-v2-d05-sparse-evidence-eligibility-closure-audit.md) still requires
reviewed non-collapsing unknown/insufficient/unsupported/conflict/replay-unavailable
meaning; exact per-family required and optional inputs, configuration/profile/
identity/anchor gates (D01/D02); scoped verifier and independent claim authority
(D03), incident/rule/inspection attribution (D04), operating inputs/odometer
authority (D06/D07), privacy/replay (D09), and version/public/client compatibility
(D10). Independent mechanical/domain review, annotated sparse/contradictory field
cases and deterministic validation remain necessary. This foundation supplies
no approved production eligibility or whole-bike completeness policy.

## 11. Remaining D08 dependencies

[D08 §§49–50](health-v2-d08-aggregation-policy-closure-audit.md) require formally
specified candidate families on identical normalized, versioned, authorized
manifests; D01–D07 prerequisites; D09/D10 replay/version safety; independently
reviewed targets, causal dependence/deduplication and physical interpretation;
deterministic simulation and held-out field validation. There is no production
aggregation model, weight, floor, penalty, criticality rule or overall V2 number.

## 12. Remaining D09/replay dependencies

[D09 §16](health-v2-d09-manifest-privacy-replay-closure-audit.md) requires an
approved minimized per-input manifest and erasure/replay contract; pinned
inputs, executable/profile/configuration/authority versions or explicit
unavailability; lawful same-/cross-epoch authorization; deletion across
DB/object/worker/client/operational copies; privacy/security/legal review,
external-provider verification and corruption/missing-input/replay simulations.
D03 and D10 remain separate dependencies. No manifest, digest, retained proof,
replay guarantee, retention period or unavailable-input substitution is created.

## 13. Legacy compatibility limitations discovered/preserved

- The actual production migration and outbox builders already construct business
  allowlists. They omit cached presentation/authority metadata for **both**
  `isVerified` values and retain business/linked-record fields. No serializer,
  operation ID or receipt rewrite was needed.
- A pre-normalization receipt hash containing now-omitted display fields remains
  a visible **409**. The sender does not rotate that operation ID, fake an
  acknowledgement or rewrite the server's receipt. This phase does not solve
  historical replay incompatibility.
- Existing motorcycle/mileage numeric-string outputs can disagree with older
  OpenAPI numeric declarations. Metadata assertions parse the additive field,
  without changing/coercing those legacy values.
- The existing ride-state GET also shares the mutation response schema even
  though its handler returns only `session`, not the schema-required
  `operationId`; an IDLE fallback may have a null client ride ID. This read-only
  inspection finding is not repaired by inventing an operation/ride identifier.
- Additional real integration inspection exposed the existing maintenance
  completion record mapper using snake-case keys on a camel-case inserted row:
  `completedMileage` can serialize as null and dates/rule/work fields can be
  absent, including in stored receipt replay. This is **not repaired here**.
  Completion tests validate the new record field and the nested item separately,
  not falsely claim the entire legacy record passes its old schema. Other
  component/history/resource/ride/sync/OCR/maintenance-history tests parse
  actual full responses where compatible.
- The previously untyped optional maintenance `lastCompletion` anchor is now
  declared to preserve its projected values through generated parsing.
- Strong legacy labels, default-zero application mileage, absent source
  availability/measurement/ownership metadata and bounded partial history retain
  their existing meanings. Production unknowns remain unknown, not physical
  truth or approved eligibility.

## 14. Intentionally NOT established

No production required-input list, verifier/authority rule, source-independence
threshold, minimum corroborating count, sufficiency calibration, freshness
duration, physical-condition cutoff, wear/lifespan/failure-risk formula,
Health V2 score, weights, aggregation, automatic conflict winner or review
workflow is established. Existing V9 and maintenance numerical rules remain
solely their existing contracts. Any future rule must be explicitly justified
and authorized before a production adapter can use it.