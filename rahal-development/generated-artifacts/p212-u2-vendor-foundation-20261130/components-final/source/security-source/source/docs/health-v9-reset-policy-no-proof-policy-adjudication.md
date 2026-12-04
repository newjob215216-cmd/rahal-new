# Health V9 — Reset Policy No-Proof Historical Metadata Policy

**RESET POLICY NO-PROOF POLICY ADJUDICATION: PASS**

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791011346801.txt`.

This is a policy decision, not another repository investigation or field-classification gate. Select **candidate C — historical quarantine**, with the precise safeguards below. “Candidate B” below means conservative blocking, not the already-approved **Option B Snapshot Identity Policy**.

The decision gives a deterministic treatment for unresolved historical meaning. It does not resolve `calculationMetadata.resetPolicy` as R/H/D/P: that field remains **U**, and its classification gate remains BLOCKED. All closed leaf decisions remain closed. No production or test changes are made.

## 2. Established repository facts

Accepted without reopening investigation:

- The parsed rule's `interval.resetPolicy` controls reset behavior (`maintenanceEngine.ts:182,196,319–340`).
- The current completion constructor omits metadata.resetPolicy (`routes/maintenance.ts:403`).
- Current consumers pass that metadata through but do not use it as reset authority (`routes/maintenance.ts:135–204`; `healthIntelligence.ts:92–159`).
- Ten previously completed real-pipeline scenarios established unchanged maintenance semantics and complete V9 arguments for agreement, contradiction, absence, null and equal-value controls under both rule modes.
- No attributable historical producer has been established. Synthetic fixtures are not proof of deployed historical values.

Evidence and limitations are preserved in [the resetPolicy adjudication](health-v9-calculation-metadata-reset-policy-adjudication.md), its fixture and `docs/evidence/calculation-metadata-reset-policy.json`. Those tests were not rerun or extended for this documentation-only gate.

Governing identity boundaries remain those in `docs/health-v9-snapshot-identity-policy.md`: motorcycle, version, ownership/access, retained time semantics and proven admitted Health inputs—not displayed results or arbitrary current hash members.

## 3. Why current causal non-consumption is insufficient

Non-consumption establishes how **today's frozen pipeline** behaves. It does not establish why an unattributed historical producer might have written a value or what an old identity was intended to capture.

Therefore:

- Non-consumption is sufficient to reject treating this leaf as a new current reset override.
- It is insufficient to call the historical meaning “irrelevant,” infer that contradictory values are equivalent, or bridge an old snapshot to a new identity.
- Preserving uncertainty does not require promoting every preserved byte into a current identity dimension.

The policy separates current calculation, creation of a future canonical identity, and proof that a legacy snapshot has that identity. These are three different permissions.

## 4. The unresolved historical-meaning problem

**No proof** means the available evidence cannot establish an attributable producer and semantic role adequate for the particular claim being made. For this leaf, matching a declared enum, agreeing with today's rule, or appearing in JSONB does not establish that historical relationship.

Missing proof is not evidence of absence, corruption, equivalence or irrelevance. Neither a current rule nor the newest snapshot supplies the missing historical meaning. Explicit null is a stored occurrence of the unresolved member; absence is not evidence of a producer or a semantic default.

Two separate proof questions govern treatment:

1. **Current canonical-input proof:** Are every required current Health input, dependency and identity/access boundary independently established, without interpreting the unresolved value? “Independent” permits proven facts from the same record; it does not require different storage.
2. **Legacy equivalence proof:** Is there separately approved evidence establishing that a particular old snapshot/identity corresponds to the proposed canonical identity, including the unresolved historical boundary?

Current-input proof does not imply legacy-equivalence proof. The system can answer “not proved” indefinitely without altering old records or preventing the unchanged V9 calculator from operating under its existing rules.

## 5. Candidate policies

| Criterion | A — Conservative exclusion | B — Conservative blocking | C — Historical quarantine |
|---|---|---|---|
| False equivalence | Preserves raw data but exclusion alone does not explicitly stop old identities from being treated as newly equivalent. Needs a separate legacy barrier | Strong barrier: no canonicalization/reuse involving the unattributed field | Strong barrier for legacy equivalence, while permitting a separately proven new identity |
| False distinction | Avoids new distinctions driven by the unknown value | Can deny eligibility to otherwise proven current inputs. This is an availability restriction, not proof that identities differ | Unknown values do not become new semantic identity dimensions. Legacy separation means unproved relation, not proved inequality |
| Historical truth | Preserves field; danger is later describing exclusion as known irrelevance | Preserves field and unresolved status | Preserves field, unresolved status, old snapshot and its historical interpretation |
| Future canonicalization | Broad permission to omit the leaf may conceal an unsupported historical-to-current conversion | Blocked until historical proof arrives | Allowed only for independently proven current dimensions; not a conversion of the legacy identity |
| Legacy compatibility | Not fully specified by exclusion alone | No reuse without proof | No legacy-to-canonical reuse without separately approved proof; legacy historical reads remain available under existing access rules |
| Operational complexity | Low apparent complexity, but hidden proof/compatibility decisions remain | Simple deny rule; potentially indefinite proof burden | Explicit separation of current-input eligibility and historical-equivalence eligibility; moderate policy complexity |
| Rollback | Raw preservation helps; incorrect equivalence claims cannot be made safe merely by retaining data | Straightforward to relax later after proof; no historical mutation | Straightforward to stop future canonical eligibility and retain both histories; requires no history rewrite |
| V9 semantic risk | Low if strictly identity-only; higher if exclusion spreads into evidence loading | Low if blocking identity only; higher if implementers suppress records or Health truth | Low with mandatory full frozen-input preservation; unsafe if quarantine is misused to drop completion evidence |
| Unknown vs known exclusion | Easy to blur unless explicitly guarded | Explicitly unknown | Explicitly unknown; exclusion from new proof is not a finding of historical irrelevance |

**Choice:** C. A can be made safe by adding the legacy isolation/proof distinction, but then it effectively becomes C. B is safe but unnecessarily makes independently proven future identity depend on discovering a possibly unrecoverable historical producer. Neither ease of implementation nor maximized reuse is the deciding criterion.

## 6. RAHAL principle evaluation

| Principle | A | B | Selected C |
|---|---|---|---|
| AI explains. Core decides. | Safe only with explicit fixed exclusion policy, never an AI guess | Core denies until proof | Core applies deterministic proof boundaries; AI cannot certify history or change eligibility |
| Evidence proves. History remembers. Catalog defines. Algorithms calculate. | History retained; historical equivalence still needs a barrier | Evidence barrier strong, but future identity stalled | Evidence establishes current inputs; history preserves unresolved data; actual catalog rule defines reset; frozen algorithm calculates |
| No guessed equivalence | Incomplete unless legacy isolation is added | Satisfied | Satisfied: no bridge means no cross-lineage equivalence claim |
| No latest-row or score/result fallback | Must be an explicit prohibition | Prohibited | Prohibited; equal output never substitutes for either proof obligation |
| Historical rows immutable | Required | Required | Required, including contradictory/null values and old fingerprints |
| Truth is not premium | Same policy across tiers | Same denial rule across tiers | Same proof rules across tiers; paying or spending AI credits cannot unlock equivalence |
| Health V9 frozen | Identity-only exclusion must not affect loader/algorithm | Must not block/suppress current V9 calculation | No evidence deletion or scoring change; canonical eligibility is separate |
| Canonical identity never erases meaningful history | Raw retention alone needs protection against implied conversion | Strong retention | Old records/snapshots remain historical objects; fresh identity is not a rewrite or equivalence assertion |
| Unsupported history must not become current authority | Do not add a reset override | No promotion | No promotion; metadata string/null is neither reset instruction nor verification |
| Legacy compatibility fails safe | Requires explicit no-bridge rule | Denies reuse | Denies legacy reuse while permitting independently established new identity |

These are normative design evaluations, not statements that production implements the selected policy.

## 7. General no-proof principle analysis

Proposed sentence:

> When a persisted metadata field is declared or observed but its historical producer and semantic role cannot be established, the field remains preserved historical data but cannot independently create, destroy, or prove Health identity equivalence.

**Accept only with qualification.** “Cannot destroy” is too broad if interpreted as “uncertainty can never prevent a reuse claim.” Missing proof must be able to withhold canonicalization or reuse eligibility. Withholding proof does not assert inequality or destroy an existing identity.

Adopt this narrower rule:

> Preserve unresolved historical metadata without assigning it new semantic authority or asserting equivalence or inequality from its value. A future canonical identity may be established only when every admitted input and boundary is independently proven without interpreting that metadata. Keep legacy identity and its historical interpretation separate; absent a separately approved proof bridge, never reuse it as canonically equivalent. If current-input independence is not proven, canonicalization remains ineligible. No missing proof authorizes dropping an input, rewriting history or changing V9.

| Test subject | Application / limit |
|---|---|
| resetPolicy | Fits the scoped no-proof treatment: present non-consumption established, original meaning U. No new reset authority; no legacy equivalence claim; independent current inputs may support a new identity |
| Closed audit-context fields | Their actual producer and command-time role are established and H is closed. Do not reclassify them U or impose a new field-specific quarantine. General legacy-equivalence checks still apply |
| sourceChunkId | Established source-evidence locator under the closed leaf decision. No-proof language cannot erase its provenance distinction simply because scores match |
| verification | Proven causal evidence-authority input. Cannot be excluded or repaired under a generic unknown-metadata rule; preserve admitted semantics and established aliases |
| item.label | Proven category-mapping input, including semantic changes. Cannot be treated as harmless text or omitted from causal proof |
| Future opaque metadata | Preservation and refusal to guess generalize; permission to canonicalize does **not** automatically generalize. If consumption/dependencies are unproven, current-input independence is unproven and canonicalization is withheld. No opaque shape is normalized or adjudicated here |

Thus the general rule is a proof discipline, not a wildcard exclusion list or a new R/H/D/P classification.

## 8. Concrete case matrix

This is design-level characterization, not executable test coverage.

Definitions:

- **I:** all required current causal inputs and motorcycle/version/ownership/time/access boundaries are independently proven. No existing input is dropped to obtain I.
- **L:** an independently approved legacy proof bridge exists. None is designed, assumed or implemented in this gate.
- **K:** an already-established future canonical snapshot is proven to match the entire approved canonical identity and access boundaries. “Future canonical” does not mean newest.
- **Historical evidence:** evidence that a raw value was recorded, not proof it selected a rule or described real service.

| Case | Can participate in future canonical identity? | Can reuse existing Health snapshot? | Can prove equivalence to future identity? | Can be used as evidence? | Must remain legacy-only? | If no bridge exists |
|---|---|---|---|---|---|---|
| 1. Legacy `"completion"`, no producer proof | Other admitted facts may contribute if I; leaf cannot contribute independent identity authority | Legacy snapshot: no without L. Separately proven future canonical snapshot: only with I and K | Raw row/value alone: no; new identity may be proven from I, not old identity from it | Raw historical record only for this leaf; independently proven actual completion facts retain existing V9 use | Original row/identity stays historical; usable proven facts are not discarded | Retain legacy history; permit new identity only if I; otherwise no canonicalization/reuse claim |
| 2. Legacy `"theoretical_schedule"`, no producer proof | Same as case 1; enum choice does not change policy | Same as case 1 | No from value or agreement | Same as case 1; never a reset override | Same as case 1 | Same as case 1 |
| 3. Contradicts current rule | Same as case 1; preserve contradiction, do not copy current rule into metadata | No legacy reuse without L; I/K still required for independent canonical reuse | Contradiction proves neither inequality nor equivalence of Health identities | Recorded discrepancy only; current rule retains reset authority | Original remains historical; no repair or relabeling | Leave discrepancy unresolved, use proven current facts if I; otherwise ineligible |
| 4. Explicit null | Same as case 1; a present null is not proof of “no meaning,” default policy or absence | No legacy reuse without L; I/K for canonical reuse | Null does not establish equivalence to absence or either string | Recorded null only, not command intent | Original remains historical | Preserve null; apply same no-bridge boundary; do not coerce to absence |
| 5. Legacy member absent | No resetPolicy-specific present-field quarantine is triggered; I is still required. Absence is not sufficient proof of entire identity | Legacy snapshot still needs L; canonical reuse still needs I/K | Absence alone: no | Other proven facts retain normal use; no inferred metadata reset/default | Old snapshot/identity remains historical unless separately bridged; absence alone is not a bridge | Do not fabricate a value; I can support new identity, not legacy equivalence |
| 6. Future canonical record excludes this leaf under approved projection policy | Yes only if independently established through I and all future representation gates, not by stripping a legacy row | Yes only for K with all access/identity boundaries; no automatic legacy reuse | Yes through complete canonical proof, not because this member is absent | Admitted evidence only; preserved source metadata does not gain authority | Genuinely established future canonical identity need not be legacy-only; original source records remain unchanged | No legacy reuse; legitimate canonical-to-canonical proof is separate from L |

Case 6 is hypothetical policy permission, **not** approval of a serializer or a claim that production already has canonical records. Omitting this member from a future projection does not turn U into “proven irrelevant.” A copied legacy object with its member removed does not satisfy case 6.

## 9. Legacy/Option B consequences

Candidate C allows a new independently established Option B identity, not a guessed conversion of an old one. The same maintenance record can preserve unresolved raw metadata while supplying separately proven completedAt/completedMileage/verification or other admitted facts. No fact is considered proven merely because it occupies another column.

Old snapshots remain visible as historical snapshots under existing authorization; this policy does not forbid existing historical reads or change current legacy behavior. It forbids claiming future canonical equivalence/reuse without proof. The original saved identity, result and interpretation are not overwritten.

The unknown leaf's two values may remain historically distinct records while producing equal **proven current** input sets. That is not a claim that their legacy identities are equal. Conversely, withholding a bridge does not claim their Health states are different.

No bridge is needed merely to preserve/read history. A bridge is required before claiming legacy-to-canonical compatibility. A fresh identity must include the complete admitted input set; omitting an unresolved dependency to make canonicalization succeed is forbidden.

## 10. Failure-safe requirements

1. Keep raw source values, including contradictions and null, and old snapshot rows/fingerprints immutable. No filling absent values from current rules.
2. Preserve the distinction among recorded value, semantic interpretation, current causal input and identity-equivalence proof.
3. Missing historical proof → **no legacy equivalence/reuse claim**. This is deterministic and does not wait for discovery.
4. Missing current-input independence → **no future canonicalization/reuse claim**. Do not delete source evidence or invent neutral values to bypass this.
5. Established I may support a new future identity; K is still required for canonical reuse. Equal scores, result JSON, timestamps or latest-row selection are never K or L.
6. Motorcycle, calculation version, ownership epoch/start, retained time semantics and authorization remain mandatory. No cross-owner reuse from equal results.
7. Tier, payment and AI opinion do not alter proof requirements, truth or historical interpretation.
8. Quarantine is an **identity-proof boundary**, not a new maintenance filter, scoring penalty, confidence downgrade or suppression of V9 truth.
9. Rollback may stop future canonical eligibility/reuse without rewriting either legacy or canonical history. Existing provenance must remain preserved so later evidence can be separately adjudicated.
10. No automatic expansion of this policy's current-input permission to arbitrary metadata. Unknown causal dependencies fail closed.

## 11. Recommended policy direction

**Select C — historical quarantine as the outcome of this no-proof policy gate.**

It preserves both safeguards that matter: no guessed historical equivalence and no unsupported new current authority. Unlike B, it does not make proven current truth depend indefinitely on finding an unknown old producer. Unlike unqualified A, it does not let omission imply historical irrelevance or establish an unproved legacy conversion.

This decision is a normative policy direction under the requested gate. It is not authorization to implement it, migrate data or bypass the still-blocked representation gate.

## 12. Exact implications for resetPolicy

- Field classification remains **U**; field-adjudication status remains BLOCKED.
- Preserve any stored metadata.resetPolicy without claiming it is H/P/D or adding R authority.
- Its value cannot independently select a reset rule or create a new current Health-semantic distinction.
- A present unattributed value, including null, cannot prove legacy equivalence. Agreement and contradiction receive the same proof treatment.
- Current-input independence for this leaf is supported by the accepted trace/ten scenarios; all other admitted dimensions still require their own proof.
- A future projection may establish new identity without using this unresolved leaf as an independent dimension, **under the historical-isolation rule**, not under a finding of known irrelevance.
- An absent member proves no historical default or overall canonicality.
- Unknown historical meaning no longer blocks specifying a safe policy outcome; it still blocks claiming a semantic classification or a legacy bridge.

No actual fingerprint or scheduler changes follow.

## 13. Remaining blockers

The **no-proof policy gate** has no unresolved decision requiring discovery of a historical producer: absent proof, retain history, withhold legacy equivalence, and permit only independently established current identity.

Still unresolved/unapproved:

- Semantic classification of metadata.resetPolicy and any actual historical producer relationship.
- Overall metadata projection, including other unknown/opaque/unversioned/malformed-shape questions.
- Canonical representation, timestamp/date-range handling and cross-runtime ordering.
- Serializer, storage/convergence implementation, legacy compatibility proof/bridge and migration.

These are not adjudicated by this document. No Health V9, canonical representation, metadata projection, resetPolicy field-classification or storage PASS is issued.

## 14. Final gate decision

**RESET POLICY NO-PROOF POLICY ADJUDICATION: PASS**

The selected policy is candidate C with explicit independent-current-input and legacy-equivalence proof boundaries. It gives deterministic safe handling even if historical producer proof never appears, without pretending to know the field's meaning or erasing history.

Only policy documentation is changed: this report, a concise reference in the existing resetPolicy report and a pointer in existing policy memory. No production/test code, schema, migration, API, V9, maintenance behavior, serializer/fingerprint, historical rows, timestamps or ordering are changed. Stop after this gate.