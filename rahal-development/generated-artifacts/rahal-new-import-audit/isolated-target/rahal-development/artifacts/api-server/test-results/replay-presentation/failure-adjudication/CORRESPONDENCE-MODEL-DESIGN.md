# Health V9 — Replay × Presentation correspondence-model design gate

## 1. Decision, scope and evidence

**Final gate: Replay × Presentation = NOT PASS.**

This is a **proposed test-evidence correspondence model**, not an implemented
comparator, a change to Health identity, or an approval to run anything. The
recorded bounded result remains **15 executed / 11 PASS / 4 FAIL /
0 BLOCKED / 0 ADJUDICATION_REQUIRED**. R2/L2/L3/L4 remain raw FAIL.

Only static source inspection and the saved four-failure evidence were used.
No scenarios or tests were executed. No production, Health V9, comparator,
fixture, schema, migration, configuration, Main Version, deployment or GitHub
change was performed. This report is the only new deliverable.

### Current facts, distinct from the proposal

All paths below are relative to `artifacts/api-server/`.

| Current boundary | Source |
|---|---|
| Comparator binds bare UUID-v4 strings globally; most arrays are positional | `src/test/replayPresentationComparison.ts:12–21,43–44,56–66` |
| Snapshot matching presently requires exact fingerprint and calculation time; category matching uses snapshot FK and category ID | same file, `:57–63` |
| Ownership manifests sort by raw ID; history payloads remain ordered | `src/test/replayPresentationHarness.ts:118–123`; comparator `:8,64–66` |
| API history uses `calculated_at DESC, id DESC`, current ownership only, capped at 100 | `src/routes/healthIntelligence.ts:14,331–339` |
| Public Health DTO hides private snapshot IDs and source references | same file, `:56–74` |
| Health fingerprint is SHA-256 of `JSON.stringify(value)`; preimage includes literal ownership epoch, start, maintenance, safe evidence/history, revision/mileage, version and UTC bucket | same file, `:47,149–159` |
| Snapshot and category IDs are newly allocated; snapshot uniqueness uses motorcycle/version/fingerprint | same file, `:181,197–204` |
| Transfer credential UUID and secret are independently generated | `src/routes/ownership.ts:22–23,260–265` |
| Transfer receipt ID embeds credential UUID; hash body contains credential UUID and SHA-256 of the credential | same file, `:416–418`; receipt hash serializer `:39–58` |
| Transfer retires old epoch and inserts a new UUID epoch | same file, `:460–469` |
| Public motorcycle identity is `RAHAL-MC-` plus 32 uppercase hex digits, generated, reserved and persisted by the server | `src/lib/motorcycleIdentity.ts:4–9,25–58` |

The prior `ADJUDICATION-REPORT.md` and `EVIDENCE.json` in this directory retain
exact records and complete original evidence for all four cases. They are not
rewritten by this proposal.

## 2. Model-wide rules — proposed, not implemented

Three propositions must be reported separately:

1. **Semantic correspondence:** independent allocations occupy the same proven
   role in two controlled executions.
2. **Literal equality:** original persisted values/bytes actually match.
3. **Derived integrity:** each original digest is correct for its own original
   preimage, and every preimage difference is accounted for by an approved,
   independently proven allocation dependency.

Neither (1) nor (3) implies (2). No map of hash-to-hash “equivalence” is permitted.
Equal numerical Health is also not proof of identical input identity.

### Matching is evidence-first, typed and bijective

- Scope each relation to scenario, control/query legs, entity namespace and
  allocation event. A credential UUID mapping cannot establish an ownership
  epoch or snapshot mapping merely because values look like UUIDs.
- Prove parent entity and causal event before child IDs/FKs. A fixture label is
  an observation index, not a replacement for an authoritative identity.
- Candidate lookup never binds IDs. Require a unique candidate and all secondary
  evidence first; then record the pair. Do not bind UUIDs opportunistically while
  recursively walking objects.
- Each physical record maps to at most one physical record in the other leg,
  with reverse uniqueness. The same record may be observed at multiple stages;
  repeated observations must preserve its earlier pair.
- All fields, object-key sets, null/absence distinctions, row counts, duplicate
  multiplicity, relationships and required response order remain checked.
  Unknown/new fields have no allocation exemption by default.
- Only explicitly enumerated generated fields may be unequal. A proved FK
  reference may resolve through the typed record relation; its raw value remains
  in evidence. No DB/response value is rewritten.
- Existing paired wall-clock metadata allowance is limited to individually
  declared `created_at/createdAt/updated_at/updatedAt` paths. Those values remain
  recorded and subject to per-leg consistency and lifecycle constraints. No
  semantic date, expiry, ownership interval, calculated time or time bucket is
  included automatically. If wall-clock metadata enters a digest preimage, the
  digest rule below requires explicit dependency proof; this allowance is not
  sufficient.
- Within-leg receipt replays and no-side-effect observations remain **exact**.
  The cross-leg model never relaxes those checks.

### Failure vocabulary for a future oracle

- **AMBIGUOUS:** zero or multiple plausible matches, indistinguishable duplicate
  roles, incomplete evidence, unavailable preimage or hidden DTO identity that
  cannot be resolved uniquely. Withhold correspondence; never guess.
- **CONFLICT:** evidence establishes incompatible owners, entity, role, phase,
  predecessor, interval, key, relationship or map reuse. Record all candidates
  and fail the comparison; do not fall back to position, value equality or sort.
- **EXACT_MISMATCH:** an exact-field assertion fails after a valid match.
- **DERIVATION_UNPROVEN/DERIVATION_MISMATCH:** missing original bytes versus a
  wrong digest/unapproved preimage difference. Neither is treated as hash equality.
- **ORDER_MISMATCH:** corresponding records exist but ordered API sequences
  differ. Content correspondence does not discharge this assertion.

These are proposed detailed outcomes, not new statuses assigned to the saved
15-scenario execution. None is a PASS shortcut.

## 3. Rule 1 — Health snapshot correspondence

### A. Primary matching key

Use **proven motorcycle relation + proven ownership-epoch relation +
calculation version + exact ownership start + exact calculation time +
causal materialization/input identity**.

“Causal materialization” means the first observed creation or reuse of a
persisted snapshot at a specific proven operation boundary. For R2, distinguish
the initial baseline, post-create and post-update inputs through the actual
command/receipt/source-row transition, not through the score or UUID order.
The delete stage may return the already-persisted baseline rather than allocate
another snapshot. Thus **stage roles are observations, not necessarily distinct
records**. The relation must record reuse explicitly and preserve the actual
snapshot count; it must not invent a delete snapshot or merge separate ones.

Where original inputs are literally identical, require **exact
`input_fingerprint`** as part of identity. For different proven ownership epoch
allocations, candidate discovery may use the causal key, but final acceptance
requires the separate digest proof in section 7. A phase label alone is never a
valid replacement for a fingerprint.

### B. Secondary evidence

Match actual create/update/delete command identity, request body and receipt,
record/schedule IDs or established source relations, source verification,
completion dates/mileage, stored maintenance selections, original preimage
dependencies, first appearance, reuse outcome, epoch accessibility, and
persisted row-to-public DTO association. A different digest with the same score
does not pass these checks.

R2's baseline and create snapshots share
`2026-10-03T18:00:08.609Z` but have different exact fingerprints:

```text
baseline: 8a0aba7b916963410cec3b5a9ce64836ea247bca7a555bce2e748205a12713b7
create:   ee228c084792cad7a4d86529d0a900d4ff75548153cabb9e7e17fdc41c93feef
```

The corresponding fingerprints already match literally between these legs.
Baseline coverage 0 must match baseline coverage 0; create coverage 3 must match
create coverage 3. Equal timestamps do not erase their distinct identities.

### C. Exact fields

For matched persisted snapshots: motorcycle reference, epoch relation, exact
`ownership_started_at`, `calculation_version`, `calculated_at`, `overall_score`,
`overall_status`, `evidence_coverage`, `confidence`, `warnings`, `positive_factors`,
`negative_factors`, `missing_evidence`, `source_references`, and every additional
non-exempt stored field. Motorcycle/epoch reference checks retain original IDs
and resolve only through already-proven parent relations.

For public DTOs: exact `motorcycleId` reference, `overallScore` including null,
`overallStatus`, `confidence`, `evidenceCoverage`, `calculatedAt`,
`calculationVersion`, warnings/factors/missing-evidence arrays, all categories
and their order, and any emitted context fields. Context presence/absence is
significant; do not synthesize an absent historical configuration.

The fingerprint has a separate mandatory literal-equality assertion under the
current contract; section 7 does not convert unequal values to equality.

### D. Independently allocated differences

Only proven snapshot UUID and category-row UUID allocations, and declared
nonsemantic creation metadata, may differ. An ownership FK can differ only
through Rule 3. A different fingerprint is **not** an allocated ID exemption.

### E. Never normalized/aliased

Fingerprint, version, calculation time, semantic source dates, bucket, epoch
start, score, coverage, confidence, status, provenance, warnings/factors,
source references and evidence counts. Never replace an epoch inside stored
fingerprint material or rewrite a historical snapshot.

### F/G. Ambiguity and conflict

If a snapshot cannot be uniquely linked to an input/materialization event,
retain it as unmatched. Duplicate candidates for the same supposed identity
are ambiguous even if payloads match. A phase that unexpectedly creates rather
than reuses a snapshot, a changed fingerprint on literally equal inputs, a
wrong epoch, an extra/missing snapshot, or reuse across the wrong epoch conflicts
with the asserted relationship. Do not coalesce rows.

### H. Regression protection and category relation

Compare the full source/command lineage, all stored rows and DTO fields,
materialization/reuse/counts, exact time/version boundaries and both digests.
Category primary key is **proved snapshot pair + exact `category_id`**.
Secondary evidence is its persisted FK and the category's presence in that
snapshot DTO. The complete category field set is exact:
`category_id`, `score`, `status`, `confidence`, `evidence_coverage`,
`positive_factors`, `negative_factors`, `warnings`, `missing_evidence`,
`evidence_count`; only row UUID and proved snapshot FK allocation can differ.
Missing/duplicate categories, cross-snapshot leakage or a wrong field fails.
Health category DTO `id` is the semantic category ID and stays literally equal.

### Ordered history is a separate mandatory assertion

For **each leg**, establish exact row-to-DTO identity and check the raw API
sequence against the actual `calculated_at DESC, id DESC` query, including epoch
filter, limit/truncation, category ordering and duplicate multiplicity.
Do not sort the API response or compare it only as a bag.

For **paired legs**, retain index-by-index sequence correspondence. If index 0
is baseline on one side and create on the other, content matching elsewhere
does not make the ordered-history assertion true.

R2 therefore remains an **ordered-response mismatch** under the present
contract. A future route-preserving fixture strategy would need separately
approved control of snapshot allocations such that matched snapshots have
identical tie order (preferably identical snapshot IDs), while still creating
the same equal-time tie. Independently assigning times to avoid the tie would
not validate this tie case. If deterministic allocation cannot be controlled
without changing production, leave this requirement unresolved rather than
changing production or dropping ordering. Include retention of the first 100
rows in any future ordered-history proof.

An alternative product decision that weakens cross-leg tied order is **not
recommended or approved here** and would require a separate explicit contract
change. The semantic model alone cannot solve unequal tie ordering while
claiming exact ordered equality.

## 4. Rule 2 — Structured composite receipt identifiers

### A. Primary matching key

For this exact namespace, match **recipient owner + proven credential issuance
event + exact caller confirmation `operationId` + exact receipt type
`ownership-transfer`**. Establish the credential pair first through its actual
issuance request, issuer, motorcycle, lifetime/status and confirmation event.

Parse only the known production construction:
`ownership-transfer:<credentialUUID>:<operationId>`.
Consume the fixed prefix and UUID boundary; the remaining exact suffix is the
operation ID, including any permitted delimiters. Require round-trip
reconstruction to reproduce each original string. Do not globally search and
replace UUID-looking substrings in arbitrary text.

### B. Secondary evidence

Issuance and confirmation route/method, original request/response records,
issuing owner and recipient, motorcycle relationship and revision transition,
credential persistence/status/expiry, stored receipt key and owner, and
confirmation outcome. The UUID pairing recorded in L2 is:

```text
a461024f-3940-4416-834d-f1c824fb91ef
  ↔ 3aeb99ae-65a9-4449-ba4e-c6a54da8217d
```

It is known at `sync_operations[1].response.credentialId`, but a future rule
must validate that pair's allocation provenance rather than trust the old
positional walk as its only proof.

### C. Exact fields

Receipt namespace/prefix, caller operation ID (`accept-L2-away` here), recipient
owner, source/target owner facts, motorcycle relationship, operation intent,
receipt status, HTTP result, transition revision (2 here) and all non-exempt
response fields. The credential segment must resolve to the previously proved
issuance pair. Raw receipt ID equality remains mandatory for **within-leg replay**.
Full object keys and receipt counts remain exact.

### D. Allowed differences

Only the embedded **proven credential UUID** may differ in this composite
string. Credential secret allocation is a separate dependency, not a receipt
ID segment. Original UUIDs, complete receipt IDs, credential digests and receipt
request hashes remain retained. Any creation metadata exemption is path-specific.

### E. Never normalized/aliased

Operation ID, namespace, owner, motorcycle, status, revision, business body,
credential digest or receipt request hash. Do not normalize arbitrary embedded
UUIDs, an unrelated credential namespace, extra prefix/suffix text, or
idempotency keys supplied by the client.

### F/G. Ambiguity and conflict

Missing/unproved issuance pair, malformed construction or multiple candidate
issuance events with the same apparent role denies correspondence. A mapped
UUID used for another bike/recipient, changed operation suffix, reversed owner,
extra receipt, non-bijective reuse or a different lifecycle outcome is a conflict.
No partial-string fallback.

### H. Regression protection

Keep both full keys and prove exact namespace/suffix/owner, independently
established credential membership, one receipt per real key, matching real
transition effects, and exact replay/no-effect evidence within each leg.
Check original credential and request hash derivations under section 7.
Mapping the embedded UUID alone does not explain the secret-bound hash.

## 5. Rule 3 — Ownership epoch lifecycle correspondence

### A. Primary matching key

Use **proved motorcycle relation + causal ownership transition graph**:

```text
original A epoch
  -- proved A→B acceptance, revision 1→2 --> fresh B epoch
  -- proved B→A acceptance, revision 2→3 --> fresh returned-A epoch
```

The original shared checkpoint epoch is anchored to that checkpoint's actual
persisted record. Subsequent epochs are identified by the specific proved
acceptance event and predecessor, not by array offset, UUID order, owner alone
or timestamp alone. Revision transitions are evidence from motorcycle/receipts,
not an invented ownership-row revision field.

### B. Secondary evidence

Issuer/recipient and acceptance request, prior CURRENT record, before/after
motorcycle owner and revision, fresh epoch first appearance, start/end intervals,
status transitions, complete epoch set, and access outcomes. In L3 the exact
relations are:

| Role | Control epoch | Query epoch |
|---|---|---|
| Original A | `63758019-57ea-4fac-9385-84b0fb2101e4` | same |
| Transferred B | `c655f89a-dc56-45d2-8b9d-0d3877d67491` | `99a9ef28-b748-4d33-9ef3-f7d46bb6c27e` |
| Returned fresh A | `760c3431-1f8e-479b-ab7c-036cb0cf72c2` | `ce12f10b-80ef-4971-8072-5c9ed1602626` |

Original start is `2026-10-03T17:59:25.678Z`; both transition instants are
`2026-10-03T18:00:25.690Z`. Equal-time transitions and the zero-duration B
interval must remain visible; they do not collapse two epochs into one.

### C. Exact fields

Motorcycle relationship, `owner_id`, `status`, `started_at`, `ended_at`
including null, predecessor/event role, revision transition, current-epoch
cardinality and all non-exempt fields. At final state: original A and B
HISTORICAL, returned A CURRENT, motorcycle owner A at revision 3, one current
epoch. Check these at every stage, not just the final state.

Semantic interval instants remain exact under the presently approved decoded
boundary; no added timezone conversion, timestamp truncation or precision
normalization is proposed. Preserve original source representations in proof.
Updated metadata exemptions cannot relax these semantic interval assertions.

### D. Allowed differences

Newly allocated epoch UUIDs and declared nonsemantic creation metadata.
Credential/receipt identities require Rule 2, not the epoch UUID map.
Health snapshot FKs can reference their own paired epochs without rewriting
either value.

### E. Never normalized/aliased

Owner, status, interval, motorcycle, lifecycle event direction, original-versus-
returned role, revision, active-epoch count, Health version or fingerprint.
Original A and returned A are distinct even though the owner string repeats.
An epoch map must never be inserted into a stored fingerprint preimage.

### F/G. Ambiguity and conflict

If event evidence cannot establish predecessor/creation, or multiple new epochs
could be the result, correspondence is ambiguous. Pairing returned A with B,
reusing original A on return, an unexpected epoch, extra/missing CURRENT row,
wrong owner/interval/revision, or inconsistent cross-reference is a conflict.
No positional or UUID-order fallback and no matching solely on CURRENT status.

### H. Regression protection and fingerprints

Verify the whole graph, all epoch rows and transitions, fresh-ID inequality
within each leg, current owner, access changes and replay behavior. Snapshot
history must remain attached to its original literal epoch; cross-epoch reuse
or historical mutation fails independently of equal public scores.

The returned epochs legitimately enter different literal preimages and produce:

```text
control: 5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68
query:   c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1
```

Record them as **unequal**, not aliases. Apply section 7; valid epoch
correspondence alone proves neither hash correctness nor complete dependency
equivalence. Preserve exact historical values and all version/epoch isolation.

## 6. Rule 4 — Public RAHAL motorcycle identity correspondence

### A. Primary matching key

Use **scenario-scoped allocation event + authenticated creator + exact client
creation operation/entity intent + verified persisted motorcycle relationship**.
The semantic fixture slot helps locate the actual POST/response/row; it is not
an authoritative identity and is never substituted into production payloads.
L4's secondary slot is `rp-L4-bike-subscription`, separately allocated after
the control/query fork.

### B. Secondary evidence

Actual `POST /motorcycles` request, 201 response, exact private ID and parent
owner, catalog/configuration and mileage, returned public ID, persisted row,
reservation provenance, sync entity/change references and lifecycle observations.
The creation route has no presentation Q in either L4 leg.

If the saved capture lacks reservation evidence or later identity observations,
mark those proof obligations **unproved**; a helper's source code is not evidence
that every per-entity persistence/immutability assertion executed.

### C. Exact fields

Creation intent/body, authenticated owner, private entity key where supplied
identically by the fixture, catalog configuration/identity type, factual
motorcycle fields, mileage, revision, lifecycle status, garage access state,
sync type/entity ID/operation/revision and cursor `"3"` for this L4 change,
and all non-exempt payload fields. Across views **within each leg**, public ID
must equal its original allocation exactly.

### D. Allowed differences

Only the independently generated public passport ID, with valid format and a
proven reservation/allocation/row relation; independently generated private IDs
require their own explicit proved entity relation rather than this passport
rule. Declared server creation metadata can differ. No other field gets a
passport-based exemption.

L4's allocated public values are:

```text
control: RAHAL-MC-C2B01A5F3F65FD5D2266905D68C9030D
query:   RAHAL-MC-55F5930BF2DF3780B9566B041EDD09EB
```

### E. Never normalized/aliased

Do not alias public identities globally, derive them from fixture labels,
rewrite reservation/row/sync values, ignore the passport field, or equate
different motorcycles merely because they share make/model/year. Never exempt
an identity change on an existing within-leg motorcycle, including transfer,
entitlement expiry, deletion or restoration.

### F/G. Ambiguity and conflict

Two creation candidates for the same asserted event, missing persisted linkage,
unproved reservation or inconsistent capture denies correspondence. Duplicate
passport allocation within a leg, a passport changing on an existing bike,
swapped primary/secondary bikes, wrong creator/private key, unmatched bike,
many-to-one pairing or inconsistent response/row/sync passport is a conflict.

### H. Regression protection — three separate identities

| Proposition | Meaning in L4 |
|---|---|
| Same semantic fixture/entity role | Yes: secondary subscription-only creation intent in paired controlled executions |
| Same persisted motorcycle | **No shared live row identity across the two restored executions**; each has its own allocated row, despite identical client-supplied private key spelling |
| Same public RAHAL identity | **No**: the literal public passport strings differ |

None implies the others automatically. Verify every raw linkage and per-leg
immutability, reservation uniqueness, full row/payload equality except the
proved allocated field, counts, entitlement/access outcomes and exact receipt
replay. Swapping two otherwise identical motorcycles must conflict because
their creation events/private relationships/passport provenance differ.

## 7. Cryptographic boundary — L2 and L3 cannot be solved by ID aliases

### Current distinct serializers

- Transfer credential digest: SHA-256 of the original credential string.
- Transfer receipt request hash: SHA-256 of the exact
  `JSON.stringify({credentialId, credential: credentialHash(credential)})`
  constructed by the route. Property order matters.
- Health fingerprint: SHA-256 of the exact route's JSON serialization of its
  complete original object at `healthIntelligence.ts:149–159`.
- Ordinary sync command hashing must keep its own existing serializer contract;
  the harness's sorted-key command hash at `replayPresentationHarness.ts:19–25`
  must **not** be substituted for transfer receipt or Health fingerprint hashing.

This is an evidence-proof specification, not a proposed production serializer.
No canonicalized epoch, normalized UUID, reordered key set or fixture identity
is used as a digest preimage.

### Proposed derivation proof, if separately authorized later

For each digest-bearing pair:

1. Preserve both original digest strings and identify the exact serializer,
   source boundary, original preimage bytes and allocation/causal evidence.
2. Independently verify each digest against **its own** original bytes; retain
   byte length/content reference and verification result. Do not reconstruct
   a historical preimage from today's row state.
3. Compare complete preimage dependency trees with explicit original types,
   array order, absent/null states and timestamp representations.
4. Require all nonallocation leaves to be literally equal. Permit differing
   allocation leaves only where a prior typed relation proves the source event,
   authority and per-leg references. Each difference must have its own proof.
5. Preserve derived child digests without aliasing them. For L2, explain the
   differing credential digest by proving its original credential allocation and
   hash computation, before explaining the parent receipt hash. For L3, prove
   that the literal epoch difference is from Rule 3 and that there are no
   additional unapproved maintenance/evidence/history/time/version differences.
6. Emit separate results: `literalDigestEqual`, `eachLegDigestValid`,
   `dependencyDifferenceProofComplete`. Never report the latter two as the first.

Credential secrets must not be published in a proof manifest. A future verifier
would consume restricted original evidence or approved isolated deterministic
test inputs; the public proof keeps references, digests and results, not tokens.
If original credential material/preimage bytes are unavailable, proof is
unavailable; having two hash strings is not enough.

**The present saved pure-calculator inputs are not the complete fingerprint
preimage.** They do not by themselves prove maintenance object serialization,
literal epoch, generic revision, all source ordering or time-bucket bytes.
Existing evidence is sufficient to explain the four assertion causes, not to
assert that this new complete derivation proof already exists.

### Contract consequences

Two safe future paths exist; neither is implemented or approved by this report:

- **Preserve the current exact-digest contract:** obtain separately approved,
  isolated fixture control of every causally relevant allocation input
  (credential UUID **and secret**, ownership epochs, snapshot tie identities,
  and any other digest-bearing generated dependency). Real production routes
  still compute/persist their normal digests. Equal original preimages must
  produce equal digests; any mismatch fails. Fixtures must preserve fresh epochs,
  distinct original/returned roles, idempotency, collisions/reservations and
  the equal-time tie case, rather than bypassing lifecycle logic.
- **Add a separately approved derivation contract:** accept complete per-leg
  digest validation and dependency correspondence as a **distinct assertion**,
  while continuing to record literal inequality. This is a material change to
  the current exact-fingerprint/request-hash paired oracle; it cannot be
  installed as an unnoticed normalization rule or retroactively PASS this run.
  Ordered history must still satisfy section 3 independently.

Until one is explicitly approved and fully proved, unequal required hashes/
fingerprints remain unresolved under the existing gate.

## 8. Correspondence proof manifest — proposed structure

The manifest is append-only evidence about relations, not a rewritten control/
query manifest. Original captures stay intact and source hashes remain recorded.
The structure below is a specification, **not an instantiated successful proof**:

```text
header
  modelIdentifier, modelApprovalReference (absent until approved)
  scenario, controlLeg, queryLeg, sourceArtifactPathsAndSHA256
  exactContractVersion, sourceCodeDigests, captureCompleteness
  observedRawScenarioResult, finalGate

matchedRecordPairs[]
  namespace, scope, pairLabel
  control: rawRecordIdentity, artifactPath, stage, eventReference
  query:   rawRecordIdentity, artifactPath, stage, eventReference
  primaryKeyComponents (original values and relation references)
  matchingReason, secondaryEvidenceFieldsAndPaths
  prerequisitePairReferences, uniquenessProof, reverseUniquenessProof
  exactImmutableFieldsCompared[]
    path, originalControlValue, originalQueryValue, equalityResult
  generatedFieldsAllowedToDiffer[]
    path, originalControlValue, originalQueryValue
    allocationEvidence, ruleReference, consistencyResult
  forbiddenDifferenceChecks[], completeObjectKeyAndCountChecks
  reusedObservationReferences[], status, unresolvedObligations[]

digestProofs[]
  pairReference, digestPath, originalControlDigest, originalQueryDigest
  literalDigestEqual
  serializerIdentifier, serializerSourceReference
  controlPreimageReference, queryPreimageReference (restricted where sensitive)
  eachLegDigestVerificationResult
  completeDependencyDifferences[]
    originalPathAndValuesOrRestrictedReferences
    allocationPairReferenceOrNestedDerivationProof
  dependencyDifferenceProofComplete, missingEvidence[], result

orderedResponseProofs[]
  endpoint, actor, epoch, stage, limit
  originalControlSequence, originalQuerySequence
  rowToDTOAssociationProofs (include category sequence)
  perLegProductionOrderCheck, perLegFilterAndTruncationCheck
  crossLegIndexCorrespondenceCheck, exactDTOChecks, result

unmatchedRecords[]
  leg, namespace, originalIdentity, artifactPath, reason
conflictingCandidates[]
  attemptedKey, allCandidateIdentitiesAndPaths, conflictingEvidence
ambiguousCandidates[], missingEvidence[]
summary
  matched/unmatched/conflicting/ambiguous counts
  literalMismatches, derivationUnproved, orderMismatches
  originalRawResults, proofCompletion (not inferred from match count), gate
```

A proof cannot be marked complete while unmatched records, ambiguous candidates,
unverified immutable fields, missing required preimages, or failed sequence
checks remain. A matched-record count must never be used as a proxy for full
assertion completion. An equal UUID/string needs the same provenance checks as
an unequal generated ID; accidental equality is not identity proof.

The relation graph is established in dependency order: motorcycle creation/
checkpoint facts → credential allocation/acceptance events → ownership epochs →
snapshot identity/derivation → categories → projections and ordered history.
Public passport references attach only after their real motorcycle allocation
is proved. Receipt nodes are matched only after their credential event is proved.
Preimage dependencies may add further required nodes; no cycle is resolved by
assuming the very equality being proved.

## 9. Static design validation and required regression sensitivity

These are paper-level counterexamples defining future oracle behavior, **not
executed tests or mutation evidence**:

| Counterexample | Mandatory design outcome |
|---|---|
| R2 baseline 0/create 3 reversed at equal time | Semantic pairs identifiable; cross-leg ordered sequence still fails |
| Baseline and create equal scores but different inputs | Cannot pair by score; source identity/fingerprint checks remain |
| Delete reuses baseline | Preserve one record and multiple observations; no invented delete snapshot |
| Snapshot inserted or omitted, or 100-row cutoff differs | Count/filter/truncation/sequence fails, even if surviving values match |
| Category points to another snapshot or duplicate category ID appears | FK/uniqueness/count conflict; no row coalescing |
| Composite credential UUID corresponds but operation suffix differs | Receipt identity conflict |
| Same-looking credential UUID belongs to a different bike/recipient | Credential membership conflict before composite mapping |
| Credential digest or receipt hash changes with no original preimage | Derivation unproved; do not alias the hashes |
| Correct-looking semantic pair but one digest does not hash its own bytes | Derivation mismatch |
| Epoch differs plus service verification, source order or UTC bucket changes | Unapproved dependency difference; cannot explain solely by epoch |
| Original A paired with returned A by owner equality | Lifecycle conflict; fresh epoch and causal predecessor checks fail |
| Returned A paired with B because sorted UUID position matches | Owner/status/role conflict; no binding occurs |
| Two fresh epochs appear for one acceptance | Ambiguous/extra-row failure; no arbitrary candidate selection |
| Public passport changes within one leg after transfer/expiry | Immutability conflict |
| Two similar secondary motorcycles swap passports/rows | Creation event/private linkage/reservation conflict |
| Same fixture label reused in another scenario | Scope/namespace prevents cross-scenario relation |
| API category order or history order changes despite equal bags | Ordered-response failure; no generic sorting |
| Unknown extra field appears only on one side | Key-set/exact-field failure; no automatic generated-field exemption |
| Exact replay response or persisted state changes inside one leg | Within-leg exact oracle fails; cross-leg allowance cannot apply |

### Read-only validation conclusion

The design covers all requested A–H elements for the four rule families,
keeps semantic/literal/derived propositions separate, retains original
cryptographic evidence, and explicitly leaves R2 ordering and L2/L3 exact-digest
closure unresolved. It does not claim the proposed proof machinery has run or
that these sensitivity cases passed.

## 10. Final gate and stop

**Design report delivered. No implementation. No tests or scenario reruns.**

The safest next decision, if separately authorized, is whether to preserve
literal paired digest/order assertions through deterministic isolated
allocations, or approve a narrowly specified derived-integrity assertion in
addition to the retained raw literal comparison. Neither choice is activated
here. No production or historical Health change is needed merely to define
test correspondence.

**Replay × Presentation = NOT PASS.**

Raw result remains **15 executed; 11 PASS; R2/L2/L3/L4 FAIL; 0 BLOCKED;
0 ADJUDICATION_REQUIRED**. This report does not upgrade those results.

**Stop after this report and final gate state.**