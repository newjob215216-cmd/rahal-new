# RAHAL Phase 9 Motorcycle Health Intelligence

## Authority and calculation version

Health is a server-only projection of the motorcycle's authoritative records.
`HEALTH_CALCULATION_VERSION` is `9.0.0`; historical snapshots retain that
version and are never updated. The pure engine has no AI, clock, or random
input. Identical inputs produce identical output.

The ten categories are maintenance, engine/drivetrain, brakes, tires,
chain/final drive, fluids, electrical/battery, suspension, service history, and
evidence coverage. Missing evidence contributes no positive score and produces
`INSUFFICIENT_EVIDENCE`. An overall result needs at least three supported
categories and 35% weighted coverage.

## Numeric model

Evidence provenance weights are fixed: `DOCUMENT_VERIFIED=1.00`,
`WORKSHOP_VERIFIED=0.85`, `MANUFACTURER_BACKED_COMPLETION=0.75`,
`SYSTEM_GENERATED=0.60`, `OWNER_REPORTED=0.40`, and `UNKNOWN=0.00`.
Evidence is multiplied by a recency factor clamped to 0.25, using a 730-day
linear decay, and (only when explicitly mileage-relevant) a mileage factor
clamped to 0.25 using a 10,000 km linear decay. Category score is the rounded
weighted mean of bounded (0..100) evidence health values. Repeated evidence is
deduplicated by an internal source key; coverage is
`round(min(90, effectiveWeight / 1.5 * 100 * (0.5 + 0.5 * min(1, distinctSources/3))))`.
Confidence independently uses average provenance quality, source diversity, the
same corroboration multiplier, a 0.6 conflict penalty, and a 0.7 adverse-event
floor, capped at 90. Conflicts reduce category score by 20% and remain visible
as `CONFLICTING_EVIDENCE`.

Overall category weights are 18, 14, 11, 10, 9, 9, 8, 8, 8, and 5 in the
category order above. Overall score is the rounded weighted mean, with each
category weight multiplied by its coverage. Thresholds are 90 EXCELLENT, 75
GOOD, 55 FAIR, 30 ATTENTION_REQUIRED, and below 30 CRITICAL. A result failing
the insufficiency policy has null score and `INSUFFICIENT_EVIDENCE`.
`EXCELLENT` additionally requires at least 80 coverage and 80 confidence;
score alone can never claim excellent information quality.

## Persistence and privacy

`health_snapshots` and `health_category_results` are additive normalized tables.
Each snapshot stores the current ownership epoch and ownership start timestamp.
History selects only the authenticated owner's current epoch; older snapshots
remain attached in the database but are not exposed after transfer. A unique
motorcycle/version/input-fingerprint key collapses duplicate recalculation, and
database triggers reject update/delete of either table.
Snapshots retain safe labels and calculation metadata rather than copied source
records, private URLs, storage keys, locations, credentials, owner identity, or
previous-owner PII. Ownership remains the Phase 4/8 motorcycle owner boundary.

## Integration

Phase 7's authoritative `load` and `calculateMaintenance` remain the authority
for due, overdue, approaching, completion occurrence summaries, applicability,
mileage intervals, severe-use context, and conflicts. Phase 9 only consumes its
output. Schedule state is system compliance evidence and is never labeled
manufacturer-backed completion. Component evidence is emitted only for an
actual completion, retaining exact owner/workshop/document provenance.
Manufacturer queries use exact
manufacturer/model/year/engine/variant/market/language applicability and fixed
bounds. Phase 8 history uses the same active correction/tombstone predicate as
the history route. Damage/incident produces only generic warning and
confidence/coverage effects; it does not imply component damage.

Factors, warnings, and snapshot history use the finite documented
`HealthCode` catalog (`NO_MEANINGFUL_EVIDENCE`, maintenance schedule state,
`COMPONENT_SERVICE_RECORDED`, `SERVICE_HISTORY_RECORDED`,
`EVIDENCE_COVERAGE_PRESENT`, `CONFLICTING_EVIDENCE`, `DAMAGE_REPORTED`, and
`INCIDENT_REPORTED`). Titles,
notes, document names/paths, part metadata, locations, IDs, and identity are
not returned. Input fingerprints include a 15-minute UTC bucket so recency can
produce a new snapshot while requests in one bucket collapse.

Health operations accept the existing Phase 7 `variant`, `market`, `language`,
and `severeUseConditions` query context; make/model/year/engine remain the
stored motorcycle identity. Concurrent calculations for one owner/motorcycle
share one in-flight operation. Explicit recalculation is bounded to five
requests per minute per owner/motorcycle and returns HTTP 429 with
`Retry-After` when exceeded; ordinary current GET is not rate-limited.

Private authenticated routes are:

* `GET /motorcycles/{id}/health`
* `GET /motorcycles/{id}/health/categories`
* `GET /motorcycles/{id}/health/explanation`
* `POST /motorcycles/{id}/health/recalculate`
* `GET /motorcycles/{id}/health/history`

No public health route or client-side score authority exists. A current request
recomputes from authoritative state and returns/reuses the matching immutable
snapshot, so stale snapshots are never silently labeled current.