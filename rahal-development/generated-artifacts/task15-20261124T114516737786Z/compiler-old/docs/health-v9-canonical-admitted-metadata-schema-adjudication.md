# Health V9 — Canonical Admitted Metadata Container Schema

**Decision: PASS with the exact schema below. Policy only; no implementation authorized.**

## 1. Scope and evidence

Governing brief: `attached_assets/Pasted-Health-V9-Canonical-Admitted-Metadata-Container-Schema-_1791014303297.txt`.

This resolves only the projection gap recorded in `health-v9-canonical-identity-implementation-report.md`. Existing leaf eligibility, quarantine, dueDate Policy C, timestamp boundaries, numeric/string encodings, ordering, failure rules and legacy separation remain unchanged.

Source evidence:

- `artifacts/api-server/src/lib/maintenanceEngine.ts:319–340`: interval lookup, preliminary missing-anchor guards, theoretical reset and date/mileage anchor use. Guards count as consumption; reset branch alone does not establish independence.
- `artifacts/api-server/src/routes/maintenance.ts:180–201`: JSONB calculation-history anchors and occurrence summaries; selected records retain metadata.
- Same route, line 403: actual metadata writer, including original source identifiers and historyAnchor.
- `docs/health-v9-calculation-metadata-opaque-shape-adjudication.md` §§4–7: known missing scheduling dependencies may coexist with quarantined raw roots; unknown siblings do not automatically block independent current identity.
- `docs/health-v9-canonical-representation-adjudication.md` §§3–4,6–7: retained lineage, dependency-local projection, numeric encoding and valid retained null/absence distinctions.
- `docs/health-v9-due-date-admissibility-policy-adjudication.md` §§8–9: representation admission and dedicated future dependency validator, distinct from frozen calculation.
- Reset-policy no-proof adjudication and source-timestamp fidelity adjudication: no new reset authority, no legacy bridge, path-specific timestamp boundaries unchanged.

No deployed row census is claimed. Examples below are normative synthetic source states.

## 2. Normative admitted schema

For **every admitted completion object**, include a required `calculationMetadata` object of this exact structure:

```text
calculationMetadata = {
  interval: {
    dueMileage: MileageAnchor,
    dueDate: DateAnchor
  },
  lineage: {
    sourceId?: string,
    sourceVersionId?: string,
    sourceChunkId?: string | null,
    historyAnchor?: string | null
  }
}

MileageAnchor =
  { state: "absent" }
  | { state: "null" }
  | { state: "value", value: admitted exact safe-integer JS number }
  | { state: "excluded" }

DateAnchor =
  { state: "absent" }
  | { state: "null" }
  | { state: "value", value: exact admitted RFC3339 source string }
  | { state: "excluded" }
```

This is a normative data specification, not executable code.

All displayed non-optional keys are required. No extra keys are admitted. `value` is required only for `state:"value"` and forbidden in the other three cells. Null/absence of the **canonical containers or cells** is invalid: the fixed object is always present when its containing completion exists.

The numeric `value` is semantic typed material. In canonical JSON it is encoded by the approved `f64:` binary64 string rule. A date value remains its exact admitted source string. State strings are exact lowercase literals.

There is no raw-root-shape member, validity score, provenance upgrade, unknown enum, source snapshot/result, resetPolicy member or standalone schema version.

### Exact attachment points

Apply identically at:

- `maintenance.history[].calculationMetadata`;
- `maintenance.items[].lastCompletion.calculationMetadata`;
- `maintenance.nextMaintenance.lastCompletion.calculationMetadata`, when that repeated projection exists.

The brief's `maintenance.lastCompletion` names the conceptual completion projection; the current maintenance result has no root lastCompletion property. Do not add one. Do not create history entries, lastCompletion or nextMaintenance solely to host this object. Existing optional completion/list presence remains unchanged.

Repeated appearances of the same captured completion use the same admitted metadata and lineage. Do not deduplicate those appearances.

## 3. Meaning and authority of anchor states

| State | Exact meaning | Required proof |
|---|---|---|
| `absent` | The relevant dependency has no anchor member/value available through the frozen source path; no explicit null leaf was supplied | Independently established missing-anchor state, including safe short-circuit absence through a missing/null/opaque container |
| `null` | The retained anchor leaf was explicitly null, a distinct known missing state | Actual null at that leaf and established dependency context; container null is not leaf null |
| `value` | The retained dependency contains an admitted value | Established consumption/dependency context, unchanged admission/exactness rules and complete current-input proof |
| `excluded` | This anchor path is independently proven unconsumed and excluded from current identity under existing quarantine/dependency policy | Positive independence proof; never inferred merely from missing data, equal result or eventual reset choice |

The future admission adapter supplies these states; the byte encoder must not inspect raw metadata or calculate scheduling semantics.

For a given completion/path, establish consumption across the whole captured calculation, including preliminary guards and every use of that completion. If consumed anywhere, use its admitted absent/null/value classification; do not assign different cells per repeated appearance. If independently unconsumed everywhere, use `excluded`, regardless of raw content. Unknown consumption is a denial, not `excluded`.

This prevents a raw unsupported value on a consumed path from being relabelled as missing or quarantined. Explicitly excluded content is not declared absent; its history and original meaning remain preserved.

The distinction between `excluded` and `absent` records established admission/dependency state, not arbitrary raw shape. It is not a new Health status or rule input.

## 4. Container presence and opaque roots

Choose **a required explicit admitted object**, never omission or null, at each admitted completion's metadata slot.

The original root's absence/null/object/array/primitive form remains in historical source data only. It does not control presence of the canonical container.

When root or interval shape prevents anchor availability but that missing state is independently established, emit the relevant `absent` cell. If an anchor leaf is present as null, emit `null` when retained. This is projection of a proven dependency fact, not normalization of the original root.

For example, original `metadata:null` does not become `dueDate:null`: the former is a container condition, the latter an explicit retained leaf state.

Arrays and primitive roots are not searched for embedded dates or lineage. Do not parse JSON inside strings, select array elements, stringify/coerce values or invoke getters/toJSON. A compound value **at a consumed anchor leaf** is different from an opaque container with proven unavailable anchors: dueDate Policy C rejects that leaf and the identity attempt.

Nothing from the raw opaque shape itself survives. Only independently proven anchor states and established admitted lineage enter. If those cannot be established, deny rather than emitting an object that merely looks complete.

## 5. Lineage rules

The required `lineage` object retains exactly four approved original metadata pointers:

| Raw metadata leaf → admitted lineage key | Admitted type/presence | Identity role |
|---|---|---|
| sourceId → sourceId | Optional string; null is not an admitted sourceId | Original source identity |
| sourceVersionId → sourceVersionId | Optional string; null is not an admitted sourceVersionId | Original source revision |
| sourceChunkId → sourceChunkId | Optional string or explicit null | Original source-evidence locator |
| historyAnchor → historyAnchor | Optional string or explicit null | Original predecessor completion |

Keep exact established identifiers. No trimming, coercion, repair, synthetic ID or substitution from current rules/latest records. Presence of a correctly shaped string alone does not establish historical provenance.

Omit an optional pointer only when its absence in the admitted lineage is established. Explicit null at the two nullable paths remains present and distinct from omission. Wrong-typed values at these retained paths deny admission; they are not silently quarantined or dropped. No new null permission is granted to the two string-only paths.

For an opaque root with independently established absence of accessible lineage pointers, emit `lineage:{}`. This does not claim there was never historical lineage; it states that no pointer is independently admitted from that source. Unknown lineage/admission evidence is not automatically empty lineage.

Lineage survives alongside missing anchors: missing scheduling evidence does not erase original source identity. An original pointer changes this metadata identity projection even when anchor cells match.

factId/ruleKey/output.eventKey and completionDate remain governed by their established duplicate/quarantine rules; their outer authoritative completion fields remain in the envelope. workshopId and audit leaves remain historical. None is moved into lineage. Raw record provenance/evidenceTier is not promoted into this schema.

## 6. Source → admitted state → equality table

Table preconditions: the same admitted completion and other captured dimensions; both anchor dependencies established as relevant/consumed, no supplied dueMileage, established absence of lineage pointers, and complete successful input/access proof. Cases with different context must be projected under that context, not blindly through this table.

Define these exact admitted structures (key order here is explanatory):

```json
{"interval":{"dueMileage":{"state":"absent"},"dueDate":{"state":"absent"}},"lineage":{}}
```

Call that structure **M**. **N** is M with `dueDate:{"state":"null"}`. **V(s)** is M with `dueDate:{"state":"value","value":s}`.

| Case / raw source | Admitted projection | Identity participation / equality | Justification and limits |
|---|---|---|---|
| A absent metadata | M | Yes; equals B–F/J under preconditions | Proven unavailable anchors and no admitted lineage, not a claim about raw-root equality |
| B null metadata | M | Yes; equals A/C–F/J | Null container supplies no leaf null; same admitted dependency facts |
| C `{}` | M | Yes; equals A/B/D–F/J | Established absence of both leaves and lineage |
| D `[]` | M | Yes only with independent missing/lineage proof; equals A–C/E/F/J | Array shape quarantined; no element extraction or admission from shape alone |
| E `{"resetPolicy":"completion"}` | M | Yes with independence proof; equals A–D/F/J | resetPolicy adds no authority; approved quarantine unchanged |
| F `{"interval":{}}` | M | Yes; equals A–E/J | Container layout adds no independent identity fact |
| G `{"interval":{"dueDate":null}}` | N | Yes; distinct from M and every V(s) | Explicit retained leaf null is distinct from absence and value |
| H valid admitted dueDate `s` | V(s) | Yes; equals another V(s) only with exact same string and other fields | Raw spelling/fraction/offset preserved; equal instant does not collapse strings |
| I invalid/unsupported consumed dueDate | No admitted structure/bytes/digest | No; neither equal nor distinct canonical identity is asserted | Denied under unchanged Policy C, even if runtime/result resembles M |
| J opaque primitive root | M only with independent missing/lineage proof | Yes under that proof; equals A–F | Raw primitive does not contribute; a primitive alone is not proof |

All equalities are **local admitted metadata equality**. They do not assert full identity equality unless every other admitted ordered dimension, scope, version, epoch and time boundary also matches. None establishes historical equivalence.

This is not score-based equivalence: the equality classes follow the selected fixed admitted schema and independently established absence/lineage facts. Neither raw byte similarity nor equal scheduling results are the criterion.

### Remaining source states

- `interval:null`, array or primitive: use the same dependency-local proof rule. Proven inaccessible anchors → absent cells; unsupported compound **anchor leaf** → denial when consumed.
- Partial interval: independently classify each anchor. One valid value cannot conceal the other's invalidity.
- Valid dueMileage: `state:"value"` with actual admitted safe-integer number, encoded f64; explicit dueMileage null is the distinct missing null cell. Unsupported consumed mileage is denied.
- Independently unconsumed anchor: use excluded cell. Two such cells can match without asserting the raw values equal. An excluded cell is distinct from all retained absent/null/value cells.
- Known lineage: add exact admitted pointers to lineage in any eligible case; this can distinguish otherwise equal M states.
- Extra independent siblings: quarantine without new members. Unproved/consumed unknown content: deny.
- Unknown missing-state proof: no M/N/V or excluded substitution.

## 7. Exact canonical structure examples

Canonical bytes for M, using the already-approved key ordering, are the UTF-8 bytes of this line **without its newline**:

```json
{"interval":{"dueDate":{"state":"absent"},"dueMileage":{"state":"absent"}},"lineage":{}}
```

For N:

```json
{"interval":{"dueDate":{"state":"null"},"dueMileage":{"state":"absent"}},"lineage":{}}
```

For valid date and mileage 1000, with explicit null predecessor:

```json
{"interval":{"dueDate":{"state":"value","value":"2020-01-01T00:00:00.123456+00:00"},"dueMileage":{"state":"value","value":"f64:408f400000000000"}},"lineage":{"historyAnchor":null}}
```

For independently excluded date and proven missing mileage:

```json
{"interval":{"dueDate":{"state":"excluded"},"dueMileage":{"state":"absent"}},"lineage":{}}
```

These are normative schema fragments, not executed serializer fixtures or full-envelope digests. The fixed `state` strings distinguish absence/null/exclusion/value without JSON omission tricks. An ordinary source string resembling `f64:...` is not admitted as a mileage number.

## 8. Failure-safe boundary

Deny future canonicalization/reuse when:

- required dependency/absence/independence or lineage proof is unavailable;
- a consumed value fails the closed admission/exactness rules;
- whole current execution/input proof is incomplete or failed;
- retained lineage has unsupported representation or unproved substitution;
- a projected container/cell is missing, null, malformed or has extra keys;
- caller and encoder disagree about schema/source boundary/version.

Never manufacture UNKNOWN, use default null/zero/epoch, repair a date, infer from latest snapshot/result/score, or use the old broad fingerprint as proof. Denial belongs to future identity eligibility only: frozen calculation, error behavior, evidence loading and current historical persistence remain unchanged.

## 9. Cross-runtime and schema version

This projection is part of **identityFormat `health-v9-option-b-1`**, not a separate versioned sub-schema and not a new format. It finishes the not-yet-implemented container contract. calculationVersion remains `9.0.0`.

Node's future trusted admission adapter supplies the fully classified object and ordered enclosing material. Python receives the same typed admitted structure, including lossless numeric cells; it does not classify raw metadata, rerun scheduling or decode DB timestamps independently.

Both runtimes encode the exact fixed schema with the already-approved JSON/UTF-8, f64, key-order and array rules. Domain separation remains the existing RAHAL/NUL/HEALTH-SNAPSHOT-IDENTITY/NUL/format/NUL prefix before the full envelope bytes. No metadata-only digest or new prefix is introduced.

The settled path-specific timestamp policy is unchanged. DateAnchor value is an exact admitted raw string; no new generic date normalization. A later incompatible schema change cannot silently reuse this format label.

## 10. Historical implications

Original metadata—including null/absence, opaque roots, contradictions and resetPolicy—remains preserved as stored. Mapping distinct roots to M does not rewrite them or explain their original semantics.

Old snapshots/fingerprints remain immutable; no migration, backfill, bridge, latest-row/score fallback or implied cross-format equivalence. New current admitted-material equality is separate from historical proof.

## 11. Verification and changed files

Source and prior-policy consistency inspection completed. No tests/typecheck required or run in this documentation-only gate. Checked document whitespace and all five protected files against HEAD and these SHA-256 values:

| File | SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Created this report and updated the existing identity-policy memory pointer. No code, tests, serializer, schema, SQL or production files changed.

## 12. Final gate decision

**PASS with the exact schema in §2.**

The admitted metadata container is a required explicit object with required anchor-state cells and an explicit lineage object. Proven absence, retained null, retained value and independently excluded content have distinct structures. Raw container shape is not an identity dimension.

No field/state remains ambiguous within this container-schema gate. No production implementation is authorized by this gate. Do not proceed to serializer implementation, activation, lookup/concurrency or H5/H6/H7/H8. Stop here.