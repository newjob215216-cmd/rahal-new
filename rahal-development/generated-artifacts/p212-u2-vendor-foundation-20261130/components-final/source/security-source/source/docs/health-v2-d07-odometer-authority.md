# Health V2 — D07 odometer authority, mileage adjudication and correction boundary

## 1. Executive status

**PASS:** bounded structural/software implementation including D07.1 timestamp
precision closure. **OPEN:** external authority
contracts. **NOT_ESTABLISHED:** physical odometer truth or physical Health.
**NOT_TESTED:** scientific validation and independent approval.

D07 is an internal read-only interpretation of existing mileage, not a second
mileage system. Application-current mileage stays useful but unverified.
No winner, physical model, production activation, adjudication authority,
public endpoint, migration or V9 change was introduced.

The final D07.1 counts, reproduced after the cancelled D08 inspection, are
**EXECUTED COMMAND RESULTS**: focused D07 **6 suites / 143 tests**;
combined full Health D01–D07 **57 suites / 947 tests** (one combined command,
not an arithmetic sum). Exact commands and logs are in §39.
The broader complete API inventory below is a **SUM OF SEPARATE VERIFICATION
SCOPES**, not one command and not rerun during this cleanup. That inventory
has **98 suites / 1,261 tests**, of which **97 suites / 1,253 tests pass**;
the existing opt-in live-map suite's eight tests remain NOT_TESTED, not new skips.
All 26 actual-source D07/D07.1 mutants are killed. There is no independent approval.
Earlier D07-only counts in the failure/history trail are not final closure counts.

## 2. Scope

**PASS:** D07 and its narrow D07.1 closure only; all 1,056 logical lines of the
original brief and the complete 4,451-byte D07.1 brief were read.
**OPEN:** next phase selection. **NOT_ESTABLISHED:** physical validity.
**NOT_TESTED:** D08/D09/D10.

Orientation covered the D06 report, canonical manifest/loader, D02 primitives,
D04/D05/D06 composition, existing odometer/measurement semantics, ride SAVE,
maintenance and correction schemas, ownership and Passport integration harness.
Command-boundary compatibility, historical-context and package-local mobile
compiler memories were applied. No maintenance policy or product work was added.

## 3. Files changed

**PASS:** bounded existing-file changes. **OPEN:** none for this scoped edit.
**NOT_ESTABLISHED:** new authority. **NOT_TESTED:** every possible legacy binary.

`artifacts/api-server/src/lib/odometerAuthority.ts` adds nine forbidden command
field names: authenticated, measured, manufacturer_verified, odometer_truth,
correction_approved, adjudicated, winner, health_mileage and physical_mileage.
Existing traversal/error handling, mileage calculations and receipt hashes are
unchanged. D07.1 additionally changes:

- `artifacts/api-server/src/lib/rideState.ts`: retain Date milliseconds directly;
  preserve supported microsecond START instants with the same inclusive replay window.
- `artifacts/api-server/src/routes/ride.ts`: use the precise START validator and
  preserve exact SAVE/deletion event ordering rather than Date/string coercion.
- `lib/db/src/schema/rahal.ts`: a lossless application codec for existing ride
  start/end, session start and discard-audit start columns. SQL types, migrations,
  persisted historical timestamps and ownership columns are unchanged.
- `artifacts/api-server/src/lib/privateHistory.ts`: preserve submillisecond
  instants during ride hydration and compare start/end exactly; legacy millisecond
  Date hydration and semantic hash spelling stay compatible.
- `artifacts/api-server/src/routes/account.ts`: migration hydration accepts that
  already-validated Date/string representation; no historical rewrite is run.
- `artifacts/rahal/lib/rideOutbox.ts`: retain explicit microseconds in the existing
  production serializer; numeric local clocks retain millisecond ISO spelling.
- `artifacts/rahal/lib/historySync.test.ts`: add persisted production-sender/lost
  acknowledgement coverage, with all pre-existing assertions retained.
- `artifacts/api-server/src/test/mileage-evidence.integration.test.ts`: remove
  the original default-START workaround; all assertions remain unchanged.

This existing report is updated, not replaced by a new architecture.

## 4. Files added

**PASS:** ten files cumulatively (eight original D07, two D07.1 test suites).
**OPEN:** none. **NOT_ESTABLISHED:** production activation.
**NOT_TESTED:** future activation contracts.

- `artifacts/api-server/src/lib/mileageEvidenceBoundary.ts`
- `artifacts/api-server/src/lib/mileageEvidenceProjection.ts`
- `artifacts/api-server/src/test/mileageEvidenceFixtures.ts`
- `artifacts/api-server/src/test/mileageEvidenceBoundary.test.ts`
- `artifacts/api-server/src/test/mileageEvidenceMutations.test.ts`
- `artifacts/api-server/src/test/mileageEvidencePerformance.test.ts`
- `artifacts/api-server/src/test/mileage-evidence.integration.test.ts`
- `artifacts/api-server/src/test/rideTimestampPrecision.test.ts`
- `artifacts/api-server/src/test/ride-timestamp-precision.integration.test.ts`
- `docs/health-v2-d07-odometer-authority.md`

## 5. Files removed

**PASS:** none. **OPEN:** none. **NOT_ESTABLISHED:** any need for replacement
architecture. **NOT_TESTED:** not applicable to file removal.

No package, lockfile, migration or generated API contract changed. D07.1's mobile
serializer edit preserves timestamp precision; it does not redesign sync.

## 6. Existing abstractions reused

**PASS:** reuse, not replacement. **OPEN:** external policy contracts.
**NOT_ESTABLISHED:** scientific authority. **NOT_TESTED:** future policy versions.

The operational response calls existing `odometerAuthority`. Strict parsing uses
existing Zod, canonical `decimal`/microsecond `instant`, profile references,
canonical-envelope validation and candidate hash verification. D06's descriptor/
bulk inspector is reused per source. The actual loader uses the canonical owner/
entitlement checks and same repeatable-read, read-only transaction for D07 and
`loadUsageEvidence`; the latter retains D02 profiles and optional D04/D05 sparse
evaluation with its existing D03 authority constraints. Limits are not loosened.

D07.1 reuses the existing canonical microsecond `instant` implementation unchanged.
No ownership comparison, tolerance, current-time substitution or created-at
substitution was added. JavaScript clock defaults have millisecond precision;
explicit supported timestamp strings can retain up to six fractional digits.

## 7. D07 contract

**PASS:** strict internal `health-mileage-d07/1`. **OPEN:** authenticated capture.
**NOT_ESTABLISHED:** historical replay. **NOT_TESTED:** arbitrary transport stacks.

The request contains only version, manifest hash and explicit evaluation time.
Evaluation time must match the canonical envelope, not the current clock.
Sources are strict typed data; all unknown properties reject rather than strip.
The pure evaluator is not an authorization capability. The application adapter
accepts no caller mileage sources, authority fields or authenticated-device claims.

Limits: 10,000 sources, 16 MiB aggregate serialized source bytes, 128-character
references, 64-character times, 32 fractional decimal digits, 128-character
numeric strings, 32 lineage/support references, 32-edge longest lineage path,
1,024-character proposal reasons. Descriptor checks precede parsing; cycles,
accessors, hidden properties and non-data prototypes fail closed. Canonical
request transport is capped at 262,144 bytes and requires exact canonical bytes.
Unchanged canonical and D06 budgets still apply to actual composed DB reads:
10,000 pure sources is not a promise to load 10,000 rides through D06's 64-ride
window. SQL proposal reason lengths are checked before reason acquisition.

## 8. Mileage record types

**PASS:** all ten distinctions. **OPEN:** unsupported-source contracts.
**NOT_ESTABLISHED:** authentication. **NOT_TESTED:** external class registries.

Reported, observed, documented, imported and historical mileage preserve their
different representations. Ride distance remains ride distance. A correction
proposal remains pending. Adjudication-pending and unsupported/unresolved inputs
remain explicitly unresolved. `authoritative_current_mileage` can only come from
the existing canonical application field; a source attempting that kind rejects.
Documented existing mileage events retain existing `observed_mileage` vocabulary,
not a competing interpretation. Maintenance provides documented context.

## 9. Authority layers

**PASS:** owner, documented, observed, device, workshop, manufacturer claim,
system-derived, proposal, adjudicated claim and physical-truth claim stay distinct.
**OPEN:** independent authority contracts. **NOT_ESTABLISHED:** authenticated or
adjudicated authority. **NOT_TESTED:** real manufacturer/device verification.

All source authority remains `not_established`. An adjudicated/physical-truth
label is an unsupported claim with an explicit blocker, not an approval.
Neither source prestige nor field spelling supplies a capability.

## 10. Current mileage vs physical odometer

**PASS:** operational authority retained. **OPEN:** physical authentication.
**NOT_ESTABLISHED:** true odometer. **NOT_TESTED:** instrument calibration.

Existing application SAVE can increment current mileage once, including replay.
Existing reported events and pending correction APIs do not make their proposed
values current. D07 reads cannot change it. Repeated actual D07 reads preserve
the database's current mileage and revision. V9 continues using existing
application semantics; old results are neither recalculated nor reinterpreted.

## 11. Provenance

**PASS:** explicit identity, source type/layer, motorcycle, epoch, configuration,
component, times, document/ride/device/provider, version, extraction, dependency,
replacement claim, proposal and privacy fields.
**OPEN:** absent capture. **NOT_ESTABLISHED:** inferred provenance.
**NOT_TESTED:** unavailable historical capture contracts.

Null stays null. The real loader never borrows today's epoch/configuration as a
historical source pin. Canonical mileage observations supply recorded time,
value, previous value and authorized evidence reference, not observation time.
Proposal reason and timestamp come from the actual owner-scoped stored row.
Maintenance time remains event time. Ride start remains event time; no sensor
observation is invented. Raw device metadata is not authenticated or copied.
Normalized values retain all distinct original decimal spellings in sorted
`originalValues`, without first/last representation selection.

## 12. Time semantics

**PASS:** distinct event/observation/recording/effective/evaluation/proposal times.
**OPEN:** physical freshness policy. **NOT_ESTABLISHED:** historical state from
today's current value. **NOT_TESTED:** calibrated device clocks.

Malformed calendars reject; future times block eligibility. Missing observation
time never becomes recording time or now. Recording before observation is a
clock-order conflict. Cross-epoch timestamps remain unresolved. Comparisons use
normalized microsecond UTC instants; later reports never rewrite earlier values.

D07.1 closes the underlying Date-default defect: `String(Date)` omitted the
fraction before parsing. Direct `Date.getTime()` retains it. Explicit
submillisecond START values use canonical instant normalization without a Date
round-trip. The existing five-minute future/30-day replay window stays inclusive;
one microsecond beyond either bound is rejected. Legacy Date-parseable
millisecond spellings remain supported. No old row or receipt is rewritten.

## 13. Monotonicity

**PASS:** increase, equality, decrease and unresolved conflict are separate.
**OPEN:** adjudication of decreases. **NOT_ESTABLISHED:** fraud/impossibility.
**NOT_TESTED:** a physical monotonicity model.

Sorted comparable observation groups produce reported increase/equality or
`DECREASE_UNRESOLVED`. Conflicting groups remain unresolved, with no chosen
representative. Null intermediate values remain missing; comparisons can expose
the two available endpoints without filling the gap. Positive lower values are
accepted as claims, not automatically accepted corrections or rejected fraud.

## 14. Unit and conversion safety

**PASS:** explicit units and exact base-ten comparison. **OPEN:** approved miles
conversion. **NOT_ESTABLISHED:** km/mi equivalence. **NOT_TESTED:** nonexistent
approved conversion infrastructure.

The existing stored mileage contract uses km. No approved exact km/mi utility
was found in this boundary. `mi` is retained as an unsupported source-unit claim,
with `UNIT_CONVERSION_NOT_ESTABLISHED`, not normalized into km. Missing unit
blocks; other units reject. No implicit unit for `"100"`, floating comparison,
tolerance, new conversion coefficient or independent converted source exists.
10000 km and 6213.7 mi stay separate unresolved representations. Exact decimals
beyond IEEE integer precision remain distinguishable.

## 15. GPS/ride-distance boundary

**PASS:** no GPS/ride-to-odometer promotion. **OPEN:** absent saved ride pins.
**NOT_ESTABLISHED:** odometer from route totals. **NOT_TESTED:** physical distance
calibration.

The required 5 km ride, 10000→10004 odometer, next 5 km ride case creates no
correction. Distances below/above that delta, including 0 and 50000, stay separate.
Actual duplicate SAVE preserves one operational increment; deleted rides and
spanning-epoch rides are excluded. Route-less saved rides remain distance claims.
The unchanged D06 integrations also cover imported unbound rides, missing routes,
repeated routes, route privacy and saved configuration changes. No aggregate
distance, wear, confidence or odometer inference is computed.

The original D07 integration now uses omitted/default START, not the temporary
explicit-ISO workaround. D07.1's .013 default passes START→SAVE→DB→D06/D07 inside
the .012 ownership epoch. Supplied .012001 survives the same chain and receipts.

## 16. Correction proposals

**PASS:** value, previous value, reason, timestamp, supporting references,
ownership scope, source, lineage and unresolved authority.
**OPEN:** future approval infrastructure. **NOT_ESTABLISHED:** accepted correction.
**NOT_TESTED:** nonexistent approval workflow.

D07 can represent a correction proposal, not persist or approve it. Existing
owner API can persist a PENDING proposal. A stored previous/proposed disagreement
remains a conflict even when historical pins are absent. Real duplicate receipt
replay is identical; changed payload/same operation returns 409. Reason text is
owner-private and SQL-bounded before acquisition; oversized records are neither
truncated nor rewritten to fit.

## 17. Adjudication

**PASS:** NO_CONFLICT, CONFLICT, ADJUDICATION_PENDING and
ADJUDICATION_NOT_ESTABLISHED are distinct. **OPEN:** an established authority
workflow. **NOT_ESTABLISHED:** ADJUDICATION_ESTABLISHED. **NOT_TESTED:** external
approval policy.

Incomplete comparison metadata produces NOT_ESTABLISHED, not a fabricated
NO_CONFLICT. No first, last, newest, largest, owner, document, workshop or GPS
winner exists. Proposal acceptance and correction-write capabilities are false.

## 18. Conflict matrix

**PASS:** twenty named cases. **OPEN:** resolution policy.
**NOT_ESTABLISHED:** an automatic winner. **NOT_TESTED:** exhaustive combinations.

Same-time, same-scope km disagreements flag every comparable source for:
owner/document, owner/workshop, document/workshop, two documents, two workshops,
two owners, device/owner and imported/local. GPS/odometer remains noncomparable.
Current/historical is not retroactively compared. The remaining cases are
same timestamp/different value, same-source duplicate, differing units, missing
units, differing motorcycles, epochs, configurations, future mileage, stale
historical mileage and proposal/current. These respectively preserve conflict,
deduplicate, abstain, reject scope, or expose unresolved proposal state rather
than selecting a convenient source. Unknown physical freshness is not guessed.

## 19. Ownership/epoch

**PASS:** existing owner/garage authorization precedes source acquisition on one
snapshot. **OPEN:** absent historical epoch capture. **NOT_ESTABLISHED:** epoch
inference from uploader. **NOT_TESTED:** D09 historical reconstruction.

Real transfer during active ride denies previous-owner reads, STOP and later
offline proposal submission. New owner cannot see the old private proposal
ledger. New-owner proposals stay pending. A saved new-owner ride starting before
transfer is excluded. Pure cases cover old/missing/mixed epochs; no previous-owner
claim alters current authority or current-owner action rewrites earlier mileage.

Exact boundary tests include equality, one microsecond before and after, and
.999→the next whole second. **Case B clarification:** ticking into the next second
changes the temporal coordinate, not ownership. Under the existing inclusive
`started_at >= current_epoch.started_at` predicate, a ride at 01.000 is inside an
otherwise still-current epoch beginning at 00.999. An actual transfer, not clock
rounding, closes/replaces the epoch. The active-transfer test preserves the start
before the transfer and then verifies the existing private-session purge,
old-owner denial and exact new-epoch current-owner inclusion.

## 20. Motorcycle identity

**PASS:** source identity must match motorcycle, not merely user/model.
**OPEN:** external VIN/device attestation. **NOT_ESTABLISHED:** reused device as
identity proof. **NOT_TESTED:** manufacturer identity service.

Foreign motorcycles are denied in real loader calls; pure source mismatch
withholds metadata and value. Different configuration/model identity blocks
comparison. Device/provider strings confer no ownership. Same-source imports and
aliases confer no independence. Current catalog updates do not pin old records.

## 21. Rollback/reset

**PASS:** all named sequences tested. **OPEN:** explanation/adjudication.
**NOT_ESTABLISHED:** fraud, reset or physically impossible decrease.
**NOT_TESTED:** instrument reset verification.

10000→10050→10100: two reported increases.
10000→9950 and 10000→5000: unresolved decreases.
10000→10000: reported equality.
10000→null→10100: missing intermediate and available endpoint increase.
10000→10100→10050: increase then unresolved decrease.
10000 km→6213.7 mi: no approved conversion/comparison.

## 22. Odometer replacement

**PASS:** owner/document/workshop/manufacturer/unknown claims remain distinguishable.
**OPEN:** authenticated replacement contract. **NOT_ESTABLISHED:** replacement
occurred. **NOT_TESTED:** physical instrument inspection.

Every non-none replacement claim carries
`REPLACEMENT_CLAIM_NOT_AUTHENTICATED`. No lifetime total is reconstructed, reset
offset added, previous mileage erased or lower reading accepted by that label.

## 23. Maintenance interaction

**PASS:** documented context, no record rewrite. **OPEN:** physical evidence
policy. **NOT_ESTABLISHED:** schedule as odometer authority.
**NOT_TESTED:** new maintenance policy.

Actual maintenance rows supply completed mileage and event time. D07 before/after
database assertions preserve those rows. No history recalculation, scheduling
change, interval model, service sufficiency or mileage-since-service Health
calculation is introduced. The maintenance-authority mutant is detected.

## 24. Health interaction

**PASS:** structured metadata and authority diagnostics only.
**OPEN:** target-specific scientific sufficiency. **NOT_ESTABLISHED:** physical
Health. **NOT_TESTED:** calibration/aggregation.

There is no wear, condition, severity, risk, failure probability, lifespan,
Health score or contribution. `metadataEligible` means complete comparable
structural metadata in synthetic cases, not valid physical evidence. D06 and
optional D04/D05 evaluations keep their own eligibility and contribution limits.

## 25. Mileage-dependent recency boundary

**PASS:** operational/reported/observed/ride/proposal representations separate.
**OPEN:** future scoped recency policy. **NOT_ESTABLISHED:** mileage-derived
freshness or wear. **NOT_TESTED:** future Health recency calculations.

Times and values are exposed for future research, not converted into mileage
since service, observation age thresholds, numerical freshness or condition.

## 26. Duplicate/source independence

**PASS:** no duplicate benefit. **OPEN:** evidence independence policy.
**NOT_ESTABLISHED:** unknown dependence as independence.
**NOT_TESTED:** exhaustive alias discovery outside declared lineage.

Identical normalized same-ID rows deduplicate; conflicting same-ID variants
reject. Original decimal spellings are retained as a sorted set. Declared copies,
AI/OCR summaries, same receipt/PDF/ride/workshop imports and unknown dependencies
never acquire independence. Lineage cycles, dangling references and excessive
longest path reject independent of input ordering. Ancestor blockers propagate
forward; an unauthorized ancestor cannot be laundered.

## 27. AI/OCR boundary

**PASS:** extraction is not original authority. **OPEN:** validated extraction
workflow. **NOT_ESTABLISHED:** AI approval or OCR authentication.
**NOT_TESTED:** OCR model accuracy.

Strict source schemas reject all eleven brief authority names, including false
and null. Existing real command ingress now rejects those same names by presence.
Unknown extra fields are not silently stripped at the D07 boundary. Arbitrary
notes/OCR content is not recursively treated as a command; existing command
envelope traversal is preserved. AI/OCR authority mutants are both killed.

## 28. Document/workshop/manufacturer boundary

**PASS:** valuable claims remain claims. **OPEN:** independent verification.
**NOT_ESTABLISHED:** manufacturer/physical authority.
**NOT_TESTED:** external authentication contracts.

A documentary mileage string with missing motorcycle, date, epoch, provenance
or unit cannot become authoritative. Missing metadata stays missing. Workshop
does not grant manufacturer authority. Catalog membership and a field named
manufacturer_verified do not authenticate a record. No OCR source text or private
artifact is imported into a new public API.

## 29. Offline/sync

**PASS:** existing receipts/outboxes retained and compatibility tests rerun.
**OPEN:** broader device/network soak. **NOT_ESTABLISHED:** a new sync protocol.
**NOT_TESTED:** every historical client build.

Shared history-sync: 14 tests; actual mobile sender/controlled/history files:
24 tests; package history: 5 overlapping tests; phase17: 24; trash sweep: 5.
These exercise production transport builders, persisted legacy fields with both
boolean values, lost acknowledgements, receipt hash mismatch, replay, account/
owner transfer quarantine, late/out-of-order work, reconnect, partial photo sync
and deletion. Backend unchanged regression includes real migration/sync/ride
tests. D07 additionally exercises repeated mileage/proposal receipts, conflicting
same-operation payloads, old-owner offline proposal rejection and new-owner
pending proposals. No operation IDs or receipt hashes were rewritten.

D07.1 persists a microsecond record through the real shared outbox, bundles the
actual production mobile serializer, sends it to the real PostgreSQL-backed sync
API and checks exact stored time, receipt response/hash equality and semantic
duplicate behavior. The mobile production sender separately replays persisted
numeric .013, timezone-equivalent .012001 and .999999 values after lost
acknowledgements. Network/receipt simulation in that mobile unit test is explicit;
the cross-layer API integration uses real HTTP, SQL and receipts.

## 30. Privacy

**PASS:** owner-only read; real public/active/expired/revoked Passport tests.
**OPEN:** wider retention policy. **NOT_ESTABLISHED:** D09 replay/disclosure.
**NOT_TESTED:** unrelated public product surfaces.

No public D07 endpoint or proposal ledger exists. Public Passport does not emit
the private reason or D07 assessment. Wrong owner/foreign motorcycle receives
no projection. Transfer withholds old private proposals. Deleted/spanning rides
are excluded. No coordinates, routes, device metadata or private document bodies
are emitted. This is a current authorized read, not historical reconstruction.

## 31. Property tests

**PASS:** 256 valid/near-valid + 256 adverse + 256 cross-source/unit = 768
generated cases. **OPEN:** broader exploration. **NOT_ESTABLISHED:** physical
truth from synthetic cases. **NOT_TESTED:** full 100,000/million-case runs.

Seeds: 20261007, 13 and 29. Assertions cover exact values/units, reorder and
duplicate invariance, source non-promotion, ownership/motorcycle isolation,
missing-unit/future/conflict withholding and unchanged operational authority.
Generators stream one fixture at a time and accept 10,000/100,000/1,000,000+
counts. A million-count iterator's first item is consumed to verify laziness,
not misreported as a million executions. Actual 10,000-source workloads run.

## 32. Metamorphic tests

**PASS:** nineteen individually named transformations. **OPEN:** additional
transformations. **NOT_ESTABLISHED:** scientific invariance.
**NOT_TESTED:** an approved conversion that does not exist.

| Transform | Expected behavior |
| --- | --- |
| A reorder sources | Identical deterministic output |
| B duplicate exact source | One representation, no benefit |
| C alias document | Dependent, no authority/independence |
| D duplicate ride | One representation |
| E km/miles representation | Preserve miles, conversion NOT_ESTABLISHED |
| F remove unit | Withhold |
| G incompatible unit | Reject |
| H add proposal | Pending, no write |
| I remove proposal | No residual approval |
| J add conflict | All comparable rows conflicted |
| K remove conflict | Remaining comparable reading has no observed conflict |
| L change epoch | Withhold |
| M change motorcycle | Withhold value/eligibility |
| N remove observation time | Do not substitute recording time |
| O maintenance mileage | Current value unchanged |
| P GPS distance | Ride-distance semantic only |
| Q AI duplicate | Derived, not original |
| R workshop record | No authority promotion |
| S manufacturer-looking field | Reject |

## 33. Fuzz tests

**PASS:** 23 named malformed categories × four fixture seeds, plus canonical
duplicate-key transport and descriptor/depth probes. **OPEN:** broader fuzzing.
**NOT_ESTABLISHED:** exhaustive parser proof. **NOT_TESTED:** coverage-guided fuzz.

Categories: null, NaN, Infinity, negative mileage, negative distance, invalid
decimal, excessive precision, invalid/missing unit, impossible/future time,
invalid epoch/bike, duplicate-ID variants, invalid hash, malformed/cyclic/deep
lineage, huge source lists/proposals, forged authority, invalid adjudication and
version pins. Missing units/future times explicitly abstain; malformed inputs
reject. Eleven forged fields × true/false/null add 33 strict-schema probes and
33 actual HTTP rejection probes. Oversize stored reason gets a SQL preflight
rejection without row rewrite. Accessors are never invoked.

## 34. Mutation tests

**PASS:** 26 attempts, 26 passing baseline probes, 26 killed, zero survivors
(20 original D07 and six D07.1).
**OPEN:** other operators. **NOT_ESTABLISHED:** exhaustive mutation score.
**NOT_TESTED:** every possible implementation mutation.

Actual uniquely asserted implementation-source edits are bundled in isolated
esbuild modules, not wrappers modifying output after execution. Operators:
reported/documented/workshop/manufacturer→authority; GPS→odometer;
ride-distance→mileage; proposal→accepted; conflict→first/newest/largest winner;
previous epoch→current; foreign motorcycle→same; missing/incompatible unit→accepted;
negative/future mileage→accepted; AI/OCR→authority; duplicate→independent;
maintenance→authority. Negative-value admission removes both actual lexical
and normalized-sign blockers. Assertions and production files are not rewritten.

D07.1's six actual-source edits are: truncate milliseconds; round to seconds;
compare epoch/ride at second granularity; add one-millisecond epoch tolerance;
substitute current time; substitute created_at for started_at. The truncate,
round and current-time START mutants run isolated compiled source copies. The second-granularity,
tolerance and created-at projection mutants execute isolated loader copies against
the real disposable database, each with an unchanged passing baseline probe.
Every mutation site is asserted unique; production file bytes are checked unchanged.

## 35. Integration

**PASS:** seven original D07 real PostgreSQL/API tests plus D07.1's 17-test
PostgreSQL suite (14 scenarios and three real-query source-mutation probes).
No SQL/auth/API mocks are used.
**OPEN:** absent capture/authority contracts. **NOT_ESTABLISHED:** external
verification. **NOT_TESTED:** production database mutation.

1. Owner report/proposal APIs, identical receipts, mismatch 409, private reason,
   existing operational authority, repeated read-only canonical/D06 composition.
2. Actual START/STOP/SAVE and duplicate SAVE: one 5 km operational increment,
   route-less distance context, repeated D07 reads do not change mileage/revision.
3. All eleven unauthorized authority fields at actual mileage-event ingress.
4. Real maintenance immutability, current catalog mutation without historical
   pins, deleted ride exclusion, wrong owner and foreign motorcycle.
5. Public/active/expired/revoked Passport without private proposal disclosure.
6. Oversize stored reason rejected by pre-acquisition SQL text budget.
7. Active-ride ownership transfer, old-owner STOP/proposal denial, new-owner
   pending proposal, old private ledger withheld, spanning-epoch ride excluded.

The unchanged D01-D06 suites additionally exercise component/profile, causal/
eligibility composition, private evidence, importer/sync and route contracts.
Only disposable databases apply the existing committed migration chain.

D07.1 covers all A–M cases explicitly:

| Case | Actual check |
| --- | --- |
| A | .012 epoch / .013 START retained and included |
| B | .999 / next second retained; no invented ownership transition |
| C | Exact equality included |
| D | One microsecond before excluded |
| E | One microsecond after retained and included |
| F | Omitted START default through SAVE, raw DB and composed D07 |
| G | Persisted outbox, production serializer, real sync and microsecond DB |
| H | Exact START/SAVE receipt replay, unchanged hash/response, changed payload409 |
| I | Active transfer preserves pre-transfer timestamp; existing private purge retained |
| J | Previous-owner STOP/SAVE and D07 reads denied |
| K | Current-owner exact new-epoch ride accessible; old private ride absent |
| L | Existing future window and D07 FUTURE_TIME protection retained |
| M | Malformed, too-old and unsupported-precision START rejected with no row |

An additional scenario checks microsecond discard-audit retention, rejects an end
one microsecond before its start, and rejects deletion one microsecond before the
saved end. These are exact comparisons, not fuzzy windows.

## 36. Performance observations

**PASS:** measured actual evaluations, not rejection substitutes.
**OPEN:** production workload characterization. **NOT_ESTABLISHED:** capacity SLA.
**NOT_TESTED:** fleet throughput, native soak or million-source evaluation.

Observations from the initial complete 55-suite run, one evaluation unless
specified. All 10,000 rows reach parsing/evaluation; the history workload emits
9,999 transitions and duplicate-heavy emits one representation.

| Workload | Generation ms | Wall ms | CPU user/system µs | Heap delta bytes | RSS bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 source | 9.85 | 3.74 | 3203 / 21 | 834304 | 106827776 |
| 100 sources | 3.03 | 16.60 | 6543 / 8575 | -334760 | 108793856 |
| 1,000 sources | 8.60 | 71.12 | 109680 / 15690 | 2944752 | 132927488 |
| 10,000 sources | 81.07 | 568.76 | 616915 / 128378 | 67373944 | 203948032 |
| Conflict-heavy 10,000 | 59.37 | 531.11 | 565568 / 98201 | 91848080 | 293646336 |
| Proposal-heavy 10,000 | 59.35 | 617.10 | 658542 / 4394 | -66412648 | 299462656 |
| Duplicate-heavy 10,000 | 106.93 | 580.11 | 686459 / 5527 | -56819936 | 300032000 |
| Historical chain 10,000 | 71.00 | 441.60 | 631541 / 15208 | -21369072 | 303280128 |
| 100 repeated ×100 sources | 4.09 | 409.23 | 638270 / 15183 | 64435616 | 300752896 |

GC can make heap deltas negative. RSS is a sample, not a measured peak. CPU is
Node process CPU, not PostgreSQL CPU. Same-time ordinary source workloads are
intentionally disagreement-dense; the separate history workload exercises
timeline ordering. Exact comparison uses bounded BigInt decimal scaling.
Grouping/sorting avoids a quadratic all-pairs conflict graph.

## 37. Discovered defects

**PASS:** reproduced failures recorded and repaired within scope.
**OPEN:** physical clock accuracy and external time attestation, not the fixed
default-START software precision defect.
**NOT_ESTABLISHED:** a physical mileage defect. **NOT_TESTED:** independent review.

1. Fixture inherited canonical evaluation Jan 1 while observations were Jan 2+;
   future-time protection correctly blocked 19 expectations.
2. TypeScript could not preserve union narrowing inside a timestamp callback.
3. Property oracle wrongly expected trailing zero spelling after normalization.
4. A future-time mutant replaced a loop body with only a comment, producing
   invalid syntax rather than a valid semantic mutant.
5. Real API accepted `authenticated:true` with 201: existing guard vocabulary gap.
6. Maintenance fixture guessed nonexistent `type` column.
7. Performance accumulator lacked an explicit element type.
8. Existing ride START default Date conversion discarded milliseconds to a whole
   second; immediately-created ownership epoch was milliseconds later, so the
   correctly conservative read excluded that ride. Original D07 used a temporary
   ISO fixture. **D07.1 fixes the underlying validator and removes that workaround**;
   it does not invent an epoch tolerance.
9. The added oversize-proposal test attempted DELETE in its fixture cleanup;
   the existing append-only trigger correctly rejected that cleanup. The fixture
   now remains intact until the harness drops the disposable database. No trigger,
   constraint, receipt or assertion was weakened.
10. D07.1 reproduced `.013Z → .000Z` before any precision edit. `String(Date)`
    omitted fractions. A second Date conversion would also discard supplied
    microseconds. START now retains Date milliseconds and canonical explicit
    submilliseconds; bounded event codecs retain those values across SAVE/reads,
    audit and history/mobile transport.
11. Initial history hydration changed an existing millisecond Date into a string,
    violating an unchanged test. Narrowing that branch to actual submilliseconds
    restores the old Date behavior and old semantic hash spellings.
12. New temporal fixtures initially guessed numeric scale, revision semantics,
    transfer expiry clock alignment and post-transfer private-row retention.
    These fixture errors and exact corrections are recorded below; no production
    authorization, append-only rule, receipt or existing assertion was relaxed.
13. The optional all-API inventory run exposed phase16's separate fixture
    configuration requirement, not a D07 timestamp failure: the configured limit
    must be two before module import and its published-origin test needs that exact
    allowed origin. Its existing package script already sets the two-request limit.
    A correctly configured independent phase16 run passes without code/test edits.

A delegation callback was unavailable (`subagent is not defined`); implementation
continued directly. Initial file-discovery guesses also found nonexistent
filenames; actual paths were located before editing. Neither was a hidden test
pass. No failed assertion was converted to a skip/expected failure.

## 38. First divergence / root cause / fix

**PASS:** explicit failure trail and fixes, including underlying D07.1 closure.
**OPEN:** physical timestamp capture/attestation policy.
**NOT_ESTABLISHED:** fraud or physical explanation. **NOT_TESTED:** fresh review.

| Attempt | First divergence | Root cause / exact fix |
| --- | --- | --- |
| First contract | 90 pass /19 fail; eligible expected true | Synthetic evaluation preceded readings; canonicalize test-only evaluation as June 1 |
| First typecheck | TS2339 startedAt.value | Capture narrowed epochStart scalar before callback |
| Second pure run | 109 pass /2 fail | Decimal oracle expected 2898.010 instead of 2898.01; use existing decimal normalization while retaining original spellings |
| Same run mutations | esbuild single-statement declaration error | Replace loop body with an empty block, not a bare comment; rerun all20 |
| Third focused | 114 pass /3 fail | Undefined ride, authenticated command201, nonexistent maintenance.type |
| Second typecheck | TS7034/TS7005 measurements | Explicit measurement-array element type |
| Fourth integration | 5 pass /1 fail | SQL showed start .000 vs epoch .012 within same second; explicit ISO START timestamp restores intended in-epoch fixture |
| Guard repair | Original forbidden-input assertions retained | Nine names added to existing shared forbidden set; all33 real probes pass |
| Maintenance repair | Original immutability assertions retained | Insert only actual completed_mileage/completed_at columns |
| First post-addition full run | 923 pass /1 fail, 131.35 s | Oversize proposal budget assertion passed, but cleanup DELETE hit append-only trigger; retain fixture until disposable database destruction |
| D07.1 pre-fix reproduction | 0 pass /1 fail; expected 2026-10-01T10:00:00.013Z, received .000Z | `new Date(String(Date))` loses fractions; retain Date.getTime() directly |
| D07.1 first typecheck | TS2769 at account migration insert | Referenced DB declarations still described Date-only columns; rebuild only the referenced DB TypeScript declarations after codec change |
| D07.1 first unit rerun | 37 pass /1 fail; unchanged privateHistory expected Date, received string | Retain existing Date hydration for millisecond inputs; canonical strings only for actual submilliseconds |
| D07.1 first integration | 50 pass /9 fail across four suites | Five expected 10000.0 but actual stored scale is 10000.000; fix exact fixture oracle. Sync retry409 omitted required revision: use a different transport entity with the same stable clientRequestId to exercise the intended duplicate path, not an update. Transfer503 used frozen app time earlier than DB time, making expires_at precede created_at; use real time for transfer. J/K failures cascaded from that failed transfer |
| D07.1 second integration | 58 pass /1 fail; absent started_at row after transfer | Existing transfer intentionally deletes private sessions. Assert exact timestamp before transfer and mandated absence after transfer, rather than inventing retention |
| D07.1 third integration | 6 suites /79 pass, 14.08 s | Includes original default START without workaround, actual ride lifecycle and all new precision cases/mutations |
| D07.1 compatibility strengthening | 4 suites /60 pass, 15.51 s | Preserve legacy Date-parseable spellings and prove exact microsecond start/end and deletion order; no assertion removal |
| First unconfigured all-API run | 96 suites pass /1 fail /1 live-only skipped; 1250 pass /3 fail /8 live-only skipped, 201.20 s | phase16 expected published-origin OPTIONS204 but got403; expected third-request429 but got400/200. This inventory run omitted phase16's required import-time limit2 and exact origin fixture. Run phase16 separately with explicit process-local fixture settings; never set limit2 on unrelated suites |
| Final closure reruns | Focused6/143; combined57/947; complete API inventory1253 pass/8 existing live-only skips | Exact commands, configurations and final logs below; no failures, xfails, changed hashes or new skip exemptions |

Logs: `/tmp/d07-first-contract.log`, `/tmp/d07-first-typecheck.log`,
`/tmp/d07-pure-second.log`, `/tmp/d07-third.log`,
`/tmp/d07-typecheck-second.log`, `/tmp/d07-integration-fourth.log`.
The failed post-addition combined run is `/tmp/d07-full-final.log`.
Full and focused reruns supersede these failures without hiding them. Pending
proposal-pair conflict, original-spelling invariance and SQL reason-budget
assertions were added as verification strengthening, not weakened replacements.

D07.1 failure logs: `/tmp/d071-original-failure.log`,
`/tmp/d071-typecheck-first.log`, `/tmp/d071-unit-first.log`,
`/tmp/d071-first-integration.log`, `/tmp/d071-second-integration.log`,
`/tmp/d071-full-api-final.log`. Successful intermediate diagnostics remain in
`/tmp/d071-third-integration.log`, `/tmp/d071-compatibility-strengthened.log`,
`/tmp/d071-phase16-configured.log`. All failed attempts are historical evidence,
not final pass claims. No production file was modified during mutation execution.

## 39. Full rerun + remaining gaps

**PASS:** package-local API/mobile/shared typechecks, mobile/shared compatibility,
full combined Health regression, focused D07 and separately configured full API
inventory. The default-START precision defect is fixed.
**OPEN:** external authority, recorded historical pins, privacy/retention and
approved conversion policy. **NOT_ESTABLISHED:** physical odometer/Health.
**NOT_TESTED:** eight existing opt-in live-map tests, native-device soak, mobile
visual/export verification and fleet throughput. D07.1 final backend build,
API restart and browser health check passed.

Exact combined D01–D07/D07.1 command executed during the cleanup verification:

```sh
set -o pipefail
BASELINE="$(grep '^NODE_ENV=test LOG_LEVEL=silent pnpm.*src/test/incident-causal-boundary.integration.test.ts$' docs/health-v2-d04-causal-boundary.md)"
test -n "$BASELINE"
COMBINED="$BASELINE src/test/sparseEvidenceEligibility.test.ts src/test/sparseEvidenceMutations.test.ts src/test/sparseEvidencePerformance.test.ts src/test/sparse-evidence-eligibility.integration.test.ts src/test/usageEvidenceBoundary.test.ts src/test/usageEvidenceMutations.test.ts src/test/usageEvidencePerformance.test.ts src/test/usage-evidence.integration.test.ts src/test/mileageEvidenceBoundary.test.ts src/test/mileageEvidenceMutations.test.ts src/test/mileageEvidencePerformance.test.ts src/test/mileage-evidence.integration.test.ts src/test/rideTimestampPrecision.test.ts src/test/ride-timestamp-precision.integration.test.ts"
printf 'EXECUTED COMMAND: %s\n' "$COMBINED"
eval "$COMBINED"
```

The original pre-D07 unchanged prefix passed **51 suites /804 tests**, 134.58 s,
`/tmp/d07-unchanged51.log`. Every one of those suites is included in the final
closure combined run. The final six files in the command above add D07/D07.1:

```sh
src/test/mileageEvidenceBoundary.test.ts src/test/mileageEvidenceMutations.test.ts src/test/mileageEvidencePerformance.test.ts src/test/mileage-evidence.integration.test.ts src/test/rideTimestampPrecision.test.ts src/test/ride-timestamp-precision.integration.test.ts
```

Focused command:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/mileageEvidenceBoundary.test.ts src/test/mileageEvidenceMutations.test.ts src/test/mileageEvidencePerformance.test.ts src/test/mileage-evidence.integration.test.ts src/test/rideTimestampPrecision.test.ts src/test/ride-timestamp-precision.integration.test.ts
```

**Latest cleanup verification — EXECUTED COMMAND RESULTS (2026-10-01):**

| Scope | Suites | Tests | Duration | Log (includes expanded executed command) |
| --- | --- | --- | --- | --- |
| Focused D07/D07.1 | 6 passed | 143 passed | 15.52 s | `/tmp/d07-cleanup-focused.log` |
| Single combined D01–D07/D07.1 run | 57 passed | 947 passed | 141.82 s | `/tmp/d07-cleanup-combined.log` |

Both completed with zero failures, skips or expected-failure exemptions.
The original `/tmp/d071-combined-closure.log` also directly records one run
with 57 passed suites /947 passed tests at 12:46:42, duration 149.84 s.
This is **Case A**: 57/947 was actually executed, not inferred by adding
separate runs. The new log additionally captures the fully expanded command.

**Prior D07.1 closure results (historical executed commands, not new cleanup runs):**

| Scope | Final suites | Final tests | Duration | Log |
| --- | --- | --- | --- | --- |
| Focused D07, including D07.1 | 6 passed | 143 passed | 16.51 s | `/tmp/d071-focused-closure.log` |
| Combined full Health D01–D07, including D04/D05/D06, ownership/privacy and START/STOP/SAVE | 57 passed | 947 passed | 149.84 s | `/tmp/d071-combined-closure.log` |
| Full API inventory excluding phase16's separately configured suites | 95 passed, 1 existing live-only skipped | 1234 passed, 8 existing live-only skipped | 194.45 s | `/tmp/d071-full-api-closure.log` |
| Full API inventory's separate phase16 configuration | 2 passed | 19 passed | 7.38 s | `/tmp/d071-phase16-closure.log` |

**SUM OF SEPARATE VERIFICATION SCOPES:** the two prior API inventory commands
above together cover **98 suites /1261
tests total: 97 suites /1253 tests passed; one opt-in suite /8 tests NOT_TESTED**.
Those eight are the unchanged `mapProviders.live.test.ts` credentialed/live-network
gate. No new skip/xfail was added. Focused and combined full Health runs have
**zero failures, skips or expected-failure exemptions**. The broad full inventory
has **zero final failures** after correct per-suite fixture configuration.

Focused143 = original contract111 + original mutation1 + performance1 + original
integration7 + precision unit/mutation6 + precision integration/mutation17.
All26 actual-source mutants and all13 A–M cases execute in the final runs.

The prior D07-only final result was 55/924, and an even earlier intermediate
result was 55/923. Neither is the D07.1 final result; their failure trail remains
in §37–38 and `/tmp/d07-full-first.log`, `/tmp/d07-full-final2.log`. They are not
added to the closure totals. The 55/924 executed command did not include the two
later precision suites; 57/947 does. Focused6/143 overlaps the combined run and
must not be added to it.

**Cancelled D08 inspection and cleanup:**

Before any edits, `git status --porcelain=v1 --untracked-files=all` was empty,
`git diff HEAD --stat` was empty, and HEAD/reflog remained at the accepted
D07.1 commit `09f2994` (2026-10-01 12:57:47 UTC), before D08 started at
13:02:59 UTC. No newer commit was present. A modification-time scan of API
source, mobile library, database schema source and docs found no files modified
after that start time. The requested D08 implementation report was absent.

| Classification | Exact changes found |
| --- | --- |
| A — existing D07/D07.1 | Already committed; zero working-tree changes |
| B — partial cancelled D08 | None: zero files or lines |
| C — unrelated pre-existing work | Zero working-tree changes; pre-existing research files below retained |
| D — unknown | None |

Name-based candidates were verified as pre-existing, not deleted:

- `artifacts/api-server/src/lib/healthCalibrationPackage.ts`
- `artifacts/api-server/src/lib/healthCalibrationPackage.test.ts`
- `artifacts/api-server/src/test/referenceCalibrationFixtures.ts`
- `artifacts/api-server/src/test/referenceCalibrationFixtures.test.ts`
- `artifacts/api-server/src/lib/candidateSemanticModels.ts`
- `docs/health-v2-calibration-gate.md`
- `docs/health-v2-reference-calibration-contract.md`
- `docs/health-v2-d08-aggregation-policy-closure-audit.md`

These exist in the accepted pre-D08 tree. The calibration contract implementation
predates the cancelled attempt (05:03:39 UTC); candidate semantics predate it
(04:23:54 UTC); the D08-named audit and calibration gate document were restored
on 2026-09-30. A D08 string in existing architecture material is not proof of a
new implementation change.

**D08 changes removed: none, because no partial changes existed.** No revert,
source edit, test edit, schema edit, migration, receipt rewrite or historical
data change was performed. All accepted D01–D07.1 behavior is preserved.
Only this report is edited for audit clarification. No partial code from the
cancelled D08 attempt remains; existing research foundations are intentionally
retained. No D08 functionality was implemented during cleanup.

The cleanup reran backend/mobile/shared package-local typechecks successfully
(`/tmp/d07-cleanup-{api,mobile,shared}-typecheck.log`), shared history14,
production mobile sender/history24, overlapping package history5, phase17 24,
and trash5, all passing without skips
(`/tmp/d07-cleanup-{shared,sender,history,phase17,trash}-tests.log`).
No verification failure occurred in this cleanup pass. Prior broader API totals
are retained only as historical evidence, not claimed as newly rerun.

Complete API inventory commands (phase16 is partitioned, not exempted):

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 --exclude 'src/test/phase16*.test.ts'
NODE_ENV=test LOG_LEVEL=silent API_SENSITIVE_RATE_LIMIT=2 CORS_ORIGINS=https://rahal-motorcycle-companion.replit.app pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/phase16.integration.test.ts src/test/phase16.storage-data.test.ts
```

These process-local settings satisfy the existing phase16 fixture; no application
environment, workflow or test assertion was changed. Setting the two-request
limit on unrelated suites would incorrectly rate-limit their bulk operations.

Additional executed checks:

```sh
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync run typecheck
pnpm --filter @workspace/history-sync test
pnpm dlx tsx --test artifacts/rahal/lib/historySync.test.ts artifacts/rahal/lib/controlledVerificationSync.test.ts artifacts/rahal/lib/historySyncPhase8.test.ts
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:phase17
pnpm --filter @workspace/rahal run test:ride-trash-sweep
git diff --check
git diff --name-only -- lib/db/migrations
git status --short
```

All three package-local typechecks pass. After the DB codec type changed, only its
referenced declaration output was refreshed using
`pnpm --filter @workspace/api-server exec tsc -b ../../lib/db`; no migration was
generated or applied to application data. Final typecheck logs are
`/tmp/d071-api-typecheck-closure.log`, `/tmp/d071-mobile-typecheck-closure.log`,
`/tmp/d071-shared-typecheck-closure.log`.

Final compatibility results: shared history14; mobile production sender/controlled/
history24; package history5 (overlapping); mobile phase17 24; mobile trash5. Every
one passes without skips. Logs are `/tmp/d071-history-shared-closure.log`,
`/tmp/d071-mobile-sender-closure.log`, `/tmp/d071-history-mobile-closure.log`,
`/tmp/d071-phase17-mobile-closure.log`, `/tmp/d071-trash-mobile-closure.log`.
Existing Node module-type warnings did not fail these tests.

Prior D07.1 runtime verification (not rerun for this documentation-only cleanup):
no dependency/config changes were made, and no application
migration, historical rewrite, receipt rewrite or deployment ran. The owning agent
ran `pnpm --filter @workspace/api-server run build` successfully after the closure
changes and restarted the API workflow once. Fresh startup logs showed the server
listening on port 5000, and a browser capture of `/api/healthz` returned
`{"status":"ok"}`. These are new D07.1 checks, not reused D07 runtime results.
No independent review or approval is claimed.

Final cleanup `git diff --check` passes. Final cleanup status before the completion
commit is exactly ` M docs/health-v2-d07-odometer-authority.md`; all other tracked
files match the accepted D07.1 tree, with no untracked source files. All five
committed V9 hash constants were compared directly on disk again and match.
Migration files and canonical instant handling have no diff. The report still
has exactly 40 ordered numbered sections, with all four status distinctions
present in each.

## 40. V9 preservation + next-gate status

**PASS:** five portable committed SHA-256 constants match directly on disk and
through unchanged tests. **OPEN:** next phase after report review.
**NOT_ESTABLISHED:** external physical authority. **NOT_TESTED:** D08/D09/D10.

| Frozen file | SHA-256 |
| --- | --- |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Can application mileage change? **Yes, existing operational writers.**
Can D07 change it? **No.**
Can D07 propose? **Represent an unresolved proposal; persistence remains the
existing owner correction API.**
Can D07 approve? **No.**
Can D07 establish physical odometer truth? **No.**

Stop at D07.1, the narrow D07 closure. No automatic continuation,
scientific-completeness claim, activation,
deployment or independent approval. Broader work awaits the user's report review.