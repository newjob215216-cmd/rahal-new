# Health V2 — D06 usage, environment and telemetry evidence boundary

## 1. Executive status

**PASS — bounded structural/software verification. OPEN — external authority and
production evidence policy. NOT_ESTABLISHED — physical condition or contribution.**

Final combined regression: **51 suites / 804 tests passed**, no failures, skips
or expected-failure exemptions, **153.24 seconds**. The unchanged D05 command
also passed **47 suites / 673 tests**, **138.55 seconds**. D06 contributes four
suites / **131 ordinary tests**, including eight real PostgreSQL/API tests.
Twenty actual implementation-source mutants were killed, with twenty passing
baseline probes and zero survivors.

This is an internal response-only read boundary, not a motorcycle-health model.
No physical coefficients, scores, aggregation, calibration, new public telemetry
API, schema migration, retained evidence store or production Health V2 activation
was introduced. No independent approval is claimed. Final owning-agent backend
build and API runtime verification passed, as recorded in section 39.

## 2. Scope

**PASS.** All 886 logical lines of the supplied D06 brief were read. Orientation
included the D05 report, Health-history, command-boundary compatibility and
package-local mobile compiler memories; ride state/history/schema and transfer
behavior; canonical manifest/loader; D01/D02/D03; D04/D05; exact normalization;
and existing D07 odometer authority.

D06 only. No D08/D09/D10, model selection, maintenance policy or historical
replay architecture was implemented. One reproduced pre-existing command-boundary
defect needed a one-field guard fix. It does not alter mileage calculations,
receipts, database rows, synchronization architecture or legacy serializers.

## 3. Files changed

**PASS.** One existing file:

- `artifacts/api-server/src/lib/odometerAuthority.ts` — add `authoritative` to
  the existing forbidden command-field set. A real `/ride/state` attack previously
  returned 200 instead of rejecting the authority claim. No other guard semantics
  or odometer authority classification changed.

No pre-existing test was modified.

## 4. Files added

**PASS.** Eight files:

- `artifacts/api-server/src/lib/usageEvidenceBoundary.ts`
- `artifacts/api-server/src/lib/usageEvidenceProjection.ts`
- `artifacts/api-server/src/test/usageEvidenceFixtures.ts`
- `artifacts/api-server/src/test/usageEvidenceBoundary.test.ts`
- `artifacts/api-server/src/test/usageEvidenceMutations.test.ts`
- `artifacts/api-server/src/test/usageEvidencePerformance.test.ts`
- `artifacts/api-server/src/test/usage-evidence.integration.test.ts`
- `docs/health-v2-d06-usage-environment-telemetry.md`

Total: one modified and eight added files.

## 5. Files removed

**PASS.** None. No package, migration, generated contract, mobile source, V9 file
or existing test was removed or replaced.

## 6. Existing abstractions reused

**PASS.** The unchanged canonical owner/entitlement authorization and manifest
queries run on the same outer repeatable-read, read-only transaction as the
private ride query. A transaction facade invokes the existing loader's callback
on that snapshot; it does not reimplement owner authorization or separately
authorize a later child read. The existing server-branded manifest context
remains mandatory.

Canonical serialization/hash/generation verification, D02 descriptor/semantic
guards, D02 component projection, existing decimal and microsecond instant
normalization, `MAX_ROUTE_POINTS` (21,600), and D07 `odometerAuthority` are reused.
Optional D05 evaluation receives the same canonical input and invokes the
existing D04/contribution evaluators unchanged. Real integration exercises that
path with an authorized component/evidence row.

D06's lineage describes representations of usage records, not a new causal
graph or adjudication engine. It grants no independence benefit; D04/D05 policy,
rules, semantic pins and limits remain unchanged.

## 7. D06 contract

**PASS.** Internal version `health-usage-d06/1` has a strict request containing
manifest identity, explicit evaluation time and class/source-reference/status
requests. Strict source records carry their own recorded provenance, measurement
identity/unit, route points, samples and lineage. Requests cannot supply authority,
physical values, component applicability or arbitrary fields.

The pure evaluator is not an authorization capability. The application adapter
accepts no caller usage records or caller-authenticated telemetry. It constructs
sources from actual authorized ride/session rows. Canonical odometer references
are checked against actual manifest observations and cannot be relabeled ride
distance. Synthetic pure fixtures exercise semantic contracts, not source
authentication. All real ride epoch/configuration pins remain absent.

Limits: 256 sources, 256 requests, 128 references per request/source lineage;
10,000 samples per source; the existing 21,600-point route maximum; bulk
250,000 visited data nodes, depth 32, 16,384 characters per string and 8 MiB
aggregate string bytes. Strict field schemas additionally bound IDs to 128
characters and time strings to 64. Lineage longest path is bounded at 32 edges.
The loader rejects a window above 64 eligible saved rides; it does not truncate.
The whole selected route window has an additional 8 MiB **uncompressed JSON
transport** guard. PostgreSQL computes the byte counts before the application
requests any route body; compressed/TOAST storage size is not used as transport
size. Route bodies are then fetched individually on the same authorized snapshot.

Request canonical transport is separately bounded at 262,144 UTF-8 bytes and
must exactly match normalized canonical bytes: duplicate keys/noncanonical
representations reject. The unchanged D04/D05 canonical envelope and semantic
budgets remain separate from route bulk data. Route bulk is not inserted into
the canonical manifest or a D04 graph to evade their limits.

The output contains minimized internal provenance and explicit diagnostics, never
points, sample payloads, coordinates or location-derived hashes. `requestHash`
identifies the request only; the canonical manifest hash does **not** claim to
identify the separately read route body or supply historical replay.

## 8. Usage classes

**PASS — nineteen explicit classes. NOT_ESTABLISHED — authoritative physical support.**

| Class | D06 semantics |
| --- | --- |
| ride | Recorded app report; actual saved row/session binding |
| route | Recorded context only; empty route remains missing |
| distance | Explicit km ride distance, never odometer authority |
| duration | Explicit seconds report, not inferred elapsed time |
| speed observation | Recorded context syntax only; no style/stress claim |
| elevation | Context only; no engine or suspension interpretation |
| stop/start exposure | Unsupported source contract |
| ambient temperature | Unsupported environmental source contract |
| weather context | Unsupported environmental source contract |
| road-surface context | Unsupported source contract |
| traffic context | Unsupported source contract |
| device telemetry | Unsupported authenticated source contract |
| engine telemetry | Unsupported authenticated source contract |
| battery telemetry | Unsupported authenticated source contract |
| tire-pressure telemetry | Unsupported authenticated source contract |
| GPS-derived context | Context syntax only, never mechanical truth |
| rider-reported usage | Report/claim only |
| external environmental record | Unsupported source contract |
| derived usage interpretation | Visibly derived, not original evidence |

“Context syntax supported” is not a claim that a production source exists.
The actual adapter projects saved ride, route, distance and duration records only.
Unsupported classes stay visible in every class inventory.

## 9. Provenance

**PASS — current capture versus absent semantics is explicit.**

| Existing capture | D06 treatment |
| --- | --- |
| ride ID / motorcycle ID | Actual selected source/record/motorcycle identity |
| session owner and current ownership row | Read authorization only, not a saved ride epoch |
| ride `started_at` / `ended_at` | App-reported interval, not independently observed sensor time |
| ride `created_at` | Recorded time only; never an observation fallback |
| distance km / duration seconds | Existing column units, exact decimal normalization |
| route JSON with optional timestamp/accuracy/etc. | Strictly inspected internally, never returned |
| raw session `device_metadata` JSON | Exists, may contain caller claims; not an authenticated provider/device/version/calibration contract and not copied |
| saved ride epoch / configuration ID / configuration revision | Not captured in ride rows; null, never borrowed from today's owner/configuration |
| acquisition time / effective time / typed device source version | Not established; null |
| location precision classification | Not captured; unknown, not inferred from coordinates or accuracy |
| calibration / verification / physical authority | Unknown / unverified / not established |
| transformed route/distance/duration representations | Explicit copied lineage to the same saved ride |
| conflict status | Unknown unless a typed contradiction/disagreement is actually found |

The response retains source kind, provider/device identity when a structural
source contract supplies them, motorcycle/epoch/configuration pins, observation,
record/acquisition/effective times, measurement type/unit, calibration, version,
lineage, precision, privacy and conflicts. Real DB projection does not
authenticate values hidden in untyped device metadata.

## 10. GPS boundary

**PASS.** GPS can describe a recorded route/position internally. D06 computes
no GPS distance, engine load, RPM, torque, braking force, temperature, tire stress,
suspension state, wear, riding aggressiveness or causal failure. Route shape
cannot create domain contributions.

Same-time different recorded positions create a trace disagreement, including
across two sources. Duplicate points are idempotent contextual representations,
not independent evidence. No coordinate, approximate position or route body
is emitted.

## 11. Location privacy

**PASS.** Exact, approximate, delayed, redacted, unknown, home-private and
owner-private representations never expose route points. Deleted/revoked/Passport/
unknown disclosure scopes withhold support. The production loader never selects
deleted routes, deleted sessions, old-owner sessions, unbound legacy routes or
an interval beginning before the current ownership epoch.

Actual API/DB tests cover private coordinates, deleted rows, a foreign account,
a real foreign motorcycle, active/expired/revoked Passport grants, transfer and
a spanning-epoch route. Public Passport still uses its existing disclosure
serializer; D06 adds no public location path.

**OPEN:** broader historical retention/privacy policy. D06 is conservative
current-owner access, not D09 reconstruction, delayed-location sharing or a new
home-area geofence/redaction algorithm. Withholding all location avoids needing
to invent those policies.

## 12. Telemetry authority

**PASS.** Device-observed, app-reported, provider-imported, owner-entered,
OCR-extracted, AI-derived and externally sourced labels remain distinct.
Authority always remains `not_established`, verification `unverified`.
Unknown sensor identity and calibration are not trust.

The actual loader cannot accept a caller's telemetry source binding: it derives
ride sources itself after authorization. Injected device/provider/version/
calibration claims in real legacy session metadata are not promoted or emitted.
**OPEN:** authenticated device/provider measurement contracts and qualified
physical evidence; **NOT_ESTABLISHED:** externally verified measurements.

## 13. Unit safety

**PASS.** Measurement units must be explicit. Missing unit is an explicit
withholding reason; incompatible and unsupported units reject. The recognized
syntax is km, s, km/h, m, K, V, Pa, rpm and dimensionless 1, with exact
measurement-to-unit matching. Recognizing syntax establishes no physical
applicability or manufacturer authority.

Existing exact base-10 normalization is reused. Same-time measurement equality
uses canonical decimal strings, including differences beyond binary floating
precision. No conversion, guessed unit, tolerance or new physical threshold is
introduced. Native route coordinates retain the existing numeric representation;
they do not become exact physical measurements.

## 14. Time safety

**PASS.** Observation, acquisition, recording, effective, end and evaluation
times remain separate. Missing observation time never becomes recording time,
evaluation time or now. Existing microsecond normalization preserves exact
ordering and rejects malformed calendars/time zones.

Tests cover missing/duplicate/future times, late arrival, reordered/duplicate
samples, same timestamp/different values, clock-order contradictions,
overlapping intervals, negative interval/duration, zero interval/duration,
extremely long reported duration, ownership transfer mid-ride and configuration
content change mid-ride. Future samples/points and points outside the recorded
interval abstain. Acquisition-before-observation and recording-before-observation
are explicit contradictions, without a clock-drift tolerance.

Overlapping intervals alone do not invent a conflict or winner. Reported ride
duration is not asserted equal to wall-clock interval: paused-time semantics
remain with the existing ride foundation. **OPEN:** clock calibration and
physical freshness policy.

## 15. Mileage boundary

**PASS.** The unchanged D07 authority response distinguishes application-current
mileage from unverified ride distance, reported mileage and correction proposals.
D06 never writes mileage, adds distances or chooses a winner.

Tests exercise distance above/below current mileage; exact duplicate/repeated
representations; real SAVE replay; imported unbound rides; owner/device/provider
distance claims; canonical odometer references; conflicts and cross-epoch access.
Actual DB mileage/revision values remain unchanged before/after D06 reads.
Existing odometer/dispute suites rerun unchanged.

The existing SAVE path can already increment mileage under its own contract;
that behavior is not a new D06 authorization. **NOT_ESTABLISHED:** verified
physical odometer truth.

## 16. Environmental context

**PASS — no promotion. OPEN — authorized environmental providers.**

Ambient temperature, weather, altitude, precipitation-related context, road
surface, traffic and geographic context cannot establish overheating, degraded
brakes, engine condition or stressed suspension. Environmental stream classes
without an existing source contract remain unsupported, including valid-shaped
records in dense performance/property tests. There is no weather-fetch service,
geospatial enrichment, model coefficient or physical inference.

## 17. Derived usage interpretations

**PASS.** Derived representations retain that status and lineage. An AI summary
of a route does not become a second origin, measured sensor fact or component
condition. Adding an unrequested summary cannot reverse-poison a valid requested
origin; requesting the derived/copy as original support withholds.

No “frequent short rides”, highway/urban-heavy classification, wet-weather
exposure classifier or causal physical model is generated. **NOT_ESTABLISHED:**
validated interpretation/physical consequence policy.

## 18. Rider-reported usage

**PASS.** Owner-entered usage is returned as a reported claim, never measured,
manufacturer-authoritative or a stress fact. Claims about aggressive riding,
traffic, rain, long trips, luggage or towing cannot satisfy a mechanical role.
Raw free-text narratives are not introduced into the D06 response.

Converting an owner report into an AI source withholds original-source
eligibility rather than authenticating the claim.

## 19. Device boundary

**PASS.** Strict D06 schemas reject extra authority-bearing fields rather than
stripping them. Thirty-six probes cover the twelve named keys with true, false
and null: manufacturer, calibrated, verified, authoritative, measured,
physical_truth, exact_sensor, engine_sensor, brake_sensor, tire_sensor,
health_value and causal. Accessors are rejected without invocation; hidden
fields, non-data values, prototypes, cycles and sparse arrays reject.

A real existing `/ride/state` command containing `authoritative: true`
initially returned 200. The narrow fix adds that name to the shared forbidden
command-field set. The same rejecting assertion now passes; no accepted response
was substituted as an exemption. Existing command builders, replay receipts and
mobile/outbox serializer tests were rerun.

Raw legacy device metadata remains untyped captured app content, not a newly
approved telemetry API. D06 does not silently reinterpret it as measurement.

## 20. Source independence

**PASS.** Every independence benefit remains false. Exact same-ID rows deduplicate;
adverse same-ID variants reject instead of first/last-wins. Aliases, copies,
derived summaries, repeated imports and provider representations do not gain
independence.

Required source ancestry is checked forward: an unauthorized origin cannot be
laundered through a duplicate. Unknown dependence abstains. Cycles, dangling
parents and longest paths above the limit reject independently of node order.
The reproduced cached-depth bypass and its fix are recorded below.

D04/D05 remain the causal/eligibility interpreters for their declared research
roles. No new source prestige, confidence multiplication or independent-evidence
count is introduced.

## 21. Conflict handling

**PASS.** Distinct diagnostics cover GPS trace disagreement; exact same-time/
type/unit value disagreement; duplicate sample-ID variants; same timestamp
different values; original-record provider/device/version metadata disagreement;
declared conflicting/contradictory context; clock order; unsupported units and
measurement/class mismatch.

Owner versus device, provider/imported versus app, two devices, environmental
records and different versions receive no convenience winner. Different
observation times are not automatically contradictory, and incompatible units
are not silently converted. Typed conflicts remain attached to every relevant
source. Missing metadata is not a fabricated disagreement.

**OPEN:** external adjudication policy; existing D07 and canonical/D04/D05
adjudication semantics remain unchanged.

## 22. Missing/unknown/unavailable

**PASS.** Available, missing, unknown, unavailable, unsupported, stale,
unauthorized, contradictory, conflicting and not-applicable declarations remain
distinct, with their own preserved status and reason. Null provenance remains
null, not a “known unknown” retrospectively saved to the database.

Absent source references, absent measurement/unit/time, unsupported class/source
contract, unrecorded epoch/configuration pin and privacy withholding are separate
diagnostics. Actual saved rides can be present as authorized records while
metadata eligibility still abstains because historical pins were never captured.

## 23. Negative evidence

**PASS.** No telemetry remains unknown, not normal. No route remains unknown,
not no exposure. No GPS, rain record, overheating record, high-speed sample,
failure report or incident supplies a healthy/safe/unused/dry conclusion.
Empty-input properties and the two named absence-promotion mutants enforce
this boundary.

**NOT_ESTABLISHED:** a scoped method capable of establishing evidence of absence.

## 24. Health target boundary

**PASS.** D06 outputs structural prerequisites/context diagnostics only.
Physical condition is `NOT_ESTABLISHED`; physical value, wear, brake condition
and engine condition are null; domain contributions are empty; production
eligibility is `NOT_ESTABLISHED`.

No condition value, wear/safety score, lifespan, confidence multiplier,
probability, Health contribution or overall aggregation exists. Metadata
eligibility in a fully pinned synthetic fixture is not physical eligibility.
**OPEN:** future scientifically validated target-specific evidence policies.

## 25. Domain leakage

**PASS.** The D06 request has no component/domain applicability override.
Route, rain, highway, ambient temperature and altitude cannot fan out to brakes,
tires, engine, suspension, battery, fluids or chain. The actual D05 declaration,
when requested, retains its exact existing component/property/domain and
canonical binding rules; D06 does not amend it.

The engine/condition/brake/wear mutation probes and all generated-case boundary
assertions retain null physical values and empty contributions.

## 26. Ownership/epoch

**PASS.** Owner authorization/entitlements precede ride selection on one
repeatable-read snapshot. A saved session owner plus interval check is an
access prerequisite, not a fabricated historical epoch.

Actual transfer during an active ride retires the previous ownership, clears
its private session under existing behavior, denies the old owner and excludes
old private evidence. A new owner's real START/SAVE with a pre-transfer start
produces an actual spanning-epoch row; D06 excludes it rather than attributing
it to the uploader's new epoch. Wrong-user/real foreign-motorcycle reads deny.

**OPEN:** historical policy for unbound imported/legacy rides. They remain
withheld by this research adapter, not rewritten or removed from existing APIs.

## 27. Offline/sync behavior

**PASS — preserved existing behavior, including the shared guard compatibility check.**

No journal, outbox, receipt hash, synchronization schema, mobile serializer or
ride lifecycle implementation changed. Because the narrow command guard is
shared with sync ingress, relevant existing tests were rerun rather than
assuming compatibility:

- Shared history-sync: **14 tests / 2 suites passed**.
- Actual mobile history sender, controlled sync and history-phase suites through
  the previously documented `pnpm dlx tsx` invocation: **23 tests passed**.
- Package `test:history`: **5 passed** (overlaps five of those 23).
- Package `test:phase17`: **24 passed**.
- Package `test:ride-trash-sweep`: **5 passed**.
- Existing backend real migration serializers, durable replay, phase1,
  clientHistorySync and complete ride-state suites passed in the 673/804 runs.

Coverage includes duplicate/reloaded outboxes, replay after lost response,
offline capture, late sync, duplicate SAVE, ordered/reordered operations, partial
photo upload recovery, reconnect, owner/account isolation, deletion while offline
and legacy client command/receipt compatibility. Existing pending hash mismatch
behavior remains explicit: no unsafe acknowledgement or receipt rewrite.

The first package `test:history-photo` attempt could not launch: its configured
local `tsx` executable was absent (exit 254). No tests failed in that launch.
The D02-report `pnpm dlx tsx` command ran the unchanged files successfully.
No package/lockfile was changed. **NOT_TESTED:** exhaustive mobile device/network
soak or every possible stale binary.

## 28. Test matrix

**PASS.** D06's **131 ordinary Vitest tests** are:

| Suite | Tests |
| --- | ---: |
| usageEvidenceBoundary | 121 |
| usageEvidenceMutations | 1 |
| usageEvidencePerformance | 1 |
| usage-evidence.integration | 8 |

The contract suite includes all nineteen classes, ten status declarations,
seven source kinds, five precision classes, six privacy scopes, exact units,
time/interval/conflict distinctions, mileage separation, absent evidence,
provider metadata, lineage and descriptor/transport resource safety, as well as
the properties, sixteen separately named metamorphics and twenty-six separately
named malformed categories.

Generated-loop counts below are not misrepresented as extra Vitest tests.
Existing 47 suites/673 tests remain unchanged.

## 29. Property tests

**PASS.** Seed **20261006** produces **256 positive metadata cases and 256
invalid/sparse/conflicting transformations**. Checks preserve reorder/alias
invariance, explicit units, time consistency, motorcycle/epoch isolation,
domain isolation, no independence benefit, no GPS/negative/physical promotion.

Seed **20261007** adds **256 valid-schema cases across all nineteen usage/
environment/telemetry classes**. Recognized environmental/device syntax with
no authorized source contract correctly remains unsupported; “valid schema”
does not mean scientifically eligible. Thus **768 generated cases** run: 256
positive, 256 adverse, 256 cross-class valid-schema cases.

Generators retain only one fixture or coordinate at a time and accept
10,000/100,000/1,000,000+ counts. Only the first coordinate of a million-sized
lazy iterator is consumed to verify laziness. **NOT_TESTED:** full 100,000/
million-case executions. Actual 10,000-point and existing-maximum 21,600-point
evaluations do run.

## 30. Metamorphic tests

**PASS.** All sixteen named transformations have explicit expectations:

| Transformation | Expected behavior |
| --- | --- |
| A reorder telemetry samples | Preserve semantic assessment |
| B reorder route points | Preserve assessment, no location output |
| C duplicate same sample | Preserve; no independence |
| D duplicate same ride | Preserve; one source identity, no independence |
| E add derived route summary | Preserve original support, no new authority |
| F owner report to AI summary | Withhold original-source support |
| G remove calibration metadata | Unknown stays unknown; no trust gain |
| H remove units | Withhold with missing-unit reason |
| I incompatible units | Reject |
| J change ownership epoch | Withhold |
| K move observation into future | Withhold, no current-time fallback |
| L unrelated environment | Preserve requested origin; unsupported extra stays diagnostic |
| M route without sensor | No mechanical promotion |
| N weather without mechanical measurement | No mechanical promotion |
| O forged mechanical-looking field | Strict rejection |
| P conflicting telemetry source | Withhold; no first-source winner |

These compare semantic decisions, not an assertion that adding a distinct
request/source leaves every diagnostic inventory or request hash identical.

## 31. Fuzz tests

**PASS.** **26 categories × 4 deterministic fixture variations = 104 probes**:
malformed timestamps, invalid zones, negative distance/duration, impossible
coordinates, invalid latitude/longitude, duplicate points, huge routes/streams,
malformed device IDs, invalid/unsupported/null units, duplicate sample IDs,
invalid lineage, forged authority, invalid epochs/component references/
measurement types, broken hashes, duplicate JSON keys, cyclic dependency,
excessive depth/nodes/strings and invalid provider versions.

Malformed inputs reject; null unit/conflicting duplicate samples explicitly
abstain. Identical duplicate points deduplicate semantically rather than invent
independence. These are deliberately different fail-closed outcomes, not hidden
exceptions. Additional probes cover 36 forbidden-field values, accessors/hidden
fields/prototypes/sparse arrays/cycles, exact canonical bytes, lineage-depth
ordering and successful maximum legitimate route evaluation.

**NOT_TESTED:** exhaustive or coverage-guided fuzzing.

## 32. Mutation tests

**PASS — 20 attempted / 20 passing baseline probes / 20 killed / zero survivors.**

The named operators are GPS→mechanical, GPS→independent, telemetry→authoritative,
owner usage→measured, AI→original, duplicate ride→independent, missing unit→accepted,
incompatible unit→accepted, missing timestamp→evaluation-current-time,
future timestamp→valid, previous epoch→current, environment→condition,
route→wear, weather→brake condition, altitude→engine condition, no telemetry→normal,
no route→no exposure, conflict→first winner, invalid calibration→accepted support,
and unsupported measurement→eligible.

Each probe replaces uniquely asserted actual implementation-source sites in an
isolated esbuild bundle. Admission mutants remove real blockers. Physical/
absence/authority mutants change actual source-level response policy expressions
to introduce the prohibited promotion. No returned object is modified after
execution, no implementation wrapper fakes output, no baseline assertion changes,
and production files are not overwritten. The unsupported-measurement operator
removes its two independently enforcing class/measurement blockers together.

This is named-operator coverage, not an exhaustive mutation score or proof of
external physical validity. Prior controlled/D02/D04/D05 mutation gates pass
unchanged in the full regression.

## 33. Integration

**PASS — eight new real disposable PostgreSQL/API tests, no mocked SQL,
authorization, canonical loader or API responses.**

1. Actual START/STOP/SAVE, component activation and private evidence bind to the
   current owner-authorized canonical manifest; D01 configuration, D02 component
   projection, D03 authority limits, D04 causal assessment, D05 eligibility and
   D07 mileage separation are exercised. Missing revisions/pins remain missing.
2. Actual 10,000-point saved route is read/evaluated; output contains no location;
   DB mileage/revision remains unchanged.
3. Actual duplicate SAVE replay has one source record and one mileage effect
   under the existing SAVE contract; the authority-forgery assertion rejects.
4. Deleted route and actual unbound imported row are excluded; foreign API read
   denies; private/home coordinates are not recoverable through D06.
5. Actual active/expired/revoked Passport grants never authorize owner-only
   D06 access or expose its private ledger.
6. A real catalog content change during an active ride appears only as current
   configuration; it cannot supply a ride's unrecorded historical pin.
7. Actual transfer during a ride denies the previous owner; a new-owner saved
   route beginning before the new epoch is excluded even though it exists in DB.
8. A genuinely compressed PostgreSQL JSONB route exceeding 8 MiB uncompressed
   rejects at the transport guard, before application payload acquisition.

The schema has no ride configuration-revision pin or catalog revision counter.
Test 6 exercises an actual catalog row change, not an invented revision column.
**NOT_ESTABLISHED:** reconstruction of an historical configuration revision.
Only disposable test databases apply the existing committed migration chain.

## 34. Performance observations

**PASS — measured workloads, not capacity guarantees.**

Final combined-run observations (one evaluation except the explicit 100-call
repeat). Valid 10,000-point inputs are actually evaluated, not replaced with
oversize rejection timing. Telemetry-heavy contains 10,000 samples; environmental
and conflict-heavy contain 256 sources each.

| Workload | Generation ms | Wall ms | CPU user µs | CPU system µs | Heap delta bytes | Sampled RSS bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tiny, 1 point | 16.06 | 6.95 | 6139 | 27 | 878256 | 111575040 |
| 100 points | 2.77 | 7.09 | 6702 | 0 | 2165560 | 111837184 |
| 1,000 points | 4.67 | 46.50 | 78500 | 0 | 7602392 | 121348096 |
| 10,000 points | 22.83 | 187.20 | 250093 | 13265 | 22633696 | 152563712 |
| Telemetry-heavy | 11.26 | 269.81 | 333548 | 4652 | 19180504 | 169734144 |
| Environment-dense | 16.68 | 30.65 | 42082 | 3686 | 3123384 | 176848896 |
| Conflict-heavy | 2.92 | 12.20 | 10782 | 186 | 10971544 | 177156096 |
| Repeated 100 × 100 points | 1.28 | 214.82 | 362072 | 20500 | 11614656 | 195743744 |

Actual authorized DB/loader operation containing the saved 10,000-point route:
**392.55 ms**, CPU user/system **466938/22299 µs**, heap delta **25310552
bytes**, sampled RSS **276127744 bytes**. This DB route deliberately contains
same-time conflicting positions; it reaches evaluation and records the conflict,
not a point-count rejection. The pure 10,000-point workload has distinct valid
timestamps and positive metadata eligibility.

Process CPU is not PostgreSQL-server CPU. Heap deltas include GC and RSS is a
sample, not measured peak memory. **NOT_TESTED:** fleet throughput, production
load/soak, million-user readiness or full million-coordinate execution.

## 35. Discovered defects

**PASS — reproduced issues fixed; OPEN — external evidence authority.**

1. Initial projection typing attempted to assign unvalidated SQL JSON-point
   objects to the typed source array: TS2322. Strict schema parsing now validates
   the constructed source before assignment.
2. Clock-drift test moved the observation past its unchanged end time, causing
   the correctly rejecting negative-interval guard to fire first. The fixture
   end time was moved as well; the clock-order assertion remained unchanged.
3. Existing public ride command guard omitted `authoritative`. A real attack
   returned 200 and created an active session. That leftover active session
   caused two subsequent START tests to return 400. The one-field existing guard
   fix prevents the attack; all three original assertions pass.
4. Expired-Passport fixture moved expiry before its creation time, violating the
   real expiry constraint. Creation and expiry now describe a valid elapsed
   interval; database constraints were not weakened.
5. A visited-node lineage cache failed to account for cached ancestor depth,
   allowing an over-depth chain when ancestors were listed first. A direct
   reproducer failed, then cached longest-path height fixed both orderings.
6. The configured mobile photo test launcher lacked a local `tsx`. Existing
   documented `pnpm dlx tsx` execution verified the unchanged tests.
7. Response set sorting used host locale collation, producing `a,A` instead of
   canonical code-unit `A,a`. A direct source/assessment-order reproducer failed;
   explicit code-unit comparators now make response order independent of locale.
8. The initial loader compared PostgreSQL compressed column size with the
   transport budget. A 9,000,000-character JSONB fixture compressed below 8 MiB
   reached the application's string guard instead of rejecting before payload
   acquisition. The loader now checks aggregate uncompressed JSON-text bytes,
   then fetches bounded route bodies individually on the same snapshot.

No physical model, mileage-winner, production database, schema or V9 defect was
established. Legitimate route support was aligned with the existing 21,600-point
constant; D04/D05 limits were not loosened.

## 36. First divergence

**PASS — failures retained, not suppressed.**

| Run | Expected | First observed divergence |
| --- | --- | --- |
| Initial API typecheck | Compile | TS2322 on projected point-array assignment |
| First contract run | 115 pass | 114 pass / 1 fail: clock-drift fixture also had negative interval |
| Second four-suite run | 124 pass | 121 pass / 3 fail: authority attack 200; later config/transfer START 400 |
| Integration retry | 7 pass | 6 pass / 1 fail: Passport expiry DB constraint |
| Initial mobile/sync chain | All launch | Shared 14 passed; next script exit 254, `tsx` absent |
| Dedicated depth reproducer | Reject 36-node chain | Did not throw in ancestor-first order |
| Dedicated ordering reproducer | Canonical `A,a` order | Host locale produced `a,A` |
| Compressed-route DB reproducer | Pre-acquisition transport rejection | Late `D06_STRING_BUDGET` instead of `D06_ROUTE_TRANSPORT_BUDGET` |

The depth reproducer used the default seed-1 fixture with `chain-0` through
`chain-35`, each descendant referencing its predecessor. Its filtered run had
one failure and 118 unselected tests; those runner-filter skips are not committed
skips or expected-failure exemptions. The final unfiltered runs have no skips.
The ordering reproducer had one failure and 120 runner-unselected tests; its
expected source and assessment ordering was not changed.
The compressed-route reproducer had one failure and seven runner-unselected
integration tests. It still failed closed semantically, but at the wrong resource
boundary; the payload should never have reached application parsing.

Useful recorded logs are `/tmp/d06-first-focused.log`,
`/tmp/d06-focused-second.log`, `/tmp/d06-integration-third.log`,
`/tmp/d06-mobile-sync.log`, `/tmp/d06-lineage-first-divergence.log` and
`/tmp/d06-order-first-divergence.log` and `/tmp/d06-bulk-first-divergence.log`.
These are session artifacts, not required V9 baselines or durable source data.

## 37. Root cause

**PASS.** The typed projection error confused raw SQL JSON with validated source
data. The interval and Passport errors were internally inconsistent test
coordinates, not reasons to relax the production constraints.

The real public-command defect was a missing spelling in the existing
authority-field rejection vocabulary; ignored input did not authenticate
telemetry, but accepting the authority-bearing command violated the intended
strict boundary. Its active-session side effect explained the later failures.

The lineage defect cached “visited” rather than transitive height. Processing
ancestors first reset the apparent traversal depth of every subsequent node.
An order-independent longest-path bound was required.

The mobile launcher failure was executable availability, not a failed test,
mobile compiler regression or source compatibility failure.
The output ordering defect used `localeCompare` where the canonical conventions
require code-unit comparison. It affected presentation order, not source
authority or a conflict winner.
The loader resource defect confused compressed storage bytes with uncompressed
transport bytes, and initially fetched all route bodies before aggregate
inspection. SQL byte-count preflight now precedes any route payload acquisition.

## 38. Fix

**PASS.** Strict source parsing is applied before assigning projected points.
Fixtures now isolate the intended clock-order and valid expired-grant cases
without changing their assertions. The shared command guard rejects
`authoritative` by field presence, including false/null, through its existing
envelope traversal and existing error response.

The lineage validator memoizes each node's longest ancestor-path height and
checks both recursion depth and cached height; cycle detection remains active.
The same chain rejects in either ordering. Existing MAX_ROUTE_POINTS is reused
and a full 21,600-point success case verifies the separate bulk budget.
Assessment/source response sets now use explicit code-unit comparators rather
than environment-dependent locale collation.
The loader preflights the whole uncompressed route window using
`octet_length(route::text)` and rejects over-budget windows before fetching
individual payloads; no compressed-storage shortcut or row truncation remains.

No receipt rewrite, source-output wrapper, expected-failure marker, weakened
assertion, physical tolerance or production data migration was used to pass.
The unchanged mobile tests ran through the previously documented launcher.

## 39. Full rerun + remaining gaps

**PASS — final verification. OPEN — remaining policies listed below.**

The unchanged D05 47-suite/673-test command was reproduced exactly using its
documented D04 prefix and four D05 additions:

```sh
set -o pipefail
BASELINE="$(grep '^NODE_ENV=test LOG_LEVEL=silent pnpm.*src/test/incident-causal-boundary.integration.test.ts$' docs/health-v2-d04-causal-boundary.md)"
test -n "$BASELINE"
eval "$BASELINE src/test/sparseEvidenceEligibility.test.ts src/test/sparseEvidenceMutations.test.ts src/test/sparseEvidencePerformance.test.ts src/test/sparse-evidence-eligibility.integration.test.ts"
```

Result: **47 suites / 673 passed**, **138.55 s**;
`/tmp/d06-unchanged47-final.log`.

The full rerun after all implementation fixes preserves that exact prefix and
appends only the four D06 suites:

```sh
eval "$BASELINE src/test/sparseEvidenceEligibility.test.ts src/test/sparseEvidenceMutations.test.ts src/test/sparseEvidencePerformance.test.ts src/test/sparse-evidence-eligibility.integration.test.ts src/test/usageEvidenceBoundary.test.ts src/test/usageEvidenceMutations.test.ts src/test/usageEvidencePerformance.test.ts src/test/usage-evidence.integration.test.ts"
```

Result: **51 suites / 804 passed**, **153.24 s**;
`/tmp/d06-full-regression-final4.log`. Earlier combined verification passed
51/802 in 139.96 s and 129.80 s, then 51/803 in 129.48 s. Canonical-order and
compressed-route regressions account for the two added tests and subsequent
fixes. Fixture strengthening also added a real foreign motorcycle and forged
provider/version metadata.

Focused command:

```sh
NODE_ENV=test LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/usageEvidenceBoundary.test.ts src/test/usageEvidenceMutations.test.ts src/test/usageEvidencePerformance.test.ts src/test/usage-evidence.integration.test.ts
```

The final focused run passed **4 suites / 131 tests**, 15.15 s, in
`/tmp/d06-focused-final4.log`; all four suites also pass in the final combined
run above. Properties, metamorphics, all malformed categories, twenty mutants,
eight integrations and measured workloads are part of these runs, not omitted
optional scripts.

Additional commands:

```sh
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync test
pnpm dlx tsx --test artifacts/rahal/lib/historySync.test.ts artifacts/rahal/lib/controlledVerificationSync.test.ts artifacts/rahal/lib/historySyncPhase8.test.ts
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:phase17
pnpm --filter @workspace/rahal run test:ride-trash-sweep
git diff --check
git diff --name-only -- lib/db/migrations
git status --short
```

Both package-local typechecks pass. The final mobile check uses its own compiler,
not a substituted root compiler. Whitespace checks pass; only the intended
one modified/eight added files form the work product. No migration file or
development/production migration was added; test databases apply the committed
chain and are destroyed by the existing harness. V9 committed-hash checks pass.

**OPEN:** authenticated provider/device authority; calibration and physical
freshness; valid historical epoch/configuration pins; environmental source
contracts; approved scientific target-specific sufficiency; broader privacy/
retention policy. **NOT_ESTABLISHED:** physical condition, stress, wear, safety,
causality, aggregate Health, historical replay. **NOT_TESTED:** exhaustive fuzz/
mutation exploration, million-scale runs, fleet throughput, native-device soak.
Final owning-agent checks also passed: backend build, diff check and direct
comparison against all five committed V9 hash constants. The API workflow was
restarted once after the finished changes; startup logs showed the server
listening on port 5000, and a browser capture of `/api/healthz` returned
`{"status":"ok"}`. No deployment or development/production migration was run.

The separate mobile-preview logs reported the existing React Native DevTools
missing-`libglib-2.0.so.0` installation error while Metro remained running. This
does not invalidate the API health check or passing mobile tests/typecheck.
Mobile visual/export verification was **NOT_TESTED** in this D06 phase; no mobile
source or configuration changed.

## 40. V9 preservation + next-gate status

**PASS — V9 preserved. OPEN — future gate selection.**

All five committed portable SHA-256 constants were checked by the unchanged
existing tests and a direct on-disk comparison, without a `/tmp` baseline:

| Frozen file | SHA-256 |
| --- | --- |
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

No frozen implementation or test changed. No V2 physical model was activated.
D08/D09/D10 were not implemented; no automatic continuation, independent
approval or deployment occurred. The final API workflow restart is recorded in
section 39. This report stops at D06; external physical authority and next-gate
approval remain separate decisions.