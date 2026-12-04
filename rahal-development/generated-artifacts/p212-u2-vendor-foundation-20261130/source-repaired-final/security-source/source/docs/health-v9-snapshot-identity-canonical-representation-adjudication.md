# Health V9 — Canonical Representation Adjudication

**CANONICAL REPRESENTATION ADJUDICATION: BLOCKED**

Metadata-only reference (2026-10-03): [calculationMetadata adjudication](health-v9-calculation-metadata-adjudication.md) is BLOCKED on named audit-context leaves, declared-but-unwritten resetPolicy and opaque/unversioned historical shapes. It traces current writers/readers and reports 27 passing characterization tests. This does not reopen the closed leaf adjudication or address timestamp/order blockers; the report below is otherwise unchanged.

## 1. Scope

Design/policy only, 2026-10-03, under `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-Snapshot-Identity_1791009657497.txt`. Option B and the maintenance leaf adjudication remain approved/closed. Nothing here reopens their decisions or changes current V9.

This report specifies a deterministic **candidate representation**, identifies where a complete approved projection cannot yet be established, and supplies literal non-production conformance fixtures. It does not implement a serializer. Passing finite byte/digest fixtures is not proof that every real Health state has an agreed canonical projection.

## 2. Current repository behavior

Citation key used throughout; each proposed rule below identifies its current source and compatibility delta:

| Ref | Exact path/lines and observed behavior |
|---|---|
| H | `artifacts/api-server/src/routes/healthIntelligence.ts:47,80–159`: SHA-256 over JSON.stringify; actual calculator receives evidence/currentMileage/asOf/conflicts/warnings/uncertainty; fingerprint additionally includes broad maintenance, revision, ownership, time/version |
| P | `artifacts/api-server/src/routes/healthIntelligence.ts:167–207`: exact fingerprint lookup and owner-locked epoch/access checks, then insert |
| L | `artifacts/api-server/src/routes/maintenance.ts:77–107,135–204`: fact and history projections; numeric conversion; calculation-history JSON anchors pass calculation_metadata through unchanged |
| W | `artifacts/api-server/src/routes/maintenance.ts:395–414`: actual completion writer stores a larger metadata object than the maintenance type describes |
| M | `artifacts/api-server/src/lib/maintenanceEngine.ts:32–111`: typed completion, provenance, item and result shape |
| T | `artifacts/api-server/src/lib/maintenanceEngine.ts:138–155,210–223,322–339,360–374`: Date parsing, UTC calculations, insufficient-context behavior, due-date ISO emission, result assembly |
| O | `artifacts/api-server/src/lib/maintenanceEngine.ts:236–273`: source precedence and localeCompare-based ordering; rule disagreement compares JSON.stringify |
| V | `artifacts/api-server/src/lib/healthEngine.ts:43–67,96–109,126–151`: actual input fields; Date/Number arithmetic and order-sensitive evidence grouping |
| DB | `lib/db/src/schema/rahal.ts:167,208,769–791`: current mileage numeric(10,3), ownership timestamp, completion integer mileage, timestamp and JSON metadata |
| U | `lib/db/migrations/0012_phase9_health_snapshots.sql:1–24,44–48`: text fingerprint, motorcycle/version/fingerprint unique key, immutable rows |
| R | `lib/history-sync/src/index.ts:203–211`: independent sorted-key JSON request fingerprint utility |
| R2 | `artifacts/api-server/src/lib/candidateModelFramework.ts:24–50`: research JSON validation and sorted-object serialization; `componentProfileContract.ts:93–104` uses that separate contract |
| C | `artifacts/rahal/lib/healthPhase9.ts:18–46,64–71`; `artifacts/rahal/context/HealthContext.tsx:66–169`: motorcycle-scoped client caching, refresh/recalculate/history; no Health fingerprint computation |

Current JSON.stringify is not a canonical encoding: object insertion order matters (apart from JavaScript integer-index enumeration); undefined object members disappear, undefined array entries become null, -0 becomes 0 and nonfinite numbers become null. Date objects serialize through toJSON/toISOString; timestamp strings remain strings unchanged. Finite JS numbers use binary64-to-decimal formatting. No explicit identity-format domain is present in H.

The existing research/history utilities are not selected for reuse: they do not define this Health projection or its numeric/timestamp compatibility boundary. Finding a sorted-key utility is not proof that adopting its semantics is safe.

Existing tests inspected: `artifacts/api-server/src/test/maintenanceIdentityLeaves.integration.test.ts` and its 16-pair manifest, plus Health calculation tests in `artifacts/api-server/src/lib/healthEngine.test.ts`. The existing manifest confirms raw bike mileage `"1000.000"` versus maintenance/calculator mileage `1000`. It does not supply a populated authoritative completion metadata example.

## 3. Canonical field inventory

Retain existing ordered structures unless expressly excluded by the closed leaf decision. This is the exact candidate inventory for the **known typed surface**, not a claim that the type exhausts runtime objects:

| Path | Surviving fields |
|---|---|
| Root | motorcycleId (explicit scope), calculationVersion, ownership, utcTimeBucket, motorcycle.currentMileage, maintenance, safeEvidence, safeHistory |
| ownership | epoch, startedAt |
| maintenance | status, knowledgeStatus, currentMileage, items, nextMaintenance, breakIn, warningThresholds, history, conflicts, discrepancies; exclude root asOf |
| maintenance.breakIn | active, endpointMileage, eventKey |
| Every item, including nextMaintenance | ruleId, ruleKey, eventKey, item.key, item.label, action, serviceGroup, status, dueMileage, dueDate, remainingKm, remainingDays, warningThreshold, timeWarningThresholdDays, dueBasis, nextBy, breakIn, oneTime, severeUseApplied, supportedSevereUseConditions, provenance, lastCompletion |
| Item provenance | factId, sourceId, sourceVersionId, sourceChunkId, verificationState, applicability; exclude sourceTitle |
| applicability | manufacturer, model, modelYear, engineSize, variant, market, language |
| Every history/lastCompletion entry | id, ruleId, ruleKey, eventKey, completedMileage, completedAt, verification, calculationMetadata, occurrenceSummary; exclude performedWork; do not introduce raw provenance/evidenceTier |
| occurrenceSummary | legacyCount, numericCount, numericDistinct, numericMin, numericMax, malformedCount, duplicateCount |
| conflicts | conflictId, factId, conflictingFactId, conflictType, status |
| discrepancies | ruleKey, factId, conflictingFactId, sourceId, conflictingSourceId, sourceVersionId, conflictingSourceVersionId, type |
| safeEvidence entries | id, sourceKey, category, provenance, health, recordedAt, recordedMileage |
| safeHistory | Existing ordered active event-type strings |

No generic revision, sourceTitle, performedWork, raw completion provenance/tier, profile/photo field or result score is introduced. Keep derived evidence construction unchanged; mileageRelevant/factor codes remain derivations under the frozen adapter, not newly appended fields (H). Optional members remain optional, not populated with defaults. Repeated nextMaintenance/history/lastCompletion structures are not silently deduplicated.

**Unresolved runtime boundary:** M:45 describes metadata as interval.dueMileage/dueDate and resetPolicy. W:403 actually writes:

`factId, sourceId, sourceVersionId, sourceChunkId, ruleKey, workshopId, historyAnchor, currentMileage, currentDate, completionDate, interval.{dueMileage,dueDate,basis}, severeUseConditions, severeUseApplied, warningThreshold, output.{status,eventKey}`.

L:199–200 and T:219 preserve the entire JSON object; the prior inventory did not adjudicate all those leaves. They include source/history identity as well as command-time context. Discarding unknown keys would silently remove existing identity material; treating every key as canonical would repeat the over-broad hashing problem. A static TypeScript type is not evidence that stored JSON cannot contain additional keys. This is **blocker 1**. The closed decisions about sourceTitle/work/provenance/tier remain unchanged.

## 4. Representation rules

“New policy” means a candidate proposed by this gate, not existing implementation or authorization to deploy. These rules do not alter calculator arguments.

| Value/rule | Current behavior / source | Proposed candidate representation | Compatibility risk / status |
|---|---|---|---|
| Optional absence | JSON omission; M optional fields, H hash | Omit only declared optional absent members | New policy; must distinguish unexpected undefined from intended absence |
| Explicit null | Retained by JSON, M nullable fields | JSON `null`, distinct from omission | Existing distinction retained |
| Empty string/array/object | Retained by H JSON | `""`, `[]`, `{}` respectively, each distinct from omission/null | Existing distinction retained; do not supply empties as defaults |
| Boolean | H/M booleans | JSON `true`/`false`, no coercion | Existing value semantics retained |
| Numeric JS leaves | L Number conversions, T/V arithmetic | Schema-number leaf represented as string `f64:` + 16 lowercase hexadecimal IEEE-754 binary64 big-endian bits | New policy; different bytes, exact observed numeric value preserved |
| Raw DB motorcycle mileage | DB numeric(10,3), H raw value | Separate exact scale-3 decimal coefficient string; see §5 | New policy; raw string spelling no longer identity; source/driver contract must be explicit |
| Instants/dates | T Date + ISO output; L raw JSON timestamp strings | Already millisecond-valued instants: UTC ISO with exactly 3 fractional digits; date-only remains a separate declared type | New policy; submillisecond strings require decision, not truncation |
| Enums/IDs | M/H strings | Exact case-sensitive strings, no alias normalization | Existing meaningful differences retained; mapped equivalence is not blanket raw-string equivalence |
| Keys | H insertion order; R/R2 sorted keys elsewhere | Recursively sort declared object keys by lexicographic unsigned UTF-16 code units; prefix first | New policy; order changes bytes; unknown keys block projection |
| Arrays | H/L/O/V preserve or produce ordered lists | Keep order, duplicates and length exactly | Existing semantics retained; sorting upstream differs across runtimes |
| Strings/Unicode | H JSON string encoding | Valid Unicode scalar strings, no normalization; exact escaping/UTF-8 in §9 | New policy for invalid surrogates; reject rather than silently repair |
| Domain/version | H has calculationVersion only | Separate fixed domain + identity-format label, §10 | New policy, not a calculation-version bump |
| Digest | H:47 SHA-256 | SHA-256 of exact candidate bytes, §11 | Algorithm retained, preimage changes |

Missing mandatory member, unexpected leaf, unsupported value or opaque unclassified metadata stops canonical identity generation. No fallback to JSON.stringify of an arbitrary object.

## 5. Number policy

**Candidate decision:** do not use decimal rendering of JS floats as the cross-language numeric encoding. Use fixed-width binary64 bit strings for schema-declared numeric leaves. Examples: 1 and 1.0 both `f64:3ff0000000000000`; 1.5 → `f64:3ff8000000000000`; positive zero → `f64:0000000000000000`; negative zero → `f64:8000000000000000`.

This deliberately preserves -0 rather than silently copying JSON.stringify's collapse. Reject NaN and infinities. For integer-constrained leaves, require an exact safe integer; do not accept an already-rounded “integer” beyond ±(2^53−1). Noninteger finite values retain their binary64 bits, including subnormals. No rounding, clamping or locale decimal formatting. Value 9007199254740991 has bits `433fffffffffffff`; that is an encoding fixture, not a valid motorcycle mileage assertion. Numeric strings remain strings unless a specific schema path says otherwise.

For **raw motorcycle.currentMileage only**, DB supplies scale-3 exact decimal mileage. Proposed coefficient representation: string `milli-km:` followed by a canonical signed base-10 integer coefficient, no leading zeros except zero, no plus sign; e.g. `"1000.000"` → `"milli-km:1000000"`. Equivalent exact scale-3 spellings denote the same coefficient; do not compute it through floating-point multiplication. Require the exact DB decimal value, reject unsupported precision rather than round. Database numeric zero has no retained signed-zero distinction. This does not replace the Number passed to maintenance/V9.

Native JSON numbers were considered but require an exact shared binary64 decimal algorithm and collapse -0. Fixed decimal text/scaled integers work for known DB mileage, not arbitrary derived floating values. The mixed **schema-directed** policy avoids guessing types from strings. It cannot be finalized for opaque calculationMetadata until blocker 1 is resolved. DB raw-string representation is evidenced by the existing manifest; no custom numeric parser was found in the inspected db/server TypeScript search, which is not a universal guarantee for future drivers.

Source: H, L:142/199, DB, T, V. New representation decisions, not implementation behavior.

## 6. Timestamp/date policy

Current Date-valued ownership/asOf and computed dueDate serialize to UTC millisecond ISO strings (H/T). The JSON anchor uses PostgreSQL timestamp-to-JSON text (L:180–200); that can retain precision beyond JavaScript Date. V9 recency converts such strings through Date, but the broad maintenance hash preserves the original string. Equal recency is not proof that discarding its extra precision is safe.

Candidate rule for **already millisecond-defined instants**: exact `YYYY-MM-DDTHH:mm:ss.sssZ` for years 0000–9999; validate calendar and timezone, normalize explicit offsets by exact instant, never host-local timezone. No Date.parse-based permissive guessing of arbitrary text. Expanded-year and submillisecond source strings are **not assigned a lossy fallback**.

Date-only values, if explicitly admitted, use valid Gregorian `YYYY-MM-DD` without timezone conversion. Current computed dueDate is an instant, despite its name (T:362), and must not be truncated to date-only. Unknown date-like metadata strings cannot be typed by field-name guesses.

**Blocker 2:** decide the exact raw timestamp precision/year domain for JSON-anchor completions and metadata. Either preserve all admitted precision with a specified lossless format or establish a narrower justified admission contract; do not round/truncate source identity to satisfy the candidate millisecond form.

**The UTC 15-minute bucket stays exactly:** floor(asOf epoch milliseconds / 900000) × 900000. Encode that millisecond instant in the candidate UTC form. Actual full asOf still reaches the frozen calculator; root maintenance.asOf remains excluded. Ownership and stored completion times are not replaced by this bucket. This preserves H:143–159; no new time dimension.

## 7. Optional/null/empty policy

Absence, null, empty string, empty array and empty object are five distinct states. Explicit UNKNOWN remains its existing literal string; never synthesize it to fill absence (H/L/M, history policy).

Only schema-declared optional properties that the producer intentionally omits may disappear. Treat an undeclared undefined, sparse array hole, undefined array entry, function, symbol, BigInt, accessor, cycle, duplicate input key or non-data object as invalid. Do not execute getters/toJSON callbacks to obtain identity. Date conversion happens through an approved field adapter, not generic object magic.

These are new strict representation rules, supported by current optional/null distinctions but stricter than JSON.stringify. Existing data outside that domain must fail explicitly until adjudicated, not be rewritten.

## 8. Object/array ordering policy

Objects: recursively sort known keys using unsigned UTF-16 code-unit lexicographic order, shortest prefix first; no locale collation. Emit no whitespace. Reject duplicate keys at interchange parsing. Numeric-looking object keys would follow that same explicit order, not JS enumeration rules. The known closed keys are ASCII; unknown metadata keys are not silently accepted.

Arrays: preserve exact order, duplicate entries and empties. Do not normalize sets, sort by score, remove corroborating evidence, or collapse repeated structures. H/L/V use order and bounded selection; retaining array order is not optional.

**Blocker 3 for full-state cross-runtime claims:** O uses localeCompare while PostgreSQL orders loader rows. A serializer can deterministically encode an already ordered authoritative input, but two independently recalculating clients may produce different arrays from the same stored state. It is not authorized to change maintenance sorting. Any cross-runtime contract must explicitly require server-produced ordered material or prove the producer ordering environment. This is separate from key sorting.

## 9. String/Unicode policy

Proposed exact string encoding: UTF-8, no BOM, no NFC/NFD/case/whitespace normalization. Escape quote and backslash; use `\b`, `\t`, `\n`, `\f`, `\r` for those controls; all remaining U+0000–001F use lowercase four-hex-digit `\u00xx`; do not escape `/` or other valid Unicode scalars. Reject unpaired UTF-16 surrogates rather than replacing them with U+FFFD or preserving invalid text. No trailing newline.

Thus composed `é` and decomposed `e` + U+0301 remain different, even though NFC could make them equal. Preserve Arabic and supplementary-plane characters exactly. Enums and identifiers remain exact strings. These new byte rules are consistent with valid-string H JSON behavior but intentionally stricter for invalid strings.

The completed label/verification alias fixtures establish only their specific adapter mappings; they do not authorize global string normalization or multi-source rule-signature equivalence (O).

## 10. Domain separation and identity-format version policy

Recommend explicit separation, independent of `calculationVersion`, because H currently has no discriminator. Candidate fixture domain bytes:

`RAHAL` + NUL + `HEALTH-SNAPSHOT-IDENTITY` + NUL + `option-b-canonical-candidate-1` + NUL.

After that prefix, append the no-whitespace canonical JSON body, UTF-8. The label is **a draft fixture identifier, not an activated production format**. The body's calculationVersion stays actual V9 `9.0.0`; neither that version nor Health formula changes.

An eventual immutable format label must bind the complete projection, scalar rules and encoding—not just the hash algorithm. Because the projection is blocked, this candidate label must not be treated as a deployable stable version.

## 11. SHA-256 boundary

Retain SHA-256 (H:47). Four separate concepts:

1. Approved canonical identity material: schema/path-typed admitted values and order.
2. Format: domain label, representation rules and exact UTF-8 body.
3. Digest: SHA-256 of prefix bytes followed immediately by body bytes; display lowercase 64-hex digits.
4. calculationVersion: scientific V9 version inside the material.

The candidate numeric bit strings are representations, not modifications of calculator numbers. No hashes of display results, latest-row IDs, timestamps chosen by recency or profile revision. External storage labeling of future digest formats is not selected here. U supports exact text equality only; it cannot infer equivalent preimages.

## 12. Cross-runtime determinism

Independent encoders must agree on field projection, optional presence, numeric type/value, precision, timestamp domain, Unicode validity, object-key ordering, array order, prefix and exact bytes. A client must not rederive historical context from today's profile.

Node and Python fixtures below verify identical primitive IEEE bits, UTF-8 and SHA-256 for fixed candidate material. No mobile implementation is written or certified. C/H show clients receive result DTOs, not a canonical manifest/fingerprint API. A future client implementation is hypothetical and cannot be assumed to have original inputs.

Identical already-projected material is a narrower claim than identical database state producing identical material. Blockers 1–3 prevent claiming the latter universally.

## 13. Controlled test results

Non-production fixture: `artifacts/api-server/src/test/canonicalRepresentationFixtures.test.ts`.

**Executed successfully:** 3 tests passed, 22 literal representation fragments, Node/Python digest agreement, 20 repeat passes, independent primitive binary64 agreement; API-server typecheck exit 0.

Commands:

- `pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/canonicalRepresentationFixtures.test.ts`
- `pnpm --filter @workspace/api-server run typecheck`

| Controlled case | Contract expectation / observed fixture check |
|---|---|
| Object permutations | Both manual canonical fragments `{"a":"f64:3ff0000000000000","b":true}`; equal digest |
| Identical/reordered arrays | `["a","b"]` repeated equal; `["b","a"]` different |
| Absent/null/empty string/array/object | `{}`, `{"x":null}`, `{"x":""}`, `{"x":[]}`, `{"x":{}}` remain distinct from absence |
| Integer/decimal spelling | 1 and 1.0 have identical bits and literal fragment |
| Timestamp | UTC and +03:00 example denote `2026-10-03T00:00:00.000Z`; identical fragment; existing Date normalization characterized separately |
| Unicode | Composed/decomposed differ; Arabic bytes agree between runtimes |
| Nested objects | Literal sorted nested fragment has identical digest across runtimes |
| Large valid representation number | 2^53−1 agrees as binary64 in Node/Python; not claimed as admissible mileage |
| Negative zero | Bit-preserving candidate differs from +0; current JSON collapses it |
| Repeated material | All 22 fragment digests repeat exactly over 20 iterations |
| Domain separation | Same body without prefix has a different digest |

Current JSON behavior also characterized: insertion-order difference, undefined omission/array null, NaN→null, integer/decimal equality, Unicode difference, surrogate escaping and unsafe integer collapse.

**Limits:** these are manually specified golden fragments, not a future serializer and not complete Health identities. No object normalizer/projection/sorter was implemented. They prove byte/digest and primitive-value determinism for the stated vectors, not general conformance of a nonexistent encoder. They cannot close the metadata/precision/order blockers. No score or stored result is used as equivalence oracle.

## 14. Legacy compatibility implications

Legacy fingerprints remain their original untagged SHA-256 over insertion-ordered revision-inclusive JSON (H/U). Candidate future domain bytes describe a different preimage. Equal digest algorithms do not make formats compatible.

Read compatibility: old rows remain readable as stored under unchanged access/history rules. A new canonical digest must not be interpreted as a legacy one. Current DTOs do not expose either format (H:56–74).

Write compatibility: no new writes or change to U are authorized. A future canonical writer would require separate compatibility approval; this report does not choose its lookup, migration, mapping or rollout mechanism.

A historical row can be related to future identity only with trusted complete original input/format evidence adequate for every admitted dimension. Stored result, date, current profile or hash alone cannot recover its preimage. Even an exact legacy candidate match cannot prove newly added distinctions absent from that legacy material.

Without proof, do not claim equivalence, reuse by latest row, or create an assumed universal baseline. The earlier implementation-design legacy blocker remains. No old fingerprint, timestamp, context or snapshot is recomputed or rewritten.

## 15. Failure-safe behavior

Unknown metadata leaves, unproven numeric conversions, lossy timestamp precision, invalid Unicode, unsupported types, duplicate keys, missing mandatory dimensions or unknown format: stop representation generation with an explicit failure; do not fabricate defaults or silently omit data.

No synthetic UNKNOWN, score/result equality, latest-row/newest-timestamp fallback, precision rounding, alternative algorithm fallback or modification of the V9 calculator. Authorization remains the existing owner-locked epoch boundary (P), never derived from a digest. No legacy mutation to make new representation fit.

## 16. Explicit unresolved decisions

1. **Complete calculationMetadata projection and types.** W:403 exceeds M:45; classify the actual stored source/workshop/history/time/output metadata and any admitted legacy shapes. The known completed leaf decisions are not reconsidered.
2. **Raw timestamp precision and representable date range.** L's JSON anchors can differ from Date-based millisecond values. Establish lossless handling rather than inferring equivalence from identical recency.
3. **Authoritative ordered material versus independent runtime production.** O's locale-sensitive producer ordering is not fixed by sorting object keys; choose a contract without changing frozen maintenance behavior.

The candidate scalar/domain choices are precise for their declared supported subset but remain recommendations until the whole projection is closed. Do not treat a successful literal-vector test as approval to activate them.

## 17. Final gate decision

**CANONICAL REPRESENTATION ADJUDICATION: BLOCKED**

Two independent encoders can reproduce the supplied subset vectors, but cannot yet be guaranteed to select and represent identical complete identity material for every approved real Health state. The exact unresolved boundaries are listed in §16.

Only this report, one concise design reference and the non-production literal fixture were added, plus a memory pointer. No future serializer, fingerprint change, schema, migration, uniqueness change, protected Health/maintenance/mobile/API behavior change or historical write. Maintenance Identity Leaf Adjudication remains PASS; Option B remains approved; the implementation design remains BLOCKED.

Stop here. No next gate is started.