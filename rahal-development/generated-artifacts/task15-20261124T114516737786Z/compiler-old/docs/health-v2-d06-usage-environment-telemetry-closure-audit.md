# Health V2 — D06 usage, environment and telemetry calibration closure audit

**Read-only design gate.** “Current” means checked-in storage and production paths; “future” is a question for calibration, not an implemented inference or a new wire status. No wear formula, threshold, coefficient, lifetime, penalty, telemetry-derived percentage or risk score is proposed. Existing GPS acceptance heuristics are **not** approved mechanical calibration. Relevant prior decisions: [D01](health-v2-d01-component-domain-mapping-closure-audit.md), [D02](health-v2-d02-component-profile-input-closure-audit.md), [D03](health-v2-d03-evidence-verification-closure-audit.md), [D04](health-v2-d04-rule-incident-mapping-closure-audit.md), [D05](health-v2-d05-sparse-evidence-eligibility-closure-audit.md), [D07](health-v2-d07-odometer-authority-closure-audit.md), [D09](health-v2-d09-manifest-privacy-replay-closure-audit.md) and [D10](health-v2-d10-compatibility-versioning-closure-audit.md). A source citation identifies a checked-in observation, **not** evidence that an external sensor/provider or released device behaves as intended.

## 1. Executive finding

RAHAL stores **per-point ride route geometry** (accepted latitude, longitude, reported accuracy, timestamp) in a ride JSON field and a durable client-side ride journal, plus **client-derived** distance, duration, average speed and optional server ride/session summary fields. The client GPS filter rejects some invalid/inaccurate/implausible points, but does not make a route ground-truth vehicle dynamics (`artifacts/rahal/lib/gps.ts:1-50`; `artifacts/rahal/lib/activeRide.ts:1601-1660`; `lib/db/src/schema/rahal.ts:801-857`). The server accepts bounded ride fields and route points, not independently instrumented mechanical measurements (`artifacts/api-server/src/lib/privateHistory.ts:47-110`; `artifacts/api-server/src/routes/ride.ts:434-448`). Present route geometry is a **filtered series of location samples**, not a complete raw sensor stream.

| Candidate | Checked-in production inventory |
| --- | --- |
| Raw ride telemetry / GPS samples | **PARTIAL:** foreground/background Expo Location samples enter a local journal; saved ride route holds accepted lat/lon/accuracy/timestamp, **not all raw or rejected samples**, provider speed, device model or sensor calibration (`artifacts/rahal/lib/rideTaskInput.ts:7-50`; `artifacts/rahal/lib/activeRide.ts:1601-1660`). |
| Summarized telemetry / route geometry | **EXISTS:** saved rides can include client distance/duration/averageSpeed/maxSpeed, start/end locations and JSON route; no quality/provenance guarantee for all legacy/client paths (`lib/db/src/schema/rahal.ts:801-824`; `artifacts/api-server/src/lib/privateHistory.ts:77-110`). |
| Acceleration, deceleration, braking, turns, lean, ABS, throttle, RPM, engine/brake temperature, tire pressure, battery voltage/current/temperature | **ABSENT as typed vehicle/condition measurements in inspected ride, session, location and Health inputs.** Route points could permit *hypothetical* kinematic derivatives, but none proves these mechanical events; nullable speed and generic extensible JSON are not a calibrated sensor system (`artifacts/rahal/lib/gps.ts:1-11`; `lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). |
| Payload/passenger/road surface, elevation, wind, precipitation, ambient temperature and measured weather exposure | **ABSENT from saved Health/ride exposure records inspected.** AI can fetch **live** location-related weather on demand, not historical ride-window weather (`artifacts/api-server/src/routes/ai.ts:819-831`; `artifacts/api-server/src/lib/openMeteo.ts:139-143`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). |

Current V9 **does not read ride, location, weather or device rows**; it receives maintenance/completion/service-history evidence, generic incident types and authoritative current bike mileage (`artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). None of these signals currently measures brake wear, tire wear, battery condition, drivetrain stress or component remaining life. D06 is open.

## 2. Complete telemetry inventory

| Signal/path | Source, persistence, granularity and authority | Validation, scope, duplication/retention |
| --- | --- | --- |
| Native foreground fixes; web geolocation | Expo `watchPositionAsync` or web `watchPosition`; live point has coordinates, accuracy, timestamp and optional speed. Adapter coalesces watchers for map/ride/navigation (`artifacts/rahal/context/LocationContext.tsx:7-23`; `artifacts/rahal/lib/foregroundLocationController.ts:35-72,126-193`; `artifacts/rahal/lib/gps.ts:1-7`). | Client/device supplied; not a trusted bike sensor. Persistence only when a riding journal ingests a point; live map watcher alone is not ride exposure (`artifacts/rahal/lib/activeRide.ts:1601-1635`). |
| Native background fixes | Expo TaskManager scoped to current account/bike/ride, ordered batch into durable journal; background option requests Balanced accuracy and interval/distance, not guaranteed delivery (`artifacts/rahal/lib/rideLocationTask.ts:19-74`). | Per-point client validation plus GPS filter; invalid/rejected samples not added to saved route. Process recreation without readable scope fails closed, which can produce gaps (`artifacts/rahal/lib/rideTaskInput.ts:7-50`; `artifacts/rahal/lib/rideLocationTask.ts:26-55`). |
| Local ride journal and offline outbox | Scoped ride start/pause/resume/stop, accepted route, distance, pause duration and last-seen accuracy/time; finalized ride is archived then sent by stable ID via outbox (`artifacts/rahal/lib/activeRide.ts:1465-1555,1601-1660`; `artifacts/rahal/app/(tabs)/ride.tsx:1383-1485`; `artifacts/rahal/lib/rideOutbox.ts:8-38`). | Local data precedes server authority; retry/restore and privacy of device storage need separate review. A local journal point is not by itself an official persisted ride. |
| `rides` saved row | Bike-scoped ride start/end timestamps, distance/duration/average/max speed, route JSON, start/end JSON, client request ID, soft-delete/purge. Saved route points may have timestamps, not a separate GPS samples table (`lib/db/src/schema/rahal.ts:801-824`; `artifacts/rahal/lib/activeRide.ts:1638-1660`). | Both state API and legacy generic sync can persist; timestamps/numeric/coordinate shape checked, no server map matching, vehicle sensor validation or exhaustive route plausibility (`artifacts/api-server/src/routes/ride.ts:434-448`; `artifacts/api-server/src/routes/sync.ts:147-180,193-224`; `artifacts/api-server/src/lib/privateHistory.ts:77-110`). |
| `ride_sessions`, `ride_attempt_audit` | Server owner/bike-scoped state journal with timestamps, distance/duration, optional **deviceMetadata JSON**; attempt audit summarizes discarded attempts, not GPS samples (`lib/db/src/schema/rahal.ts:835-876`). | Operation ID/hash and state transitions guard retries, but `deviceMetadata` is not validated sensor calibration/proof of vehicle mounting (`artifacts/api-server/src/routes/ride.ts:109-183,370-489`). |
| Sync and history | Owner-scoped pull/mutate stores ride payload and sync changes; History emits only ride start/end/duration/distance with `SYSTEM_GENERATED` projection label, **not route detail** (`artifacts/api-server/src/routes/sync.ts:95-115,147-180,249-279`; `artifacts/api-server/src/routes/history.ts:103-106`). | History “system generated” describes timeline projection, not independently measured ride. Ownership and deletion rules apply to rows/change feeds separately (`artifacts/api-server/src/routes/ownership.ts:168-205,466-477`; `artifacts/api-server/src/routes/ride.ts:283-367`). |
| Map route preview / weather | Server map provider route geometry and AI live-weather context are separate API output, not persisted ride samples or historical weather join (`artifacts/api-server/src/routes/map.ts:86-95`; `artifacts/api-server/src/routes/ai.ts:819-831`). | Provider geometry/forecast availability does not establish where a rider traveled or actual exposure. |

No dedicated typed accelerometer/gyroscope/magnetometer, ABS, OBD/CAN or weather-sample ingest is found in these ride/Health paths. `ride_sessions.deviceMetadata` and permissive JSON route fields leave **UNKNOWN** what arbitrary older clients might have stored; they do not create a documented, verified sensor contract (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/lib/privateHistory.ts:72-110`).

## 3. Raw versus derived data

Location callback lat/lon/accuracy/time/provider speed is a **device observation**, not a motorcycle mechanical observation; saved route is a *filtered subset* without provider speed (`artifacts/rahal/lib/rideTaskInput.ts:18-47`; `artifacts/rahal/lib/activeRide.ts:1601-1660`). Client computes point-to-point distance after GPS filtering, pause-adjusted duration, mean speed from distance/duration and start/end from first/last accepted fixes. `maxSpeedKmh` exists in DB/server contract but is **not** produced by `asFinalizedRide`; inspect source/client-specific origin before trusting a populated legacy value (`artifacts/rahal/lib/gps.ts:25-50`; `artifacts/rahal/lib/activeRide.ts:1638-1660`; `lib/db/src/schema/rahal.ts:806-812`). Server state API can use session-supplied distance/duration on SAVE; its validation does not regenerate the summary from server-sampled GPS (`artifacts/api-server/src/routes/ride.ts:434-454`; `artifacts/api-server/src/lib/privateHistory.ts:77-110`). Inferred stops, braking, hard acceleration, turns and physical wear are **not** currently computed/verified Health inputs (`artifacts/api-server/src/routes/healthIntelligence.ts:80-149`).

## 4. Ride summary reliability

Client derives distance from accepted fixes and duration excluding pauses, then mean speed; route/journal may be missing points due to denied permission, process interruption, accuracy filter or background limits (`artifacts/rahal/lib/activeRide.ts:1601-1660`; `artifacts/rahal/lib/rideLocationTask.ts:19-55`; `artifacts/rahal/app/(tabs)/ride.tsx:780-893`). Server checks numeric bounds, chronology and coordinate shape, **not** equality of supplied distance, geometry length, elapsed duration and odometer delta. Generic sync may update a child ride row, while mileage is applied on first insert or transition to finalized, not each edit; therefore mutable summaries should not become permanent “measured exposure” without source pinning (`artifacts/api-server/src/lib/privateHistory.ts:77-110,133-157`; `artifacts/api-server/src/routes/sync.ts:193-224,247-279`). State API claims stable session/operation IDs and SAVE creates an official ride once; generic legacy sync has its own stable clientRequestId/hash check. These mitigate same-ID retries, not two independent client IDs for one trip (`artifacts/api-server/src/routes/ride.ts:109-183,434-448`; `artifacts/api-server/src/routes/sync.ts:171-183,204-224`). No future wear model may treat ride summary as instrumented ground truth without quality/field validation.

## 5. GPS quality

Current native batch validator rejects bad coordinates/timestamps/accuracy and normalizes unknown provider speed to null. Journal ingest rejects pre-start/identical points; `filterGpsPoint` rejects missing or poor accuracy, non-increasing timestamp, displacement within combined uncertainty, implausible speed and major disagreement with provider speed (`artifacts/rahal/lib/rideTaskInput.ts:7-50`; `artifacts/rahal/lib/activeRide.ts:1601-1635`; `artifacts/rahal/lib/gps.ts:25-50`). **These are tracking heuristics, not D06 approved braking/usage thresholds.** Per-point accuracy and time survive only for accepted fixes; no saved completeness, satellite count, interpolation provenance, map-match confidence, uniform sampling, missing interval/jitter score or device calibration is persisted in the typed ride schema (`artifacts/rahal/lib/activeRide.ts:1655-1660`; `lib/db/src/schema/rahal.ts:801-857`). Duplicated coordinates with different timestamps and plausible spoofed geometry can evade structural checks. GPS-derived mechanical analytics are **UNSUPPORTED** until device/sensor and field validation; a route line does not imply a complete ride.

## 6. Braking inference — critical boundary

No inspected path captures brake lever actuation, hydraulic pressure, ABS intervention, friction/braking force, pad contact or pad/rotor temperature; saved route points/summary cannot establish real brake-event count, severity or pad wear (`artifacts/rahal/lib/gps.ts:1-11`; `lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). Speed reduction can arise from engine braking, grade, traffic, GPS jitter, pause or route segmentation. **Speed decrease ≠ brake application; GPS deceleration ≠ lever actuation; stops ≠ brake wear.** Future candidate work would need synchronized verified brake-system instrumentation and pad measurements on identified component generations, validated alignment/quality across devices/rides, causal model and independent held-out testing—not a new inference from present data (`docs/health-v2-calibration-gate.md:294-307`).

## 7. Acceleration inference

No current typed ride signal measures throttle opening, engine or wheel torque, traction-control activation, chain tension, drivetrain stress or engine wear. Geometric displacement/time can suggest a change in GPS-derived speed, **not** true longitudinal vehicle acceleration or its cause. The saved route even omits provider speed (`artifacts/rahal/lib/activeRide.ts:1655-1660`; `artifacts/rahal/lib/gps.ts:1-11`; `lib/db/src/schema/rahal.ts:801-857`). Future phone inertial input would require orientation, mount, synchronization, drift and road-grade validation against vehicle instrumentation before stress attribution; no current Health path uses it (`artifacts/api-server/src/routes/healthIntelligence.ts:80-149`).

## 8. Cornering and lean

Lat/lon course changes could describe a *route*, not measured motorcycle lean, lateral tire force, suspension load or corner duration. No checked-in ride payload has calibrated phone gyro/IMU or bike lean. Pocket, handlebar, tank, backpack, handling, rotating handset and vibration produce different phone orientation even on identical rides (`artifacts/rahal/lib/gps.ts:1-7`; `artifacts/rahal/lib/activeRide.ts:1655-1660`; `lib/db/src/schema/rahal.ts:801-857`). Require validated bike-fixed mount/reference sensor and component-ground-truth before lean/load becomes an eligible estimate; turns on a map are not tire wear.

## 9. Stops and traffic exposure

The filter can reject small displacement as stationary; finalized journal stores accepted route and pause-adjusted elapsed duration, not a classified stop reason or engine state (`artifacts/rahal/lib/gps.ts:35-40`; `artifacts/rahal/lib/activeRide.ts:1638-1660`). Traffic stop, parking, destination, GPS dropout, explicit pause and trip segmentation cannot be disambiguated as braking events. Future traffic exposure needs time-aligned, quality-aware classification and independent ground truth; missing points are **unknown**, not moving freely or gently.

## 10. Severe-use semantics

`severeUseConditions` originate in an authenticated **request query**, validated as bounded canonical-looking keys, checked against supported applicable maintenance rules, then passed to maintenance calculation. Rule adjustments require all listed condition keys in the request; no measured interval, per-ride timestamp, component instance, vehicle sensor, independent verifier or persistent exposure record is created by this path (`artifacts/api-server/src/routes/maintenance.ts:15-43,56-65`; `artifacts/api-server/src/lib/maintenanceEngine.ts:313-323`). The Health loader passes requested flags to maintenance, so they **indirectly** change V9 schedule status/proxy evidence, not direct physical component telemetry (`artifacts/api-server/src/routes/healthIntelligence.ts:80-115`). Omitted flags are not proof of non-severe use; the caller assertion is not measured environmental/behavioral exposure.

## 11. Environment data

No typed ride or Health inputs store historical temperature, humidity, precipitation, wind, UV, visibility, altitude, air quality, road temperature/surface, dust/salt/flood/sand/snow-ice exposure (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). AI can request **current** location-related Open-Meteo weather when a question needs live weather; prompt explicitly says unavailable data must not be invented. That is neither start-time nor route-wide historical observation, forecast-for-ride, or calibrated exposure (`artifacts/api-server/src/routes/ai.ts:819-831`; `artifacts/api-server/src/lib/openMeteo.ts:139-143`). A generic route JSON could carry extra client fields, but there is no reviewed first-class weather exposure or quality contract (`artifacts/api-server/src/lib/privateHistory.ts:72-110`).

## 12. Weather-to-component causality

| Candidate | Plausible mechanism *for expert study*, not current observation | Repository/calibration status |
| --- | --- | --- |
| Battery/electrical | Thermal/charge behavior, moisture/salt effects | No battery electrical or temperature measurement; weather-only correlation cannot establish degradation (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). |
| Brakes/tires | Temperature, wet grip, surface and wear may interact | No pad/tread/pressure measurement or actual road exposure; no event-to-component causal model (same citations). |
| Chain/final drive, engine, fluids, suspension | Contamination, lubrication, temperature and load mechanisms differ | No measured contamination/operating temperatures, oil condition or component-specific exposure (same citations). |

For **each** family distinguish physical hypothesis, population correlation and validated component-generation causal effect. Present live weather in AI is not longitudinal history or a manufacturer-verified wear rule (`artifacts/api-server/src/lib/openMeteo.ts:139-143`; `docs/health-v2-d02-component-profile-input-closure-audit.md:18-49`).

## 13. Road and route context

Saved geometry is location/time/accuracy; client computes distance. No stored road roughness, road surface, road classification, traffic density, curvature exposure, altitude/elevation gain, stop-density ground truth or map-match/source version in the inspected ride/Health schema (`artifacts/rahal/lib/activeRide.ts:1638-1660`; `lib/db/src/schema/rahal.ts:801-857`). Routing/map providers may return a *suggested* path, not actual bike traversal (`artifacts/api-server/src/routes/map.ts:86-95`; `artifacts/api-server/src/lib/mapProviders.ts:422-452`). Future GPS-derived curvature/elevation/stop candidates need time/position quality; external road/traffic data need historical provider snapshots, licensing and validation. Map appearance is not a road-quality measurement.

## 14. Load and passenger context

No typed saved ride/Health field for rider weight, passenger presence/weight, luggage, towing, cargo, payload or riding position exists in inspected schemas/loaders (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). `deviceMetadata` does not establish payload. Future models must leave load-dependent estimate unsupported/insufficient without evidence; never substitute user demographics, motorcycle class, brand or price for actual load.

## 15. Phone/device dependency

Foreground web/native watchers differ in API and requested accuracy; background uses Expo Location/OS task delivery with permission and restoration. Saved accepted point includes accuracy but not phone model, GNSS chipset, OS version, sampling guarantees, battery saver, orientation/mount or calibration quality (`artifacts/rahal/context/LocationContext.tsx:7-23`; `artifacts/rahal/lib/rideLocationTask.ts:19-74`; `artifacts/rahal/lib/activeRide.ts:1655-1660`). Server session `deviceMetadata` is optional JSON and does not make every ride's GPS series traceable to a validated device (`lib/db/src/schema/rahal.ts:835-857`). Android/iOS, permissions, background limits, case and vibration are confounders; future model eligibility requires device provenance and quality, not just a numeric accuracy sample.

## 16. Background tracking reliability

App requests permissions and starts/restarts background task; foreground watcher can share points; native task journals ordered batches and fails closed when scoped journal is unavailable. STOP/PAUSE and restoration are explicit state transitions; finalized ride is archived before outbox send (`artifacts/rahal/app/(tabs)/ride.tsx:780-946,1383-1485`; `artifacts/rahal/lib/rideLocationTask.ts:19-74`; `artifacts/rahal/lib/activeRide.ts:1487-1555`). Foreground/background overlap, OS process death, denied permission, network outage, journal error or paused tracking may leave temporal gaps despite successful save; dedup by point key addresses some re-delivery, not completeness (`artifacts/rahal/lib/activeRide.ts:1601-1635`). Missing intervals must never be classified as gentle riding.

## 17. Data duplication and idempotency

Same operation ID/hash, stable state-API `clientRideId` and saved-ride unique `(motorcycle_id,client_request_id)` limit retries; generic sync deduplicates a matching same-bike clientRequestId and blocks a second stream when a state session has claimed that stable ID (`artifacts/api-server/src/routes/ride.ts:109-183,434-448`; `artifacts/api-server/src/routes/sync.ts:171-183,204-224`; `lib/db/src/schema/rahal.ts:813-824`). Journal ingestion rejects duplicate point keys, and an interrupted write stops the rest of its batch (`artifacts/rahal/lib/activeRide.ts:1613-1635`; `artifacts/rahal/lib/rideLocationTask.ts:39-50`). Separate IDs, overlapping sessions, a copied route on another bike, partial upload or stale offline retry can still represent one physical ride more than once. Generic sync continues to accept legacy rides. No canonical cross-session physical-trip/route identity ledger exists in the inspected paths; do not sum all rows as independent exposure (`artifacts/api-server/src/routes/sync.ts:147-183,247-279`).

## 18. Mileage relationship

Current bike `current_mileage` is the V9/maintenance odometer authority; successful finalized ride paths increment it from ride distance; component install, maintenance completion and odometer observation have different evidentiary roles, and correction proposals remain pending (`artifacts/api-server/src/routes/ride.ts:434-448`; `artifacts/api-server/src/routes/sync.ts:261-273`; `artifacts/api-server/src/routes/healthIntelligence.ts:93-101,145-149`; [D07](health-v2-d07-odometer-authority-closure-audit.md)). GPS route-derived distance → client ride distance → odometer increment may be **three representations of one kilometer**, not three exposures. An install mileage is an anchor, not extra distance. Future reconciliation needs ride-ID-to-odometer-change lineage, uncertainty and D07 authority decision; never add odometer delta + ride + route distance blindly.

## 19. Time windows

Saved ride has start/end and accepted per-point times; state session and ownership epoch are separate. Component transitions include effective coordinates and predecessor/successor lineage; weather currently has only AI's live lookup rather than ride-aligned historical interval (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/components.ts:420-582`; `artifacts/api-server/src/routes/ai.ts:819-831`). GPS gaps/pauses mean recorded ride bounds do not prove continuous exposure. Future model must intersect ride point intervals, authoritative mileage interval, component installation/removal interval, applicable profile version, ownership/privacy scope and (if approved) weather interval; rides before install/after removal cannot affect that generation ([D02](health-v2-d02-component-profile-input-closure-audit.md); [D09](health-v2-d09-manifest-privacy-replay-closure-audit.md)).

## 20. Component attribution

A ride FK attaches to a **motorcycle**, not a brake pad, tire, chain, battery or engine component generation (`lib/db/src/schema/rahal.ts:801-824`). Phase 1 can record instance lifecycle and replacement, but Health does not join rides to instances (`artifacts/api-server/src/routes/components.ts:420-582`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). A before-replacement ride may be relevant to predecessor, not successor; a ride crossing transition or incomplete anchor remains unresolved. Even within valid time interval, bike-level distance is not evidence every installed part experienced the same physically relevant load. D01/D02/D05 plus validated family model are prerequisites.

## 21. Ownership attribution

Ride row stays bike-scoped; sync feeds and session journals are owner-scoped. Transfer closes old epoch and creates new, clears prior-owner ride sessions/audits and emits safe ride payloads with time/distance/speed but not raw route/start/end locations; prior epoch Health snapshots are not selected for recipient Passport (`artifacts/api-server/src/routes/ownership.ts:100-106,168-205,466-477`; `artifacts/api-server/src/routes/healthIntelligence.ts:226-256`). Old physical mileage can remain mechanically relevant, but old owner route/private observation is **not** automatically transferable with bike ID. Review server row access, sync/device copies and recipient metadata privacy separately; redaction can limit replay ([D09](health-v2-d09-manifest-privacy-replay-closure-audit.md)).

## 22. GPS, privacy and security

Persisted route and endpoints can reveal start/end, frequent locations, home/work and time patterns; future weather enrichment could increase re-identification even if only derived statistics are displayed (`lib/db/src/schema/rahal.ts:801-824`; `artifacts/rahal/lib/activeRide.ts:1655-1660`). Current History ride projection omits route, and transfer-safe ride excludes route/start/end; this is useful minimization, **not** universal permission to infer or retain derived location traits (`artifacts/api-server/src/routes/history.ts:103-106`; `artifacts/api-server/src/routes/ownership.ts:100-106`). Future consent/retention/actor scope and necessity for each claim must be approved under D09; do not expose raw route or prior-owner home inference merely to justify Health.

## 23. External enrichment

Current map provider handles route/search/geocode/nearby requests without persisting user coordinates in its runtime cache reset hook; AI fetches **live** Open-Meteo context on demand. Neither is joined to recorded ride route as a historical exposure/Health input (`artifacts/api-server/src/routes/map.ts:86-95`; `artifacts/api-server/src/routes/ai.ts:819-831`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). Future weather, maps, elevation, road, geocode, traffic or public datasets require provider/edition, historical timestamp and geographic precision, coverage, accuracy, license, retention, private-location policy and pinned reproducible version. A provider returning data today does not guarantee lawful access to the same historical values for replay ([D09](health-v2-d09-manifest-privacy-replay-closure-audit.md)).

## 24. Sensor validation boundary

Phone GPS/location can observe device location/time and approximate position quality; it cannot directly measure lever, pad, tread, battery diagnostics or motorcycle load. Phone accelerometer/gyro/magnetometer could measure **phone-frame** motion/orientation/field *if instrumented*, but the inspected ride path does not record them; phone pose and bike pose diverge. External brake, wheel, tire or electrical sensors could in principle measure their designed channels only after calibration, pairing, authorization, timestamp alignment and tamper review. No external vehicle-sensor stream or bike-specific calibration is a current Health input (`artifacts/rahal/lib/rideTaskInput.ts:7-50`; `artifacts/rahal/lib/activeRide.ts:1655-1660`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`).

## 25. Calibration dataset requirements

Before a future telemetry feature: identify exact motorcycle configuration/part/slot/generation/profile, installation interval, authoritative mileage/time, raw device provenance/mount/location quality, independent source and ground-truth method with uncertainty and selection criteria. Brake candidates require synchronized instrumented actuation and repeated measured pad thickness; tire candidates repeated position-specific tread/pressure/fitment; battery electrical diagnostics/temperature and chemistry; chain measured elongation/tension/inspection; route/weather candidate historical measured conditions at traversed locations/times. Include negative and contradictory examples and independent multi-year field cohorts. Current ride schema/Health loader alone cannot supply this ground truth (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`; `docs/health-v2-calibration-gate.md:294-307`).

## 26. Held-out validation

**Future-only protocol:** separate motorcycles/owners/devices/markets/years and component generations among calibration, model-selection validation and untouched held-out test; group correlated rides from the same bike and replacement lineage rather than randomly splitting point samples. Compare per-device and per-context missingness, calibration and out-of-domain abstention, not only overall correlation. No model may be tuned on, then “validated” with, the same motorcycles/rides. Report uncertainty and false event/condition attributions before domain review accepts any eligible component contribution (`docs/health-v2-calibration-gate.md:294-307`).

## 27. False positives, false negatives and selection bias

| Candidate | False positive / false negative | Missingness and selection |
| --- | --- | --- |
| “Hard brake” from speed reduction | Engine braking/downhill/GPS jitter gives false brake; sensor dropout misses genuine actuation | Mount/OS/filter, traffic, grade and route gaps bias both directions. |
| “Heavy acceleration” from GPS or phone | GPS jump/phone handling false vehicle stress; smoothing or poor sample rate hides spikes | Device/road/mount and rider self-selection bias. |
| “Frequent corners/stops” | Map turns or paused ride mistaken for lean/braking; coarse fixes miss small turns/stops | Urban canyon, missing intervals, route-matching and deliberate stops. |
| “Hot/wet exposure” from weather | Forecast/current weather at wrong time/location mistaken for actual ride; microclimate missed | Geographic/provider coverage and riders avoiding poor weather. |

None of these are currently eligible Health features (`artifacts/rahal/lib/gps.ts:25-50`; `artifacts/api-server/src/routes/ai.ts:819-831`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). Average correlation alone cannot establish physical condition; measure error by family, device, source and missingness.

## 28. Family-specific telemetry eligibility

Each row is **a future research question**, not an approved model. Current availability is GPS route/derived distance only (and caller severe-use flags); no family has a calibrated condition signal (`artifacts/rahal/lib/activeRide.ts:1638-1660`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`).

| Family | Candidate and physical meaning to test | Calibration/confounders; withhold when |
| --- | --- | --- |
| Brakes | Instrumented actuation vs pad loss, not GPS stop count | Lever/pressure/ABS + measured pads; grade, engine braking, regen, compound and axle; **withhold** from GPS-only ride. |
| Tires | Distance, actual pressure/temp/load/road exposure vs repeated tread | Position/compound/road/load/alignment and measured tread; withhold on GPS-only or wrong tire generation. |
| Battery | Charge/discharge/temp profile vs electrical diagnosis | Chemistry/charging system/device electrical probes; live ambient forecast alone insufficient. |
| Chain/sprockets | Drive torque/tension/contamination vs measured elongation | Drive type, lubricant, alignment, rain/salt, installed generation; withhold on speed-change alone. |
| Filters/plugs | Engine operating/dust exposure vs measured condition | Intake/usage instrumentation and true dust/service; location is not particulate ingestion. |
| Engine | RPM/load/temp/oil status vs diagnostic condition | Bike sensor calibration, maintenance and confounding mechanical history; GPS speed is not RPM/health. |
| Suspension | Instrumented load/deflection/road roughness vs measured damping | Payload, road, sensor mount, component generation; route shape not surface condition. |
| Electrical | Measured circuit/thermal/fault diagnostics vs verified issue | Battery/charging separation, moisture and authenticated measurements; weather correlation alone insufficient. |

Require D01/D02 profile/slot/fitment, D03 verification, D05 sparse eligibility, D07 mileage and mechanical field approval before even considering each numerical contribution.

## 29. Qualitative telemetry observations

Safe *attributed* wording might be “device-reported route reached this saved speed,” “saved ride crossed this location at this time,” or “route has this number of accepted points”—**only** when source/quality/privacy permit, and not as validated bike performance. Current finalized client computes average speed from filtered GPS distance and elapsed duration; it does not calculate a brake-event count (`artifacts/rahal/lib/activeRide.ts:1638-1660`). “Ride reached high speed” cannot become “pads were heavily used”; hypothetical time-aligned hot-weather observation cannot become “battery degraded”; “route includes many stops” cannot become “brake wear increased.” Missing route is not absence of riding. Present max speed's origin must be checked per saved-record path before displaying it as a measured peak (`lib/db/src/schema/rahal.ts:801-824`; `artifacts/rahal/lib/activeRide.ts:1638-1660`).

## 30. AI interaction

Current V9 calculation does not invoke AI or read ride telemetry; AI reads saved Health and can request live weather for an answer, not certify a ride's past environment or part condition (`artifacts/api-server/src/routes/healthIntelligence.ts:80-149`; `artifacts/api-server/src/routes/ai.ts:206-251,819-831`). A graph looking like braking, a hot current-weather response, or a winding map cannot justify “worn pads,” “degraded battery” or “worn tires.” AI-generated explanations must carry observation source/uncertainty and not become calculation, verification, repair or catalog authority. AI/OCR owner-confirmed service is an indirect maintenance write, not telemetry calibration ([D03](health-v2-d03-evidence-verification-closure-audit.md); [D05](health-v2-d05-sparse-evidence-eligibility-closure-audit.md)).

## 31. Subscription interaction

The V9 engine has no Free/Plus/Pro plan input; entitlement can limit access and AI/OCR availability, but cannot alter physical truth for identical evidence and version (`artifacts/api-server/src/lib/healthEngine.ts:59-67,119-185`; `artifacts/api-server/src/lib/garageAccess.ts:40-129`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`). Future paid features may expose more explanation/analysis, **not** manufacture sensor coverage or make unsupported inference eligible. Plan-dependent access must be distinguished from data quality.

## 32. Public output

Ride detail may show saved route/summary to authorized user; History emits ride summary without geometry; Passport reads latest persisted current-epoch Health only when shared settings allow it, while sale composes Passport sections (`artifacts/rahal/app/ride-history/[id]/[rideId].tsx:87-230,313-372`; `artifacts/api-server/src/routes/history.ts:103-106`; `artifacts/api-server/src/routes/passport.ts:263-265,289-296`; `artifacts/api-server/src/routes/saleListing.ts:158-186`). There is no current telemetry-derived Health contribution to disclose. Future Health, Passport, Ride Report or AI can at most present independently validated *attributed* ride facts with quality/coverage and consent, never route-sensitive start/end or prior-owner locations merely because a statistic was used. A public statistic can itself reveal trip patterns; public audience, minimization and opt-in require D09 review. Public Passport V9 snapshot lookup does not pin version, so future V2 cannot be silently displayed under V9 meaning ([D10](health-v2-d10-compatibility-versioning-closure-audit.md)).

## 33. Historical replay

V9 persists result/version/fingerprint and category outputs, **not** raw ride/weather/sample provenance, which V9 never consumed; no V2 telemetry replay exists (`artifacts/api-server/src/routes/healthIntelligence.ts:144-208`). Future replay requires authorized raw or sufficiently versioned derived series, filtering/smoothing/feature extraction version, sensor/device/mount and sampling metadata, external weather/map source edition/time/license, subject/profile/generation window, D07 odometer decision, independent verification/retention rights and output digest. Under D09, **REPLAYABLE**, **REPLAYABLE_WITH_REDACTION**, **STORED_RESULT_ONLY** and **UNAVAILABLE_TO_REPLAY** are conceptual states, not current API enums. Deleting private GPS or losing historical provider rights can leave only a stored result or no permitted replay; do not synthesize missing samples ([D09](health-v2-d09-manifest-privacy-replay-closure-audit.md)).

## 34. Versioning

Existing V9 version `9.0.0` has no telemetry parameters and must retain its meaning (`artifacts/api-server/src/lib/healthEngine.ts:8,59-67`). Future feature extraction, GPS acceptance, route smoothing/map match, missing-window policy, weather enrichment/source version, sensor calibration, model parameters and component profile version all require pinned semantics; an algorithm change cannot rewrite old ride-derived result or turn old raw route into newly “verified” exposure. Current mixed-version consumers (history/Passport/AI) require D10-safe selection/display before any V2 result is introduced (`artifacts/api-server/src/routes/healthIntelligence.ts:303-343`; [D10](health-v2-d10-compatibility-versioning-closure-audit.md)).

## 35. Scale

**Conceptual only; no throughput claim.** At 1,000 / 10,000 / 100,000 / 1,000,000 motorcycles, per-point raw locations grow with ride duration/sampling, while summary rows grow with ride count; JSON routes within ride rows and local/outbox synchronization have different query, storage and deletion costs (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/rahal/lib/rideOutbox.ts:8-38`). Retaining raw points improves audit/reprocessing but heightens sensitive location risk and transfer/deletion obligations; retaining summaries alone reduces exposure but loses replay/calibration evidence. Future architecture needs purpose-specific TTL, encryption/access boundaries, quality-preserving summaries, aggregate lineage and sampled performance/load tests before deciding whether to retain raw, summaries or both; no scale figure is certified.

## 36. Security and tampering

Server validates ride field shape and numeric/time ranges and stable-ID retry semantics, **not** actual physical trip or device provenance; a well-shaped forged route or improbable-but-allowed summary is not ground truth. Different IDs can copy a ride; GPS spoofing, route alteration, stale session, replayed background batches, external weather spoofing, wrong component generation and prior-owner location leakage are not solved by coordinate range checks (`artifacts/api-server/src/lib/privateHistory.ts:47-110`; `artifacts/api-server/src/routes/sync.ts:171-224`; `artifacts/rahal/lib/rideTaskInput.ts:7-50`). Existing client plausibility filter helps local tracking but cannot authenticate the GPS provider/phone mount. Future system needs claim/source integrity, device provenance, cross-bike/epoch authorization, anti-replay and privacy-safe anomaly review; reject physical inference on suspicious or unverifiable input rather than generating precise condition.

## 37. Adversarial fixtures — future conceptual tests

Each expected outcome is **conceptual**, not an implemented eligibility code. “Obs” allows only scoped device/ride observation with attribution; “withhold” means no dependent component estimate/Health contribution. A different independently evidenced claim may remain valid. Test the relevant save, sync, component, public and replay boundaries (`artifacts/rahal/lib/gps.ts:25-50`; `artifacts/api-server/src/lib/privateHistory.ts:77-110`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`).

1. GPS dropout → gap flagged; withhold continuous exposure.
2. GPS jitter at rest → filtered/unknown movement; no brake inference.
3. Identical point redelivered → dedup locally; not another kilometer.
4. Same coordinate with new timestamp → no extra movement/stop wear.
5. Impossible jump → reject local sample; server-imported route needs independent quality check.
6. Impossible speed → reject local sample; not measured engine stress.
7. Missing point timestamp → reject sample; no inferred interval.
8. Stale timestamp → reject/out-of-order; do not move ride interval.
9. Route gap through tunnel → unknown segment; not gentle use.
10. Route replay under new ride ID → conflict on physical trip identity.
11. Same-ID duplicate ride save → idempotent; no repeated mileage.
12. Different-ID duplicate ride → detect/analyze; no independent exposure.
13. Offline retry after server success → one saved trip, not two.
14. Two overlapping rides for same bike → reconcile windows.
15. Pause/resume without location fixes → unknown paused exposure.
16. Process death during ride → incomplete interval, not complete route.
17. Background task redelivery → dedup points and operation; no duplicate kilometer.
18. Partial failed batch write → gap; do not interpolate unnoticed.
19. Missing GPS sensor/provider → unsupported GPS-derived feature.
20. Permission denied → no telemetry evidence, not benign riding.
21. Poor device accuracy → withhold kinematic claims.
22. Two phone models on same trip → compare quality, no arbitrary source priority.
23. Pocket-mounted phone → no bike-frame lean.
24. Handlebar-mounted phone → mounting still unverified; no lean by assumption.
25. Backpack-mounted phone → no bike-frame acceleration.
26. Phone rotation/handling → reject orientation-as-bike interpretation.
27. High vibration → inertial artifact, no drivetrain stress.
28. Accelerometer drift (future) → withhold uncalibrated acceleration.
29. Gyro drift (future) → withhold uncalibrated lean.
30. Weather unavailable → exposure unknown, not mild.
31. Forecast substituted for past observation → reject historical exposure.
32. Weather sampled at wrong location → unresolved route linkage.
33. Weather sampled at wrong time → unresolved interval.
34. Hot-weather ride with no diagnostic → possible weather obs only, no battery degradation.
35. Rain ride without route-aligned measurement → no wet-pad wear conclusion.
36. High wind during claimed ride → no aerodynamic/engine wear inference.
37. High elevation route → map altitude unvalidated, no engine stress claim.
38. Highway label from map provider → conceptual route class, not validated usage.
39. City-traffic label → no independent stop/brake count.
40. Many GPS pauses → no inferred number of brake actuations.
41. Few accepted stops → cannot conclude low brake use.
42. Apparent heavy acceleration → no throttle/chain stress without sensors.
43. Apparent heavy deceleration → engine braking/grade remain alternatives.
44. “Hard braking” graph with no brake sensor → withhold pad wear.
45. Many turns with no lean sensor → withhold tire shoulder wear.
46. Caller severe-use flag, no telemetry → maintenance-context assertion only.
47. Telemetry without severe-use flag → do not silently set maintenance flag.
48. Passenger unknown → load-dependent estimate insufficient.
49. Luggage/cargo unknown → no zero-payload default.
50. Ride spanning component install → split/review interval, no blanket attribution.
51. Ride before component installation → no successor exposure.
52. Ride after component removal → no predecessor exposure.
53. Predecessor/successor overlapping timestamps → conflict, not double counting.
54. Ownership transfer mid-trip → reconcile epoch/private access.
55. Prior-owner route survives on server → withhold location from recipient.
56. Private GPS evidence used for public report → privacy blocked.
57. Deleted route with stored result → stored-result-only or unavailable replay.
58. Deleted historical weather source → no reconstructed historical weather.
59. Changed weather provider → source/version mismatch; old result pinned.
60. Changed telemetry algorithm → no silent old-result reinterpretation.
61. Changed GPS filter → preserve original accepted/rejected semantics for replay.
62. Old result after replacement → result stays old-generation.
63. Subscription upgrade → same factual eligibility for same inputs.
64. AI-generated “pads worn” from route → not condition evidence.
65. Public Passport summary includes home location → privacy blocked.
66. Copied route injected into another bike → conflict/reject subject attribution.
67. Forged plausible ride distance with tiny route → server acceptance is not sensor verification.
68. Live weather used as historical ride exposure → reject time mismatch.
69. Max speed on legacy ride without source trace → obs uncertain, not stress estimate.
70. Odometer delta + ride distance + route distance → one exposure, not triple.
71. Identical sample but shifted timestamp → possible spoof/replay; no certainty.
72. Brake inspection shows good pads despite “hard braking” route → inspection and route have different claim authority.

## 38. Classification and future-use matrix

Statuses below are **conceptual labels only**, not current enum/wire additions. **OBSERVATION POSSIBLE** requires scoped provenance; **ESTIMATE POSSIBLE ONLY AFTER CALIBRATION** is conditional, not permission to calculate today. **CONFLICT**, **PRIVACY BLOCKED** and **REPLAY LIMITED** apply independently.

| Input | Current classification | Future use / blocker |
| --- | --- | --- |
| Accepted GPS route point (lat/lon/time/accuracy) | EXISTS, filtered subset; completeness PARTIAL (`artifacts/rahal/lib/activeRide.ts:1601-1660`) | OBSERVATION POSSIBLE privately; ESTIMATE POSSIBLE ONLY AFTER CALIBRATION of device/route/ground truth; PRIVACY BLOCKED for unconsented raw sharing. |
| Rejected/raw samples and full sample-quality history | PARTIAL in transient callback, ABSENT from typed saved ride (`artifacts/rahal/lib/rideTaskInput.ts:7-50`; `artifacts/rahal/lib/activeRide.ts:1601-1660`) | REPLAY LIMITED; historical full-trace reconstruction UNSUPPORTED. |
| Distance/duration/mean speed; max speed | EXISTS optional ride fields; origin/quality PARTIAL/UNKNOWN for legacy populated max (`lib/db/src/schema/rahal.ts:801-824`; `artifacts/rahal/lib/activeRide.ts:1638-1660`) | OBSERVATION POSSIBLE if attributed; ESTIMATE POSSIBLE ONLY AFTER CALIBRATION; CONFLICT on mismatch with route/odometer. |
| Ride session deviceMetadata | EXISTS optional unstructured JSON (`lib/db/src/schema/rahal.ts:835-857`) | Device-verification meaning UNKNOWN; cannot promote to calibrated sensor origin. |
| Brake/ABS, throttle/torque/RPM, lean/IMU, tire/battery/engine condition | ABSENT as typed Health/ride source (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`) | UNSUPPORTED present inference; external instrumentation plus validation needed. |
| Caller severe-use flags | EXISTS request context, provenance PARTIAL (`artifacts/api-server/src/routes/maintenance.ts:24-43,56-65`) | OBSERVATION POSSIBLE only as assertion; no measured physical exposure; CONFLICT if contradicted by reviewed context. |
| Live AI weather | EXISTS on-demand, not ride-linked (`artifacts/api-server/src/routes/ai.ts:819-831`) | OBSERVATION POSSIBLE as live sourced weather; historical wear inference UNSUPPORTED; PRIVACY BLOCKED if precise location rights missing. |
| Historical weather/road/payload, verified mount | ABSENT from inspected ride/Health records (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/api-server/src/routes/healthIntelligence.ts:80-149`) | UNSUPPORTED; possible after field/source validation and privacy review, replay may be limited. |
| Manufacturer service/profile/context facts | PARTIAL rule applicability, not measured ride exposure (`artifacts/api-server/src/routes/maintenance.ts:66-89`; `artifacts/api-server/src/lib/maintenanceEngine.ts:315-323`) | OBSERVATION POSSIBLE for applicable knowledge; ESTIMATE POSSIBLE ONLY AFTER D01/D02/D03/D05/domain calibration. |

## 39. Required external evidence

| Evidence class | Minimum needed before telemetry-derived Component Intelligence approval |
| --- | --- |
| Manufacturer | Exact fitment/profile/slot/version, relevant operating assumptions and service intervals; a rule does not verify a particular ride or condition ([D01](health-v2-d01-component-domain-mapping-closure-audit.md); [D02](health-v2-d02-component-profile-input-closure-audit.md)). |
| Instrumented mechanical | Time-aligned brake actuation/pressure and pad wear; tire tread/pressure; electrical diagnostics/temperature; chain elongation; engine/suspension measurement, with device calibration and ground-truth uncertainty. |
| Longitudinal field | Diverse bikes, riders, regions, climates, devices, mounts, seasons, replacement generations, unknown/negative/conflicting cases and independent held-out cohort (§§25–27). |
| Sensor/device | GNSS and inertial sampling, clock/mount, dropped points, spoofing, OS foreground/background parity, quality and versioned filtering (§§5, 15–16, 24). |
| Environmental | Historical, route/time-aligned measured weather/road source with coverage, accuracy, license, retention and reproducibility (§§11–13, 23). |
| Expert, privacy/security and simulation | Mechanical/domain causality review, D03 verifier/independence, D07 mileage, D09 source rights, D10 pinning, adversarial fixtures (§37), device/subgroup false positive and false negative analysis. |

The listed evidence is **required future work**, not present in the ride schema or a passing GPS filter (`lib/db/src/schema/rahal.ts:801-857`; `artifacts/rahal/lib/gps.ts:25-50`).

## 40. Closure criteria

D06 may become **DECIDED** only after production/source inventory and raw-versus-derived semantics are verified; GPS/device quality and missingness characterized; lifecycle-safe component and ownership intervals proven; ride/route/odometer exposure deduplicated with D07; D03/D04/D05 evidence, incident and sparse states reconciled; plausible physical mechanisms approved by manufacturer/mechanical experts; instrumented and longitudinal ground truth collected with independent held-out calibration; false-positive/false-negative behavior measured by device/route/selection group; privacy/security approval covers location and enrichment; D09 replay and D10 version contracts are satisfied; and adversarial simulation demonstrates no fabricated condition. A mathematically computable feature alone is **not** an approved Health input (`docs/health-v2-calibration-gate.md:294-307`; [D07](health-v2-d07-odometer-authority-closure-audit.md); [D09](health-v2-d09-manifest-privacy-replay-closure-audit.md); [D10](health-v2-d10-compatibility-versioning-closure-audit.md)). No code, schema, migration, catalog, test implementation, telemetry engine, UI, AI, subscription or V9 calculation is changed here.

**D06 remains OPEN**