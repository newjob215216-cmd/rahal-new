# Health V9 — calculationMetadata.resetPolicy Adjudication

**CALCULATION METADATA RESET POLICY ADJUDICATION: BLOCKED**

Policy-only follow-up (2026-10-03): [No-proof historical metadata policy](health-v9-reset-policy-no-proof-policy-adjudication.md) is PASS, selecting historical quarantine: preserve raw history, require separate proof for legacy equivalence, and permit future canonical identity only from independently proven admitted dimensions. This does not resolve resetPolicy's U classification, approve a bridge or change this report's field-level BLOCKED status.

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791010955774.txt`. Only `calculationMetadata.resetPolicy` is adjudicated. Primary classification: **U**.

The authoritative rule's `interval.resetPolicy` is traced only to establish the relationship and causal boundary. Its behavior is not changed. Maintenance-leaf and four audit-context-leaf adjudications remain PASS/CLOSED. Overall metadata and canonical representation remain BLOCKED.

No production implementation, API fix, schema/migration, serializer, fingerprint, timestamp/date-range policy, ordering, opaque-shape normalization or legacy bridge is authorized or made.

## 2. Declaration/contract evidence

Two distinct declarations must not be conflated:

| Location | Declaration / role |
|---|---|
| `artifacts/api-server/src/lib/maintenanceEngine.ts:14` | Authoritative `MaintenanceRule.interval.resetPolicy?: "completion" \| "theoretical_schedule"` |
| Same file `32–45` | `MaintenanceCompletion.calculationMetadata.resetPolicy?: string \| null`; wider than the rule enum; no comment defining producer or authority |
| Same file `173,182,196` | Rule parser permits the resetPolicy key, rejects unsupported rule values and defaults an absent **rule** policy to `"completion"` |
| `lib/api-spec/openapi.yaml:4024–4071` | Nested in `MaintenanceCompletionResponse.record.calculationMetadata`; optional member, `type: [string, 'null']`, enum `[completion, theoretical_schedule]`; no description granting authority |
| `lib/api-zod/src/generated/api.ts:9882` | Generated metadata member uses enum plus `.nullish()` |
| `lib/api-zod/src/generated/types/maintenanceCompletionResponseRecordCalculationMetadata.ts:10,28`; sibling `maintenanceCompletionResponseRecordCalculationMetadataResetPolicy.ts:12–17` | Generated response types import and expose nullable enum alias |
| `lib/api-client-react/src/generated/api.schemas.ts:3497` | Generated response metadata type, not a producer |

The OpenAPI member's nullable type and enum omitting literal null should not be described as a proof that every strict schema validator accepts null. The generated Zod declaration does accept null/undefined. No contract correction is attempted.

OpenAPI route references at `1852–1855` use a separate completion **request** and response. Request definition `3943–4023` does not authorize clients to submit metadata.resetPolicy. Mobile `artifacts/rahal/lib/maintenancePhase7.ts:1,83,165` imports/builds that request; this is not a metadata-policy writer.

The engine's `MaintenanceCompletion` type is imported by `routes/maintenance.ts:9`, used for mapped general history (`140`), calculationHistory (`145`) and response-history map (`224`). Engine input/history/lastCompletion propagate the type. Generated response wrappers expose the contract. No discovered import/use site interprets the metadata leaf as scheduling authority.

## 3. Production writer inventory

Search covered the literal `resetPolicy`/`reset_policy`, both metadata spellings, authoritative helper callers, maintenance table insertions, allowed-field mutations and available Git history—not only the main constructor.

| Path | Source evidence | Metadata resetPolicy behavior |
|---|---|---|
| Schedule completion | `artifacts/api-server/src/routes/maintenance.ts:369–405`, full constructor at `403` | Writes interval due anchors and other audit/source fields; **does not write metadata.resetPolicy**, under either rule policy |
| Shared insertion | `artifacts/api-server/src/lib/maintenanceCommand.ts:90–133`, unknown parameter `106`, storage `127` | Persists supplied metadata unchanged or NULL; does not generate this leaf |
| Replay | maintenance route `380–388,416–417` | Returns saved receipt/current record; no new metadata constructor |
| Sync publication/pull | maintenance route `405`; `routes/sync.ts:104–127` | Preserves records/payloads, not a rule-to-metadata copy operation |
| Sync record mutation | `routes/sync.ts:201,223–279` | Explicit allowed fields omit calculationMetadata |
| Generic Garage records | `routes/garage.ts:89,849–1013` | Writable whitelist excludes metadata |
| Initial service | `routes/garage.ts:407–419` | Helper invocation omits metadata |
| Confirmed AI receipt | `routes/aiReceipt.ts:246` | Helper invocation omits metadata |
| Local account import | `routes/account.ts:365–403` | Explicit fields omit metadata; baseline sync copies saved rows at `443–447` |
| Migration/seed/restore | `lib/db/migrations/0007_wild_apocalypse.sql:5`; `lib/db/src/phase2.ts:346,437–447` | Adds nullable JSONB, no leaf backfill; seed omits metadata; dump/restore preserves existing values without defining their origin |

**No current production emitter was found.** The helper's permissive input and JSONB storage do not prove a historical producer, and are not described as a public API granting arbitrary metadata writes.

## 4. Production reader inventory

| Reader | Source | Leaf behavior |
|---|---|---|
| General maintenance history | `routes/maintenance.ts:135–143` | Preserves raw metadata value |
| Occurrence/anchor projection | Same file `145–204`, particularly `180–181,197–200` | Selects outer rule/event/occurrence identity, passes metadata through |
| Engine history and selected completion | `lib/maintenanceEngine.ts:209–219,270–310,365` | Carries metadata in history/lastCompletion; no lookup of metadata.resetPolicy |
| Actual reset execution | Same file `319–340` | Reads **rule.interval.resetPolicy**, and for theoretical anchors reads metadata.interval.dueMileage/dueDate—not metadata.resetPolicy |
| Health adapter and broad fingerprint | `routes/healthIntelligence.ts:92–159` | Current maintenance items produce evidence; broad maintenance object carries the ignored metadata leaf into hashing |
| Garage/sync maintenance reads | `routes/garage.ts:849–852`; `routes/sync.ts:104–127` | Whole-record/payload preservation, not semantic interpretation |
| Mutability guard | `routes/garage.ts:125–135` | Metadata object truthiness can protect a record; no resetPolicy value check |
| Completion response builder | `routes/maintenance.ts:407–417` | Attempts snake_case metadata access from helper's camelCase return; parent report documents omission. Not a reliable persisted-shape source |
| Transfer/history/Passport projections | `routes/ownership.ts:108–116`; `routes/history.ts:95–103`; `routes/passport.ts:214–225` | Explicit projections omit metadata |
| Health snapshots/history | `routes/healthIntelligence.ts:167–207,225–254` | Saves results/digest/source-reference labels, not complete raw metadata preimage |

No production reader was found evaluating this metadata leaf for reset choice, completion selection, evidence eligibility, category, conflict, applicability, warning or uncertainty.

## 5. Historical evidence inventory

**Search surface:** current artifacts/lib/docs, migrations, fixture/builders, serialized evidence manifests, other repository files, literal-name searches and available all-ref Git pickaxe history. No production database query was performed.

| Evidence | What it proves / does not prove |
|---|---|
| Migration `0007_wild_apocalypse.sql:5` | Nullable metadata JSONB added with no per-leaf shape/default/backfill. No migration reference to resetPolicy found. Permissiveness is not existence evidence |
| Earliest available matching source revision: `f53eabb`, 2026-09-27, “establish clean RAHAL canonical source” | At that revision, engine lines `14,45,173,182,196,319` already distinguish rule declaration/use from metadata declaration. Maintenance writer line `379` omits metadata.resetPolicy |
| `git log --all -S 'resetPolicy'` and metadata-constructor `-G` histories | Available production declaration/constructor history traces to that imported canonical source; no historical metadata emitter surfaced. This is not a deployment ledger or proof about pre-import source |
| Existing `phase7.integration.test.ts:181,308–316,340–341` | Rule-policy fixtures and interval-only metadata anchors. Not fixtures of a historical metadata.resetPolicy writer |
| `maintenanceIdentityLeaves.integration.test.ts:81` and audit-context fixture | Rule interval reset policies. Their manifests have no metadata.resetPolicy leaf; literal presence elsewhere in JSON is not a metadata occurrence |
| `calculationMetadata.integration.test.ts:93` and `docs/evidence/calculation-metadata.json` | Synthetic `"completion"` metadata mutation under a theoretical rule; preserved in captured loader/results/records. Explicit test-only provenance |
| New reset-policy fixture/manifest | Synthetic `"completion"`, `"theoretical_schedule"` and null metadata values, plus actual writer absence; not deployed history |
| Older implementation-design report `docs/health-v9-snapshot-identity-implementation-design.md:81` | Preliminary row grouped metadata.resetPolicy with required anchors under R. It supplies no historical producer or causal use proving that classification. Later scoped briefs explicitly leave this field open; the old grouping is not authoritative evidence of consumption |
| Parent metadata and canonical-representation reports | Identify this unresolved declaration/producer discrepancy, not an additional writer |
| Generated contract/type copies | Demonstrate declared response surface; no serialized historical command or historical authority guarantee |

Requested A/B/C/D distinction:

- **A, declared-but-never-written:** declaration plus absence from discovered production writers is established; **“never” across deployed history is not proved**.
- **B, written historically and no longer written:** not established; no attributable historical production row/producer found.
- **C, still written by an undiscovered path:** no positive evidence found. Permissive helper/DB alone does not establish one.
- **D, synthetic/test-only:** established for the values in the inspected characterization manifests. This does not prove all possible deployed occurrences were synthetic.

No repository-supported third historical value was identified. Case E therefore has no additional historical value to test; neither a fabricated alias nor a shape from the permissive `string` type is invented.

## 6. Authoritative rule relationship

The actual rule is a parsed manufacturer fact (`maintenanceEngine.ts:173–196`). Absent rule reset defaults to completion; unsupported rule-policy strings are rejected. At line 319, `const reset = rule.interval.resetPolicy`.

There is **no proven producer equation**:

```text
stored calculationMetadata.resetPolicy = original command rule.interval.resetPolicy
```

The current writer does not emit the left side. A matching synthetic value is therefore not proof of a historical invariant. Contradictory values are persistable and ignored by the current scheduler, but that does not establish whether a historical discrepancy meant stale rule context, an old override, an erroneous copy or unused contract data.

The present rule alone cannot prove the original meaning of an unattributed metadata value. Nor does this uncertainty grant that value authority to override the rule.

## 7. Causal maintenance trace

`maintenanceEngine.ts:319–340` implements:

1. Select reset from the **rule**.
2. For theoretical reset with a prior completion, require integer metadata interval dueMileage and parseable required dueDate; otherwise emit INSUFFICIENT_EVIDENCE (`320–325`).
3. For completion reset, use actual prior completedMileage/completedAt (`327–331,337`).
4. The initial alternative mileage-grid expression is at `332`; theoretical reset with a prior then explicitly uses prior metadata **interval.dueMileage + intervalKm** (`333–335`).
5. For theoretical time reset, with the required anchor/prior state, advance metadata **interval.dueDate** by intervalMonths (`338–340`). Missing starting date produces insufficient evidence (`342–343`).
6. Remaining distance/time, due/approaching status and thresholds are computed from these current results (`346–365`).

Changing metadata.resetPolicy does not select any branch. Changing the authoritative rule's policy does. In the new real-pipeline fixture, both policies use a 5000-km/6-month rule and completion at 1000 km, 2026-10-03 11:00Z:

- completion policy → next 6000 km, 2027-04-03 11:00Z;
- theoretical policy → next 10000 km, 2027-01-01 00:00Z from the stored 5000-km / 2026-07-01 anchors.

Every tested metadata value leaves those policy-specific outputs unchanged. Both rules execute simultaneously in the same fixture; no manufacturer-fact immutability bypass or rule replacement is used.

## 8. Causal Health/V9 trace

Raw stored metadata → maintenance loader general/calculation history → engine history/lastCompletion → Health adapter material.

The actual semantic branch is current maintenance item.status/category mapping and actual completion verification/time/mileage (`healthIntelligence.ts:104–120`). Conflict/history warning/uncertainty inputs are built separately (`125–147`). Complete V9 arguments are supplied at `144–148`.

For metadata.resetPolicy specifically:

| Question | Established current behavior |
|---|---|
| Producer copied from rule? | No current producer; synthetic fixture assigns it explicitly |
| Can differ from rule? | Yes in disposable persisted cases |
| Evaluated for reset/completion selection? | No |
| Passed into Health? | Raw leaf reaches maintenance/hash material, not a direct V9 argument |
| Evidence eligibility/provenance? | Unchanged with actual rule and completion held fixed |
| Category/conflict? | Unchanged |
| Uncertainty/warnings? | Unchanged |
| Applicability? | Unchanged; current facts/context fixed |
| Complete V9 input? | Unchanged in agree/contradict/absent/null/control scenarios for both policies |
| Historical command context? | Possible, not established for an actual historical producer |
| Redundant with admitted rule identity? | Not proved; no writer copy invariant |
| Worth preserving independently of Health identity? | Potentially yes; retain stored values, do not repair them. That retention does not settle H versus D versus U |

Current broad hash at `149–159` includes the pass-through leaf. This explains persistence differences without implying Health-semantic authority.

## 9. Controlled test methodology

Test: `artifacts/api-server/src/test/calculationMetadataResetPolicy.integration.test.ts`.

Manifest: `docs/evidence/calculation-metadata-reset-policy.json`.

Uses `createPhase1Database`, real applicable catalog/source/fact rows, actual overview/completion HTTP requests and the real Health HTTP path. Both authoritative reset modes include mileage **and time** behavior. Each real completion persists metadata without resetPolicy; its original complete row and authoritative rule are captured.

For each fixed rule policy:

- agree: absent baseline → metadata policy equal to rule;
- contradiction: absent baseline → opposite declared enum;
- absent: writer-produced absence → absence;
- null: absent baseline → explicit null;
- equal-value control: agreed value → same agreed value.

The other record is reset to its actual writer metadata before each pair; all other inputs remain fixed within that pair. The selected completion ID, next due mileage/date and rule-specific behavior are asserted.

Call-through spies capture raw loader, maintenance calculation inputs/output (the Health adapter boundary material), complete V9 arguments/result, full HTTP response, raw records and snapshot/category rows. No synthetic adapter result, mocked loader or score-only equivalence assertion.

Primary oracle: `toStrictEqual` on complete V9 inputs. Secondary assertions compare full result/response and maintenance output after removing **only** the tested metadata leaf for comparison. Raw unmodified observations remain in the manifest. This helper is not a serializer or a proposed repair rule.

Persistence is inspected through before/after row sets and new-ID set difference, not latest timestamps. All prior snapshot/category rows must remain strictly value-equal, and all actual completion columns outside the intentionally changed JSON must remain equal. Original metadata, mutated metadata, authoritative rule, selected completion/current item and actual fingerprint-bearing persisted rows are retained.

## 10. Controlled test results

**10 tests passed; completed runner exit 0. Final API-server typecheck passed, exit 0.**

```text
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/calculationMetadataResetPolicy.integration.test.ts
pnpm --filter @workspace/api-server run typecheck
```

The initial typecheck caught an implicit-any callback in the new fixture; an explicit test-only annotation resolved it. No assertion was removed or weakened; the annotation does not change the executed runtime behavior.

| Scenario, executed for each of two fixed rules | V9 arguments/result/full response | Maintenance semantics | New persisted snapshot |
|---|---|---|---|
| A: agreement | Strictly equal to absence baseline | Same selected completion and due mileage/date | One per policy |
| B: contradiction | Strictly equal | Opposite metadata value does not switch branches | One per policy |
| C: absent | Strictly equal | Current writer baseline behavior | None |
| D: null | Strictly equal | No fallback/override from metadata null | One per policy |
| Equal-value control | Strictly equal | Unchanged | None |

Six metadata changes and four no-change controls were executed in one suite. All previous snapshot/category values were preserved. Current fingerprints differ for agreement/contradiction/null relative to absence because metadata is in the broad hash; this is not the equivalence oracle.

No repository-supported third historical value was found for E. Null here is a **synthetic member value**, not a claim about malformed roots or deployed history. Rule defaulting/invalid-rule parsing is established by code trace, not misreported as an additional integration case.

## 11. Historical significance

1. **Does repository evidence prove deployed persisted metadata.resetPolicy?** No. It proves a response/type declaration, current writer absence and synthetic stored test values. Available source history cannot certify pre-import deployments.
2. **If yes, which shapes/values?** Not applicable to deployment. Test-only values are `"completion"`, `"theoretical_schedule"`, null and absence. These must not be relabeled historical production evidence.
3. **Can its original meaning be reconstructed from the rule alone?** Not proved. An old rule copy requires a known historical producer and source-version relationship. Today's rule cannot establish that relationship retrospectively.
4. **Can different values coexist with the same current rule?** Yes, demonstrated sequentially in disposable persisted rows with every other relevant input fixed; no DB leaf-equality constraint was found.
5. **Would excluding it from Option B erase history?** Projection exclusion alone need not delete a stored value. But without knowing its producer/role, this gate cannot decide whether such exclusion would merge historically meaningful source distinctions. Source preservation is required regardless.
6. **Would independent inclusion widen frozen V9 identity?** It creates distinctions without changing current causal V9 inputs in all tested cases. Treating that as automatically required would add an unproven dimension; broad current hashing does not supply the missing authority.

Unlike the four closed audit-context leaves, there is no actual writer proving this leaf records command state. Therefore their H reasoning cannot simply be transferred here.

## 12. Identity classification

| Field | Historical evidence | Current writer | Current readers | Authoritative source | Can differ from source? | Affects maintenance semantics? | Affects complete V9 input? | Historical significance | Classification | Option B treatment | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| calculationMetadata.resetPolicy | Declared at earliest matching available source; only attributable stored examples are synthetic; no proved deployed producer | None discovered; current completion omits it | History/lastCompletion/hash pass-through; no semantic lookup | Parsed rule.interval.resetPolicy | Yes, demonstrated | No through this leaf in current code, both rule modes tested | No with rule/other inputs fixed | Not established: old rule copy, old command context or unused declaration cannot be distinguished | **U** | Do not finalize inclusion/exclusion or normalize/repair values; preserve existing rows and hashes | Engine `14,45,182,196,319–340`; route `403`; contract `4071`; historical inventory §5; new fixture/manifest |

Exactly one primary classification: **U**.

- **R** is not supported by current causal consumption.
- **D** requires a producer-backed relationship to already-admitted identity; agreement in a synthetic fixture does not establish it.
- **H** requires sufficient evidence of historical context; a declared field with no historical producer is not enough under this gate's pass condition.
- **P** cannot be inferred merely from lack of current consumption.

## 13. Option B treatment

No final inclusion/exclusion decision is made for this leaf. The current rule remains the sole demonstrated reset authority. Do not use metadata.resetPolicy as an override, infer its original value from the current rule, delete contradictions, or manufacture a normalized value for absent/null members.

The tests settle the **current causal relationship**, not the field's historical provenance. Preserve existing metadata, snapshot rows and fingerprints. Do not implement a canonical projection, storage/reuse rule or migration based on the test-only values.

## 14. Exact remaining blockers

**This gate's exact blocker: `maintenance_records.calculation_metadata → resetPolicy`, when present in an unattributed historical record.**

Missing evidence: an attributable historical production writer/import path or authoritative archived producer specification, tied to a persisted example/version, establishing whether the member was a rule copy, command-time historical context, an override, or an unused declaration. For a contradictory value, the relationship to the rule/version evaluated by that producer is also missing.

Why it prevents a decision: D assumes a copy invariant not established; H assumes historical context not established; R/P would respectively promote or discard meaning without evidence. Non-consumption today resolves neither the old producer's intent nor the significance of a contradictory original value.

A concrete way to resolve this boundary would be a verified archived producer and associated historical example, or a separately authorized explicit policy for this declared-but-unattributed leaf. Neither is invented or implemented here.

Unknown keys, opaque/unversioned shapes, malformed roots, timestamp precision/date ranges, ordering, serialization, legacy bridges and migrations remain separate blockers and are not adjudicated.

## 15. Final gate decision

**CALCULATION METADATA RESET POLICY ADJUDICATION: BLOCKED**

Current reset authority and non-consumption of the metadata leaf are established by direct code trace and ten passing real-pipeline scenarios. Historical producer semantics and contradictory-value meaning are not established, so the single defensible classification is U.

The requested report, focused non-production test, synthetic manifest and concise parent reference are delivered. No production/protected file, contract, schema, migration, calculation, writer, fingerprint or historical row changed. No wider gate is marked PASS. Stop after this gate.