# Health V9 Snapshot Identity Policy

## 1. Policy decision: OPTION B

**SNAPSHOT IDENTITY POLICY: PASS — OPTION B ADOPTED**

Authority: the user's policy brief, `attached_assets/Pasted-RAHAL-HEALTH-V9-SNAPSHOT-IDENTITY-POLICY-GATE-The-PHOTO_1791007586659.txt`, adopted on 2026-10-03.

Health snapshot identity MUST be derived from Health-relevant canonical inputs and approved Health identity boundaries. A generic motorcycle/profile/sync revision MUST NOT, by itself, create a new Health snapshot identity.

This resolves the policy ambiguity in §22 of `health-v9-final-engineering-closure-report.md`. It does not change that audit's observations: the present implementation still includes generic revision in its fingerprint. The implementation is not yet aligned with the newly adopted contract. This is a policy decision, not an engineering verification success or retrospective claim that earlier behavior had been prohibited.

Policy checks against RAHAL principles:

| Principle | Policy evaluation |
|---|---|
| AI explains, Core decides | Satisfied: AI output neither selects snapshot identity nor authorizes reuse. Core must apply the approved canonical inputs and access rules. |
| Evidence proves | Satisfied: evidence and provenance retain identity significance; photo/profile metadata cannot substitute for evidence. Equal numeric results are not proof of equivalent evidence. |
| History remembers | Satisfied: no historical row, fingerprint, result, epoch or timestamp is rewritten, deleted or merged. |
| Algorithms calculate | Satisfied: V9 calculation remains unchanged; identity/convergence is separate from scoring. |
| Health is tier-neutral | Satisfied: no plan, credit balance or subscription tier becomes an identity/scoring input. Existing access/lifecycle checks remain separate. |
| Truth is not premium | Satisfied: the policy grants no paid tier a different truth, confidence, provenance or historical interpretation. |
| Motorcycle identity remains stable | Satisfied: motorcycle ID, ownership ledger and generic revision authority remain intact. A Health fingerprint is not a replacement motorcycle identifier. |
| Profile metadata must not masquerade as Health evidence | Satisfied: a cosmetic-only mutation cannot create a new Health identity solely through its revision increment. |

These are policy evaluations, not claims that new production behavior has been implemented or verified.

## 2. Definition of motorcycle revision

**MOTORCYCLE REVISION = the generic motorcycle/profile/sync concurrency revision.**

It remains authoritative for stale command rejection, sync ordering, profile concurrency, mutation sequencing and existing motorcycle command identity.

Current code illustrates this role: `artifacts/api-server/src/routes/garage.ts:602–653,662–708` increments revision for photo commands and publishes profile/sync changes; nickname/profile PATCH at `458–508` uses the same field. This policy does not remove, rename, suppress or repurpose those increments.

## 3. Definition of Health snapshot identity

**HEALTH SNAPSHOT IDENTITY = identity derived from the approved Health canonical input set and approved Health identity boundaries.**

It is scoped to the motorcycle and legitimate ownership/access context. It is not merely a score, not generic profile revision, and not necessarily just the numeric calculator arguments.

Logical identity and its encoded fingerprint must be distinguished. This document approves the identity contract, not a serialization, hash-format revision, cache key or legacy-lookup algorithm. A snapshot is reusable only when approved canonical equivalence and all required identity/access boundaries hold.

## 4. Explicit forbidden coupling

The following implication is prohibited:

**MOTORCYCLE REVISION → automatic HEALTH SNAPSHOT IDENTITY**

unless the operation also changes a legitimate Health-relevant canonical input already admitted by V9. In that case the changed canonical input/boundary—not the revision counter itself—justifies a distinct identity.

Photo attachment, replacement and removal; nickname changes; and other proven non-Health profile metadata changes MUST NOT independently create a new Health identity. This does not classify all motorcycle fields as cosmetic: mileage and saved applicability/configuration can affect Health and must retain their existing admitted effects.

No implementation may satisfy this rule by disabling generic revision increments, weakening command checks, ignoring genuine evidence changes or silently widening ownership access.

## 5. Approved Health identity dimensions

Preserve existing legitimate dimensions, without inventing new inputs:

- motorcycle scope;
- Health calculation version;
- current ownership epoch/ownership identity and the existing ownership-start boundary;
- approved calculation/as-of semantics and the current 15-minute time bucket;
- Health-relevant maintenance state and applicability;
- admitted Health evidence, source identity and provenance;
- Health-relevant history, conflicts and uncertainty inputs;
- current mileage and other already-proven canonical V9 inputs.

Current trace: `artifacts/api-server/src/routes/healthIntelligence.ts:80–159`. Its calculator receives asOf, current mileage, evidence, conflicts, warnings and uncertainty. Its fingerprint currently includes generic revision/current mileage, ownership epoch/start, maintenance excluding volatile asOf, safe evidence/history, calculation version and the UTC bucket; SHA-256 encoding is at line 47.

**Policy delta:** generic revision as an independent cause is rejected. This is not permission to drop the rest of that canonical information or to hash only the displayed result. The exact future canonical representation must be audited before implementation; incidental presentation fields must not regain identity significance through a nested maintenance/profile object.

The existing time bucket is preserved, not replaced with an exact-current-time fingerprint. This gate does not change calculation version, recency/mileage decay, evidence deduplication, order sensitivity, conflict semantics or historical context interpretation.

## 6. Photo/profile examples

These are **policy-level Given/When/Then specification examples**, not assertions that current production already behaves this way. Preconditions: same motorcycle, authorized caller, same approved time/epoch/version boundaries and a provably equivalent approved canonical input set unless explicitly varied.

| Example | Given / When | Required identity and history outcome |
|---|---|---|
| Photo attach/replace/remove only | The command may increment generic revision; admitted Health inputs stay equal | Fingerprint identity equal; reuse an existing valid matching snapshot; preserve every historical row |
| Nickname/profile-only change | No admitted canonical input changes | Same identity and reuse; generic revision/sync still advance as required |
| Genuine evidence/provenance change | An admitted evidence dimension actually differs | Different canonical identity and new snapshot if none matches; numeric score need not differ; old rows remain |
| Mileage change | Actual current-mileage input differs | Different identity, subject to existing V9 semantics; do not turn display-unit conversion into canonical mileage mutation |
| Ownership epoch change | Numeric calculator inputs may remain equal | Distinct ownership identity; never reuse a previous epoch's result as current merely because its score matches |
| Approved time-bucket crossing | Other admitted inputs may remain equal | Different identity under the retained bucket rule; same displayed score does not undo that distinction |
| No mutation/repeated read | Same entire approved identity | Converge/reuse; no additional historical row |
| Calculation version change | A separately approved calculation version differs | Separate identity; do not rewrite old version rows |

Evidence basis: `docs/evidence/photo-health-causal-manifests.json` and the unchanged `artifacts/api-server/src/test/photoHealthCoupling.integration.test.ts`. Sixteen prior observations establish the current coupling and separate genuine evidence/mileage/epoch effects. They are not policy-conformance tests.

Exact command replay remains a command-layer question. In the prior audit an exact photo command replay reused its receipt; attempting a new command with a consumed claim returned 409. The policy does not make a consumed claim reusable, create an equivalent-photo upload API, or alter attachment authorization.

## 7. Historical compatibility rules

Existing V9 snapshots, category rows, fingerprints and result histories remain immutable. No retroactive merge, deletion, fingerprint recomputation or reclassification of old rows is authorized.

Old result-equivalent cosmetic snapshots remain historical facts about prior executions. Reusing a future valid identity must not edit their `calculated_at`, epoch, sources or interpretation.

The unique constraint and immutability basis are in `lib/db/migrations/0012_phase9_health_snapshots.sql`; authorized purge is separately governed by `0036_authorized_health_snapshot_purge.sql`. This gate does not exercise or expand purge permissions.

**Legacy transition difficulty:** removing revision from future fingerprint material generally produces a different encoded hash even without a new mutation. Existing rows do not necessarily preserve enough original canonical input/context to prove policy-equivalent lookup. Neither equal score nor the latest row is sufficient proof. Do not reconstruct missing original context from today's profile, requests or synthetic UNKNOWN values.

A future compatibility design must demonstrate safe reuse where equivalence is provable and explicitly resolve what happens where it is not. A blanket “one new baseline snapshot for everyone” exception, fingerprint alias storage, sidecar identity index or identity-format version is **not approved here**. No transition mechanism may rewrite old fingerprints.

## 8. Snapshot convergence rules

All outcomes below preserve old rows unchanged and remain conditional on authorization and availability of a provably valid matching snapshot.

| Case | Approved input relationship | Future convergence rule |
|---|---|---|
| A. Photo only | Equal | Reuse existing valid identity/snapshot |
| B. Nickname only | Equal | Reuse existing valid identity/snapshot |
| C. Photo + Health evidence | Admitted evidence differs | Photo is irrelevant; follow the actual changed evidence identity |
| D. Photo + mileage | Actual canonical mileage differs | Follow mileage identity; ignore cosmetic revision as a separate cause |
| E. Photo + ownership epoch | Epoch differs even if calculator arguments are equal | Follow the new authorized epoch identity, never cross-epoch reuse |
| F. Photo + bucket crossing | Approved bucket differs | Follow the new bucket identity |
| G. Multiple profile revisions only | Approved input set/boundaries stay equal | Reuse; revision count or number of cosmetic commands does not matter |
| H. Multiple Health changes before next GET | Evaluate the final admitted state and boundaries, including relevant provenance/history | Converge by that complete identity; do not automatically create one snapshot per intervening command |

For H, a return to the same displayed values does not prove equality: history/provenance may differ. If the entire approved identity truly equals an existing valid identity, reuse follows; if it differs, a distinct identity follows. Where existing V9 semantics do not establish canonical equivalence, implementation must not guess.

Concurrent requests for the same approved identity must converge rather than create duplicate snapshots. Reuse does not itself mandate avoiding a calculator invocation: present code calculates before persisted lookup. Whether future lookup can avoid that work is an implementation question, not a new policy.

## 9. Authorization separation

Snapshot identity and authorization are independent concerns. Current owner, ownership epoch, access rules, motorcycle lifecycle and existing locks remain authoritative on every reuse path.

The existing final access/epoch check and locked lookup/insertion in `artifacts/api-server/src/routes/healthIntelligence.ts:173–207` must not be weakened. Reusing an identity never licenses returning it to an old owner, deleted/locked motorcycle request, or stale-epoch request.

Policy-level security examples:

- Same canonical data, caller no longer authorized: deny under existing response semantics; identity equality cannot override access loss.
- Transfer away and back to the same owner with a new epoch: preserve epoch separation despite equal owner ID and result.
- Photo-only change during an otherwise legitimate request: do not infer authorization solely from revision or cache identity; apply current access/epoch/lifecycle checks.
- Historical access: use existing historical ownership/privacy rules, not the current-snapshot reuse rule.

No new error codes, locking model, ownership model, entitlement rule or history-access permission is adopted.

## 10. Migration/compatibility impact analysis

This table is analysis only. No schema, migration SQL, production code or API modification is supplied.

| Surface | Current evidence | Potential impact and future obligation |
|---|---|---|
| Unique snapshot constraint | Migration 0012: `(motorcycle_id, calculation_version, input_fingerprint)` | Could support convergence for a new encoded key, but does not establish cross-format legacy equivalence. Determine whether existing schema suffices; no schema decision is made here. |
| Historical rows | Immutable snapshot/category triggers; prior result records remain stored | Leave all rows and fingerprints untouched, including cosmetic duplicates. |
| Persisted lookup | `healthIntelligence.ts:167–172`: motorcycle, epoch, version, exact fingerprint | New encoding may miss a valid legacy row. Never substitute newest-row/score equality. Prove any compatibility lookup before adoption. |
| Recalculation coalescing | `healthIntelligence.ts:209–222`: in-flight key uses owner, motorcycle and request context | Separate from persisted fingerprint and not a canonical-input proof. Audit requests spanning changes and preserve final authorization; do not coalesce solely by result equality. |
| Idempotency | Fingerprint uniqueness converges inserts; photo command receipts/expected revisions independently govern replay | Preserve command hashes/receipts and snapshot convergence independently. Changing Health identity must not alter accepted photo/sync replay rules. |
| Health history | `healthIntelligence.ts:302–339` reads saved snapshots under existing history rules | Fewer future cosmetic duplicates may change cardinality, but old pagination/order/limits and interpretation must remain intact. No retroactive deduplication. |
| Passport/projections | `healthIntelligence.ts:225–252` reads latest persisted snapshot within current epoch and never calculates | Retain read-only behavior and epoch isolation. Analyze ordering when legacy/new identity formats coexist; never substitute current context as historical truth. |
| Ownership epoch | Final locked epoch comparison and epoch-filtered queries | Must remain an identity and authorization boundary; test old-owner and stale-epoch reuse paths before implementation. |
| Mobile cache | `artifacts/rahal/context/HealthContext.tsx` and `artifacts/rahal/lib/healthPhase9.ts` manage client cache/hydration separately from server fingerprint | Audit invalidation, explicit refresh, transfer/logout cleanup and history presentation. Less snapshot creation does not justify caching across actual evidence/epoch changes. No client change is authorized. |
| Synchronization | Photo/profile routes record generic revision and sync changes | Keep revision increments and sync ordering unchanged even when future Health GET reuses a snapshot. Do not redefine motorcycle revision as a Health-only counter. |
| API compatibility | `healthIntelligence.ts:54–66` projects results without exposing snapshot IDs/fingerprints | Wire shape may remain unchanged, but calculatedAt/history counts and refresh expectations can change observably. Verify generated contracts and consumers before claiming compatibility. |
| Identity/calculation versioning | Calculation version participates in identity today | A fingerprint encoding change is not permission to change scoring/version or reinterpret saved 9.0.0 results. Decide any separate identity-format boundary explicitly before rollout. |

## 11. Unresolved implementation questions

1. What exact admitted canonical representation excludes generic revision without losing genuine maintenance, history, applicability or provenance differences?
2. How can future reads prove equivalence to a legacy row without its original full input manifest? What must happen when that proof is unavailable?
3. Is an explicit identity-format discriminator or auxiliary compatibility mapping needed? If so, what separately approved schema/API design preserves immutable fingerprints?
4. How do concurrent old/new-format writers converge during rollout and avoid duplicates without widening access or changing scientific calculation version?
5. Which mobile/cache refresh expectations depend on newer calculatedAt or extra history rows, rather than actual result changes?
6. What deterministic race tests prove that canonical reuse preserves the existing final access/epoch and lifecycle protections?
7. Which admitted ordering/deduplication semantics must remain byte-compatible? This gate does not authorize new sorting or normalization rules.

These are design prerequisites, not permission to implement a preferred answer.

## 12. Explicit non-goals

No formula, score, confidence, evidence model, authority model, AI, subscription, odometer authority, photo behavior, synchronization behavior, API, schema, migration, cache or fingerprint implementation changes.

No old-row merging/deletion/recomputation; no new Health input; no removal of time/epoch/version boundaries; no weakening of locks or access rules; no generic storage/reference/provider-interleaving gate; no deployment; no Global-First, Regional Context or Health V2 work.

The specification examples in §§6, 8 and 9 satisfy this gate's policy-level causal specification requirement. No new production-mirroring hash function or misleading passing “implementation” test is introduced. Prior causal execution remains historical evidence, not a fresh run.

## 13. NO implementation is authorized by this gate

**SNAPSHOT IDENTITY POLICY: PASS — OPTION B ADOPTED.**

This approval establishes the required future contract. It is **not** Health V9 engineering verification PASS, does **not** close Storage, and does **not** authorize implementation or a next phase.

All five protected Health files, photo routes, schema and migrations remain unchanged. The closure report links this decision while retaining prior observations and test counts as historical evidence.

Stop after this policy document and compatibility analysis.