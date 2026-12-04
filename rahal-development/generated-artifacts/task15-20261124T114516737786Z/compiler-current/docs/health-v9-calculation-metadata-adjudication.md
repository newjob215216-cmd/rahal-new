# Health V9 — calculationMetadata Projection and Type Adjudication

**CALCULATION METADATA ADJUDICATION: BLOCKED**

Scoped follow-up (2026-10-03): [Opaque-shape adjudication](health-v9-calculation-metadata-opaque-shape-adjudication.md) is BLOCKED on compound opaque values in consumed interval.dueDate. Twenty-seven tests distinguish independent Q siblings from K required-anchor outcomes and B consumed-value uncertainty/failure. Closed leaf decisions and broader representation blockers remain unchanged.

Scoped follow-up (2026-10-03): [resetPolicy adjudication](health-v9-calculation-metadata-reset-policy-adjudication.md) remains BLOCKED/U. Ten scenarios confirm that metadata agreement, contradiction, absence and null do not override either authoritative rule mode or change complete V9 arguments; no attributable historical producer establishes whether stored values were rule copies or historical context. No other blocker is adjudicated.

Scoped follow-up (2026-10-03): [Audit-context leaf adjudication](health-v9-calculation-metadata-audit-context-adjudication.md) is PASS for currentMileage, currentDate, warningThreshold and output.status only: all four are H (preserve historical command context; no independent new V9 identity input), supported by 12 paired tests. The four U entries below are superseded for those leaf roles; all other blockers and this report's overall BLOCKED status remain unchanged.

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791010026994.txt`. This gate addresses only the metadata projection/type blocker. Option B and the maintenance leaf adjudication remain approved and closed. No timestamp or ordering redesign.

The report distinguishes **actual production-writer captures**, **existing repository fixtures**, and **counterfactual shapes persisted only in an isolated test database**. No production database was queried. A permissive column proves representability, not that every representable shape exists in deployed history.

## 2. Database definition

`lib/db/src/schema/rahal.ts:765–802`, specifically line 788: `calculationMetadata: jsonb("calculation_metadata")`. Nullable, no default, no typed JSON shape, no metadata JSON validation check. The neighboring verification/provenance/tier checks do not constrain metadata.

`lib/db/migrations/0007_wild_apocalypse.sql:1–8`, specifically line 5, adds nullable JSONB with no default/backfill. Preexisting rows therefore acquire SQL NULL. SQL NULL and JSON null are both representable by PostgreSQL; the new fixture explicitly exercises SQL NULL, not a separate JSON-null row.

The full migration search found no later explicit alteration, metadata shape version, key rename/removal or metadata backfill. This does not establish an exhaustive deployed historical inventory.

## 3. Production writer inventory

Repository search covered both metadata spellings, maintenance table names, authoritative helper calls and generic resource writes. The search is broader than the TypeScript completion type.

| Writer/path | Exact source | Metadata behavior |
|---|---|---|
| Shared authoritative insertion | `artifacts/api-server/src/lib/maintenanceCommand.ts:87–132`, especially 106/127 | Parameter is `unknown`; writes supplied metadata or SQL NULL. No schema validation of that value |
| Schedule completion | `artifacts/api-server/src/routes/maintenance.ts:350–423`, object at 403 | Only discovered current production caller supplying a nonnull metadata object; derives it from validated item, loaded bike, dates and optional resolved workshop |
| Completion replay | Same file `380–388` | Reads the existing receipt/record, does not synthesize new metadata or backfill old shapes |
| Initial service on motorcycle creation | `artifacts/api-server/src/routes/garage.ts:407–419` | Calls helper without metadata → NULL |
| Confirmed AI receipt | `artifacts/api-server/src/routes/aiReceipt.ts:246–251` | Calls helper without metadata → NULL; OCR material is a separate column, not metadata |
| Generic Garage maintenance records | `garage.ts:89,124–136,849–1013` | Explicit writable list excludes metadata. Append-only classification considers metadata truthiness; not a metadata-update endpoint |
| Sync maintenance record mutation | `artifacts/api-server/src/routes/sync.ts:201,223–279` | Explicit allowed fields exclude metadata; new row omits it → NULL. Existing authoritative record mutation rejected |
| Local-account import/migration | `artifacts/api-server/src/routes/account.ts:365–403` | Explicit insert/update fields omit metadata; new rows NULL, existing rows retained. Baseline sync at 443–447 copies saved rows |
| Database migration | `0007_wild_apocalypse.sql:5` | Adds column; old rows NULL; no object backfill |
| Operational database fixture/restore | `lib/db/src/phase2.ts:346,437–447` | Seed insert omits metadata; pg_dump/pg_restore preserves existing rows rather than defining a JSON schema |

No other production nonnull metadata constructor was found. This is not a claim that past deployed versions or privileged SQL never wrote another shape. The helper's `unknown` input and unconstrained JSONB mean the database cannot certify that a row came from the current route constructor.

## 4. Production reader inventory

| Reader | Exact source and transformation |
|---|---|
| General maintenance history | `artifacts/api-server/src/routes/maintenance.ts:135–143`: reads column and passes through unchanged |
| Calculation-history anchors | Same file `145–204`, especially `180–181,197–200`: JSON aggregation and selected occurrence anchor preserve the entire metadata value; synthetic malformed anchor uses null |
| Maintenance engine | `artifacts/api-server/src/lib/maintenanceEngine.ts:45,210–223,270–340,360–374`: carries metadata through history/lastCompletion; directly consumes only interval.dueMileage and interval.dueDate for theoretical reset |
| Maintenance read APIs | `routes/maintenance.ts:219–237,251–309`: preserve history and item/lastCompletion data with authority decoration; metadata not reinterpreted |
| Completion response/sync publication | Same file `407–423`: DTO attempts `record.calculation_metadata`, but helper `maintenanceCommand.ts:111–133` returns the Drizzle camelCase object. The captured completion response omits calculationMetadata despite the populated DB column. The record publication and receipt response are distinct shapes; replay does not reconstruct missing DTO metadata |
| Health adapter/fingerprint | `artifacts/api-server/src/routes/healthIntelligence.ts:92–159`: receives calculation-history output; translates status/completion verification, not metadata directly; hashes whole maintenance object |
| Health persistence/history/Passport Health | Same file `167–207,225–254,302–339`: stores result/categories, generic source references and digest, not complete metadata. Saved-history reads cannot recover metadata preimage |
| Generic Garage GET and sync pull | `garage.ts:849–852`; `sync.ts:104–127`; `lib/evidenceAuthority.ts:49–63`: row/payload preservation with authority decoration, not metadata interpretation |
| Mutability guard | `garage.ts:124–136`; sync authoritative-record check `sync.ts:223–227` | Truthy metadata participates in append-only record classification. This is command mutability, not V9 evidence authority |
| Transfer baseline | `artifacts/api-server/src/routes/ownership.ts:108–116,159` | Explicit transfer-safe projection omits metadata; do not assume every sync/export-like path preserves it |
| Motorcycle history | `artifacts/api-server/src/routes/history.ts:95–103` | Builds explicit maintenance details without calculation_metadata |
| Passport maintenance section | `artifacts/api-server/src/routes/passport.ts:214–225` | Explicit presentation projection; metadata omitted |
| Other Health-input/AI loaders | `artifacts/api-server/src/lib/canonicalHealthInputLoader.ts:82–86`; `routes/ai.ts:165–175` | Explicit maintenance columns exclude metadata; not evidence that V9 metadata is normalized elsewhere |

There is no identified dedicated metadata export endpoint. Whole-record/sync and database backup paths above are the relevant preservation paths; transfer/history/Passport projections are not interchangeable with them.

`lib/api-spec/openapi.yaml:4051–4080` declares a closed metadata response object, includes resetPolicy, and omits workshopId. Current production writer does the reverse for those two members. The JSON response construction is not proof of response-schema enforcement. Neither the OpenAPI schema nor generated types constrain stored JSONB.

## 5. Historical/migration inventory

Three distinct sources of shape evidence:

1. **Migration-backed:** SQL NULL for pre-column rows and later omitted-metadata inserts. No metadata shape discriminator or migration key conversion found.
2. **Current writer-backed:** full completion object at maintenance.ts:403; keys whose values are undefined disappear during JSON serialization, whereas null workshop/chunk/history references remain explicit null.
3. **Test/API-contract-backed, not proven historical production:** narrow interval-only objects; corrupt interval values; resetPolicy declared in types/contracts but absent from current writer. These cannot be presented as a census of deployed historical rows.

Existing fixture inventory from metadata-reference search:

- `artifacts/api-server/src/test/phase7.integration.test.ts:311–316`: interval-only dueMileage, including invalid string `"bad"`.
- Same file `341`: interval-only dueDate.
- Same file `452–454`: queries actual persisted completion metadata and checks a subset of keys, not an exhaustive schema.
- `maintenanceIdentityLeaves.integration.test.ts`: helper/sync-generated records with NULL metadata; its paired capture does not prove a complete full-object inventory.
- Current canonical-representation fixture tests contain literal fragments, not a production completion metadata corpus.

No test-only shape is treated as a historical migration. Since the database accepts arbitrary JSON, source inspection alone cannot prove that all legacy rows have one of the current known objects.

## 6. Observed runtime shapes

New capture: `docs/evidence/calculation-metadata.json`. Its `paths` section contains actual endpoint-generated values:

**Completion endpoint, persisted JSONB:**

```json
{
  "factId": "metadata-fact",
  "sourceId": "metadata-source",
  "sourceVersionId": "metadata-version",
  "sourceChunkId": null,
  "ruleKey": "metadata-rule",
  "workshopId": null,
  "historyAnchor": null,
  "currentMileage": 1000,
  "currentDate": "2026-10-03T12:00:00.000Z",
  "completionDate": "2026-10-03T11:00:00.000Z",
  "interval": {
    "dueMileage": 5000,
    "dueDate": "2027-01-01T00:00:00.000Z",
    "basis": "mileage_or_time"
  },
  "severeUseConditions": [],
  "severeUseApplied": false,
  "output": {
    "status": "UPCOMING",
    "eventKey": "metadata-rule:occurrence:1"
  }
}
```

warningThreshold is absent in this capture; the production writer permits it when the item has one. SQL NULL is independently captured from the actual sync endpoint, even when the submitted body includes calculationMetadata.

The capture also stores `paths.completionResponse`: its record omits calculationMetadata. The current response builder reads the snake_case property from a camelCase helper result, so the HTTP response must not be used as an exhaustive persisted-shape inventory. This reader-path discrepancy is documented, not fixed.

**Separately labelled disposable-DB counterfactuals:** empty object; empty array; string `"opaque"`; number `42`; interval with `"bad"` mileage/null date; interval-only valid object; added resetPolicy; added `unknownKey: {nested: ["opaque", 1]}`. These establish permissive persistence and downstream behavior, not actual past deployments. JSON booleans and other arbitrary nesting remain schema-permitted, not exhaustively exercised.

## 7. Complete field-by-field matrix

Evidence aliases:

- **W:** maintenance route `350–403`, actual object at 403; helper `maintenanceCommand.ts:106,127`.
- **L:** maintenance route `135–204`.
- **E:** maintenanceEngine `210–223,270–340,360–374`.
- **A:** healthIntelligence `92–159`.
- **S:** schema `rahal.ts:788`; migration `0007:5`.
- **O:** OpenAPI `4051–4080`; engine type `maintenanceEngine.ts:45`.
- **F:** new fixture/capture; **F7:** existing phase7 fixture references in §5.

Every row reaches the engine and adapter **as pass-through metadata when its completion is in calculationHistory** and participates in the broad hash. No raw metadata member is a direct V9 calculator parameter. The behavior column refers to the complete dependency table immediately below; it supplies all requested downstream-effect answers for each row.

Shape codes: **W** actual/current-writer shape; **N** nullable root/omitted member; **I** interval-only existing fixture; **X** test-only alternate/malformed shape; **?** arbitrary historical shape not established. All current members lack independent DB type constraints.

| Field | Runtime type; optional/null; shapes | Writer / readers | Behavior | Primary class / proposed treatment / reason | Evidence |
|---|---|---|---|---|---|
| factId | string; present W, absent N/I; ? otherwise | W / L,E,A | Q | D: redundant with completion ruleId for the actual validated writer; no independent input after proving that relationship. Mismatched legacy copies are not silently discarded | W:390–403, L, F |
| sourceId | string; present W, absent N/I | W / L,E,A | Q | H: retain original source lineage captured at completion, not replace with today's selected rule/source | W, L, F |
| sourceVersionId | string; present W, absent N/I | W / L,E,A | Q | H: retain original source revision identity, regardless of equal current result | W, L, F |
| sourceChunkId | string/null; W/null captured, absent I | W / L,E,A | Q | H: retain original source-evidence locator under closed leaf decision | W, L, F |
| ruleKey | string; W, absent I | W / L,E,A | Q | D: copy of authoritative completion ruleKey in current writer; exclude independent duplicate effect only with relationship established | W:390–403, L, F |
| workshopId | public ID string/null; W null captured, X string | W / L,E,A | Q | H: retain captured source association as history, not verification. Server resolves workshop row from credential before copying public_id; not an owner-supplied authority flag | W:350–363,395–403, F |
| historyAnchor | previous completion ID/null; W null, X string | W / L,E,A | Q | H: retain original predecessor reference, which can differ from today's latest completion. Never infer legitimacy from arbitrary JSON ID | W:403, E:270–310, F |
| currentMileage | number; W, absent I | W / L,E,A | Q | U: original command-time bike mileage, not present V9 mileage. Whether that audit context independently distinguishes historical Health identity is not settled by current consumers | W:403, L, F |
| currentDate | ISO string; W, absent I | W / L,E,A | Q | U: command evaluation time, not current asOf or completion date. No independent Health use proved; audit retention alone does not resolve identity policy | W:371,403, L, F |
| completionDate | ISO string; W, absent I | W / L,E,A | Q | D: same Date object as actual record completedAt in current writer. No independent duplicate effect once proven; representation is not decided here | W:396,403, F |
| interval | object in W/I; missing/root-null or malformed under X/? | W / L,E,A | T | R for scheduling structure/required children; unknown children or non-object forms remain U boundary, not guessed normalization | E:320–340, F7, F |
| interval.dueMileage | integer in W/I; omitted for no mileage, typed null allowed; X string `"bad"` | W / L,E,A | Tm | R: theoretical-grid anchor changes due state and evidence; invalid/missing changes sufficiency. Do not coerce string into integer | E:320–335, F7:311–316, F |
| interval.dueDate | ISO string W/I; omitted for no time, typed null; X null | W / L,E,A | Tt | R: theoretical-time anchor, presence/validity changes schedule sufficiency; no new date encoding decision | E:322–340, F7:341, F |
| interval.basis | enum string W; optional, contract nullable | W / L,E,A | Q | D in known writer: copy of item.dueBasis; engine uses rule interval semantics, not metadata basis. Do not equate a contradictory legacy copy automatically | W, E:318–340, O, F |
| severeUseConditions | string array W (empty observed); X nonempty | W / L,E,A | Q | H: retain original requested calculation context as historical assumptions, not new present-day severe-use evidence. Writer validates supported conditions, so this is more than an arbitrary name | W:330,378,403, E:315–318, F |
| severeUseApplied | boolean W; optional outside W | W / L,E,A | Q | D in known writer: result of original rule and original conditions; no independent override of today's rule | W:403, E:315–318, F |
| warningThreshold | number when emitted; absent actual W capture, X 125; contract nullable | W / L,E,A | Q | U: historical warning selection, not adapter warning input. Repository does not settle whether to preserve this diagnostic independently from original rule/context | W, E:360–373, O, F |
| output | object W; absent I; unconstrained extra children possible | W / L,E,A | Q | U aggregate until its unresolved child and unknown keys are settled | W, S, F |
| output.status | string W; no metadata enum DB constraint | W / L,E,A | Q | U: original pre-completion schedule result, not current maintenance.status. Historical audit/identity role not established by result pass-through | W, E, A:107–109, F |
| output.eventKey | string W | W / L,E,A | Q | D: copy of authoritative completion eventKey in current writer. Not used for current occurrence matching; real outer eventKey is used | W:390–403, E:270–309, F |
| resetPolicy | string/null in type/contract; absent W, X `"completion"` | No current emitter found / L,E,A pass-through | Q | U: declared-but-unwritten leaf with no proven historical producer; actual reset is taken from rule, not this member | O, E:319, F |
| unknownKey, unknownKey.nested and its array elements | X object/array/string/number; ? arbitrary | No current public emitter / L,E,A pass-through | Q | U: synthetic demonstration of accepted opaque JSON, not a meaningful provenance schema | S, helper:106/127, F |
| Any additional metadata/interval/output key | ? JSON values | Privileged/unknown historical origin possible / pass-through | Unknown semantic provenance | U: cannot infer source/identity semantics from key name or hash inclusion | S, L, helper |
| Root NULL / absent metadata | SQL NULL actual sync/old rows; optional API input | Omitted writers / L,E,A | T | Known no-anchor state; preserve insufficiency behavior when theoretical rule needs it. No synthetic object/default |
| Root non-object / malformed objects | X array/string/number/object; ? other shapes | Test/unknown history / L,E,A | T or Q depending interval | U overall shape/provenance boundary. Observed failure to supply an interval does not prove all such historical values equivalent |

**Dependency profiles (applies individually to each matrix row):**

| Effect | Q: pass-through/audit/source fields | T / Tm / Tt: interval dependency |
|---|---|---|
| Reaches maintenanceEngine? | Yes, selected history/lastCompletion; value not read for scheduling | Yes; interval children read for theoretical_schedule |
| Reaches Health adapter? | Yes inside maintenance/hash, not directly read for evidence | Yes via changed item status/completion eligibility |
| Reaches V9 directly? | No raw field | No raw field; derived evidence changes |
| Changes complete V9 input with other inputs fixed? | No in isolated tests | Yes in the exercised mileage/time cases |
| Evidence/provenance? | No V9 evidence change; may distinguish historical source meaning as classified | Schedule evidence/status and component evidence eligibility can change; verification value itself unchanged |
| Authority/verification? | No V9 promotion; metadata truthiness affects record mutability only | No verification upgrade; removing/adding eligible evidence changes contribution, not its provenance hierarchy |
| Category/conflict? | No current category mapping or loaded conflict change | No relabeling; category evidence availability may change. Does not modify manufacturer conflict list |
| Uncertainty/warnings? | No current warnings/conflicts/uncertaintyEvents change | Due/sufficiency warnings/missing evidence can change; history uncertaintyEvents unchanged |
| Applicability? | No current saved-tuple matching effect | No current saved-tuple matching effect |
| Scheduling/completion semantics? | No; copied eventKey/ruleKey not used instead of outer completion fields | Yes: theoretical reset baseline and insufficient-evidence guard |
| Historical/source meaning? | Field-specific in matrix; cannot use Q as automatic exclusion | Original due-grid/time baseline |
| Presentation/annotation only? | Not established for all Q fields; H/U are not P merely because unread | No |
| Current broad fingerprint inclusion? | Yes whenever present in emitted calculation history | Yes including malformed values passed through |

No P classification is manufactured to make this gate pass. D exclusions are conditional on the actual writer's proven relationships, not a new normalization rule for mismatched legacy JSON.

## 8. Causal Health/V9 trace

Persisted JSONB → raw general history and occurrence anchor → `calculateMaintenance` base.history / lastCompletion → due-state output → Health evidence construction → V9.

`maintenanceEngine.ts:319–324` selects **rule.interval.resetPolicy**, then checks metadata interval anchors only for theoretical reset. `334–340` uses those anchors to advance mileage/date. A missing or invalid required anchor yields INSUFFICIENT_EVIDENCE; a completion-reset rule follows actual completion mileage/time instead.

`healthIntelligence.ts:104–120` skips insufficient/conflicting items, maps schedule status into evidence, derives component category from rule label/key/group, and derives provenance from actual completion verification. Its separate service-record query does not select metadata. `144–159` sends constructed arguments to V9 and separately hashes all maintenance output.

Thus an ignored metadata mutation can change the fingerprint without changing **any** calculator argument. That observation alone neither admits nor excludes historical source fields.

## 9. Evidence/provenance/authority analysis

Original source/version/chunk and history-anchor fields describe the rule provenance and predecessor used at completion. Their original values cannot be reconstructed reliably from today's chosen source or latest completion. Preserving that distinction is supported by the actual server-side writer and approved source/history identity policy—not by numeric result differences.

Workshop association is captured from a resolved workshop public ID (`maintenance.ts:350–363,403`), not read as verification by V9. Retaining association history does not upgrade its authority. Severe-use metadata records original supported calculation conditions, not new rider-condition evidence or permission to override current applicability.

Audit fields with ambiguous independent identity significance remain U. The metadata `resetPolicy` declaration is not authority to supersede the real rule's reset policy.

The closed raw provenance/evidenceTier and sourceTitle/performedWork decisions remain unchanged. No evidence weight or verification mapping is modified.

## 10. Controlled test methodology

New test: `artifacts/api-server/src/test/calculationMetadata.integration.test.ts`.

Uses the existing disposable-database harness, real catalog/source/fact rows, actual maintenance overview/completion HTTP endpoint and actual sync endpoint. No loader replacement or fabricated Health result. Call-through spies capture raw loader output, maintenance input/result (adapter boundary material), complete V9 input/result and full HTTP response. The manifest also captures raw persisted metadata and all snapshot/category rows.

Time, ownership, revision, current mileage, source/rule facts and record verification remain fixed within every paired mutation. Before each pair, restore the original actual writer metadata; change exactly one named leaf in the disposable row. This is an isolation technique, **not** evidence that production permits editing authoritative records.

Twenty paired leaf changes include both due anchors as positive causal controls, eighteen non-consuming fields/added keys, and seven separate root/partial/corrupt shape observations. The fixture asserts the complete V9 input relationship, one new snapshot per paired mutation, and preservation of all prior snapshot/category rows. It does not infer equivalence from scores, saved results or fingerprints.

## 11. Controlled test results

**27 tests passed; process exit 0.** Twenty paired observations and seven alternate-shape captures. API-server typecheck passed, exit 0.

Commands:

- `NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/calculationMetadata.integration.test.ts`
- `pnpm --filter @workspace/api-server run typecheck`

| Variation | Complete V9 input | Persistence observation |
|---|---|---|
| interval.dueMileage: 5000 → -5000, theoretical reset | Changed due-state evidence | New fingerprint/snapshot; old rows unchanged |
| interval.dueDate: 2027-01-01 → 2020-01-01, theoretical reset | Changed due-state evidence | New fingerprint/snapshot; old rows unchanged |
| Other eighteen isolated leaves/added keys | Identical, including evidence/provenance/conflicts/warnings/uncertainty | Each still changes broad hash and adds a snapshot; old rows unchanged |
| SQL NULL, {}, [], string, number, corrupt interval | Maintenance item INSUFFICIENT_EVIDENCE in the theoretical fixture | Actual route succeeds; existing service-history evidence still follows normal V9 behavior |
| Valid interval-only object | Maintenance item UPCOMING | Real route preserves partial object; does not fill missing audit/source fields |

Negative mileage is a deliberate disposable stored-anchor probe: the current metadata check tests integer-ness, not nonnegativity. It is not a recommendation to admit negative production completion mileage.

All source IDs and user data in the manifest are synthetic. The fixture does not claim an exhaustive production-history census, exercise every rule/reset combination, or establish meaning for arbitrary opaque JSON.

## 12. Identity classification

- **R:** required interval structure and dueMileage/dueDate scheduling anchors; preserve missing/invalid behavior rather than silently repairing values.
- **H:** original source/version/chunk, prior history anchor, original workshop association and severe-use assumptions. Retain historical distinctions without granting new physical authority.
- **D:** factId/ruleKey/completionDate/interval.basis/severeUseApplied/output.eventKey copies or derivations for the proven current writer. A contradictory or origin-unknown copy cannot be excluded on that proof.
- **U:** currentMileage/currentDate/warningThreshold/output.status independent audit-identity role; declared-but-unwritten resetPolicy; opaque/unknown members and unproven historical shapes.
- **P:** none newly asserted.

These are proposed projection decisions for the identified shapes, not a serializer, new API validator or current fingerprint change.

## 13. Historical/legacy implications

The migration demonstrates NULL history; current endpoints demonstrate full object and NULL; older unit fixtures demonstrate possible partial/corrupt objects, not deployed prevalence. There is no stored schema version identifying which writer supplied a metadata object.

Historical Health snapshots store only calculated results, digest and generic source-reference labels (`healthIntelligence.ts:197–204`). They do not contain the original full metadata JSON. A surviving maintenance row might supply its own recorded metadata, but its existence alone does not prove that a particular saved snapshot used that row as its selected anchor. Do not reconstruct missing source/context from current state.

No legacy bridge, migration, historical write or fingerprint recomputation is designed here.

## 14. Exact unresolved fields

1. `calculationMetadata.currentMileage`, `.currentDate`, `.warningThreshold`, `.output.status`: command/audit meaning is known, but the existing policy does not establish their independent historical Health identity role. Excluding them solely because V9 does not read them would exceed the evidence.
2. `.resetPolicy`: accepted by the static/API description, absent from the current writer, ignored by current scheduling in favor of the rule. The provenance/meaning of any historical stored occurrence is not established.
3. Unknown keys at root, `.interval.*`, `.output.*`, including the synthetic `.unknownKey.nested`: permissive JSONB/helper cannot establish provenance semantics. No guessed normalization or blanket inclusion.
4. Root non-object/malformed values and contradictory legacy copies of nominally D fields: demonstrated database acceptance is not a trustworthy historical schema. Repository evidence cannot prove a complete historical shape inventory.

These blockers are about metadata only. Timestamp precision and authoritative ordering remain outside this gate and are not redesigned.

## 15. Final gate decision

**CALCULATION METADATA ADJUDICATION: BLOCKED**

The repository's current writers/readers and scheduling dependency are traced, but no complete safe projection can be claimed while the exact U paths and unversioned opaque historical shapes above remain unresolved.

Only this report, a concise reference in the canonical-representation report, a non-production test and synthetic evidence capture were added. No protected/production files, schema, migrations, APIs, mobile behavior, Health/maintenance logic, fingerprint, serializer, ordering, timestamps or historical rows changed. No next gate started.