# Health V9 — Consumed Due Date Admissibility Policy

**CONSUMED DUE DATE ADMISSIBILITY POLICY ADJUDICATION: PASS**

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-closure-sequence-_1791012660587.txt`.

This is an explicit policy adjudication, not implementation. It resolves the admission-policy questions identified in [the characterization report](health-v9-due-date-admissibility-adjudication.md), without replacing its record of existing behavior.

Selected policy: **C — documented date-time admission, known absence retained, invalid/unsupported consumed values ineligible for future canonicalization, frozen runtime/history unchanged.**

All closed decisions remain closed. Policy PASS does not mean Health V9, overall metadata projection, canonical representation, storage or an implementation passes. No new calculation, parser, validator, serializer or bridge is created.

## 2. Existing evidence

Only the relevant boundaries were rechecked. Paths below are workspace-relative:

| Boundary | Repository evidence | Limit of that evidence |
|---|---|---|
| Actual writer | `artifacts/api-server/src/lib/maintenanceEngine.ts:362` emits computed date via `toISOString()`; `artifacts/api-server/src/routes/maintenance.ts:403` copies item.dueDate | Establishes actual ordinary UTC date-time emission, not admission of every historical value or every possible ISO extension |
| OpenAPI | `lib/api-spec/openapi.yaml:3908,4069`: string date-time; metadata child nullable/optional | Documented representation, not a validator installed at the stored-input boundary |
| TypeScript | `artifacts/api-server/src/lib/maintenanceEngine.ts:45`: optional string/null | Broad static string type does not admit all parseable strings |
| Generated representation | `lib/api-zod/src/generated/api.ts:9878–9880`: `zod.coerce.date().nullish()`; generated metadata interval type has `Date \| null` | Response coercion/in-memory Date is not a persisted JSON date contract |
| Persistence | `lib/db/src/schema/rahal.ts:788`: unconstrained JSONB child; migration `0007_wild_apocalypse.sql:5` | Storage acceptance does not establish semantic admission |
| Command | `artifacts/api-server/src/lib/maintenanceCommand.ts:106,127`: unknown metadata stored without child validation | No independent dueDate admission authority here today |
| Consumer | `artifacts/api-server/src/lib/maintenanceEngine.ts:144,319–340`: truthiness, Date.parse, then new Date/calendar arithmetic | Describes execution, including coercion, not intended semantic representation |
| Health adapter | `artifacts/api-server/src/routes/healthIntelligence.ts:104–113,143–159`: derived item state becomes evidence and V9 arguments; raw metadata also enters broad hash material | V9 receives derived evidence, not raw dueDate; hash participation proves no admission |

The completed characterization supplies 22 passing cases and a passing typecheck. Its findings are accepted without another run: six overdue cases, thirteen insufficient-evidence cases, two exceptions, one equal-writer control. Invalid-anchor insufficient-evidence cases can execute V9 and insert snapshots; throwing objects stop before V9.

Keep five concepts separate:

1. **Persisted representation:** the raw JSON value or absent member.
2. **Runtime coercibility:** what particular JavaScript operations do with it.
3. **Semantic admissibility:** whether this policy permits that representation as a consumed date dependency.
4. **Health causal behavior:** the frozen pipeline's actual derived evidence, result or failure.
5. **Canonicalization eligibility:** whether complete admitted dependencies and all identity/access boundaries are proven.

None of these five is interchangeable with another.

## 3. Policy question

Which persisted representations of `calculationMetadata.interval.dueDate` may serve as an admitted consumed maintenance/Health dependency?

This policy adopts the existing documented **date-time** domain rather than making current JavaScript coercions normative. A valid date-time here means a string satisfying the OpenAPI `date-time` contract (RFC 3339), including a valid calendar date, time and explicit UTC/offset designator. A string merely accepted by Date.parse is not sufficient.

This refers to the documented format as a semantic constraint, not a new parser, canonical grammar implementation or byte serialization. All representations outside that domain are rejected as dates, with null and an absent member separately recognized as known absence. No extra parser-specific forms are grandfathered into the admitted set.

A format-admitted value can still encounter a frozen execution failure or another missing proof. Format admission never overrides the requirement for successfully established complete inputs. This separates admission from executable range/runtime capability without deciding future timestamp range encoding.

## 4. String representation adjudication

| Representation | Decision | Basis and consequences |
|---|---|---|
| `"2020-01-01T00:00:00.000Z"` | **Admitted** | Actual writer shape and documented date-time. Retain raw spelling; no serialization decision |
| `"2020-01-01T00:00:00+03:00"` | **Admitted** | Explicit-offset date-time fits the documented domain. Writer preference for Z does not restrict that domain to Z |
| `"2020-01-01"` | **Rejected** | Date-only lacks the documented time/zone. Current successful parsing is evidence of runtime behavior, not admission |
| `"not-a-date"` | **Rejected** | Not a valid documented date-time; current insufficient-evidence behavior remains unchanged |
| `""` | **Rejected**, not absence | A stored empty string is a present invalid value, not an absent member/null |
| `"1577836800000"` | **Rejected** | Numeric text is not the documented date-time representation |
| Other parseable forms: timezone-less date-times, locale/named-month text, whitespace-wrapped values, numeric-looking shorthand, or ISO extensions outside documented date-time | **Rejected unless the unchanged string itself satisfies the documented date-time contract** | No parser acceptance, trimming, inference or producer claim expands the domain. No claim that these are deployed values |
| Other strings satisfying the documented valid date-time contract | **Admitted as representation**, subject to complete-input proof | No forced millisecond width, Z conversion or byte equivalence selected here |
| A syntactically date-like but invalid calendar value | **Rejected** | Parser rollover must not turn an invalid stored date into a valid admitted dependency |

The policy does not normalize offsets or equate different strings. Format membership and canonical serialization/equivalence remain separate questions.

## 5. Non-string representation adjudication

| JSON representation | Decision | Required treatment |
|---|---|---|
| null | **Known absence**, not an admitted date | Preserve explicit null and current missing-anchor semantics |
| Absent member | **Known absence**, not an admitted date | Preserve absence; do not fabricate null or an epoch/default |
| true / false | **Rejected** | No boolean-to-date interpretation |
| Integer epoch, zero, decimal, negative or very large number | **Rejected** | No numeric unit/epoch interpretation, even when one or both JS date operations succeed |
| Empty array | **Rejected** | Not absence and not a date |
| One-element valid-date array | **Rejected** | Do not extract, join, coerce or select its element |
| Multi-element array | **Rejected** | No preferred member or merge |
| Ordinary object, including empty object | **Rejected** | No object-date representation is documented |
| Object containing a date property | **Rejected** | Do not extract the property |
| Object containing non-callable `toString`, including null/string | **Rejected** | Runtime success/failure does not change classification; do not invoke conversion |
| Other arrays/objects, including alleged tagged dates | **Rejected** | No JSON object/array date extension is admitted |

Numeric strings are rejected under §4. JSON cannot persist a callable custom method or native Date object as such. A normally serialized in-memory Date becomes a string and must be assessed as the **persisted string**, not admitted because of its pre-storage JavaScript class. Non-JSON values are not additional JSONB representations.

The distinction between explicit null and absent member remains preserved historically; “known absence” does not declare their canonical bytes or legacy identities equal.

## 6. Fail-closed semantics

| Category | Future admission/canonicalization | Frozen calculation and current persistence | Historical preservation |
|---|---|---|---|
| Admitted date-time | May participate if every other required dependency/boundary is proven | Unchanged; no promise that every format-admitted value is executable in every context | Keep original |
| Null/absent | Missing-state behavior may participate if absence and all resulting dependencies are established; not automatically ineligible merely because result is insufficient | Existing missing-anchor behavior and persistence remain unchanged | Keep null versus absence |
| Invalid required anchor | **Deny future canonicalization and canonical reuse for that consumed input set** | Do not prevent or alter current insufficient-evidence calculation/persistence | Keep source and snapshots |
| Unsupported/coercible value | Same denial, even if current runtime returns an ordinary score/status | Unchanged; no conversion or new filter | Keep raw value |
| Runtime execution failure | No canonicalization/reuse: complete inputs/result are not established; no stale/fallback result | Existing exception/503 behavior remains; no new suppression or persistence path | Keep previously stored rows |

Answers to the four required questions:

1. Unsupported persisted representations **cannot** participate as admitted consumed dependencies in a future canonical identity.
2. Invalid dependencies **cannot** become eligible merely because V9 produced INSUFFICIENT_EVIDENCE. Known absence is a distinct case, not a repair of invalidity.
3. Preserving a historical snapshot **does not** approve its source representations or prove equivalence.
4. For invalid/unsupported consumed values, fail closed means **deny the future canonicalization/reuse claim**, not retroactively reject the frozen Health calculation or existing snapshot persistence. A future canonical record cannot be created/reused under that denied claim. Execution failure separately prevents complete-input proof.

This policy does not change HTTP status codes, current snapshot lookups or current broad-hash insertion. A current snapshot produced from invalid metadata remains historical, not thereby canonical.

## 7. Policy options

These are alternatives considered before selection, not rankings.

| Option | Frozen V9 / Health truth | History and malformed rows | Canonical safety / quarantine | Null/absence | Future complexity |
|---|---|---|---|---|---|
| A — date-time-only identity admission, block all other states | Calculator can remain untouched, but known missing-state calculations cannot receive a future identity | Preserve all rows; no automatic repair | Withholds identity without inventing equivalence; requires proof even for missing-state restriction | Both always ineligible despite optional/nullable documented state | Small rule set; creates a separate missing-state exclusion |
| B — date-time and known absence admitted; invalid values may create a canonical insufficient-evidence identity, but not reuse it | Existing runtime output retained | Preserve originals and attach separate identities | Creation would require a policy proving invalid-value semantics/projection; reuse denial alone does not establish those semantics | Known absence retained | Requires an invalid-state identity model and creation/reuse split not established by existing policy |
| C — date-time admitted; known absence retained; invalid/unsupported consumed values canonicalization-ineligible | Frozen calculation and persistence untouched; no input discarded or relabelled | All malformed rows and snapshots preserved historically | Denies unproved current identity; agrees with quarantine's separate current-input and legacy-proof obligations | May represent proven missing-state causal behavior, without becoming a valid date | Dedicated representation classification plus complete-input eligibility check |
| D — enforce strict rejection on current Health execution and snapshot writes | Changes observable Health/error/persistence behavior for existing invalid rows | Old history can remain, but new current calculations change | Rejects unsupported inputs operationally, not just identity claims | Requires a runtime error/absence policy | Production behavior change; outside this gate's authority |

**Selection: C.** It uses the documented date-time domain and optional/null distinction while applying the already-approved denial of unproved canonical dependencies. A introduces an exclusion for known absence not required by that proof policy. B needs a new invalid-state identity model. D needs a runtime behavior change. No option is selected on a “best” or comparative safety ranking.

## 8. Selected policy or explicit unresolved decisions

**DUE_DATE_ADMISSION_POLICY — normative, not implemented**

1. Classify the original persisted value without conversion, extraction, normalization or repair.
2. Admit valid strings in the documented RFC 3339 date-time domain, including UTC and explicit offsets. Do not infer canonical byte equality from admission.
3. Reject date-only, malformed, empty, numeric and all other strings outside that domain, regardless of runtime parsing.
4. Treat null and absence as known missing states, not date values. Preserve their recorded distinction and existing causal behavior.
5. Reject all numbers, booleans, arrays and objects as due-date representations. Neither epoch interpretation, array membership nor object properties grant admission.
6. Runtime coercibility does not establish semantic admission. Generated response coercion does not override this rule.
7. A rejected value on a consumed dependency path makes that attempted canonical identity and canonical reuse ineligible. Do not drop it, substitute absence or use a derived result to bypass denial.
8. INSUFFICIENT_EVIDENCE is not an admission certificate. Invalid and absent inputs may have the same current status while having different eligibility under this policy.
9. Known absence may participate through its proven frozen causal outcome, provided complete identity/access and dependency proof exists. It must not become positive evidence or a fabricated anchor.
10. Execution failure denies canonicalization/reuse independently of representation classification. Never substitute a stale result or previous arguments.
11. Existing Health calculation, errors, broad fingerprint, snapshot lookup and insertion remain frozen, including calculations/persistence from currently unsupported values.
12. Preserve all original source values and historical snapshots. No historical approval, repair, merge or rewrite follows.
13. No legacy-to-canonical equivalence/reuse without separately approved proof. Admitted format, equal results or identical derived dates supply no bridge.
14. Enforce future admission through the dedicated stored-dependency validator described in §9, only in a separately authorized implementation.

**No required policy question remains unresolved within this scope.** Validator implementation, canonical representation, temporal encoding and legacy proof remain separate work, not implied permissions.

## 9. Authority boundary

The future authoritative classifier is a **dedicated stored-dependency admission validator**, used by the **historical metadata admission adapter for future canonicalization**.

It receives raw persisted metadata and the proven consumption context and returns an admission classification/reason without modifying data. The canonicalization layer must honor rejection and separately require complete successful current-input proof. The classifier does not claim provenance or legacy equivalence merely from shape.

Consumption includes reads/validation/coercion needed along the actual frozen path, including preliminary guards; do not infer non-consumption solely from the eventual reset branch. A proven independent, unconsumed historical remainder follows the existing Q policy instead. Unproved consumption boundaries cannot be used to bypass denial.

| Other possible layer | Role / limit |
|---|---|
| Command write validation | Could later share the same policy if separately authorized; cannot alone classify existing historical JSONB |
| DB persistence boundary | Storage is not semantic authority; adding constraints would not by itself resolve old rows and is not authorized |
| Maintenance engine | Continues its frozen behavior; not replaced with a new strict parser |
| Health adapter | May later pass admitted-dependency proof to canonicalization, but must not drop invalid records or change existing V9 evidence |
| V9 calculator | No new raw-metadata input or validation role |

This is an identity-admission boundary outside the frozen calculator and current execution route. Its future implementation must not turn identity rejection into a Health outage or change current snapshot persistence.

## 10. Canonicalization consequences

Admission is necessary, not sufficient. Motorcycle/version/ownership epoch, time, access, provenance, applicability and every other admitted dependency remain mandatory. Known absence also requires proof; an absent member alone is not a canonical identity.

An invalid/unsupported **consumed** representation denies canonical creation/reuse even when a current snapshot exists or has the same result as an admitted case. No newest-snapshot, score/result or broad-hash fallback is permitted.

A genuine future identity may use independently proven admitted inputs without claiming that its legacy sources were canonically equivalent. Rejecting an identity claim does not erase current Health truth or declare two historical health states unequal.

## 11. Legacy treatment

Historical Quarantine remains unchanged: preserve raw metadata and old snapshot interpretation, withhold unproved equivalence, and never promote unsupported history into authority.

This policy does not migrate a legacy snapshot merely because its date string is admitted. It does not merge distinct offsets, null/absence, arrays/scalars or different invalid values. Old historical reads remain subject to existing access rules; admission classification does not alter authorization.

Existing malformed rows may continue producing the current insufficient-evidence result and current broad-hash snapshots. Those facts do not grant canonical admission. Existing throwing rows retain the existing error behavior. No repair/backfill is authorized.

## 12. Future implementation boundary

This policy authorizes **no implementation in this gate**:

- No parser/Date.parse/new Date change; no new runtime validation.
- No schema/constraint change, migration or historical rewrite.
- No automatic repair, trimming, array extraction, object conversion or numeric-to-date conversion.
- No timestamp normalization, precision/range encoding or cross-runtime ordering decision.
- No canonical serializer, new fingerprint, snapshot lookup change or snapshot merge.
- No legacy bridge or equality claim.
- No maintenance/V9/Health-adapter evidence change, access change, API/mobile/subscription/AI behavior change.

Future enforcement must be separately authorized and demonstrate frozen-runtime compatibility. The date-time contract determines semantic membership; how that contract is implemented/tested is not delivered here.

## 13. Future test requirements

No tests are implemented or modified for this policy gate.

| Group | Minimum future tests and required oracle |
|---|---|
| A Admission | UTC and explicit-offset valid documented date-times; valid documented fractional forms. Admission leaves raw value unchanged and supplies no canonical bytes/equivalence |
| B Rejection | Date-only, malformed/calendar-invalid/empty/numeric strings, parseable out-of-contract forms; true/false, integer/zero/decimal/negative/large numbers; empty/single/multiple arrays; ordinary/date-property/non-callable-toString objects. All denied as date representations without conversion |
| C Absence | Null and absent member independently classified as missing, preserved distinctly; required versus non-required time-anchor contexts. No epoch/default fabrication or automatic canonical equality |
| D Frozen runtime | Reuse the 22-case real-pipeline characterization unchanged. Demonstrate same complete V9 arguments/results, maintenance states, exceptions/HTTP responses and existing persistence when applying identity admission separately |
| E Canonical eligibility | Rejected consumed values cannot create/reuse canonical identity even for insufficient/equal results or existing snapshots. Known missing states may qualify only with complete proof. Execution failure never reuses stale input/result. Admitted format with failure still denies. Prove actual guard consumption versus independent Q content |
| F History preservation | Raw source rows and prior snapshot/category rows unchanged; no backfill, merge, normalization or implicit legacy bridge. Current invalid-anchor snapshots may still be created by the frozen path without gaining canonical status |

Cover exact characterization witnesses: one-element ISO array, `1.5`, `-1`, date-only, epoch number, malformed string and both toString objects. Include every mandatory Option B identity/access dimension; format admission must not bypass ownership or authorization.

Test assertions must distinguish **no new future canonical identity for rejected dependencies** from **no new current snapshot**. The latter is not this policy and would contradict existing behavior.

## 14. Final gate decision

**CONSUMED DUE DATE ADMISSIBILITY POLICY ADJUDICATION: PASS**

Selected policy: **C**, formalized as DUE_DATE_ADMISSION_POLICY. All required representation classes, absence distinctions, identity-only fail-closed consequences, legacy handling and future enforcement authority are explicit. No material scoped policy question is unresolved.

Files created: `docs/health-v9-due-date-admissibility-policy-adjudication.md`. Existing policy memory receives a concise durable rule pointer; no prior characterization report is rewritten.

Tests run in this policy-only gate: **none**. No test/production code changed. Prior characterization evidence remains **22/22 passed**; its **typecheck passed**. Typecheck is not rerun for documentation-only changes. Documentation checks verify 14 sections and a clean diff.

Protected SHA-256 baselines (verified byte-identical to HEAD):

| Protected file | SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

No production behavior changed. The earlier characterization's missing policy is supplied here, not retroactively represented as existing code. No broader PASS, implementation or Canonical Representation Adjudication follows. Stop after this gate.