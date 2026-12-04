# Health V9 — Consumed interval.dueDate Admissibility

**CONSUMED DUE DATE ADMISSIBILITY ADJUDICATION: BLOCKED**

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791012119987.txt`.

Only `calculationMetadata.interval.dueDate` representation admissibility is characterized. Current writer, consumer and persisted-shape boundaries are traced without changing them. The existing no-proof policy remains approved; no closed leaf decision is reopened.

**Finding:** there is a clear intended writer/response representation—date-time strings, with optional/null metadata—but no authoritative, enforced admissibility contract for arbitrary persisted values at the consumed dependency boundary. The current guard admits some coercions outside that representation and handles other invalid values by calculating/persisting insufficient-evidence Health.

This gate does not invent a strict validator policy, repair values, adopt a parser, choose canonical timestamp encoding, settle date ranges/timezones globally, or implement anything.

## 2. Current dueDate source contract

| Layer/source | Declaration or behavior | What it establishes |
|---|---|---|
| `artifacts/api-server/src/lib/maintenanceEngine.ts:45` | Metadata interval `dueDate?: string \| null` | Static expected type; not runtime validation or a defined accepted string grammar |
| Same file `86` | Item `dueDate?: string` | Calculated output type |
| `lib/api-spec/openapi.yaml:3908` | Maintenance item dueDate string, format date-time | Documented output representation |
| Same file `4051–4069` | Completion response metadata interval dueDate string/null, format date-time; optional | Documented response shape, not persisted-input validation |
| `lib/api-zod/src/generated/types/maintenanceCompletionResponseRecordCalculationMetadataInterval.ts:17` | `dueDate?: Date \| null` | Generated in-memory response model, not a JSONB Date type |
| `lib/api-zod/src/generated/api.ts:9878–9880` | `zod.coerce.date().nullish()` | Generated response schema permits coercion; not a strict string-only admission authority |
| `lib/db/src/schema/rahal.ts:788` | Nullable untyped JSONB metadata | Any valid JSON shape may be stored; no per-child semantic constraint |
| `lib/db/migrations/0007_wild_apocalypse.sql:5` | Adds nullable JSONB, no shape check/default | No historical dueDate validator or backfill |

There is no native Date object in JSONB. A generated `Date` response type does not authorize arbitrary JSON objects as due dates; a JavaScript Date serialized normally becomes a string. Callable custom `toString` methods are not JSON data and are not a supported persisted representation.

Explicit-offset date-time strings fit the documented date-time output domain and are consumed by the current engine. UTC ISO strings are additionally demonstrated by the real writer. Date-only strings fit TypeScript `string` and JavaScript parsing but not the documented date-time format. No single source resolves that persisted-input discrepancy.

## 3. Writer inventory

Source paths under `artifacts/api-server/src` unless otherwise stated:

- `lib/maintenanceEngine.ts:328–340,362`: computes due dates from rule/completion/theoretical anchors, advances months, emits `computedDate.toISOString()` when available.
- `routes/maintenance.ts:390–403`: calculates the command item and copies `item.dueDate` into metadata.interval.dueDate. Undefined members disappear in JSON serialization; no array/object dueDate constructor exists here.
- `lib/maintenanceCommand.ts:90–133`: metadata parameter is `unknown` at 106; stores supplied metadata/null at 127, with no dueDate validation.
- `routes/maintenance.ts:380–388,405–417`: replay/receipt/sync preservation; no regeneration of stored dueDate.
- `routes/garage.ts:89,407–419,849–1013`: generic whitelist omits metadata; initial-service helper caller omits metadata.
- `routes/aiReceipt.ts:246`: receipt completion omits metadata.
- `routes/sync.ts:201,223–279`: writable fields exclude metadata.
- `routes/account.ts:365–403`: import fields omit metadata; existing saved rows are not date-normalized.
- `lib/db/src/phase2.ts:346,437–447`: seed omits metadata, backup/restore preserves existing rows; no semantic dueDate backfill.

The established writer inventory found no additional current production constructor for this member. The new fixture uses the actual completion endpoint for its baseline and direct **disposable-only** metadata substitution for alternate values. Alternate stored values are not evidence of deployed historical producers.

## 4. Reader/consumer inventory

- `routes/maintenance.ts:135–204`: general and selected calculation history pass JSON through unchanged. No string/null validation is applied to this child.
- `lib/maintenanceEngine.ts:320–325`: reads the prior interval, checks applicable mileage/date requirements, and emits INSUFFICIENT_EVIDENCE when a required anchor is missing/invalid.
- Same file `339–340`: reads dueDate again for a theoretical time reset and calls `addMonths(dateValue(value), intervalMonths)`.
- Same file `144–154`: `dateValue` returns an existing Date or constructs `new Date(value)`; `addMonths` performs calendar arithmetic. The `as string` assertion at the read is not conversion or validation.
- Same file `346–365`: derived remaining time feeds current due/status; computed due date is emitted with `toISOString()`.
- `routes/healthIntelligence.ts:92–113`: current maintenance state becomes evidence. Insufficient items are skipped; otherwise status maps to schedule evidence and actual completion verification/date/mileage supplies service evidence.
- Same file `115–148`: other service/history/conflict inputs are loaded and complete V9 arguments constructed. **V9 never receives raw metadata dueDate.**
- Same file `149–207`: pass-through maintenance participates in the broad fingerprint, then result/category persistence. Exceptions return 503 at `284–290`.

Completion request parsing (`routes/maintenance.ts:300,313–325`) concerns submitted **completionDate**, not stored interval.dueDate. Rule validation (`maintenanceEngine.ts:183`) separately checks string/Date.parse validity for **rule.interval.anchorDate**. Neither guard is applied to persisted metadata dueDate.

The generated response schema is not imported as a stored-metadata validator in these production paths. The parent report's completion DTO omission also means its wire response must not be used as a complete persisted-value inventory.

## 5. Runtime behavior

The active theoretical time branch uses:

```text
!interval || !interval.dueDate || isNaN(Date.parse(interval.dueDate))
```

Thus null, absent member, empty string, false and zero take the missing-anchor branch before Date.parse is needed. Truthy values reach Date.parse. Empty arrays/ordinary objects are truthy but usually parse to NaN; objects shadowing `toString` with a non-callable JSON value can throw during conversion.

If the guard passes, the engine later evaluates `new Date(value)`. This is not necessarily the same interpretation used by Date.parse:

- Numeric `1.5`: Date.parse coerces it to a string and reports `978652800000`; new Date produces `1970-01-01T00:00:00.001Z`. Scheduling advances the latter by twelve months.
- Numeric `-1`: Date.parse reports `978307200000`; new Date produces `1969-12-31T23:59:59.999Z`.
- Numeric epoch `1577836800000`: new Date can represent 2020-01-01, but Date.parse returns NaN, so the engine does not reach that conversion.
- One-element ISO array: both coercions succeed and the engine calculates an overdue next date. This does not establish semantic admission.

These are observed current-runtime facts recorded in the manifest, not portable parsing promises or canonical date rules.

## 6. Semantic admissibility

Three questions have different answers:

1. **Can JavaScript consume it?** Depends on the operation, truthiness and coercion, as above.
2. **Can maintenance execute?** It may calculate a date, calculate an insufficient-evidence item without a date, or throw.
3. **Is it an approved semantic date representation?** Current writer/response evidence supports date-time strings, not arbitrary successful coercions.

For this matrix:

- **K:** known writer/documented representation, or documented absence state. K does not mean every such value is a usable anchor for every rule.
- **F:** clearly invalid/missing as a usable required date anchor. Fail-closed dependency rejection is the **candidate** treatment, not a claim that current Health refuses execution/persistence.
- **B:** runtime-coercible representation whose admission as a persisted dependency is not established; blocks future canonicalization.
- **U:** reserved for the missing cross-layer policy decision itself, not used to invent another interpretation of the tested values.

The current API output contract excludes arrays, numbers and ordinary objects as date representations; no repository source explicitly admits those as stored scheduling dates. Their future rejection is defensible as a candidate policy, but the repository has not implemented or explicitly approved one coherent stored-input fail-closed boundary. Generated coercing response types and engine behavior are not substitutes for that decision.

## 7. Representation matrix

Evidence aliases: **W** = actual ISO writer (`maintenanceEngine.ts:362`, `maintenance.ts:403`); **T** = metadata type at M:45; **O** = OpenAPI 4069; **G** = generated coercing response schema; **R** = guard/parser trace at M:144/322/339–340; **Fxt** = new fixture/manifest.

Runtime column distinguishes Date.parse (**P**) from new Date (**N**). Maintenance modes: **date** = computes an overdue date; **IE** = INSUFFICIENT_EVIDENCE without a usable dueDate; **throw** = no successful maintenance output. V9 semantics are compared with the actual writer baseline (UPCOMING). “Stop” means future canonical dependency admission is not established, not an implemented runtime rejection.

| Representation | Runtime behavior | Maintenance behavior | V9 input | V9 semantics | Explicit contract? | Semantic admissibility | Class | Canonicalization consequence | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| A UTC ISO `"2020-01-01T00:00:00.000Z"` | P/N valid, same instant | date → 2021-01-01 UTC | Fresh, constructed | Changes to overdue evidence | W/T/O | Known date-time representation | K | May participate with all other proof; representation gate still separate | W/O/R/Fxt |
| B offset `"2020-01-01T00:00:00+03:00"` | P/N valid → 2019-12-31 21:00Z | date → 2020-12-31 21:00Z | Fresh | Overdue evidence | O date-time, T; not writer's emitted spelling | Documented date-time domain; no encoding/equivalence decision | K | Same conditional eligibility; no inferred legacy equivalence | O/R/Fxt |
| C `"2020-01-01"` | P/N valid | date → 2021-01-01 | Fresh | Overdue evidence | T broad string only; not O date-time | Persisted semantic admission unresolved | B | Stop pending explicit boundary | T/O/R/Fxt |
| D `"1577836800000"` | P NaN; N invalid | IE | Fresh | Item-derived evidence removed | No date-time validity | Not a usable required date | F | No valid-date admission; existing IE output is not proof of admissibility | R/Fxt |
| E number `1577836800000` | P NaN; N valid epoch date | IE | Fresh | Item-derived evidence removed | No stored numeric-date contract | Not admitted as numeric date | F | Candidate rejection; do not convert to ISO | T/O/G/R/Fxt |
| F decimal `1.5` | P/N both consume, different interpretations | date → 1971-01-01 00:00:00.001Z | Fresh | Overdue evidence | No; G coercion is not authority | Runtime-coercible only | B | Stop; no epoch/calendar interpretation selected | R/Fxt |
| G true | P NaN; N epoch+1ms | IE | Fresh | Evidence eligibility differs | No | Not a date | F | Candidate rejection; never use N to bypass guard | R/Fxt |
| H null | Falsy, guard short-circuits; N alone would be epoch | IE | Fresh | Evidence eligibility differs | T/O/G nullable | Known absent value, not a usable required anchor | K absence | Preserve missing-anchor effect; never treat as epoch or valid date | T/O/R/Fxt |
| I empty string | Falsy; P/N invalid when probed | IE | Fresh | Evidence eligibility differs | No valid date-time | Invalid required anchor | F | No coercion/repair | R/Fxt |
| J [] | Truthy, P NaN/N invalid | IE | Fresh | Evidence eligibility differs | No | Not admitted | F | Preserve, candidate reject | R/Fxt |
| K one ISO element array | P/N consume via coercion | date → 2021-01-01 | Fresh | Overdue evidence | **No array contract** | Runtime-coercible only | B | Stop; do not select element or normalize | T/O/R/Fxt |
| L two valid date strings in array | P NaN/N invalid | IE | Fresh | Evidence eligibility differs | No | Not admitted | F | Do not select one element | R/Fxt |
| M `{date:"2020-01-01T00:00:00.000Z"}` | P NaN/N invalid | IE | Fresh | Evidence eligibility differs | No object-date contract | Not admitted | F | No extraction of date property | R/Fxt |
| N `{toString:"2020-01-01T00:00:00.000Z"}` | P/N TypeError | throw; HTTP 503 | None; V9 not called | No result | No | Non-callable JSON property is not a conversion method | F | Deny; preserve raw value | R/Fxt |
| O `{toString:null}` | P/N TypeError | throw; HTTP 503 | None; V9 not called | No result | No | No approved object semantics | F | Deny; no repair | R/Fxt |
| P `"not-a-date"` | P NaN/N invalid | IE | Fresh | Evidence eligibility differs | No valid date-time | Invalid required anchor | F | Candidate rejection, not healthy/neutral substitution | R/Fxt |
| Q `1e100` | P NaN/N invalid | IE | Fresh | Evidence eligibility differs | No numeric-date contract | Invalid tested value; no global range decision | F | Stop, preserve | R/Fxt |
| R `-1` | P/N consume differently | date → 1970-12-31 23:59:59.999Z | Fresh | Overdue evidence | No numeric-date contract | Runtime-coercible only | B | Stop; no negative-epoch policy adopted | R/Fxt |
| S false | Falsy; N alone epoch | IE | Fresh | Evidence eligibility differs | No | Not a date | F | No epoch inference | R/Fxt |
| S zero | Falsy; P/N would disagree if probed | IE | Fresh | Evidence eligibility differs | No numeric-date contract | Not an admitted date | F | No epoch inference | R/Fxt |
| S absent member | Falsy/undefined | IE | Fresh | Evidence eligibility differs | T/O optional | Known missing state | K absence | Preserve insufficiency; do not fabricate anchor | T/O/R/Fxt |
| S actual writer `"2027-01-01T00:00:00.000Z"` control | P/N valid | UPCOMING → 2028-01-01 | Fresh; equals baseline | Identical complete arguments | W/T/O | Known writer value | K | No additional snapshot for unchanged identity | W/R/Fxt |

No callable object is introduced: callable methods cannot be represented as JSONB. In-memory generated Date objects likewise are not a distinct persisted JSON representation.

## 8. Controlled test methodology

Test: `artifacts/api-server/src/test/calculationMetadataDueDateAdmissibility.integration.test.ts`.

Manifest: `docs/evidence/calculation-metadata-due-date-admissibility.json`.

Real disposable DB/catalog/fact, actual completion constructor, actual loader/maintenance/Health HTTP path and actual V9 calculator are used. Call-through spies do not fabricate results. The rule requires both a mileage and time anchor; all non-dueDate metadata, actual completion columns, rule, root mileage, ownership and asOf remain fixed within each pair.

For each value: restore writer baseline; capture; mutate only interval.dueDate in the disposable record; read that raw stored row; invoke Health; capture runtime type and standalone parse/construction probes separately from actual engine behavior. Probes never feed repaired values into the pipeline.

Captures include raw metadata, loader and maintenance input/output, derived item state, full adapter boundary material, complete V9 input/result where constructed, fresh invocation count, HTTP result, raw rows, fingerprints, snapshots/categories and new-ID set difference. Error captures explicitly use null for V9 input/result; no stale spy output is reused.

Successful changed states assert complete V9 argument inequality versus the valid baseline; the control asserts strict equality. Result/score/hash equality is not the primary oracle. All existing snapshot/category rows remain strictly value-equal, and all maintenance rows must equal the raw rows read immediately before Health. No Health request mutates its source metadata.

## 9. Controlled test results

**22 tests passed in one completed run, exit 0. Typecheck passed, exit 0.**

```text
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/calculationMetadataDueDateAdmissibility.integration.test.ts
pnpm --filter @workspace/api-server run typecheck
```

- Six values produced overdue scheduling and changed complete V9 inputs: UTC ISO, offset ISO, date-only, decimal, one-element ISO array and negative number.
- Thirteen values produced INSUFFICIENT_EVIDENCE, then **fresh V9 execution and a new snapshot**.
- Two objects threw TypeError; HTTP 503, zero V9 calls, no input/result reuse and no new snapshot.
- One unchanged writer control ran V9 with equal arguments and inserted no additional snapshot.
- Nineteen changed successful cases inserted new current broad-hash snapshots. All previous snapshots/categories and source rows during each Health read were preserved.

**Important requested-condition discrepancy:** the brief asks for no new snapshot for invalid/failing values. That is true of thrown executions but **false for many invalid-anchor cases in the frozen implementation**. The test asserts the actual fresh insufficient-evidence calculation/persistence, rather than weakening the oracle, falsely claiming rejection or changing production to satisfy the desired condition. This unmet fail-closed expectation is part of the BLOCKED finding.

These observations are current-runtime characterization, not semantic approval of successful coercions. No historical production values are inferred from synthetic inserts.

## 10. Authority boundary

No single existing layer supplies an authoritative persisted-input admissibility boundary:

- **Writer:** authoritative evidence of emitted representation, not a validator for every stored row.
- **API schema:** documents response date-time/null; does not validate raw persisted metadata before consumption.
- **Command validation:** validates command inputs such as completionDate, not metadata dueDate from history.
- **DB contract:** validates JSON storage, not semantic dates.
- **Generated Zod:** coercing response model, not an applied scheduling admission guard.
- **Maintenance runtime:** actual execution authority today, but JavaScript coercibility is not documented semantic approval.
- **Health adapter/V9:** receives derived evidence, not raw dueDate; cannot certify that representation.

The narrower principle “runtime coercibility is not semantic admission” is supported. The full proposed rule “only explicitly admitted representations may serve, all others fail closed” is a reasonable **candidate**, but the repository does not establish which persisted string forms it admits or what fail-closed means for invalid-required-anchor states that currently calculate and persist.

This gate is characterization, not authorization to invent that missing policy. Null/absence already have known missing-anchor semantics; they must not silently become errors or epoch dates. Any future policy must distinguish absence, invalid values, coercible but unapproved values and execution failure.

## 11. Legacy treatment

Preserve raw malformed/compound/scalar values, old snapshots, fingerprints and source history unchanged. Do not convert arrays to their first element, stringify objects, repair timestamps, rewrite null/absence or reconstruct old values from current rules.

Current causal behavior is not legacy-equivalence proof. A successful coerced calculation cannot certify an old identity; a failure cannot authorize deletion of its record. The approved historical-quarantine policy remains in force, with no bridge designed.

## 12. Canonicalization consequences

Known writer/documented date-time representations may participate only with complete admitted-input, scope/version/ownership/time/access proof and separate representation work. K does not approve timestamp bytes, timezone normalization, precision or date ranges.

Runtime-only coercions (B) stop future canonical dependency admission: independence cannot be manufactured by ignoring a consumed value. F values are not valid date anchors; candidate strict rejection is not an implemented behavior. Known null/absence outcomes must be preserved, not reinterpreted as valid dates.

Existing insufficient-evidence Health truth remains frozen. Whether an invalid stored dependency may contribute its current known insufficient-evidence outcome to future canonicalization, or must stop that attempt entirely, needs the explicit policy in §13. No new canonicalization/reuse permission is claimed for the unresolved boundary.

## 13. Exact unresolved decisions

1. **Persisted date-string domain:** explicitly resolve date-only and other parseable non-date-time strings against the documented date-time output contract. UTC/offset observations do not define all accepted stored strings.
2. **Runtime-coercible nonstrings:** one-element arrays, decimal/negative numbers and analogous values need an explicit admission/rejection decision. No repository source admits arrays/objects/numbers as scheduling dates; generated coercion and runtime success are not that decision. No normalization is permitted.
3. **Fail-closed consequence:** decide whether invalid consumed values prevent future canonicalization outright or may retain only the existing insufficient-evidence causal outcome. The requested “no new snapshot for invalid values” is not current behavior and cannot be asserted universally while keeping production frozen.
4. **Enforcement authority:** identify which future admission policy governs historical JSONB consumption without assuming output schema validation already occurs.

Minimum missing policy is a narrowly scoped stored-dependency admissibility rule and its distinction between absence, rejection and existing insufficient-evidence calculation. It can be specified separately without resolving canonical timestamp serialization; this gate does not choose it.

Exact B witnesses are `interval.dueDate = ["2020-01-01T00:00:00.000Z"]`, `1.5`, `-1`, and `"2020-01-01"`. Exact operational failure witnesses are objects with a non-callable own `toString`. Exact fail-closed/persistence mismatch witnesses include `"not-a-date"` and `1577836800000`.

No global timestamp/range/order policy or implementation is needed to state the gap, and none is provided here.

## 14. Final gate decision

**CONSUMED DUE DATE ADMISSIBILITY ADJUDICATION: BLOCKED**

Writer intent, static/API types and current execution behavior do not establish one authoritative semantic admission boundary for all tested persisted representations. Runtime acceptance is demonstrably broader and internally inconsistent between parsing operations; invalid-anchor handling also conflicts with the requested universal no-snapshot condition.

Delivered the requested report, focused non-production fixture, synthetic manifest and concise opaque-report reference. All 22 tests and typecheck passed as characterization; this is not Health/metadata/canonical/storage PASS. No production, parser, schema, migration, API, mobile, Health, maintenance, fingerprint, serializer, historical, timestamp/order or bridge changes. Stop after this gate.