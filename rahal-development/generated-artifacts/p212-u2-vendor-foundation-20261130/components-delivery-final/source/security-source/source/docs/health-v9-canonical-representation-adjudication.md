# Health V9 — Canonical Representation Adjudication

**CANONICAL REPRESENTATION ADJUDICATION: BLOCKED**

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-closure-sequence-_1791013087824.txt`.

This document continues, rather than replaces, `docs/health-v9-snapshot-identity-implementation-design.md` and `docs/health-v9-snapshot-identity-canonical-representation-adjudication.md`. Their descriptions of existing behavior and historical fixture results remain evidence. Superseding representation decisions and remaining blockers are explicitly identified below.

All user-listed closed gates remain closed. In particular, the metadata unknown-shape policy and dueDate Policy C are not reopened. Arbitrary historical JSON is not required to become known before quarantine can apply.

The original metadata inventory blocker is resolved as a known-path inventory plus an explicit unknown-path policy, not a claim to enumerate all deployed rows. The cross-runtime producer choice is resolved in favor of server-provided ordered material. A source timestamp-fidelity decision remains unresolved; therefore no complete canonical format, implementation or broader closure PASS is issued.

## 2. Existing implementation evidence

Reference aliases:

| Alias | Source |
|---|---|
| A | `artifacts/api-server/src/routes/healthIntelligence.ts` |
| L | `artifacts/api-server/src/routes/maintenance.ts` |
| M | `artifacts/api-server/src/lib/maintenanceEngine.ts` |
| V | `artifacts/api-server/src/lib/healthEngine.ts` |
| DB | `lib/db/src/schema/rahal.ts` |

Current path:

1. A:80–101 loads saved-context maintenance, ownership and current mileage; calls M with actual asOf and selected calculationHistory.
2. A:104–148 builds evidence, active-history warnings and uncertainty, then complete V9 arguments. History selection is bounded and ordered; verification and item category mappings are actual dependencies.
3. A:149–159 constructs the fingerprint object: motorcycle revision/raw mileage, ownership epoch/start, maintenance excluding root asOf, ordered safeEvidence, ordered safeHistory, calculationVersion and time bucket.
4. A:47 applies `JSON.stringify`, then SHA-256, output lowercase hex. Node's update string encoding is UTF-8. Object insertion order, JS property enumeration and JSON omission/conversion behavior affect bytes.
5. A:167–170 queries motorcycle + ownership epoch + calculation version + fingerprint. A:176–196 preserves final owner/access/epoch locking, then exact reuse.
6. A:197–204 inserts the fingerprint and result, or retrieves the uniqueness winner; only a new row receives new category rows.
7. `lib/db/migrations/0012_phase9_health_snapshots.sql:1–24,44–48` defines text fingerprint, motorcycle/version/fingerprint uniqueness and immutable rows. Existing ownership columns/access checks remain additional boundaries.

No canonical Option B encoder is used in this route. The separate `canonicalHealthInputManifest.ts` and associated research/manifest tooling have other contracts, including timestamp normalization. No call from A/L to that module was found. Its existence does not authorize importing its semantics into frozen V9 identity.

Current JSON behavior: Date → ISO milliseconds; undefined object members omitted; undefined array members → null; -0 → 0; NaN/Infinity → null; arrays retain order. JSONB object enumeration is not a stable insertion-order identity contract.

## 3. Identity material inventory

Classification here follows this brief: **R** relevant identity input; **D** derived identity material; **H** historical/context-only; **P** provenance/evidence; **U** unresolved. Older reports sometimes used P for *presentation*: that older label is not silently reused with its new meaning here.

The following tables enumerate the currently constructed known surface. “Retain” refers to the proposed identity projection, not an implementation. H retention in historical records is separate from membership in canonical identity. Provenance can be retained even when it does not change scores.

| Path / exhaustive members at that path | Class and disposition |
|---|---|
| root motorcycleId | R scope, explicit in proposed envelope; currently implicit in SQL/query scope |
| identityFormat | D representation discriminator, new proposed envelope member |
| calculationVersion | R, actual `9.0.0`, never replaced with format version |
| motorcycle.revision | H command/sync context; excluded by approved Option B, unchanged operationally |
| motorcycle.currentMileage | R, exact DB numeric source plus unchanged derived calculator mileage |
| ownership.epoch | R scope/access boundary |
| ownership.startedAt | R; source precision boundary U in §5 |
| utcTimeBucket | D/R, existing floor(asOf ms / 900000) × 900000; full asOf still reaches V9 |
| maintenance.asOf | H evaluation context; already excluded from current hash |
| maintenance.status, knowledgeStatus, currentMileage | D/R, retain |
| maintenance.items, nextMaintenance | D/R containers; retain sequence and repeated nextMaintenance projection |
| maintenance.breakIn.active, endpointMileage, eventKey | D/R, retain presence and current values |
| maintenance.warningThresholds | D/R ordered numeric list |
| maintenance.history | R/P ordered calculation-history projection, not unrestricted general service history |
| maintenance.conflicts[].conflictId, factId, conflictingFactId, conflictType, status | R/P, retain ordered conflicts |
| maintenance.discrepancies[].ruleKey, factId, conflictingFactId, sourceId, conflictingSourceId, sourceVersionId, conflictingSourceVersionId, type | R/P, retain |
| each item.ruleId, ruleKey, eventKey, item.key, item.label, action, serviceGroup, status | R/D; retain. Label/group affect category meaning, not just presentation |
| each item.dueMileage, dueDate, remainingKm, remainingDays, warningThreshold, timeWarningThresholdDays, dueBasis, nextBy | D/R; retain exact admitted derived values |
| each item.breakIn, oneTime, severeUseApplied, supportedSevereUseConditions | D/R; retain including ordered list |
| each item.provenance.factId, sourceId, sourceVersionId, sourceChunkId, verificationState | P/R; retain source lineage, including the closed sourceChunkId distinction |
| each item.provenance.applicability.manufacturer, model, modelYear, engineSize, variant, market, language | R/P; retain saved tuple, literal UNKNOWN and optional-state distinctions |
| additional runtime keys in provenance.applicability | U meaning; raw JSONB passes through L:99–104/M:200–202. No wildcard canonical membership; preserve historical source, require independent-input proof for quarantine or deny generation |
| each item.provenance.sourceTitle | H descriptive caption; excluded under closed leaf decision |
| history/lastCompletion.id, ruleId, ruleKey, eventKey, completedMileage, completedAt, verification | R/P; retain. completedAt has mixed source representations (§5) |
| history/lastCompletion.performedWork | H annotation; exclude identity, retain source record |
| raw completion provenance/evidenceTier | P/H source record; not emitted in calculationHistory, not new V9 identity fields |
| history/lastCompletion.occurrenceSummary.legacyCount, numericCount, numericDistinct, numericMin, numericMax, malformedCount, duplicateCount | D/R; retain counts/bounds and absent optional extrema |
| history/lastCompletion.calculationMetadata | Path-specific §4 projection; no wholesale arbitrary JSON hashing |
| safeEvidence[].id, sourceKey, category, provenance, health, recordedAt, recordedMileage | R/P/D; retain exact selected ordered projection |
| safeHistory[] | R ordered active event-type strings including duplicates, not merely DAMAGE/INCIDENT |

Evidence mileageRelevant/positive/negative/warning/missing, V9 warnings/conflicts/uncertaintyEvents and actual asOf are calculation inputs or derivations, not independent additions to the proposed envelope. Keep the frozen adapter derivation. Other table columns, profile/photo/storage/entitlement data, result scores, snapshot IDs and returned DTO context are not added.

M:32–111 defines the completion/item/result surface; L:135–204 constructs calculation history; A:104–159 defines evidence and hash membership. Unknown future additions to the **admitted projection** require classification; independent metadata remainder follows quarantine instead of automatically blocking.

The applicability catch-all is necessary even though the TS tuple names seven members: L filters those known members and M:157–158 compares the context keys, while provenance carries the original JSON object. This is a possible runtime surface, not a finding of additional deployed keys. In contrast, M:160–197 checks rule/item keys and reconstructs the known item shape. Raw fact interval/severe-use settings affect derived items but are not independently appended to the hash.

## 4. calculationMetadata complete inventory

The runtime domain is unconstrained JSONB, not a closed TS object. Exhaustiveness means every known writer/declaration leaf below plus a catch-all for arbitrary keys/types; it cannot mean an exhaustive historical key census.

Sources: M:45 declares only interval anchors/resetPolicy; L:403 emits the larger object; `maintenanceCommand.ts:106,127` accepts unknown and stores it. DB:788 provides JSONB. L:135–204 preserves values into selected anchors; M:320–340 consumes only interval anchors directly. A sees derived items and includes broad pass-through hash material, not direct metadata V9 arguments.

Origin inventory from the established metadata report remains applicable: actual completion constructor emits known object; command replay preserves it; general garage/import/sync and receipt completion paths omit metadata or exclude it from writable fields; seed omits it and backup/restore preserves rows. Existing fixtures demonstrate interval-only, partial and malformed shapes. No claim is made that synthetic malformed shapes occurred in deployed production.

Columns A–F answer the requested questions: **A** changes complete V9 inputs; **B** can change result; **C** broad fingerprint / proposed identity; **D** historical-context only; **E** provenance/evidence; **F** unknown/opaque. Results are causal possibility, not a guarantee every variation changes a score. `N/N` means established non-consumption when other admitted inputs are fixed.

| Leaf: known writer type (other JSON types remain possible in storage) | A/B | C broad / proposed | D/E/F | Classification/treatment |
|---|---|---|---|---|
| factId: string | N/N | yes / proven duplicate only | no/yes/no | D; actual writer copies ruleId. Unattributed contradiction quarantined, not repaired |
| sourceId: string | N/N | yes / preserve original lineage distinction | no/yes/no | P with historical role; no verification upgrade |
| sourceVersionId: string | N/N | yes / preserve original source revision | no/yes/no | P; do not reconstruct from current rule |
| sourceChunkId: string/null | N/N | yes / preserve established source-evidence locator | no/yes/no | P/H historical role; closed lineage decision retained |
| ruleKey: string | N/N | yes / proven duplicate only | no/yes/no | D for writer relationship; contradictory copy Q treatment |
| workshopId: string/null | N/N | yes / historical association only, not authority | yes/association/no | H; retain raw history, no new verification input |
| historyAnchor: prior ID/null | N/N | yes / preserve predecessor lineage distinction | no/yes/no | P/H original predecessor, not today's latest record |
| currentMileage: number | N/N | yes / excluded independent effect | yes/no/no | H, closed audit-context decision |
| currentDate: ISO string | N/N | yes / excluded independent effect | yes/no/no | H, closed audit-context decision |
| completionDate: ISO string | N/N | yes / duplicate only with proof | no/yes/no | D same writer Date as outer completedAt; raw copy cannot cure upstream timestamp loss |
| interval: object | depends/depends | yes / consumed children only | mixed/mixed/possible | R container; no automatic admission of arbitrary descendants |
| interval.dueMileage: integer, optional/null declaration | Y/possible | yes / retain required anchor/outcome | no/no/invalid types possible | R; no number-string coercion, exact-value proof required |
| interval.dueDate: ISO string, optional/null declaration | Y/possible or failure | yes / admitted date or known absence only | no/no/unsupported types possible | R; closed Policy C applies |
| interval.basis: enum string, optional/null | N/N | yes / proven derived duplicate only | original-context/no/no | D in known writer; original semantics not current override |
| severeUseConditions: string[] | N/N | yes / original command context, no independent new present condition | yes/context/no | H; keep original history, not current severe-use override |
| severeUseApplied: boolean | N/N | yes / proven derivation only | original-context/no/no | D original rule/conditions result, not an override |
| warningThreshold: number when emitted, optional/null declaration | N/N | yes / excluded independent effect | yes/no/no | H, closed audit-context decision |
| output: object | N/N for known children | yes / child-specific | mixed/no/possible | Container; unknown siblings Q if independence established |
| output.status: string | N/N | yes / excluded independent effect | yes/no/no | H, closed command-context decision |
| output.eventKey: string | N/N | yes / proven duplicate only | no/yes/no | D writer copy; outer occurrence identity stays authoritative |
| resetPolicy: declared string/null, not emitted by current writer | N/N | yes when present / no independent authority | unproved/unproved/yes | U semantic meaning, approved Q treatment; no reopening |
| Any unknown root/interval/output sibling or nested remainder | N/N only with read-path independence proved | yes / no unknown authority | unknown/unknown/yes | U meaning, Q treatment; without independence, deny canonicalization |
| Root SQL NULL/absent metadata, empty/partial/non-object forms | depends/possible | yes or omitted / retain established required-anchor outcomes only | unknown/unknown/possible | Distinguish known missing structure from opaque historical remainder; no blanket equivalence |
| Compound value on consumed dueDate path | may change/fail | yes on successful current execution / ineligible | no/no/unsupported | Closed Policy C rejects; no extraction or conversion |

Known provenance/history retention above follows the earlier report's source/history identity explanation (§9), not broad hash membership. H audit/context values remain stored but are not independent new identity dimensions. D exclusion requires its relationship to be established; arbitrary contradictory legacy copies are not assumed redundant.

Unknown types at a **consumed** dependency cannot be hidden by declaring a root object Q. At independent siblings, preservation does not grant authority. All historical raw values remain untouched. The policies resolve unknown semantics through isolation; they do not turn U into “proven irrelevant.”

## 5. Timestamp representation

The source distinction is material:

| Path | Source precision / current representation | Representation decision or blocker |
|---|---|---|
| ownership.startedAt | DB:208 timestamptz, no precision restriction; direct query in A:84–89 → installed pg Date decoder | **U source-fidelity boundary**: decoded milliseconds do not prove original microseconds |
| calculation history/lastCompletion.completedAt | DB:770 timestamptz → L:180–200 JSONB timestamp text | Preserve exact captured text, including offset/fractional digits; do not round to Date milliseconds |
| safeEvidence.recordedAt from completion item | Same JSON-anchor string | Preserve exact source spelling |
| safeEvidence.recordedAt from service query | Same DB column via A:115–120 direct timestamp decoder | **U source-fidelity boundary**, despite originating from the same DB column |
| metadata.interval.dueDate | Current writer ISO milliseconds; JSONB can retain more fractional digits as text | For admitted RFC3339 strings preserve raw spelling and all fractional digits; Policy C rejects invalid/unsupported forms |
| item.dueDate | Derived M:339–362 Date result → ISO string | Preserve exact derived ISO string; do not pretend it retains all source precision |
| utcTimeBucket | Explicit floor in A:143, ISO output A:159 | Already defined millisecond value, preserve existing bucket; not a substitute for source timestamps |
| full asOf / metadata.currentDate / metadata.completionDate | Actual calculation Date / historical audit / potential duplicate | No new full-asOf identity dimension; H/D rules remain |

Read-only installed-driver probe (no DB connection, no writes):

```text
OID 1184: 2020-01-01 00:00:00.123456+00 → Date → 2020-01-01T00:00:00.123Z
OID 1114: 2020-01-01 00:00:00.123456    → Date → 2020-01-01T00:00:00.123Z
OID 3802: {"completed_at":"2020-01-01T00:00:00.123456+00:00"}
          → object retaining the six-digit string
```

`lib/db/src/index.ts:1–14` uses pg/Drizzle without a custom timestamp parser. The probe used `pg-types.getTypeParser` resolved through this project's installed pg dependency. It establishes decoder behavior, not actual historical row contents.

Seconds/milliseconds are representable by current JS Date. PostgreSQL timestamps can carry microseconds; ordinary default timestamp storage is not constrained to writer milliseconds. JSONB strings can preserve nine or more fractional digits even though no current production nanosecond date writer was found. Preserve admitted textual precision rather than inferring nonexistence from the writer.

For source strings, do not collapse `.1`, `.100`, `.100000` or nano fractions into a single spelling. For derived Date values, an adapter can encode the actual captured millisecond value, but **may not label it source-lossless without proof**.

DB timestamp year/range capability exceeds ordinary JS Date/writer forms. No new global year limit is invented. Nonfinite/invalid/unrepresentable dates deny canonicalization. The unresolved issue is where the identity source boundary belongs for DB-derived Date paths, including source values outside the decoder's lossless domain.

**Exact missing decision:** require original timestamp precision for ownership/service evidence and define a lossless source contract, or explicitly establish that their already-decoded millisecond values are the admitted identity inputs. Neither follows from equal V9 recency or the fact the current hash uses Date. This gate does not silently choose one.

## 6. Numeric representation

Select the prior candidate's **schema-directed numeric encoding**, not arbitrary JSON decimal formatting:

- Finite JS numeric identity leaves → JSON string `f64:` plus exactly 16 lowercase big-endian binary64 hex digits. This preserves observed binary value, including -0. No decimal-to-binary recalculation in Python.
- Exact DB motorcycle.currentMileage → `milli-km:` plus signed scale-3 integer coefficient, no leading zeros except zero, no plus sign; compute from exact DB decimal text, never floating multiplication.
- Typed strings are never detected/converted into numbers by appearance. Only the specific DB numeric mileage adapter accepts DB numeric text.
- Nonfinite values are rejected rather than JSON-converted to null. An integer-constrained value outside exact safe-integer proof is rejected, not rounded into eligibility.

| Numeric paths | Actual source / constraints | Treatment |
|---|---|---|
| Raw motorcycle.currentMileage | DB:167 numeric(10,3); installed OID1700 decoder returns `"1000.000"` as string | Exact coefficient `milli-km:1000000`. Storage precision is not a newly invented Health validity range |
| maintenance.currentMileage, completedMileage, evidence.recordedMileage | L:142/199, A:93/120 use Number; completed_mileage DB integer | f64 of actual admitted value; source exactness must be demonstrable |
| dueMileage, remainingKm, remainingDays, endpointMileage, thresholds | M arithmetic/selection, may include signed remaining values/decimal mileage differences | Preserve finite bits; negative remaining values are meaningful, not clamped |
| occurrence counts/min/max | L:172–189 SQL integer casts; occurrence parser bounds text to 1–6 digits | f64 safe integer; absence of min/max stays absent |
| evidence.health | A:107–120,140 produces fixed integer scores | f64; do not add output scores as identity inputs |
| applicability.modelYear when numeric | Existing saved/parser type; no invented range here | Preserve declared numeric type using f64, not a text conversion |
| admitted metadata.interval.dueMileage | Current required-anchor check is Number.isInteger, not text conversion | No numeric-string admission; reject unsupported exactness rather than infer intended integer |

1 and 1.0 are the same JS binary64 value; decimal lexical provenance is not available in those schema-number leaves. -0/+0 remain distinct under the candidate representation because broader equivalence has not been proved. NaN/±Infinity, unsafe integer origins, lost precision or a driver changing the raw decimal source into an unproved float deny generation.

The database numeric bound and integer storage type are evidence about storage, not permission to invent a new range for every derived input. Any discovered value requiring another numeric domain must be adjudicated, never silently rounded.

## 7. Null/absence/empty semantics

For every retained optional identity leaf, absence/null/empty string/empty array/empty object remain distinct **when valid for its declared type**. A distinction rule does not admit type-invalid values.

| Field family | Specific handling |
|---|---|
| Required scope/version/epoch/status/IDs/numeric values | Missing/null or wrong type fails the declared requirement; no default |
| Optional ruleId/ruleKey/eventKey/sourceChunkId and original lineage pointers | Retain actually emitted null versus absence; do not generate empty IDs |
| dueMileage/dueDate, remaining values, thresholds, serviceGroup, optional extrema | Preserve valid optional absence; null only if declared/admitted at that path, not a universal filler |
| metadata dueDate | Null and absent are distinct known missing states; empty string/object/array rejected by Policy C |
| history, conflicts, discrepancies, items, supported conditions, warning thresholds | Preserve omitted optional list versus explicit empty list; null/object is not silently converted to [] |
| nextMaintenance/lastCompletion/occurrenceSummary/breakIn/provenance | Optional missing object distinct from explicit object; empty object is not a valid replacement for required members |
| safeEvidence recordedAt/recordedMileage/sourceKey | Keep source-defined optional presence; no timestamp/mileage default |
| Applicability UNKNOWN | Exact existing literal, not a synonym for missing/null/empty |
| Quarantined/H-only metadata | Preserve raw historical form without adding it to identity merely to encode its emptiness |

Only declared optional absent members may be omitted. Unexpected undefined, array holes, undefined elements, functions, symbols, BigInt, accessors and cycles fail. Do not run generic toJSON/getters to discover a value. Duplicate interchange keys fail rather than last-key-win. These are future representation rules, not changes to current JSON.stringify.

## 8. Object key ordering

Select recursive lexicographic ordering of **known projected keys by unsigned UTF-16 code units**, shortest prefix first; no locale comparison. Known envelope keys are ASCII. Numeric-looking keys follow this rule, not JavaScript's integer-index enumeration.

Object insertion order and JSONB ordering are not semantic identity inputs. Reordering identical key/value associations therefore yields identical candidate object bytes. This applies to nested objects and objects inside arrays. It does not authorize reconstructing historical arrays, collapsing duplicate parse keys or dropping unclassified admitted fields.

The producer must project plain typed data; encoders cannot rely on Node/DB object insertion order. Python's default Unicode/code-point sort is not substituted for the specified comparator if future keys contain non-ASCII. Format changes to the admitted key set require their own compatibility decision.

## 9. Array ordering

Preserve length, duplicates and exact authoritative order for every surviving array:

- maintenance.items and history;
- warningThresholds and supportedSevereUseConditions;
- conflicts and discrepancies;
- safeEvidence and safeHistory.

Historical-only severeUseConditions retains its raw source order in history, not a newly sorted identity array. Unknown metadata arrays are Q remainder or denied consumed values, never silently canonicalized as sets.

Evidence deduplication/selection in V:126–151, bounded ordered SQL in A:115–130/L:135–204 and source/maintenance selection in M:236–273 make generic set normalization unjustified. Even a list whose membership looks set-like is kept in producer order absent equivalence proof. No retained array is declared a set/multiset. Repeated nextMaintenance/history/lastCompletion are not deduplicated.

## 10. String representation

Select UTF-8 without BOM or trailing newline. Preserve scalar content exactly after already-existing loader transformations: no NFC/NFD normalization, trimming, whitespace collapse, case-folding, locale changes or line-ending conversion.

JSON escaping: quote/backslash escaped; use `\b`, `\t`, `\n`, `\f`, `\r` for those controls; remaining U+0000–001F use lowercase four-digit hex escapes; do not escape `/` or other valid Unicode scalars. Reject unpaired UTF-16 surrogates instead of replacing them. Composed/decomposed accents, Arabic, supplementary characters, CRLF/LF and case remain distinct.

Existing verification alias mapping is an adapter fact, not blanket permission to normalize all stored strings. Labels still affect categorization. No owner/client locale may influence key sorting or encoding.

## 11. Date/time canonicalization

**Select raw spelling preservation for admitted source date-time strings.** Admission is not equivalence.

These remain distinct source representations:

```text
2020-01-01T00:00:00.000Z
2020-01-01T03:00:00.000+03:00
```

Their equal instant does not prove the entire source identity distinction disposable. Preserve fractional digits, zero padding and offset spelling exactly when the string is admitted. Do not strip precision because the frozen calculator currently ignores it.

This explicitly supersedes the earlier **candidate** UTC-normalization rule for raw source strings; it does not reopen dueDate admission. Date-only remains rejected for consumed metadata dueDate. No other date-like field is typed by its name.

For values *defined by the producer as derived millisecond instants*, such as the bucket and computed item date, preserve the producer's existing ISO representation. That does not recover lost DB precision. The DB-derived Date path remains blocked under §5.

The previous literal fixture that maps an offset timestamp and UTC timestamp to one hand-written fragment proves only that equal supplied bytes hash equally. It is not conformance evidence for this raw-source spelling rule and must not be cited as such.

## 12. Versioned identity encoding

Retain the proposed envelope and choose `identityFormat: "health-v9-option-b-1"` **inside it**, separately from `calculationVersion: "9.0.0"`. The format label binds projection, scalar adapters, ordering and byte rules, not the scientific algorithm alone.

The label is reserved pending resolution of §19, not an activated immutable production format. Future incompatible projection/encoding changes require a different format identifier; readers must not reinterpret bytes under a new rule while retaining an old label.

No new schema field or API value is created now. Stored digest prefix/column rollout remains implementation-design work; preimage separation is specified independently.

## 13. Domain separation

Selected future preimage structure:

```text
UTF-8("RAHAL") || 0x00 ||
UTF-8("HEALTH-SNAPSHOT-IDENTITY") || 0x00 ||
UTF-8("health-v9-option-b-1") || 0x00 ||
canonical JSON envelope bytes
```

The in-body identityFormat must match the domain label. Digest remains SHA-256; textual digest is lowercase 64-hex. Domain bytes distinguish this namespace from maintenance, generic motorcycle revision, Passport and other fingerprints even if their payloads happen to look alike.

This prevents ambiguous cross-domain preimage construction under the contract; it is not mathematical proof that SHA-256 collisions cannot exist, and not authorization. Different formats get different domain labels as well as different envelope markers.

## 14. Cross-runtime determinism

Select **server-provided already-ordered, typed identity material plus a shared encoding contract**. Node/Python consumers may independently encode that same captured material; they must not independently query/recalculate/re-sort database state.

Why: M source selection uses localeCompare; SQL ordering/bounds and producer transformations precede encoding. Sorting object keys cannot make independently reconstructed arrays identical. Server ordering preserves the frozen calculation instead of redesigning it.

The interchange must preserve type/presence provenance: binary64 values travel losslessly (e.g. declared bit cells), DB decimal coefficient stays exact text, timestamps retain their declared source form. Ordinary JSON-number transport cannot preserve -0 or certify unsafe integer origin. The future interchange layout must follow the selected path types, not Python's inferred number/string types.

Guarantee scope: same complete admitted **captured ordered identity** → same bytes → same digest. No claim that two runtime stacks independently reproduce the same selected material from all identical database states. Distinct semantic input is not intentionally collapsed; hash collision resistance is not absolute uniqueness.

The timestamp source-fidelity blocker prevents asserting this guarantee for every real Health state today.

## 15. Golden fixture specification

Future fixtures must contain: stable fixture ID; schema/format/domain; typed semantic input with explicit presence; producer order; expected admission/failure; expected projected representation; exact UTF-8 hex or base64; expected SHA-256; expected equal/distinct relationships and their semantic justification.

Failure fixtures record no bytes/digest, not a digest of a fallback error/default. Literal numeric bit strings must not be confused with ordinary user strings: schema paths supply type.

| Required group | Minimum vectors |
|---|---|
| Objects | Simple/nested object, reversed insertion, nested numeric-looking keys, objects inside arrays |
| Arrays | Same/reversed order, duplicates, empty and nested arrays; no implicit set equality |
| Presence | Optional absence/null/empty string/list/object, missing mandatory value, explicit UNKNOWN, undefined/hole rejection |
| Numbers | 1/1.0 equal binary value; 1.5; ±0 distinct; negative remaining distance; subnormal/large finite bits; unsafe integer origin, NaN/Infinity rejection |
| Exact mileage | Raw scale-3 text/coefficient equivalence, non-scale-3 source rejection, float transport losing precision |
| Time | Derived milliseconds versus source micro/nano fractions, precision-spelling differences, UTC/offset source strings distinct, absent/null, invalid/date-only dueDate denial |
| Date source boundary | Ownership/direct-service precision-loss witnesses; expected outcome pending §19, never guessed ms equality |
| Strings | Arabic, composed/decomposed, supplementary scalar, quotes/backslash/slash, controls, CRLF/LF, unpaired-surrogate rejection |
| Versions/domains | Same payload different domain/version/calculationVersion; mismatched format header/body rejection |
| Whole envelope | Full producer-captured ordered material, every retained field mutated individually, provenance/source lineage and identity/access scope changes |
| Repeat/cross-runtime | Node and Python independently verify every expected byte/digest across repeated runs, not only hash one supplied literal |

No new fixture or encoder is implemented here. Prior `canonicalRepresentationFixtures.test.ts` had 3 passing tests/22 literal fragments, not a full serializer; its draft domain and UTC-equivalence fragment are not final-format conformance.

## 16. Legacy compatibility

Legacy fingerprints are immutable SHA-256 of the old insertion-ordered, revision-inclusive object. New domain/format bytes are not equivalent simply because the hash algorithm remains SHA-256.

No latest-row, score/result, broad-hash or timestamp fallback; no automatic migration or synthetic proof. Equal admitted dueDate instants do not bridge identities. Existing historical reads/access and Passport presentation stay unchanged.

Future reuse of a legacy row would need trusted original complete input material, original writer/format interpretation, source precision/presence/provenance/order, scope/version/time/ownership boundaries and current access proof. It must show equivalence to the entire approved new identity, including distinctions omitted by the old hash if any. Current profile reconstruction and output JSON cannot supply missing original evidence.

No bridge is designed or implemented. Under Historical Quarantine, absent proof means no legacy equivalence claim, not deletion of the old row or automatic denial of independently proven new identity.

## 17. Failure-safe rules

| Failure | Required outcome for future canonicalization |
|---|---|
| Unsupported/lost timestamp precision or unresolved source boundary | Deny; no millisecond rounding or fabricated original precision |
| Unsupported number/unsafe conversion/nonfinite value | Deny; no clamp, numeric-string inference or null substitution |
| Unknown independent historical remainder | Preserve Q data; proceed only with complete independent admitted-input proof |
| Unknown consumed dependency, missing required identity dimension or rejected dueDate | Deny; no silent omission, repaired date or healthy/neutral default |
| Node/Python byte/digest mismatch | Deny format activation/use; do not choose one runtime's output by convenience |
| Unknown/mismatched writer-reader identity format | Deny equivalence/reuse under that format; never reinterpret legacy as current |
| Canonical bytes cannot be constructed | No guessed identity/digest or fallback to result/latest snapshot |
| Frozen runtime exception | No stale arguments/result used as proof; existing runtime behavior unchanged |

These deny a **canonical claim**. They do not authorize changes to current V9 errors, insufficient-evidence results, current snapshot persistence or history. Do not revive the superseded assumption that invalid existing inputs must never produce current snapshots.

## 18. Policy options

No ranking is implied:

| Option | Exact representation and implications |
|---|---|
| Native JSON/insertion order/current Date normalization | Mirrors much current behavior; -0/nonfinite and higher-precision collapse remain; independent runtimes need matching insertion/float/date conversion. Preserves arrays but loses distinctions without proof; no legacy migration inference |
| Independent DB-to-canonical recomputation in each runtime | Could share sorted keys/typed scalars, but producer locale/SQL selection/order and timestamps must also be standardized; would require changes outside this gate. Null/absence and arrays need identical projections before bytes |
| Server-ordered material, typed scalars, raw source timestamps | Shared deterministic key/string/number encoding; preserves arrays/presence/source spelling; requires lossless source capture or explicit denial. Different new bytes never rekey legacy history |
| Server-ordered material, normalized instant timestamps | Same structural determinism; explicitly collapses offset/fraction spellings. Requires semantic proof for each timestamp path and precision/year contract, not just Date equality |

Select the third option for the resolved representation subset. It retains the prior design's envelope, SHA-256, typed-number candidate and preservation rules, chooses its server-ordering branch, and replaces only its provisional raw-source UTC normalization.

Neither selected ordering nor raw-string preservation recovers microseconds already lost before the input reaches the encoder.

## 19. Selected policy or blockers

**Resolved:**

- Known full identity surface and metadata catch-all treatment; closed audit/quarantine/admission decisions retained.
- Schema-directed finite binary64/scaled-DB-mileage representation, no guessed numeric conversion.
- Field-specific presence/type rules, no global null/empty equivalence.
- Sorted known object keys; exact server-provided array order/duplicates.
- Exact Unicode scalar preservation and explicit UTF-8/JSON escaping.
- Raw admitted source timestamp spelling/fraction preservation; no implied equal-instant identity.
- Separate reserved identityFormat/calculationVersion, explicit domain preimage.
- Server-authoritative ordered material with shared Node/Python encoding contract.
- Failure-safe denial and immutable legacy/no-bridge relationship.

**Remaining material blocker: timestamp source-fidelity authority for DB-derived Date paths.**

Exact paths: ownership.startedAt and service-query safeEvidence[].recordedAt. The installed decoder discards PostgreSQL submillisecond information; JSON-anchor completedAt/recordedAt retains it. Encoding the Date exactly proves captured milliseconds, not preservation of original source identity. Adding raw precision would change the declared admitted input boundary; discarding it requires an explicit semantic decision. No closed policy establishes that choice.

Associated range issue is the same source contract: source timestamps outside the decoder's lossless/representable domain cannot be mapped to a complete canonical value by guessing. Preserving raw JSON strings solves neither direct timestamp decode nor unavailable original spelling.

**Exact next gate:** *Health V9 — Source Timestamp Fidelity and Admitted Identity Boundary Adjudication*. Decide per affected path whether original DB precision or the captured frozen millisecond value is authoritative for identity; define required proof/capture and treatment outside the supported range, without modifying V9. Do not reopen dueDate format admission or implement a serializer as part of that decision.

The complete format remains unapproved until this is resolved. The reserved identifier must not be activated for a partly specified identity.

## 20. Future implementation boundary

Only this report and a durable policy-memory pointer are changed. No production/test files, fixtures, parser, schema, migration, serializer, fingerprint, lookup, mobile, Passport, history, regional or commercial behavior is changed.

No broad tests or typecheck were run for this documentation gate. Focused verification: source inspections and one disposable **installed-driver parser probe** (four OIDs, no DB connection/write). Prior tests are cited as prior results only. No new cross-runtime encoder conformance is claimed.

Documentation checks: exactly 21 numbered sections, clean diff, protected bytes equal HEAD. Verified SHA-256:

| File | SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

## 21. Final gate decision

**CANONICAL REPRESENTATION ADJUDICATION: BLOCKED**

Resolved representation rules are listed in §19. The precise outstanding decision is source timestamp fidelity for the DB-derived ownership and direct service-evidence paths, including lossless range handling. Prior metadata/quarantine/dueDate gates are not reopened.

No implementation, migration, legacy proof bridge, canonical implementation or Health final closure follows. Stop after this gate.