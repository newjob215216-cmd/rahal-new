# Health V9 — F1 source evidence manifest adversarial review

2026-10-25 · **REVIEW — READ-ONLY**

Governing brief: `attached_assets/Pasted--RAHAL-HEALTH-V9-F1-SOURCE-EVIDENCE-MANIFEST-ADVERSARIA_1792933180903.txt`.

Evidence labels: **STATIC** = verified source/control-flow finding; **PRIOR EXECUTION** = preserved earlier execution, not rerun; **LIMITATION** = declared boundary or unproven property; **RECOMMENDATION** = future work, not implemented or authorized here.

Path aliases used for exact citations:

- **M** = `artifacts/api-server/src/lib/sourceEvidenceManifest.ts`
- **T** = `artifacts/api-server/src/lib/sourceEvidenceManifest.test.ts`
- **S** = `lib/db/src/schema/rahal.ts`

## 1. Executive verdict — PARTIAL

**The implementation is a useful, non-authorizing supplied-data commitment primitive, but its reported test PASS is not proof of complete schema-context integrity.**

Static review identified:

1. **MEDIUM — verified applicability/source relationship-validation gap.** Fact applicability accepts any supported lossless JSON node, including an empty object or values inconsistent with the source, despite the repository's required applicability shape and exact-source provenance contract. Existing positive fixtures demonstrate the gap; this is not an inferred database exploit.
2. **LOW — verified signed-zero normalization exception in completeness counts.** A `count` of negative zero is accepted for an empty collection and encodes identically to positive zero. Counts have the same logical cardinality, so this is not a collision between distinct evidence content or a SHA-256 failure. It is a narrow inconsistency with strict exact-number/ambiguity handling.
3. **Test coverage limitations:** fixtures derive their columns from the implementation's schema map, most collections have only one member, several rejection cases exercise multiple failing conditions, and full independent canonical-byte/golden-vector coverage is absent.

**No CRITICAL defect, demonstrated distinct-evidence canonical collision, rounding of accepted exact numeric tokens, or source-detachment authorization path was found.** This is not an exhaustive proof that no such defect exists.

The component is suitable to proceed only to a **separately approved, non-authorizing corrective/specification stage** within its declared scope. Do not promote the current 80-test result into schema-completeness, trusted review, privacy eligibility, DB privilege or purge-safety approval.

The earlier **80/80 focused unit-test PASS and isolated strict TypeScript exit0 remain historical evidence**, unchanged by this review. No tests were rerun and no implementation was corrected here.

**F1 remains limited to manifest construction, validation, canonicalization and commitment comparison. B1 remains PARTIAL. One-Shot Guard V2 remains PASS within bounded local qualification only. B2 remains separate and unauthorized. Health V9/H4 remain OPEN; H0–H20 remain unchanged.**

## 2. Exact source functions and contracts inspected

| Subject | Exact code locations | Scope actually evaluated |
|---|---|---|
| Format, encoding and digest identity | M:21–23 | `rahal-source-evidence-manifest/1`, `rahal-utf8-framed/1`, SHA256 |
| Concrete rows/input/result contracts | M:25–128 | Exact-value wrappers; ten collection kinds; independent complete-set declarations; no review-authority type |
| Errors and structural limits | M:130–140,185–209 | Error/result paths, collection/node/text limits, own-property shape checks |
| Ordering/framing/relationship identity | M:141–148 | `utf8Order`, `frame`, `profileSourceIdentity`, `identity` |
| Host-language representations | M:150–182 | `dictionary`, `denseArray`, `unicode`, `timestamp` |
| JSON and scalar validation | M:210–270 | Lossless JSON AST, exact timestamp/decimal/integer tags, int32 and null handling |
| Envelope and completeness validation | M:271–322 | `validateSourceEvidenceManifest`: versions, audience/policy, required collections, counts, identity sets |
| Record/relationship integrity | M:323–390 | Parent references, exact root source, uniqueness, conflicts, profile links, schedules, object bindings |
| Snapshot/canonicalization | M:394–427 | `buildSourceEvidenceManifest`, `encode`, `canonicalizeSourceEvidenceManifest` |
| Digest/comparison | M:429–448 | `digestSourceEvidenceManifest`, `compareSourceEvidenceCommitment` |
| Test builders and fixtures | T:11–90 | Generated defaults, declaration generator, exact-value fixtures, external-object fixture |
| Test assertions | T:93–377 | Determinism, mutations, errors, exact values, storage observations, policy separation and completeness boundary |
| Source/version/chunk schema | S:348–448 | Actual column shapes, association, version-source/chunk-version parents, nullability and uniqueness |
| Facts/conflicts | S:458–505 | Applicability shape, source/version/chunk references, numeric precision/scale and conflict references |
| Profiles/source links | S:308–331 | Configuration identity, profile JSON, source-link composite identity |
| Source-referencing schedules | S:696–709 | Source and motorcycle IDs, intervals/dates and JSON thresholds |
| Exact fact provenance contract | `lib/db/migrations/0005_cuddly_boom_boom.sql:192–227` | Fact/version/chunk agreement and applicability comparison to source dimensions |

No general architecture investigation, live catalog inspection or production-row assessment was performed. The migration was inspected only to establish the relevant existing fact relationship contract, not to infer installed trigger equivalence.

## 3. Canonicalization and exact-value findings

### Encoding/framing — STATIC

`encode` uses typed recursive framing:

- `n`, `t`, `f` for null/booleans.
- `s<byte-length>:<UTF8 content>` for strings.
- `i<byte-length>:<integer spelling>` for allowed host integer fields.
- `a<count>:<values>` for arrays.
- `o<count>:<framed key/value pairs>` for objects.
- Domain prefix `RAHAL-SOURCE-EVIDENCE` followed by NUL, with format/encoding/digest identifiers in the committed manifest.

Evidence: M:142,409–433. Framing lengths are byte lengths, not UTF16 code-unit lengths. Delimiters, NUL or colons inside a string do not terminate that string; its byte length supplies the boundary. Collection counts delimit recursive values. Field names and collection names remain committed, separating the record-kind contexts rather than relying on globally unique IDs.

M:141,403–404,419–422 uses UTF8 byte comparison, not locale ordering. Record/member sets sort by declared identities; plain objects sort keys; JSON object entry arrays sort by JSON key. JSON array order remains significant. Composite profile-source identities frame each endpoint (M:143–148); version/chunk/conflict/object uniqueness keys similarly frame the variable-length endpoints where needed (M:337,354,374,390).

No concrete framing collision between distinct accepted source/evidence content was found by static analysis. That conclusion rests on the grammar and validation paths, **not merely on SHA-256**. There is no independent parser, cross-language interoperability run, fuzz result or mathematical injectivity proof in the current evidence.

### Duplicate and missing input handling — STATIC

Required own fields are checked; undeclared extra fields reject; getters/symbol properties/custom object instances reject on ordinary inputs (M:150–162,199–203). Arrays must be dense, ordinary arrays. Declared/observed identity duplicates, count mismatches and missing members reject before canonical encoding (M:285–322). Repeated logical relationship identities are checked separately where implemented.

`shape` can return true while having accumulated missing/extra-field errors, but the enclosing validator checks the accumulated errors before relational indexing and before successful return (M:304,391). That pattern is not by itself acceptance of missing required fields.

No field-omission equivalence was found among otherwise valid row objects. An absent required nullable field is invalid; explicit null is accepted where permitted; an empty string is a different framed value. Required empty collections are explicit arrays plus explicit declarations. M does not invent omitted defaults.

### Unicode and JSON — STATIC / LIMITATION

- Unpaired UTF16 surrogates reject (M:164–172,190–194), preventing UTF8 replacement-character aliasing in accepted strings.
- No Unicode normalization is applied: composed and decomposed strings intentionally differ. Astral characters use their UTF8 byte length.
- JSON numbers must be tagged text tokens; native JS numbers are not supported JSON nodes. Duplicate JSON object keys reject (M:210–237).
- SQL NULL is plain null; JSON null is a nonnull `kind:"json"` wrapper whose value is null (M:14,25–32,239–255).
- Exact JSON numeric **spelling** is retained. Equivalent values spelled `1`, `1.0` or `1e0` are not promised identical commitments. Similarly, `decimal("1.0")` and `decimal("1.00")` differ by design (T:242–246). This is an observation-identity codec, not a universal JSON semantic normalizer.

Consequently, a future collector must choose a repeatable database representation. Different lossless parsers that preserve different spellings can produce different commitments for the same stored mathematical JSONB number. That is an integration contract requirement, not observed silent rounding in F1.

### Timestamps, decimals and bigint — STATIC / LIMITATION

M:174–182,248–268 requires timestamp text with four-digit year, UTC `Z`, six fractional digits, valid calendar date and valid hour/minute/second. It does not normalize offsets or accept Date instances, infinity, BC years or arbitrary PostgreSQL timestamp range. These are explicit unsupported inputs, not claims that PostgreSQL cannot represent them.

Decimals remain text; the validator limits integral/fractional digits for the inspected `numeric(20,8)` and `numeric(5,4)` columns without converting the significant number through JS floating point. The digit groups and exact spelling are retained. Nonnegative signed-int64-range integer text is used for sizes. Int32 observations use exact JS integers with range and negative-zero rejection.

**Upstream fidelity cannot be established here:**

- A JS Date may already have discarded PostgreSQL microseconds. Padding its milliseconds cannot recover them.
- The inspected version size declaration uses bigint `mode:"number"` (S:420), which is not an adequate exact acquisition path for arbitrary values above JS's exact integer range.
- A native JSON parser may already have rounded numbers or collapsed duplicate source-document keys; wrapping `String(roundedNumber)` in a number token will not reveal that loss.
- SQL NULL and stored JSON null must be distinguished before a DB adapter returns both as the same host null.

Thus M's header statement that already-rounded numbers are “refused” is accurate for supplied native number values, **not a provenance guarantee about text tokens produced from previously rounded values**. No accepted serializer can recover lost precision or validate a caller's claim of exact acquisition.

### Commitment comparison — STATIC

M:439–447 requires an ordinary four-key commitment with supported format/encoding/algorithm and lowercase64-hex digest, validates the manifest, then recomputes the canonical digest. It distinguishes malformed commitment, invalid manifest and content mismatch. It does not accept arbitrary precomputed canonical bytes, a review Boolean or a caller's digest in place of a manifest.

The ordinary equality check is not a privacy/authorization secret comparison; a timing-safe authentication guarantee is neither required nor supplied by this non-authorizing checksum comparison.

## 4. Record and relationship integrity findings

| Record/relationship | What M verifies | What remains outside / missing |
|---|---|---|
| Root source and motorcycle association | Exactly one root source, matching manifest sourceId; association value is committed (M:321–322,37–45). | No motorcycle row is supplied. Existence/owner/deleted/lifecycle/applicability of that motorcycle is not verified. This is intentionally an association observation, not purge authority. |
| Versions | Each version sourceId equals root; duplicate version number/checksum rejected (M:333–335). | No independent installed-DB or authenticity proof. This is not exhaustive DB CHECK validation. |
| Chunks | Included parent version required; duplicate version/chunkIndex rejected (M:336–337). | Page/offset domain constraints are not fully checked; malformed native representations still reject at field level. |
| Facts and chunk edges | Exact root source, included version, included referenced chunk and chunk/version agreement; some value required (M:338–347). | **Applicability JSON shape and equality with source dimensions are not checked.** See section7. |
| Fact conflicts | Both compared facts and optional resolution fact must be included; self-conflict and duplicate ordered pairs reject (M:349–354). | A conflict whose endpoint is outside this single-source manifest rejects as unsupported/missing, not silently omitted. Cross-source graph expansion is not implemented. No extra rule that resolutionFactId must equal either compared fact is invented: S declares only its fact FK. |
| Profiles and source links | Root source endpoint, profile existence, no unlinked supplied profile, unique configuration identity and composite link identity (M:307–319,355–361). | The configuration row is not supplied; its existence/fitment is not verified. A profile's other source links are not automatically discovered. Profile JSON is committed without interpreting its domain semantics. |
| Schedules | SourceId must equal root; all declared schedule fields/identity are committed (M:83–87,362). | No motorcycle row, ownership check or permission to remove another motorcycle's schedule. Its motorcycle ID is an observation. |
| External objects | Referenced stable namespace/key/generation, exact size and SHA256 shape required; dangling/unreferenced objects and duplicate stable identities reject (M:363–390). | No provider read, object existence/generation verification, locator resolution or content checksum recomputation. Supplied observations can be false; structural validation is not trusted measurement. |
| Locator bindings | Only source URL/document URL and version URL/document URL/storageKey supported; owner/object exists; exact locator equality; one binding per owner/field; every supported nonnull locator has a binding (M:364–384). | Object references buried in arbitrary JSON/text or unrelated owner-object fields are not discovered/classified. A complete future collector/review policy must identify or reject them, not infer absence from this binding pass. |

The row field map covers the inspected source/version/chunk/fact/conflict/profile/link/schedule declarations without inventing a database relationship for external observations. The latter are explicitly observation/binding records (M:89). Their synthetically supplied IDs do not establish an actual database FK.

F1's term “structurally valid” must not be read as “satisfies every repository CHECK, provenance trigger, privacy policy and live FK.” For example, all source enums are plain observed text (M:34–35); acceptance of unknown provenance is deliberate and does not approve it. Missing contextual fact agreement is nevertheless significant because it is an existing source/evidence relationship, not a privacy classification.

## 5. Declared-input consistency versus actual database completeness

The three distinct properties are:

1. **Structural validity:** supported envelope/fields/representations, required components, supported relationship forms.
2. **Declared-set consistency:** supplied identity sets/counts agree with supplied rows, with the implemented relational checks.
3. **Actual authoritative closure:** the loader found every current relevant row/relationship and stable external observation under an appropriate concurrent-writer boundary.

F1 establishes bounded versions of **1 and2**, subject to the concrete gaps in section7. It does **not** establish3.

Evidence:

- M:16–19 explicitly states the boundary.
- M:295–319 compares caller declarations with caller collections; it never queries the database.
- T:368–375 deliberately removes facts/conflicts and regenerates declarations, then observes structural success. That is a legitimate test of the boundary, not evidence of a loader.
- A caller can similarly omit an undiscovered historical version, locator or source-referencing schedule and omit its declaration. The pure function cannot infer a missing row from an internally self-consistent input.

**Minimum future integration, not added here:**

- A bounded authoritative collector for the specific inspected relationship graph; no API listing/search limits, active-only shortcut or caller-selected subset.
- Source/version/chunk/fact/conflict/link/profile/schedule membership queries with explicit negative/exhaustiveness rules. Query conflicts by both fact endpoints and relevant resolution references; fail closed on unsupported cross-source closure rather than drop rows.
- Exact-value acquisition before lossy ORM/JSON conversion, including distinction between SQL NULL and JSON null and stable JSON numeric spelling.
- Source-local locking/writer participation and post-lock fresh membership/content revalidation in the same protected operation; F1 is not that concurrency boundary.
- Independently measured external-object identity/content/ownership and cleanup-overlap handling; reject missing/unverifiable observations.
- Separate contextual source/evidence validation, accountable privacy review, accepted policy/audience and authenticated operation authority.

No database access layer or generic recursive graph traversal should be added to this primitive to disguise these missing trust-boundary responsibilities.

## 6. Test-quality findings

### Useful actual assertions

| Existing tests | Property genuinely exercised |
|---|---|
| T:94–115 | Separated operations, clone independence, fixed root framing/count and two explicit byte fragments, exact scalar text visibility, SHA256 over produced UTF8 text, commitment match |
| T:117–127 | Fact/member reordering, source property reordering and JSON object entry reordering preserve output |
| T:130–164 | Representative content/identity/context changes alter commitment, including a valid fact/version reassignment |
| T:166–197 | Null/string/JSON null/object/array separation; required-field omission; missing declared rows and duplicate identities across eight kinds |
| T:200–213 | Missing/wrong endpoints, outside-manifest conflict, self-conflict and duplicate version relationship rejection |
| T:216–270 | Timestamp restrictions, Date refusal, numeric text restrictions, large values, Unicode distinctions, duplicate JSON keys, array-order significance |
| T:272–308 | JSON type separation, stable-object metadata changes, missing locators and invalid object references |
| T:310–354 | Unsupported versions, missing policy/audience/declarations, unsupported fields/getters/sparse arrays/cyclic JSON, bad/stale commitment paths and limits |
| T:356–375 | Observed verification states/unknown provenance do not create approval fields; digest cannot replace manifest; explicit database-completeness boundary |

These are outcome assertions, not merely “did not throw” checks. The test count remains bounded evidence, not exhaustive qualification.

### Concrete coverage limitations

1. **Fixture/implementation coupling:** `row` gets field names and type defaults from `MANIFEST_ROW_FIELDS` (T:22–27), and `declare` mirrors collection identities (29–35). If the implementation accidentally omitted a real schema column or collection, these fixtures could omit it too and keep passing. An independent explicit row/contract fixture is needed.
2. **Applicability fixtures conceal a relationship omission:** required JSON fields default to empty objects (T:26), including fact applicability. The baseline fixture passes (T:94–97) despite lacking required schema applicability keys. This directly supports section7's first finding.
3. **No full independent canonical vector:** T:101–103 asserts useful fragments; T:110 hashes the implementation's own canonical string. That checks hash wiring, not full byte correctness. No independently specified complete byte vector, parser round-trip or property-based collision test exists.
4. **Most collections have one member:** baseline reorder testing chiefly stresses facts. The sorting code is visibly general, but tests do not independently demonstrate multi-member ordering for versions, chunks, profiles, links, schedules, conflicts and external objects.
5. **Overlapping invalidity:** the “contradictory chunk version” case sets a missing version ID (T:204), so it simultaneously exercises missing-parent and mismatch handling, rather than only contradictory existing parents. The duplicate-version case also duplicates checksum (T:209–211); a generic `DUPLICATE_RELATIONSHIP` assertion cannot identify which uniqueness check caused it.
6. **Representative rather than exhaustive mutations:** not every committed field/relationship has its own mutation case; external-object duplicate identity, unreferenced-object, profile-configuration uniqueness and every commitment metadata error are not all separately asserted.
7. **No signed-zero count case:** negative zero for an empty declaration is not covered.
8. **Policy-separation assertions are bounded:** checking output keys and rejecting a digest as a manifest is useful but not proof of any future consumer's safe use. Current absence of authority follows also from direct source inspection.

**PRIOR EXECUTION, not rerun:** preserved Vitest output `/tmp/shell-exec-output/6EIYCL5PZXX2GW6UHOG58.txt:85–88` records one passing file,80 tests and a complete duration footer. Its SHA256 is `355349c4f523ae00c05c8df781740a8a43825fca07ded2e7ea676152b54d6c95`.

Earlier failure evidence remains unchanged: `/tmp/shell-exec-output/XI0YQ3UOTPT33Q930XEWK.txt` records77 passed/1 failed of78; `/tmp/shell-exec-output/9XGUCRL5Z8II4R21K5K5N.txt` records28 earlier TypeScript diagnostics. Those failures are not recast as passes. The later isolated strict TypeScript exit0 is the prior tool execution outcome, not a newly executed check in this review.

## 7. Concrete defects, evidence and safest remedies

### F1-R1 — MEDIUM: fact applicability/source context is not validated

**Classification: verified STATIC relationship-validation gap; no runtime/database exploit asserted.**

Required repository contract:

- S:481 requires fact applicability to be an object with manufacturer, model, modelYear, engineSize, variant, market and language.
- `lib/db/migrations/0005_cuddly_boom_boom.sql:209–227` compares these dimensions to the source and binds that comparison to fact provenance writes.

Current F1 behavior:

- M:65 types applicability merely as supported lossless JSON.
- M:251–254 validates the JSON wrapper/node, not the required applicability object/dimensions.
- M:338–347 verifies fact source/version/chunk identities and a value, but performs no applicability/source comparison.
- T:26,49–56 constructs fact applicability as `json(object([]))`; T:94–97 accepts that fixture as structurally valid.

**Concrete counterexample:** take the existing valid fixture and replace `facts[0].applicability` with a well-formed lossless JSON object that has all seven keys but a different manufacturer from the source. No current relational predicate examines those keys, so structural validation still succeeds. Replacing it with an empty object also succeeds, already supported by the prior passing baseline test.

**Impact:** a consumer must not interpret the structural-valid result as agreement between evidence applicability and source context. Hashing makes the contradiction persistent/detectable as bytes; it does not reject or explain it. No unauthorized mutation or privacy approval is created by this gap.

**Safest future remedy:** in a separately approved correction, explicitly decide and enforce the existing applicability object/dimension contract, with exact lossless handling matching the repository's comparison semantics, including nullable/UNKNOWN dimensions. Use independent fixtures with actual context fields and negative cases for missing keys, wrong JSON kinds and a mismatch in each dimension. Do not normalize a contradictory fact or source to manufacture agreement. If this check is intentionally delegated instead, narrow the public structural contract and require a separately enforced contextual validator before any future review admission; the current tests cannot stand in for it.

### F1-R2 — LOW: completeness count accepts and normalizes negative zero

**Classification: verified STATIC scalar-normalization exception; not a distinct-evidence collision.**

For an empty collection, M:297–298 accepts a count `-0`:

- `Number.isSafeInteger(-0)` is true.
- `-0 < 0` is false.
- `-0 !== 0` is false.

Unlike int32 field validation (M:245–247), count validation does not test `Object.is(value, -0)`. `structuredClone` preserves the numeric signed zero, but `encode` at417 uses `String(value)`, producing `"0"` for both signs.

**Concrete counterexample:** use the existing fixture's empty `externalObjects` declaration. Change only `completeSets.externalObjects.count` from0 to negative zero. Both inputs pass the count checks and yield the same canonical bytes/digest.

**Impact qualification:** those declarations state the **same logical cardinality**, and all actual records/relationships are unchanged. This does not show loss of source content, a SHA256 collision, authorization bypass or an incorrect DB number commitment. It does show that the otherwise strict serializer accepts a numerically distinct host representation and silently collapses it at this metadata location.

**Safest future remedy:** explicitly reject negative-zero counts, as int32 validation already does, or document/encode a deliberate cardinality normalization rule. Add a targeted test distinguishing that rule from exact scalar preservation. Rejection is the smaller consistency fix; no change was made here.

### No speculative findings promoted to defects

- No timing attack, SQL bypass, production disclosure or critical collision is claimed.
- Representing unknown provenance as data is not privacy approval.
- Cross-source fact conflicts rejecting is an explicit limitation, not invented missing support.
- Not validating every DB CHECK is not automatically a defect in a bounded data-observation serializer. Examples such as negative chunk page values, enum combinations, confidence outside0–1 and profile JSON semantics must instead be covered by an explicit future contextual-validation contract if relied on.
- Exported schema descriptors are TypeScript-readonly but not runtime-frozen; trusted in-process code could mutate them. That is a hardening concern, not a demonstrated hostile-input bypass here.
- Membership `.includes` checks and some `.some` relationship checks are quadratic at the allowed collection bounds (M:318–319,359–360,388). This is a verified complexity observation, but no resource-exhaustion execution or production latency claim was made. Benchmark/limits are future prerequisites if large manifests are accepted.

No additional execution was necessary to establish the two control-flow findings. **No focused suite, compiler check or runtime probe was run in this review.**

For later authorized confirmation, add specific cases to the existing focused test file: one full-key applicability mismatch with otherwise valid parents, one baseline missing-applicability-key rejection, and one empty-collection negative-zero count case. Then run:

```bash
pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/sourceEvidenceManifest.test.ts
```

The present80 tests do not contain those assertions; rerunning them unchanged is not a demonstration that either issue is fixed. Test additions or a correction need separate authorization.

## 8. Unproven properties and privacy/authorization separation

**STATIC:** M imports only `node:crypto` (line1). Its exports validate/copy/encode/hash/compare supplied data. No database, route, source writer, issuer, ledger, lease, cleanup marker, guard reset or mutation call is present. Policy/audience are committed observations, not verified approvals. There is no reviewer identity/evidence/permission assertion generated by successful canonicalization.

Therefore current F1 cannot independently:

- Mark a source privacy-eligible.
- Issue an accountable privacy approval.
- Grant detachment or permanent-purge authority.
- Resolve, replace or reuse a consumed/UNKNOWN One-Shot Guard operation.

A future caller could misuse a digest as approval; this primitive does not prevent arbitrary downstream mistakes. Such misuse is neither implemented nor justified here.

**Still unproven:** exact production acquisition, actual DB closure, current writer exclusion, installed schema/trigger/grant state, external-object measurements/rights, cleanup overlap safety, reviewer delegation and validity, durable restricted review evidence, revocation, Option A issuer/executor integration, transport/restart/mixed-version behavior and source-detachment safety.

These are separate stages. F1 must not grow into an approval mechanism merely to make a test fixture or digest appear useful.

## 9. Smallest recommended next step

Authorize a narrowly scoped **F1 corrective contract/test pass**, not a ledger or detachment build:

1. Resolve the applicability-check responsibility and add independent exact-context fixtures/negative tests.
2. Reject/document the signed-zero metadata case with an explicit assertion.
3. Add a full independently specified canonical vector and targeted relationship tests that isolate one failure at a time.
4. Retain all previous evidence and report format/version compatibility implications. Tightening accepted malformed-input handling does not authorize rewriting stored historical commitments or silently changing canonicalization version semantics.

Only after that bounded stage should a separate design specify the lossless authoritative collector and its source-local revalidation boundary. Neither this review nor a corrected unit-test PASS authorizes a durable review ledger, new roles/grants, source-detachment exception, B1 integration, retention/account changes or production activation.

**Preservation:** only this new report is written. Both F1 files, schema/migrations/tests/configuration/project memory, B1/V2 evidence and earlier reports remain unchanged. No services, tests, migrations, runtime experiments, database queries/connections, deployments, Git/Main operations or pending-rebase manipulation occurred.

Before this report was written,1,515 existing integrity-scope files produced compact sorted `{path: SHA256}` JSON aggregate:

`5079eb51a4db33b78f0374aa37688deab40b83f33c60ba234dfc33bab0a9bf61`

Scope: existing API source/tests, DB source/migrations, docs, project memory (excluding dependency/cache directories), plus the four preserved B1 run logs. The baseline was printed, not written as another file. Delivery compares the same scope excluding only this new report.

Preserved F1 hashes:

- M: `92a1a6ba093ca2f19bb458d1710e9dd912e601aac51c7ea50000ee75b1153b5a`
- T: `9f71fc0c9142111147ee879a9d5a043262ac1265d21c6e5030b1688d685b27b7`

Preserved prior focused-test evidence hashes:

- Final80-test output: `355349c4f523ae00c05c8df781740a8a43825fca07ded2e7ea676152b54d6c95`
- Earlier78-test output: `4e7995db2d3fc6be93eb8a4f88ae229814d5e7bc15cbfd7c51249a13bb4982b6`
- Earlier TypeScript diagnostics: `9a8fbd059fbeaa3d37b2994789a3ec6ce961f73791ab93b072453355b27737a6`

These test-output files were read/hashed only and are checked again with delivery integrity. The earlier strict TypeScript success had no stdout file; its exit0 remains prior tool-history evidence, not an invented hashed log.

## 10. Report path and SHA-256

Report path:

`docs/health-v9-f1-source-evidence-manifest-adversarial-review.md`

Final SHA-256 is supplied at delivery after writing; it is not embedded in the file being hashed.

**Review conclusion: PARTIAL, with no critical defect established. Progression is limited to the next separately approved non-authorizing corrective stage. This review does not authorize a privacy ledger, source-detachment exception or production integration.**

**F1 remains limited to manifest construction, validation, canonicalization and commitment comparison. B1 remains PARTIAL. B2 remains separate and unauthorized. Health V9/H4 remain OPEN; H0–H20 remain unchanged.**
