# Health V9 — Maintenance Identity Leaf Adjudication

**MAINTENANCE IDENTITY ADJUDICATION: PASS**

2026-10-03. Authority/scope: `attached_assets/Pasted-RAHAL-HEALTH-V9-SNAPSHOT-IDENTITY-NEXT-SINGLE-GATE-MAIN_1791008149794.txt`. This is a leaf-policy adjudication with non-production characterization, not implementation approval. The implementation design remains BLOCKED.

## 1. Exact scope

Determine which of seven existing nested maintenance leaves distinguish approved current V9 Health identity. No fingerprint, serialization, legacy transition, rollout, Storage or other gate is started. No protected or production file changes.

**Important correction to the earlier design:** a member of the broad `MaintenanceCompletion` type is not necessarily present in the Health route's maintenance object. Health receives `loaded.calculationHistory`, **not** `loaded.history`. Raw completion `provenance` and `evidenceTier` are omitted from that narrower projection. They are not current Health fingerprint inputs on this route.

The decisions concern Option B for the existing V9 input contract. Excluding a raw field from this identity does not delete it from its authoritative record, declare it meaningless throughout RAHAL, or authorize ignoring it in a future evidence model.

## 2. All reviewed fields and evidence locations

Required review: item provenance `sourceTitle`; completion `performedWork`, `provenance`, `evidenceTier`. Adjacent review: source `sourceChunkId` (potentially over-broad provenance leaf), completion `verification` (actual authority boundary), and `item.label` (text that is **not** merely presentation).

The remaining rule/source IDs, occurrence/reset fields and applicability tuple are held constant except the explicitly stated mileage positive controls. This gate does not adjudicate arbitrary columns or declare every other nested member required simply because it is hashed.

Citation key, used in every table:

| Key | Exact source path and lines |
|---|---|
| L1 | `artifacts/api-server/src/routes/maintenance.ts:71–107`: saved applicability, fact/source/version query and mapping |
| L2 | `artifacts/api-server/src/routes/maintenance.ts:135–143`: general history includes work, verification, provenance and tier |
| L3 | `artifacts/api-server/src/routes/maintenance.ts:145–204`: occurrence summary and calculation-history anchors; specifically `153–155,180–181,197–200` omit provenance/tier |
| M1 | `artifacts/api-server/src/lib/maintenanceEngine.ts:151–175,194–202`: context matching, rule parsing and fact provenance projection |
| M2 | `artifacts/api-server/src/lib/maintenanceEngine.ts:210–261`: pass-through history, applicability, conflict and source precedence; rule JSON signature comparison |
| M3 | `artifacts/api-server/src/lib/maintenanceEngine.ts:270–340,360–374`: completion selection, occurrence/reset/due calculations, provenance and lastCompletion outputs |
| A1 | `artifacts/api-server/src/routes/healthIntelligence.ts:24–40,92–120`: verification mapping, category mapping, calculation-history input and constructed evidence |
| A2 | `artifacts/api-server/src/routes/healthIntelligence.ts:125–159`: active history uncertainty, actual calculator arguments, fingerprint material |
| A3 | `artifacts/api-server/src/routes/healthIntelligence.ts:56–74,167–207,302–339`: DTOs, exact persisted lookup, immutable append behavior, saved history reads |
| V1 | `artifacts/api-server/src/lib/healthEngine.ts:20–30,43–67,117–155`: evidence hierarchy, input shape, grouping/weighting/quality |
| C1 | `artifacts/api-server/src/lib/maintenanceCommand.ts:40–60,111–132`: evidence-tier validation and persisted verification/provenance/work/tier |
| C2 | `artifacts/api-server/src/routes/maintenance.ts:310–347`: required work text normalization, tier admission and command payload |
| S1 | `lib/db/src/schema/rahal.ts:456–463,772–791`: fact chunk foreign key and distinct completion verification/tier/work/provenance columns |
| S2 | `lib/db/migrations/0005_cuddly_boom_boom.sql:251–279`: retained source identity/title immutability |

## 3. Source trace

**sourceTitle:** persisted `motorcycle_sources.title` → L1 `fact.source.title` → M1 `item.provenance.sourceTitle` (also in nextMaintenance's item) → A2 whole-maintenance hash. It is not the category text in A1, evidence ID/sourceKey, verification mapping, applicability predicate, source precedence or conflict rule signature. No title appears in actual V9 arguments or Health explanations (A1–A3, V1). A new source ID is a different provenance case; title-only classification cannot authorize merging sources.

**performedWork:** persisted `maintenance_records.performed_work` (S1/C1) → L2 general history and L3 selected calculation anchor → M2 history and M3 lastCompletion → A2 broad maintenance hash. M3 selects by rule/event IDs, time, mileage and occurrence/reset metadata, not text. A1 uses normalized rule key/label/group for category and completion verification for authority; it never interprets the rider's work narrative. C2 requires/nonemptily normalizes the text for a valid command, but this is not a text-derived Health assertion.

**completion provenance:** persisted `maintenance_records.provenance` → L2 general history; **stops before L3 calculationHistory**. C1 can derive it from tier or accept its supplied provenance input while independently writing `verification: owner_recorded`. A1 uses `verification`, not this column, for both component completion and service-history evidence. There is no path from this raw column to the current fingerprint, result or historical Health DTO (A1–A3). Its maintenance-record lineage remains meaningful.

**evidenceTier:** persisted `maintenance_records.evidence_tier` → L2 general history; **stops before L3 calculationHistory**. C1/C2 validate the evidence-tier/receipt command and derive invoice/provenance material; changing submitted tier alone is not an equivalent command. Once an admitted record exists, A1 does not read this tier and V1 has no tier input. Do not misdescribe command admission as a direct V9 authority weight.

**sourceChunkId:** persisted `manufacturer_facts.source_chunk_id` references an extracted source chunk (S1) → L1 `fact.sourceChunkId` → M1 provenance → A2 maintenance hash. A1 does not put this locator in evidence, and V1 does not read it. Nevertheless it distinguishes the actual source-evidence location within a version, not a human-readable title. The approved policy preserves already-admitted source identity/provenance (`health-v9-snapshot-identity-policy.md:58–71`). Retain that distinction even when numeric and nonnumeric calculator outputs coincide.

**verification:** persisted `maintenance_records.verification` → both L2/L3 history projections → M2/M3 → A1 maps completion and separately queried service verification to Health evidence provenance/sourceKey → V1 weighting, corroboration grouping and confidence. The raw field also survives in maintenance hashing (A2). Do not substitute completion provenance/tier for it.

**item.label:** persisted `manufacturer_facts.value_json.item.label` → L1 valueJson → M1 parsed rule → M3 item → A1 concatenates item key + label + serviceGroup and matches category patterns → evidence category → V1 category calculations. M2 also includes the parsed label in independent-source rule-signature disagreement. Case-insensitive category matching does not prove globally equivalent maintenance rules.

## 4. Dependency matrix

Each row below answers one of the brief's thirteen questions. “No” means no direct or derived effect under the traced current V9 path with other fields fixed, not a claim about unrelated product behavior. Evidence for the four core leaves: L1–L3, M1–M3, A1–A3, V1; additional admission/history qualifications: C1/C2/S1.

| Question | sourceTitle | performedWork | raw provenance | evidenceTier | sourceChunkId | verification | item.label |
|---|---|---|---|---|---|---|---|
| 1. Read by V9 calculator? | No | No | No | No | No | Mapped provenance | Derived category/conflict |
| 2. Read by Health adapter beyond broad hashing? | No | No | No | No | No | Yes | Yes |
| 3. Category mapping? | No | No | No | No | No | No | Yes |
| 4. Evidence construction? | No | No | No | No | No | Yes | Yes |
| 5. Evidence provenance? | No | No | No in V9; record lineage exists | No in V9; command provenance can differ | Source-evidence locator retained separately, not V9 evidence member | Yes | No |
| 6. Evidence authority? | No | No | No in V9 | Admission validation only, not V9 weight | No direct weight | Yes | No weight change |
| 7. Uncertainty/conflict? | No | No | No | No | No | Evidence quality/confidence can change; no history-event mutation | Independent-source rule disagreement can change |
| 8. Maintenance applicability? | No | No | No | No | No | No | No tuple matching; rule validity/conflict meaning can change |
| 9. safeEvidence? | No | No | No | No | No | Yes | Yes |
| 10. Historical interpretation? | Source caption only; not Health meaning | Retained maintenance annotation, not parsed Health meaning | Record lineage, not saved V9 projection | Record evidence tier, not saved V9 projection | Distinct source evidence location | Distinct admitted authority | Distinct component/category meaning |
| 11. Merely descriptive text? | Yes | Yes for this Health path | No | No | No | No | No |
| 12. Merely presentation metadata? | Yes | Annotation; required command text still retained | No | No | No | No | No |
| 13. Inclusion only through broad maintenance hashing? | Yes | Yes | Not included here | Not included here | Mechanically yes; that does not negate provenance significance | Also enters safeEvidence | Also enters safeEvidence |

Identity is not just numeric result identity. sourceChunkId is the explicit counterexample: equal complete V9 arguments do not authorize erasing already-admitted source lineage.

## 5. Causal observations and falsification fixtures

Executed fixture: `artifacts/api-server/src/test/maintenanceIdentityLeaves.integration.test.ts`. Raw paired captures: `docs/evidence/maintenance-identity-leaves.json`.

**Final completed run: 7 tests passed, 16 paired observations; process exit 0.** API-server typecheck passed with exit 0. Commands:

- `NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/maintenanceIdentityLeaves.integration.test.ts`
- `pnpm --filter @workspace/api-server run typecheck`

The first setup attempt correctly failed because the default catalog test fixture had UNKNOWN engine size and produced no applicable items. The final fixture establishes a known engine before creating its source/rule; its setup asserts actual maintenance items and brake evidence. No assertions were weakened to accept absent schedule evidence.

Method: disposable database using the existing isolated integration harness; actual loader, maintenance calculator, Health adapter, V9 calculator, HTTP response and snapshot/category persistence. Call-through spies capture inputs/results. The only loader transformations are explicit counterfactual source title/chunk and rule label values, because source/fact text cannot simply be edited as an ordinary production action. A real chunk row exists for the chunk-reference comparison. Those comparisons are **not** proof that production permits such edits.

Work/provenance/tier/verification and mileage comparisons use direct **test-database** changes to isolate one dependency. They do not certify that a production command allows that isolated mutation, verify OCR, or exercise odometer authority. Captured asOf is frozen; same scope, epoch, version, revision, timestamp and all other known inputs are held fixed within each pair.

| Case A: only reviewed leaf changes | Maintenance output used by Health | Complete calculator input, including evidence/provenance/conflicts/warnings/uncertainty | Full response including categories | Current fingerprint / persistence |
|---|---|---|---|---|
| sourceTitle: Owner manual → Engine battery tire manual | Changes only passed-through title locations | Identical | Identical | Different fingerprint; +1 snapshot |
| performedWork: Inspected → Engine battery tire work | Changes passed-through history/completion text | Identical | Identical | Different fingerprint; +1 snapshot |
| provenance: SELF_REPORTED → DOCUMENT_VERIFIED | Identical; general loader history differs | Identical | Identical | Same existing snapshot, +0 |
| evidenceTier: SELF_REPORTED → VERIFIED_OCR | Identical; general loader history differs | Identical | Identical | Same existing snapshot, +0 |
| sourceChunkId: absent locator → leaf-chunk | Changes passed-through source provenance | Identical | Identical | Different fingerprint; +1 snapshot |
| verification: owner_recorded → DOCUMENT_VERIFIED | Changes completion verification | Different provenance/authority and service sourceKey | Different | Different fingerprint; +1 snapshot |
| item.label: Brake inspection → Engine inspection | Changes item label | Different component category | Different | Different fingerprint; +1 snapshot |

**Case B, for all seven fields:** retain the reviewed value, increase current mileage by 1,000 in the disposable fixture. All seven pairs change maintenance, actual Health input, response and fingerprint; each appends one snapshot. This independently demonstrates that the harness detects genuine Health effects without using the reviewed field as the cause.

**Case C, code-supported equivalence only:**

- verification `DOCUMENT_VERIFIED` → `document_verified`: A1 explicitly maps both to the same provenance; complete Health input/response identical, broad maintenance field and current fingerprint different, +1 row.
- label `Engine inspection` → `ENGINE INSPECTION`: A1 lowercases category text; in this **single-source** fixture complete Health input/response identical, maintenance label/fingerprint different, +1 row. Do not generalize this to multi-source conflict equivalence: M2 compares parsed rule signatures including label.
- No repository-supported alternate-value equivalence is established for persisted sourceTitle, performedWork, raw provenance, tier or sourceChunkId. Thus no arbitrary synonym/case alias is invented for those leaves. C2 trims submitted work text, so `" Inspected "` and `"Inspected"` have the same admitted stored work value; this is a source-grounded design-level admission fixture, **not** a run of the command or evidence that two different stored narratives are equivalent.

Every comparison asserts that every prior snapshot and category row remains byte-value equivalent after the request. Captures retain all those rows, their fingerprints, maintenance output, raw loader result, actual calculator input and HTTP result. New rows arise only through the existing Health handler. No result-only oracle or duplicate fingerprint implementation is used.

Authority is observed through the actual evidence provenance and fixed V1 weights, not an invented “authority” DTO property. Uncertainty/conflicts are observed in the actual input and full response; they are not inferred from score alone. Historical assertions cover stored rows/category contents, not a new UI or historical-input reconstruction.

## 6. Classification and required output matrix

Exactly one primary class per reviewed leaf. R = required Health identity; D = derived from R; H = historical/provenance context that must remain distinct; P = presentation/annotation only; U = policy unresolved. No reviewed leaf requires D or U.

| Field | Current hash inclusion | Actual downstream use | Health semantic effect | Primary classification | Option B treatment | Evidence |
|---|---|---|---|---|---|---|
| item.provenance.sourceTitle | Yes when applicable item emitted | Pass-through caption, not adapter meaning | None independent of stable source identity | **P** | Exclude title-only identity effect; retain source record/title | L1, M1/M3, A1/A2, S2; sourceTitle A/B |
| completion.performedWork | Yes for admitted calculation-history anchors | Pass-through narrative; command requires text | No independent interpretation by current Health | **P** | Exclude annotation-only identity effect; retain work record and command requirements | L2/L3, M2/M3, A1/A2, C1/C2; performedWork A/B |
| completion.provenance | **No** on the present Health route | General maintenance-record provenance | Meaningful record lineage, but not admitted V9 evidence provenance | **H** | Keep distinct in maintenance domain; exclude as an additional raw V9 identity field; retain admitted verification-derived provenance | L2/L3, A1/A2, C1, S1; provenance A/B |
| completion.evidenceTier | **No** on the present Health route | Command admission and general maintenance history | Meaningful record evidence tier, not verified V9 authority | **H** | Keep distinct in maintenance domain; exclude as an additional raw V9 identity field; no authority promotion | L2/L3, A1/A2, C1/C2, S1; tier A/B |
| item.provenance.sourceChunkId | Yes when emitted | Stable provenance locator | Distinguishes source evidence within version despite equal V9 results | **H** | Admit/retain existing locator distinction, including absence vs present; never merge by equal score | L1, M1, A2, S1; chunk A/B; approved policy §5 |
| completion.verification | Yes, plus mapped safeEvidence | Actual provenance/authority mapping | Evidence identity, quality, grouping and authority | **R** | Admit/retain; aliases do not authorize an encoding change in this gate | L3, A1/A2, V1; verification A/B/C |
| item.item.label | Yes, plus derived safeEvidence | Category construction and rule-signature comparison | Category and possible conflict meaning | **R** | Admit/retain relevant meaning; do not strip all text as presentation | L1, M1/M2/M3, A1/A2; label A/B/C |

H does not automatically mean “add a new V9 input.” sourceChunkId is already admitted provenance in the existing maintenance identity. The two raw completion metadata leaves are not. Keeping the latter in their factual record is essential; silently introducing them into this frozen V9 identity would widen the input contract rather than remove incidental coupling.

## 7. Evidence/authority analysis

V1 fixes DOCUMENT_VERIFIED at 1, WORKSHOP_VERIFIED at 0.85, MANUFACTURER_BACKED_COMPLETION at 0.75, SYSTEM_GENERATED at 0.6, OWNER_REPORTED at 0.4 and UNKNOWN at 0. Current A1 applies those classes based on **verification**, not the raw provenance/tier fields.

C1 demonstrates the distinction concretely: a record may store DOCUMENT_VERIFIED provenance based on VERIFIED_OCR tier and still have owner_recorded verification. The fixture changes raw provenance/tier while preserving verification; Health authority stays owner-reported. This is characterization of an existing precision boundary, not approval that owner-reported and verified evidence are substantively equivalent. Correcting or enriching that boundary is outside this gate.

Similarly, sourceTitle containing “engine battery tire” and performedWork containing those words cannot steer category selection. The normalized rule label can. A source chunk reference identifies supporting source material and must remain distinct even though A1 does not expose it in safeEvidence. Descriptive text and source identity are therefore treated differently on semantic grounds, not on equal numeric output.

No inference from field names, OCR labels, workshop association or manufacturer schedule presence grants stronger completion authority. A later, separately authorized model could consume factual provenance/tier or narrative with an explicit evidence policy; this gate neither implements nor preapproves that change.

## 8. Final decision per field

| Field | Required gate decision |
|---|---|
| sourceTitle | **B. EXCLUDED FROM OPTION B IDENTITY** — caption-only effect; source IDs remain distinct |
| performedWork | **B. EXCLUDED FROM OPTION B IDENTITY** — annotation-only effect in this V9 path; work records remain intact |
| raw completion provenance | **B. EXCLUDED FROM OPTION B IDENTITY** as a newly introduced raw leaf — retain independent factual provenance and existing admitted verification-derived evidence |
| evidenceTier | **B. EXCLUDED FROM OPTION B IDENTITY** as a newly introduced raw leaf — preserve tier/admission records, never promote to verified authority |
| sourceChunkId | **A. ADMITTED INTO OPTION B IDENTITY** — retain already-admitted historical source-evidence locator |
| verification | **A. ADMITTED INTO OPTION B IDENTITY** — actual evidence authority/provenance dimension |
| item.label | **A. ADMITTED INTO OPTION B IDENTITY** — actual category/conflict meaning |

These decisions do not remove fields from production, recompute fingerprints or edit historical snapshots.

## 9. Unresolved items and limits

No reviewed leaf remains policy-unresolved **within this narrowly frozen current-V9 contract**. This does not resolve the rest of the canonical inventory, raw alias representation, absent-value encoding, legacy equivalence or any implementation prerequisite. Those matters are deliberately not designed here.

The complete current Health input is compared, not merely score. Provenance-preserving decisions additionally use the approved policy and source foreign-key semantics, not tests alone. Unsupported synonym equivalence is not claimed. Source/title/chunk and label variations are explicit loaded-field counterfactuals; production immutability still applies.

The prior implementation document's broad wording about completion provenance/tier being hashed is corrected by this adjudication. Its existing discussion remains intact with a concise reference; the implementation design stays BLOCKED for reasons outside this single gate.

## 10. No implementation authorized

Only this report, its concise design reference, a non-production characterization test, its evidence capture and a memory pointer were added/updated. No production maintenance, Health, photo, client, schema or migration changes. No serializer, fingerprint implementation, legacy mapping, API or next gate.

**MAINTENANCE IDENTITY ADJUDICATION: PASS**