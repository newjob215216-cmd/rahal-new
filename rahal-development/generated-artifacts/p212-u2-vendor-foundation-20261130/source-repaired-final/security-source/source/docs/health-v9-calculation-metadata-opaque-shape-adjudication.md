# Health V9 — Opaque Calculation Metadata Shape Adjudication

**OPAQUE CALCULATION METADATA SHAPE ADJUDICATION: BLOCKED**

Scoped follow-up (2026-10-03): [dueDate admissibility adjudication](health-v9-due-date-admissibility-adjudication.md) is BLOCKED. Twenty-two cases distinguish documented date-time output from unapproved coercions; no unified persisted-input admission authority exists, and many invalid anchors still run V9/persist insufficient-evidence snapshots. No parser or policy implementation changed.

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791011692432.txt`. This gate characterizes root/partial/unknown/contradictory metadata structures under the approved historical-quarantine policy.

The exact remaining blocker is **opaque compound values occupying a consumed interval anchor, specifically `calculationMetadata.interval.dueDate` arrays/objects**. These are not independent unknown siblings. They can change current calculation or prevent complete V9 input construction. The existing policy deterministically denies canonicalization, but cannot establish their independence or authorize a representation/repair.

No closed leaf adjudication is reopened. resetPolicy remains U at field level; its historical-quarantine policy remains approved. No timestamp/date-range or ordering policy, serializer, hash, bridge, schema, migration, API, writer, mobile, Health/maintenance behavior or historical rewrite is implemented.

## 2. Established repository facts

Use the parent [metadata report](health-v9-calculation-metadata-adjudication.md) and [approved no-proof policy](health-v9-reset-policy-no-proof-policy-adjudication.md) as premises:

- Nullable unconstrained JSONB at `lib/db/src/schema/rahal.ts:788`; migration `0007_wild_apocalypse.sql:5` adds it without a shape version/default.
- `maintenanceCommand.ts:106,127` accepts unknown metadata and stores it, but this alone proves neither public write access nor historical existence.
- Current completion constructor `routes/maintenance.ts:403` emits a known object, not an exhaustive historical schema.
- History/occurrence projection preserves JSON at `routes/maintenance.ts:135–204`.
- The engine's narrow metadata type at `lib/maintenanceEngine.ts:45` is not runtime validation.
- Current broad hash includes pass-through metadata (`routes/healthIntelligence.ts:149–159`); this does not establish semantic authority.

Source aliases below: **M** = `artifacts/api-server/src/lib/maintenanceEngine.ts`; **L** = `artifacts/api-server/src/routes/maintenance.ts`; **A** = `artifacts/api-server/src/routes/healthIntelligence.ts`; **F** = the new opaque-shapes fixture and manifest named in §10.

## 3. Shape taxonomy

The position of a value matters as much as its JSON type.

| Surface/class | Possible origin; current-writer status | Historical evidence / limits |
|---|---|---|
| SQL NULL root | Migration-added column or omitted-metadata service/import/sync paths | Established repository path; new fixture uses explicit SQL NULL. Not evidence of every deployed row |
| Known full object | Actual maintenance completion constructor | Actual endpoint-produced object captured by F |
| Empty/partial object | Partial fixture or unknown historical/privileged writer | Existing interval-only fixtures; no exhaustive deployed inventory |
| Root array/string/number/boolean | Synthetic fixture or unknown historical/privileged source | New synthetic observations; current public completion writer does not emit these |
| Extra root/nested keys and opaque nested values | Synthetic or unknown historical origin; helper/DB can preserve them | Permissiveness does not prove production occurrence |
| interval object | Current constructor emits optional dueMileage/dueDate/basis | Required children are interpreted for applicable theoretical reset |
| interval unknown siblings | Synthetic/unknown origin | Not read as anchors simply because nested under interval |
| output object/partial output/extra children | Known constructor plus synthetic omissions/additions | No scheduling lookup of output members; closed status context retained |
| Contradictory copied fields | Synthetic mismatch or unattributed historical data | Current writer proves copies only for its actual output, not arbitrary stored contradictions |
| Wrong-typed consumed interval child | Synthetic/unknown source | Current engine may reject semantically, coerce, or throw depending on child/value |
| Unversioned shape unlike declarations | Any of the above | No stored shape version; type/contract conformance is not producer proof |

All synthetic cases are labelled as such; this is not a claim to discover every historical row. JSON null root is not separately exercised: SQL NULL is captured with an explicit `IS NULL` witness. No normalization between them is proposed.

## 4. Root-shape analysis

M:320 reads `prior?.calculationMetadata?.interval`. For SQL NULL, {}, [], primitive string, number and boolean fixtures, the required interval anchors are unavailable. The active two-axis theoretical rule therefore emits INSUFFICIENT_EVIDENCE at M:321–325.

The missing-anchor result is **known scheduling semantics**, not proof that all root values have equivalent historical meaning. Raw root forms stay distinct in preserved history. They need not be interpreted to establish the known absence of a required anchor in these cases.

Compared with a valid-anchor baseline, these roots change complete V9 inputs: A:104 skips insufficient items, so schedule and item-derived completion evidence differ. The separate service-record evidence path at A:115–120 still uses the actual record. Treating the entire metadata as an ignorable extra would lose this real dependency.

Unknown root content can be Q while its observed anchor availability is K. Future canonical eligibility requires faithfully retaining the known scheduling consequence and every admitted source dimension, not substituting the healthy baseline. The raw legacy identity still has no equivalence proof.

## 5. Interval-shape analysis

Authoritative reset selection remains `rule.interval.resetPolicy` at M:319. For the theoretical branch:

- M:321 requires integer dueMileage when mileage is applicable.
- M:322 checks required dueDate using truthiness and `Date.parse`.
- M:323–325 emits insufficient evidence for missing/invalid required anchors.
- M:334–335 adds the prior due mileage; M:339–340 advances the prior due date using `dateValue`.
- `dateValue` at M:144 uses `new Date(value)`; runtime JSON is not restricted by the TypeScript string annotation.

**Known cases:** partial interval, null interval, empty-array interval, invalid mileage string and invalid date string produce the known insufficient-evidence state in F. Unknown interval siblings leave anchors and complete V9 arguments unchanged. Interval-only objects with both valid anchors preserve current causal behavior, without proving the omitted historical context.

**Blocking compound-child cases:**

1. `interval.dueDate = ["2020-01-01T00:00:00.000Z"]`: runtime coercion accepts this array; the resulting date shifts the schedule to OVERDUE and changes complete V9 evidence.
2. `interval.dueDate = { "toString": null }`: `Date.parse` throws `TypeError: Cannot convert object to primitive value`; Health returns 503 and never invokes V9.

The nested `toString` member is not an independent “unknown extra”: its position inside a coercion target makes it operationally relevant. These observations concern a shape/dependency boundary, not a new date encoding/range rule. No coercion-based canonical representation or repair is approved.

For these compound values, current behavior is partly observed, but independence is **disproved or unavailable**. They cannot be omitted as Q-only content. Classification B applies to canonicalization eligibility.

## 6. Output-shape analysis

M computes current item.status from actual due state (M:346–365); A:104–113 reads that current item, not metadata.output.status.

F exercises an output with an extra child, a partial output, an empty output and contradictory output eventKey/status. Complete V9 inputs, results and responses stay identical to baseline. Output shape changes survive in history/lastCompletion and the broad hash, not as new warning/evidence authority.

Closed output.status H remains H for its established command-context meaning. Unknown output children are Q, not P. The established current-writer eventKey copy can remain D within its proven relationship, but a contradictory/unattributed copy is Q for historical interpretation; do not repair it using the outer eventKey.

## 7. Unknown-key analysis

Current readers do not recursively interpret arbitrary metadata as evidence. M's direct metadata accesses are the interval container and the two due anchors (M:320,334,339). L preserves other members, and A uses calculated items and actual completion fields.

F places misleading evidence/verification names inside unknown nested objects and rule/interval names inside unknown arrays. They remain data: no added verification authority, category, warning, conflict, uncertainty or applicability effect.

Therefore unknown siblings outside consumed paths can be Q when their independence is supported by this reader trace and all required dependencies are established. Their omission from a future identity projection is not a finding that their history is irrelevant. Their presence blocks unproved **legacy equivalence**, not automatically independently proven current identity.

This does not generalize to unknown descendants inside a consumed coercion target. “Extra key” must mean outside the dependency path, not merely a name absent from OpenAPI. A failed or unavailable dependency proof is B.

## 8. Contradictory-field analysis

| Contradiction | Authority today | Current calculation | Future identity policy | Historical equivalence |
|---|---|---|---|---|
| Outer ruleKey vs metadata.ruleKey | Outer completion ruleKey and current parsed rule, L:157–158; M:270–310 | Metadata mismatch does not change selected/effective completion semantics in F | Q for unexplained mismatch; use proven outer identity, retain all admitted dependencies | Not proved; do not repair/collapse |
| Outer eventKey vs metadata.output.eventKey | Outer event/occurrence identity, L:154–181; M:270–310 | Metadata event text does not select occurrence | Q for contradictory copy, D only within proven writer relationship | No bridge assumed |
| Current item/completion context vs metadata.output.status | Current computed item.status; actual completion columns remain authority for service | Metadata “INSUFFICIENT_EVIDENCE” does not suppress current UPCOMING item in F | Closed audit-context H is unchanged; preserve old diagnostic/discrepancy | No equality inferred from ignored status |
| Actual rule reset vs metadata.resetPolicy | Actual rule.interval.resetPolicy, M:319 | Metadata “completion” does not override theoretical rule | Existing no-proof quarantine applies; field remains U, not reclassified H/D | No legacy equivalence without separate proof |

These are counterfactual stored contradictions, not proof of deployed corrupt records. An old status can legitimately differ from a later item; disagreement does not itself establish corruption or a new source of truth.

## 9. Current-input independence analysis

Three distinctions govern the gate:

1. **Independent preserved remainder:** current causal readers ignore it; complete admitted input proof does not require interpreting it → Q may be isolated.
2. **Known required structure or known missing/invalid-anchor outcome:** causal dependency exists and is understood → K must be retained, even if the surrounding record contains Q content.
3. **Opaque value on a consumed dependency with no approved safe interpretation:** it cannot be dropped or treated as historically independent → B.

All raw shapes reach L and the maintenance input. Successful outputs carry the raw metadata into history/lastCompletion and Health hash material. For the throwing case, execution stops in M; no completed adapter material, V9 arguments/result or new fingerprint/snapshot exists. The manifest explicitly records null outputs rather than reusing a previous spy call.

| Effects | Independent Q extras/contradictions | Missing/invalid required anchors | Compound consumed dueDate |
|---|---|---|---|
| Complete V9 arguments | Identical | Changed through skipped item evidence | Array changed arguments; object prevents their construction |
| Evidence/provenance/category | Existing structures identical | Eligibility differs; actual verification is not upgraded and rule category mapping is not relabelled | Array changes schedule status/evidence; object aborts |
| Conflict/uncertainty/applicability | Unchanged | Conflicts and uncertainty count unchanged in F; applicability remains current catalog/context | No new authority/applicability; cannot claim successful structures for aborted run |
| Warnings | Unchanged | Existing adapter behavior governs remaining evidence | Array can create schedule warning evidence; object has no V9 warning result |
| Safe absence from future projection? | Only as unresolved remainder under approved quarantine | Never omit the required dependency/outcome | No demonstrated permission to omit or normalize |
| Quarantine without suppressing Health truth? | Yes, with complete current-input proof | Yes only if K behavior and actual service evidence are retained | Historical preservation yes; canonicalization blocked, current frozen behavior not modified |

Unknown shape alone is not the reason to deny future identity. The blocking reason is unproved independence/admissibility at an actual causal dependency, or inability to construct complete inputs. Observing a result for one coercible array is not proof for every opaque value at that position.

## 10. Controlled test methodology

Test: `artifacts/api-server/src/test/calculationMetadataOpaqueShapes.integration.test.ts`.

Manifest: `docs/evidence/calculation-metadata-opaque-shapes.json`.

The disposable integration harness creates real catalog/source/fact rows and a theoretical-reset rule with both mileage and time anchors. The actual maintenance completion endpoint generates baseline metadata. The real Health HTTP route, loader, maintenance calculator and V9 calculator execute with call-through spies.

Each of 27 paired cases restores the actual writer metadata, captures baseline, persists exactly the specified shape in the disposable row, then captures again. Root mileage, time, ownership, actual completion/verification, rule/context and all non-metadata record columns remain fixed.

Manifest preserves original/mutated metadata; raw record including SQL-null witness; loader/calculation input; maintenance projection or explicit error; complete V9 arguments/result when available; full HTTP response; all snapshot/category rows and new-row set difference. Evidence, provenance, conflicts, warnings and uncertainty are included in the full input/result captures.

The primary oracle is strict complete-input equality or inequality as appropriate to the predicted causal effect. This is not a score/hash oracle. Error scenarios assert no V9 call and no new snapshot; they do not silently compare stale inputs. Prior snapshot/category rows and non-metadata completion columns must remain value-equal.

This is bounded characterization, not exhaustive historical discovery or a test of all possible JSON depths and runtime/resource limits.

## 11. Controlled test results

**27 tests passed in the final completed run, exit 0. Final API-server typecheck passed, exit 0.**

```text
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/calculationMetadataOpaqueShapes.integration.test.ts
pnpm --filter @workspace/api-server run typecheck
```

Typecheck initially required explicit narrowing of potentially absent causal captures in the new test. A runtime guard now requires complete captures for every successful response; assertions were strengthened, not weakened. The final suite and typecheck were both rerun successfully.

| Cases | Count | Complete causal result |
|---|---:|---|
| SQL NULL, {}, [], string root, number root, boolean root | 6 | Missing anchors → INSUFFICIENT_EVIDENCE; complete V9 input differs from valid baseline |
| Partial interval, invalid mileage string, invalid date string, null interval, empty-array interval | 5 | Same known missing/invalid-anchor behavior, not guessed historical equivalence |
| Unknown root key, nested object, nested array, interval/output unknown siblings, current shape extra nested child | 6 | Complete V9 arguments/results/responses identical |
| Partial output, empty output, interval-only object | 3 | Complete V9 arguments/results/responses identical; absence of audit context not backfilled |
| RuleKey, eventKey, status, resetPolicy contradictions | 4 | Complete V9 arguments/results/responses identical; authority boundaries unchanged |
| Array at consumed dueDate | 1 | OVERDUE; V9 input changes |
| Non-coercible object at consumed dueDate | 1 | 503; TypeError; no V9 arguments/result, no new snapshot |
| Equal-shape control | 1 | Identical input/response; no new snapshot |

Totals: 14 same-input pairs including control; 11 insufficient-evidence pairs; one changed-overdue pair; one explicit failure pair. All 25 successful changed shapes create a new current broad-hash snapshot; control/failure do not. Every prior snapshot/category row remains value-preserved.

New fingerprints in these observations are persistence facts, not proof of independent semantic identity.

## 12. Classification matrix

This matrix answers the nine requested framework questions. “Current proof” includes retaining every admitted dependency and scope/version/ownership/time/access boundary; it is not a serializer approval.

| Shape class | Semantic understanding | Producer understanding | Current effect / independence | Class | Future canonical participation | Legacy treatment / proof | Preservation |
|---|---|---|---|---|---|---|---|
| Actual current full object | Known member roles from prior gates; resetPolicy absent | Actual constructor captured | Required anchors causal; established context/copies separately classified | K composite, H/D leaves retain closed/conditional roles | Only with all current proof; not by ignoring anchors | No automatic old snapshot equivalence | Keep full original |
| SQL NULL root | Known absence of interval | Omitted writers/migration known; row-specific history not inferred | Known insufficient-anchor outcome for active theoretical rule | K for absence state | Possible using proven outcome, not replacing with valid baseline | Old snapshot remains historical without bridge | Keep NULL |
| Empty object | No anchors; historical purpose unknown | Synthetic/unknown | Missing-anchor effect known; remaining content independent | Q container + K absence | Possible only retaining known outcome and all proof | No equivalence to NULL or valid object inferred | Keep {} |
| Root arrays, strings, numbers, booleans | Raw historical meaning unknown | Synthetic/unknown | No required interval in tested shapes; known missing-anchor outcome | Q root + K absence | Possible only with proven dependency outcome; not blanket root coercion | Preserve legacy form; no bridge inferred | Keep exact root |
| Valid interval-only/partial metadata with complete required anchors | Current scheduling understood; missing history not inferred | Existing fixture/new synthetic, not proved historical producer | Anchors consumed; omitted unconsumed members do not alter inputs | K scheduling + Q historical remainder | Conditional on retaining all admitted source dimensions; no guessed missing values | No old equivalence from equal current inputs | Keep partial object |
| Partial/null/empty-array interval | Required anchor unavailable | Synthetic/unknown; some interval-only fixtures established | Known insufficient state, not “ignored metadata” | K missing-dependency behavior; Q unexplained shape | Possible only from faithful known outcome and complete proof | No repair or legacy merge | Preserve structure |
| Invalid string mileage/date child | Current integer/date validation failure understood | Synthetic/fixture | Known insufficient state | K validation outcome; Q historical context | Never coerce to a valid anchor; retain actual dependency result | No equivalence inferred among invalid forms | Preserve raw value |
| Unknown root keys / nested objects / nested arrays outside consumed paths | Historical meaning unknown | Synthetic/unknown | Read-path independence proven; complete inputs unchanged | Q | May proceed from independently proven inputs | Legacy cannot prove equivalence without bridge | Preserve unknown data |
| interval unknown siblings | Meaning unknown | Synthetic/unknown | Actual anchor siblings fixed; no semantic lookup | Q | Same, without omitting required anchors | Same no-bridge rule | Preserve siblings |
| output unknown siblings / empty or partial output | Unknown additions; known status role remains H | Writer for known members; additions/omissions unknown | No current semantic output-member consumption | Q additions/shape; H/D known leaves | Possible with all current proof | No hidden conversion of old output meaning | Preserve raw output |
| Contradictory metadata ruleKey/output.eventKey | Copy invariant not proved for mismatch | Current writer would copy; mismatches synthetic/unknown | Outer fields authoritative; mismatch independent today | Q mismatch, not D | Possible with proven outer inputs and all other required context | Cannot establish original historical equivalence | Do not repair |
| Contradictory metadata.output.status | Closed original-command role | Known producer; arbitrary value origin unproved | Current item remains authority | H role unchanged; quarantine unattributed discrepancy | Closed policy plus full current proof | No inferred legacy equivalence | Preserve diagnostic |
| Contradictory metadata.resetPolicy | Meaning U under closed no-proof decision | No historical producer proved | Actual rule authoritative; current independence established | Q treatment; field remains U | Follow already-approved quarantine policy | No bridge inferred | Preserve member |
| Unversioned shape unlike TS/OpenAPI | Version/contract mismatch alone not semantic classification | Unknown unless independently evidenced | Determine consumed dependency locations, not schema resemblance | Q where independent, B where unproved | Shape version absence alone does not deny; dependency uncertainty does | Original remains historical | No schema-driven rewrite |
| Array/object inside consumed dueDate | Runtime coercion/error observed; canonical causal interpretation not established for class | Synthetic/unknown | **Not independent**; array changes evidence, object aborts | **B** | **Blocked**; cannot exclude/normalize to obtain eligibility | Legacy preserved, no equivalence proof | Preserve unchanged |
| Other opaque values with unproved causal reach / incomplete pipeline | Not established by the bounded cases | Unknown | Independence not established | B (not a guessed Q) | Block until needed dependency proof exists | No legacy equivalence claim | Preserve data; no new authority |

No new U policy decision is invented for independent unknown siblings: the approved quarantine policy supplies their treatment. B is distinct from Q because there is no demonstrated basis to proceed without interpreting the consumed value. Known missing-anchor semantics must not be conflated with B merely because Health evidence becomes insufficient.

## 13. Historical quarantine application

The four required policy implications hold with dependency-local reasoning:

- **Unknown + proven current-input independence:** preserve Q content; future identity may use independently proven admitted inputs; no legacy equivalence claimed.
- **Unknown + independence not proven:** B; no canonicalization/reuse claim. Never drop a dependency to manufacture independence.
- **Unknown + legacy record:** retain historical object/snapshot; no bridge or equivalence from enum values, null, matching output or timestamps.
- **Unknown + possible current authority:** preservation grants none. Actual rule, completion fields and frozen adapter remain authoritative.

Mixed records can contain K anchors, H context, conditional D copies and Q siblings simultaneously. “Quarantine” does not mean deleting the maintenance record from V9, reducing confidence or manufacturing neutral evidence.

## 14. Canonicalization eligibility rules

1. Locate actual causal reads for the active calculation; do not classify by JSON key names or broad hash membership.
2. Establish required inputs and known missing/invalid outcomes from authoritative data. Preserve their current causal effects.
3. Isolate only a remainder whose independence is proven. Unknown historical meaning stays unknown even when that remainder can be excluded from new identity participation.
4. If an opaque value occupies a consumed anchor, requires unapproved interpretation, or prevents complete input construction, classify B and deny canonicalization/reuse eligibility. Frozen current behavior is left untouched.
5. Proven current identity still requires all admitted source/provenance/applicability/history and motorcycle/version/epoch/time/access boundaries. Equal V9 arguments alone do not bypass those.
6. Mere absent version/schema mismatch/unknown shape is not a universal rejection condition. Conversely, type declarations do not make an opaque causal value safely interpretable.
7. No serializer or representation decisions follow from these eligibility rules. Canonical representation remains blocked independently.

## 15. Legacy equivalence rules

Current-input independence never proves that a saved legacy fingerprint/result encoded the same historical meaning. Q/B content and original known structures remain preserved; existing historical access continues under current authorization.

No latest-row, equal-score, equal-result, broad-fingerprint or current-rule reconstruction fallback is allowed. Different raw roots are not normalized into one historical value. Absence is not a semantic default; contradictions are not repaired.

An independently established future identity is not a conversion of the old one. Legacy reuse requires a separately approved proof bridge, which this gate neither designs nor assumes. Subscription tier and AI explanations cannot change these proof requirements.

## 16. Exact remaining blockers

**Gate blocker: `calculationMetadata.interval.dueDate` containing a compound opaque value.**

The array and non-coercible-object cases prove that opaque content at this path cannot be treated as independent historical remainder. The former changes admitted V9 evidence; the latter leaves no completed V9 input at all. A narrow current runtime observation does not supply an approved causal projection for the wider compound-value class.

The no-proof policy resolves the **safe action**—preserve and deny canonicalization—but does not prove independence, assign canonical semantics to arbitrary coercion, or authorize repairing/filtering the value. Therefore it cannot make this shape class eligible or satisfy this gate's explicit condition that an unproved causal dependency blocks PASS.

Closing this boundary would require separately scoped adjudication of admissibility/proof for compound values in consumed anchors, without guessing equivalence. This report does not conduct that next gate, redesign timestamps or change the engine. No final representation of missing/invalid values is selected.

Other gates remain separate: overall metadata projection, resetPolicy U classification, timestamp/date-range representation, cross-runtime ordering, serializer/storage implementation and legacy bridge. Closed leaf decisions remain intact.

## 17. Final gate decision

**OPAQUE CALCULATION METADATA SHAPE ADJUDICATION: BLOCKED**

Independent unknown siblings and preserved contradictions have deterministic Q/H/D treatment under existing authority boundaries. Known required structure and insufficiency outcomes are separated as K. Opaque compound values at consumed dueDate are B; they cannot be independently quarantined away.

The report, requested non-production suite, synthetic manifest and concise parent reference are delivered. An existing policy-memory pointer records the dependency-local distinction. All 27 tests and final typecheck passed. No production/protected code, writer, contract, schema, migration, fingerprint, serializer, historical row, timestamp/order policy or bridge changed. No broader PASS or next gate.