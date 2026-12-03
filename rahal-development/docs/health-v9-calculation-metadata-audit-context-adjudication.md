# Health V9 — Calculation Metadata Audit-Context Leaf Adjudication

**CALCULATION METADATA AUDIT-CONTEXT LEAF ADJUDICATION: PASS**

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791010637263.txt`. Exactly four paths are adjudicated: `calculationMetadata.currentMileage`, `.currentDate`, `.warningThreshold`, `.output.status`.

The classification vocabulary is the brief's: **H means historical/provenance/context that must remain distinct but is not a new V9 identity input**. It does not mean independently hash every historical audit value. All four receive H below. No protected code, production behavior, contract, schema, migration, history, serializer or fingerprint changes. Closed maintenance-leaf decisions stay closed.

Policy basis: `docs/health-v9-snapshot-identity-policy.md`, §§3–5 and §6 examples: admitted causal inputs plus motorcycle/version/ownership/time boundaries, not broad-hash membership or output equality. This report resolves the four named U entries in its parent by tracing their original command context separately from the later Health calculation. It does not resolve the parent's other blockers.

## 2. Field definitions and writer origins

Source aliases used throughout:

- **W:** `artifacts/api-server/src/routes/maintenance.ts:369–403`. Locked bike at 369; command `txAsOf` at 371; command calculation at 390; selected item at 391; completion columns at 395–402; metadata constructor at 403.
- **L:** same file `135–204`: general history and selected calculation-history anchor preserve metadata unchanged.
- **M:** `artifacts/api-server/src/lib/maintenanceEngine.ts:209–219,270–365`.
- **A:** `artifacts/api-server/src/routes/healthIntelligence.ts:92–159`.
- **PERSIST:** same Health route `167–207`, immutable snapshot/category insertion.
- **HELPER:** `artifacts/api-server/src/lib/maintenanceCommand.ts:90–133`, unknown metadata parameter and untransformed insertion.
- **F:** `artifacts/api-server/src/test/calculationMetadataAuditContext.integration.test.ts` and its manifest `docs/evidence/calculation-metadata-audit-context.json`.

| Field | Exact value source | Known writer runtime type |
|---|---|---|
| currentMileage | W:403 `Number(bike.current_mileage)`, the same locked bike used at W:390 | number; captures 4750 |
| currentDate | W:403 `txAsOf.toISOString()`, initialized once at W:371 | ISO string; captures `2026-10-03T12:02:00.000Z` |
| warningThreshold | W:403 `item.warningThreshold`, calculated at M:355 | number when emitted; undefined/omitted when no threshold selected; captures 250 |
| output.status | W:403 `item.status`, calculated at M:354 or earlier item-state branches | maintenance-status string; captures `APPROACHING` |

The existing writer inventory remains applicable: the completion route is the discovered production constructor supplying these leaves. HELPER stores the object; sync publication/replay preserves records/receipts, not new values. Initial service and AI receipt callers omit metadata; generic sync/Garage/import allowlists do not emit these leaves (`garage.ts:89,407–419`; `aiReceipt.ts:246`; `sync.ts:201`; `account.ts:384–403`). No additional warningThreshold emitter was found. This is not a claim about arbitrary historical JSON producers.

The completion HTTP DTO is not used as a persisted-shape oracle: the parent documents its snake_case/camelCase omission. F selects the actual stored row after the real completion request.

## 3. Source-to-Health causal traces

For each of the four leaves:

`locked command state / calculated command item → W:403 metadata → HELPER JSONB → L general history and occurrence anchor → M history/lastCompletion → A maintenance material / broad fingerprint`

The semantic branch to V9 is different:

`current loaded bike + current facts/context + actual completion fields + required interval anchors → newly calculated maintenance items → A:104–113 status/category/verification-derived evidence → A:144–148 complete V9 arguments`.

M:270–310 selects completions using outer rule/event/occurrence fields, not any of the four audit leaves. M:320–340 consumes interval anchors, not the four leaves. M:346–355 derives the current item state from current remaining mileage/time and actual scheduling inputs.

A:104–109 reads **current item.status**, not `item.lastCompletion.calculationMetadata.output.status`. A:113 reads actual completedAt/completedMileage/verification. A:115–120 independently loads actual service columns. A:125–147 derives history warnings/uncertainty and conflicts from separate current inputs. None reads metadata.currentMileage/currentDate/warningThreshold/output.status as evidence, category, verification, conflict, applicability, warning or uncertainty authority.

A:149–159 nevertheless includes them indirectly by hashing the whole maintenance object, excluding only its root asOf. This explains current fingerprint differences; it does not justify new identity dimensions.

## 4. currentMileage analysis

**Origin:** the command's locked motorcycle odometer, not necessarily the submitted completedMileage. W:374 checks completion mileage separately; W:390 uses the locked bike for command scheduling; W:396 writes the submitted completion mileage; W:403 records the command's bike mileage.

**Relationship to Health:** A:94 and 145 reread the bike for the Health calculation. They do not use metadata.currentMileage. The two numbers can coincide for an immediate read, but future mileage updates make them differ. The command's lock/revision check stabilizes its own observation; it does not bind a future Health read to that value. No timing-race fix is proposed, and no concurrency claim is inferred from a sequential fixture.

F creates completion at bike mileage 4750, then establishes a later disposable observation at root mileage 4800. Within each pair, 4800 and every other field stay fixed. Metadata-only changes to 1000 and 9000 leave the selected completion, current schedule, complete V9 inputs and evidence unchanged. The root-mileage advance is explicitly simulated in the disposable DB before pairs; it is not an odometer-authority endpoint test.

This leaf describes **bike state observed when a command ran**, not an independent claim that service was performed at that mileage. Actual completedMileage remains the completion authority. The original audit value is not recoverable from current root mileage, and must not be replaced by it.

**Decision: H, not R or D.** Two rows differing only here can describe different command observations while representing the same approved Health identity. Preserve the audit values in records; omit this leaf's independent contribution from a future Option B projection. This does not omit root Health mileage or actual completion mileage.

## 5. currentDate analysis

W:371 captures command evaluation time; W:403 stores it. It was the command maintenance calculation's asOf at W:390. That is not automatically the asOf of a subsequent Health calculation.

| Concept | Source | Fixture value |
|---|---|---|
| Maintenance completion time | submitted/validated completion Date → actual completed_at, W:396 | `2026-10-03T11:00:00.000Z` |
| Command audit/evaluation time | txAsOf → metadata.currentDate, W:371/403 | `2026-10-03T12:02:00.000Z` |
| Current calculator time | Health asOf → M and V9, A:95/145 | `2026-10-03T12:06:00.000Z` |
| Snapshot UTC bucket | floor of Health asOf in retained 15-minute bucket, A:143 | `2026-10-03T12:00:00.000Z` |

These are distinct concepts even when some values happen to coincide. F freezes calculator time for every pair, varying only audit time to a year earlier and to the current calculator time. Neither changes current due state, full V9 arguments, warnings or recency inputs. Actual completedAt and current asOf remain the sources for their existing semantics.

**Decision: H.** Original command timing is not reconstructible from the later calculator time/bucket or completion time. Retain it as audit history; it is not a second Health clock or bucket boundary. No timestamp encoding, precision or range policy is decided.

## 6. warningThreshold analysis

There is one discovered constructor for this metadata leaf, W:403, copying the **selected command item threshold**, not directly copying a manufacturer rule field.

M:1 declares default thresholds `[500,250,125,50]`. M:210 filters positive integers and sorts thresholds; M:211 sorts ascending for selection. M:346 computes remaining mileage. M:355 picks the first ascending threshold satisfying `remainingKm <= threshold && remainingKm >= 0`, or undefined. M:364 emits it only when defined. The command invocation W:390 supplies no warning-threshold override; the Health invocation A:92–100 also supplies none. Thus the production route uses engine defaults, though the pure engine accepts an override input.

The fixture's command due mileage is 5000 and current mileage 4750, so the **actual production writer emits 250**. After completion, the next due mileage is 10000; at later root mileage 4800, no threshold is selected. The historical metadata still contains 250. F changes only that historical number to 50 and 500; the current item and full V9 argument structures remain unchanged.

V9 warning evidence is not derived by reading that metadata number. A:109 derives maintenance warning codes from the current item.status; A:132–147 handles separate history/conflict warnings. Current threshold configuration can influence current `APPROACHING` state through M:353, but changing a **copied historical metadata value** does not change the actual configuration or status.

**Decision: H.** It is a computed command-time diagnostic, but not D under this brief's stricter definition “derived from another already-admitted identity dimension”: later Health inputs do not necessarily reconstruct the command's prior remaining distance or prior threshold configuration. Preserve the originally recorded diagnostic; do not promote its name into Health warning authority.

## 7. output.status analysis

W:391 selects the command's pre-completion item and W:403 copies that item's status. It is authoritative as a record of what the command calculator returned, not as an instruction to future scheduling.

After the new completion is inserted, M computes the next occurrence. Consequently the copied old status can legitimately differ from the current item:

- actual command item and persisted metadata: `APPROACHING`;
- later current maintenance item: `UPCOMING`.

A completion row has verification/rule/event fields; there is no separate outer completion-status column whose value this metadata must continuously mirror. A:104–109 reads the newly calculated item.status.

F separately introduces contradictory metadata-only values `OVERDUE` and `INSUFFICIENT_EVIDENCE`. The current item remains `UPCOMING`, selected completion ID remains identical, and full V9 evidence/provenance/category/conflicts/warnings/uncertainty remain identical. The raw contradictory values are captured without repairing, equating, deleting or relabeling them. These are controlled counterfactuals, not claims that deployed legacy rows contain them.

**Decision: H, not D or R.** The actual writer copies a result, but it is the result of an earlier command state, not necessarily the currently admitted maintenance state. Calling it D would imply a reconstructibility relationship the later input does not establish. Its historical meaning remains distinct; it supplies no independent current Health-semantic authority. The exclusion decision for this leaf does not normalize opaque legacy objects.

## 8. Cross-field comparison

Answers to the six required historical/identity questions, individually:

| Field | 1. State Health actually calculated? | 2. Command execution description? | 3. Recover original from admitted later identity? | 4. Different value, same approved identity possible? | 5. Would exclusion erase needed history? | 6. Would independent inclusion widen frozen identity? |
|---|---|---|---|---|---|---|
| currentMileage | Not generally; current root mileage is authoritative | Yes, bike odometer observed by command | No, later mileage/completion mileage are not substitutes | Yes, both mutations prove causal equivalence with boundaries fixed | Deleting/replacing source value would; excluding only its identity contribution would not | Yes: adds a second, unconsumed mileage dimension |
| currentDate | Not generally; current asOf is separate | Yes, command evaluation clock | No; completion/asOf/bucket do not determine it | Yes, including a value equal to current asOf | Deleting it would lose audit timing; projection exclusion preserves it | Yes: adds command-time sensitivity outside retained Health time semantics |
| warningThreshold | Not generally; it is the old selected diagnostic | Yes, how command item warning selection evaluated | No, old remaining mileage/configuration not implied by current item | Yes, two numeric substitutions | Deleting it loses original diagnostic; independent-identity exclusion does not | Yes: changes identity on a historical diagnostic without changing current warning semantics |
| output.status | It records old command maintenance state, not necessarily Health state | Yes, pre-completion item result | No, next occurrence does not determine prior status | Yes, including contradictory diagnostic substitutions | Deleting/repairing it destroys the recorded result; exclusion preserves the discrepancy | Yes: treats an old copied status as another current evidence dimension |

“Not reconstructible” is a reason to preserve historical records, not automatically a reason to enlarge Health identity. All four remain separate historical facts under H; none is reduced to generic presentation text.

## 9. Controlled test methodology

F uses `createPhase1Database`, actual applicable catalog/source/fact rows, the real maintenance overview/completion HTTP routes and real Health HTTP pipeline. Spies call through; no fake loader output, calculator result or adapter evidence.

The real completion emits **all four leaves**, including threshold 250. Clock and later root mileage are established before pairs. Each pair restores original metadata, captures baseline, mutates only its named leaf in the disposable row, and captures again. Ownership/revision, actual completion/date/verification, other metadata, current applicability/facts and current asOf remain fixed.

Per field: two distinct mutations and one equal-value control; 12 paired tests total. Full captured material includes loader, maintenance input/projection, complete V9 arguments (including all evidence/provenance/conflicts/warnings/uncertainty), full V9 result and HTTP response, records, snapshot/category rows and new-row identities.

The primary assertion compares complete V9 arguments. A secondary intermediate comparison strips only these four audit leaves from the maintenance projection; the untouched raw projection is preserved in the manifest. This assertion helper is not a serializer/proposed normalization.

Persistence checks identify new rows by set difference, never newest time/latest snapshot. All previous snapshot/category rows must remain value-equal. All completion columns except the deliberately varied metadata must remain equal. The manifest records the full original/mutated metadata and before/after rows, enabling independent inspection of those assertions.

## 10. Controlled test results

**12 tests passed, runner exit 0. API-server typecheck passed, exit 0.**

Commands:

```text
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/calculationMetadataAuditContext.integration.test.ts
pnpm --filter @workspace/api-server run typecheck
```

| Field | Baseline/equal control | Two isolated alternatives | Full V9 arguments | Current maintenance item | Persistence |
|---|---|---|---|---|---|
| currentMileage | 4750 | 1000; 9000 | Equal in all three pairs | UPCOMING | One new broad-hash snapshot per mutation; none for equal control |
| currentDate | 2026-10-03 12:02Z | 2025-10-03 12:02Z; 2026-10-03 12:06Z | Equal | UPCOMING | Same behavior |
| warningThreshold | 250 | 50; 500 | Equal | UPCOMING, no current selected threshold | Same behavior |
| output.status | APPROACHING | OVERDUE; INSUFFICIENT_EVIDENCE | Equal | UPCOMING, unchanged completion anchor | Same behavior |

All full responses/results match within pairs. All prior snapshots/categories are value-preserved; actual completion columns remain fixed. There are eight isolated mutations and four equal controls—not a summed result from earlier suites. Broad fingerprint differences are observations of current over-inclusion, not the primary identity oracle.

The fixture is intentionally bounded, not a fuzz test or concurrency test. The universal non-consumption conclusion rests on the full code trace as well as these specific causal witnesses. No deployed historical rows were queried or mutated.

## 11. Identity classification matrix

All paths have the `calculationMetadata.` prefix.

| Field | Writer origin | Runtime type | Current downstream use | Changes complete V9 input? | Changes V9 semantic meaning? | Historical identity significance | Duplicates existing identity? | Classification | Option B treatment | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| currentMileage | Locked bike command odometer | number | History/lastCompletion pass-through, broad hash | No in isolated mutations; no consuming semantic path | No with actual root/completion mileage fixed | Original command observation | Sometimes equal, not guaranteed/reconstructible from later input | **H** | Preserve source value; no independent Health identity contribution | W:369–403; L; M:320–355; A:94/145; F mileage pairs |
| currentDate | Command txAsOf | ISO string | Pass-through/broad hash | No with actual asOf fixed | No; not completion/recency/bucket time | Original evaluation time | Not equivalent to actual current asOf/bucket/completionDate | **H** | Preserve audit timestamp; no extra clock boundary | W:371/390/403; A:95/143–155; F date pairs |
| warningThreshold | Command item's selected threshold | number when present | Pass-through/broad hash; not current warning input | No | No; current status/history/conflicts drive warnings | Original warning selection | Derived in old command, not derivable from admitted later Health state alone | **H** | Preserve diagnostic; exclude independent identity effect | M:1/210–211/346–355/364; W:390/403; A:104–109/132–147; F threshold pairs |
| output.status | Command pre-completion item result | status string | Pass-through/broad hash; not current item.status | No, even contradictory probes | No; current evidence eligibility/category/status unchanged | Original command result, including recorded inconsistencies | Copy of old result, not necessarily current authoritative status | **H** | Preserve recorded status; exclude independent identity effect, never overwrite from current item | W:391/403; M:354–365; A:104–113; F status pairs |

Each field has exactly one primary class. None is R; none is assigned D merely because its writer copies a calculated value. No independent policy uncertainty remains for these four leaf roles under the brief's H definition.

## 12. Option B treatment

At the policy/projection level only: variations isolated to these four audit leaves do not independently distinguish Health snapshots when all admitted causal inputs and motorcycle/version/ownership/time boundaries remain equivalent.

This does **not** mean a new completion is identity-neutral: actual completedMileage/completedAt/verification, occurrence identity, required schedule anchors or admitted evidence can change. Nor is a changed actual root mileage, current asOf/bucket, real warning configuration's causal output or current item.status ignored.

Keep original audit records and saved fingerprints/results unchanged. No current hash is modified, no saved snapshot is looked up using a new representation, and no reuse/legacy mechanism is implemented here. Overall representation/storage gates still block implementation.

## 13. Historical/provenance implications

Historical command state is worth retaining even when it is not a new V9 identity dimension. These leaves answer when/how the command evaluated its item. They do not name a new service-verification authority or replace actual source/record identity.

A discrepancy between old command status and current status can be legitimate due to progression. A contradictory stored value can also be incorrect. This gate does not infer which explanation applies to an arbitrary historical row. Preserve the recorded value and its context; never repair it using current Health output merely to obtain equivalence.

Excluding the four leaves from independent future identity does not delete them from JSONB, receipts, sync payloads or saved historical evidence. It also does not claim a saved fingerprint contains enough information to reconstruct their originals. No migration, legacy bridge, malformed-root treatment or unknown-key decision follows.

## 14. Exact remaining blockers

**For these four named leaf roles: none.**

Separate unresolved gates remain unchanged: resetPolicy, unknown keys, opaque/unversioned historical shapes, malformed roots, timestamp encoding/precision and cross-runtime authoritative ordering. No decision on those is made here. No serializer, fingerprint implementation, legacy bridge or migration is authorized.

The parent metadata adjudication, canonical representation and storage are not marked PASS. Health V9 itself is frozen; this is not a new Health correctness approval.

## 15. Final gate decision

**CALCULATION METADATA AUDIT-CONTEXT LEAF ADJUDICATION: PASS**

All four receive **H: historical command context, retained as history but not an independent new V9 identity input**. The conclusion combines exact writer/consumer tracing with 12 successful real-pipeline paired tests, including genuine emitted warningThreshold, equal controls and status contradictions.

Deliverables are this report, the requested non-production test, its synthetic manifest and a concise parent-report reference. The existing policy memory also points to this scoped conclusion. No production/protected implementation or historical rows changed. Stop after this gate.