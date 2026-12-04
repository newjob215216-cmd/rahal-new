# Independent frozen Health V9 oracle contract

Status: test-only qualification infrastructure. No production execution or population.
The expected anchors below are derived from the frozen **calculation** contract,
not claims that V9 estimates actual mechanical condition without error.
No Health implementation, helper, constant, serializer or response is loaded to
construct expected values. Reading source to identify the frozen contract is not
runtime oracle independence; independence is supplied by separate arithmetic,
literal anchors, explicit derivations and a closed dependency graph.

## Numerical rules

Reference locations document the frozen rule being independently transcribed;
they are not imports. All locations refer to `src/lib/healthEngine.ts`.

| Rule | Specification | Source reference |
|---|---|---|
| R1 | Provenance weights: document 1, workshop .85, manufacturer completion .75, system .6, owner .4, unknown 0. Ordered category importance: maintenance 18, drivetrain 14, brakes 11, tires 10, chain 9, fluids 9, electrical 8, suspension 8, service history 8, coverage 5. Total 100. | 8–31 |
| R2 | Group **within category** by sourceKey, otherwise provenance:id. Greater raw provenance wins; a tie keeps the first item, retaining first-seen key order. Warnings/missing codes use original entries, not just winners. Zero-weight entries still count toward distinct count and corroboration. | 119–160 |
| R3 | Age is floored nonnegative elapsed days. Missing, invalid and future evidence times have age zero. Recency r=max(.25,1−days/730). Mileage m=1 unless relevant with a recorded mileage; otherwise max(.25,1−max(0,current−recorded)/10000). Effective weight w=p×(r×m). These are linear floors, not exponential decay. | 96–109,137–143 |
| R4 | n=distinct count; corroboration c=.5+.5×min(1,n/3). Quality q=mean(p×r), not mileage-decayed quality. Category coverage round(min(90,Σw/1.5×100×c)). Base confidence min(90,q×c×100). Clamp individual health to [0,100] before its weighted contribution. | 137–153 |
| R5 | Nonnegative rounding is nearest integer, ties upward. No score or coverage<35 means insufficient and withholds the score. Otherwise score≥90 with coverage≥80 and confidence≥80 is EXCELLENT; score≥75 GOOD, ≥55 FAIR, ≥30 ATTENTION_REQUIRED, otherwise CRITICAL. | 94,111–117,155–157 |
| R6 | Any applicable conflict (global or matching category) multiplies category score by .8 and confidence by .6, once regardless of conflict count. Coverage is unchanged; append the stable conflict warning. | 150–154 |
| R7 | a=max(.7,1−min(.3,uncertaintyEvents×.1)). Category confidence=round(baseConfidence×conflictMultiplier×a). Category coverage/score do not receive a. | 151–153 |
| R8 | Supported categories have non-null exposed scores. Overall score is their category-importance×category-coverage weighted mean, rounded. Overall coverage=round(Σimportance×categoryCoverage/100×a), including unsupported categories' coverage. Overall confidence=round(importance-weighted supported category confidence×a), or zero with no supported categories. Thus uncertainty applies to confidence at both category and overall levels. Fewer than 3 supported categories or overall coverage<35 withholds overall score. Otherwise apply R5. | 164–184 |
| R9 | Finite public code catalog, first-seen deduplication, caps 10 for positive/negative and 20 for warnings/missing. Empty categories receive NO_MEANINGFUL_EVIDENCE; present UNKNOWN evidence is not the same empty state. Output category order is fixed. Overall codes follow fixed category order, with input warnings first. | 32–38,94–95,122–124,154–184 |

Arithmetic uses JavaScript binary64 primitives with explicit grouping in the
specified formulas. Rounding is independently implemented without Math.round.
There is no epsilon tolerance. This qualification is not an exhaustive proof of
all binary64 boundary combinations.

## Admitted qualification domain

- Valid ISO asOf represented as a string (the oracle's own input interface).
- Evidence timestamps: ISO date/date-time strings, absent, or invalid strings.
  Finite, non-ISO date spellings are outside this oracle's qualified domain.
- Known ten categories and six provenance classes; nonempty evidence IDs.
- Finite nonnegative mileage within MAX_SAFE_INTEGER; recorded mileage optional.
- Finite health within ±MAX_SAFE_INTEGER, subsequently clamped.
- Nonnegative safe-integer uncertainty count.
- At most 10,000 evidence items per numerical fixture: an **oracle resource
  boundary**, not a claim that production enforces this limit.
- JSON-like, typed fixtures. Unknown categories/provenance, invalid asOf,
  nonfinite mileage and negative/fractional uncertainty fail explicitly.
- Invalid/future evidence timestamps receiving full recency is frozen numerical
  characterization, not permission for an API to accept forged timestamps.

## K01–K12 derivations

All fixtures fix asOf=2026-01-01T00:00:00.000Z and current mileage=0. Documentary
evidence is fresh and independently keyed unless a vector says otherwise.
Expected objects include every category, factor array and timestamp.

| Case | Category arithmetic | Overall arithmetic |
|---|---|---|
| K01 | No entries: null/insufficient, confidence=coverage=count=0 | No support: null/insufficient, 0 confidence, 0 coverage |
| K02 | Brakes p=1, c=2/3: coverage round(400/9)=44; confidence round(200/3)=67; score=100 GOOD | coverage round(11×44/100)=5; confidence=67; 1 supported category => null/insufficient |
| K03 | Each category as K02 | Equal values across weights totaling 100: score 100 GOOD, confidence 67, coverage 44 |
| K04 | Three independent documents: c=1, both caps=90, score 100 EXCELLENT | score 100 EXCELLENT, confidence 90, coverage 90 |
| K05 | Owner p=.4: coverage round(160/9)=18; confidence round(80/3)=27; scores withheld | coverage 18; no supported category => confidence 0, null/insufficient |
| K06 | Forty equivalent repetitions of each K03 record collapse to one key | Exact K03 output; no statement about different persisted source IDs or fingerprints |
| K07 | K04 global conflict: score 100×.8=80; confidence 90×.6=54; coverage 90 | score 80 GOOD, confidence 54, coverage 90 |
| K08 | K04 one uncertainty: confidence 90×.9=81; category coverage stays 90; score 100 EXCELLENT (all category gates still hold) | confidence round(81×.9)=73; coverage 90×.9=81; score 100 GOOD (confidence<80) |
| K09 | K03 health 75 => category 75 GOOD | 75 GOOD; confidence 67, coverage 44 |
| K10 | K03 health 55 => category 55 FAIR | 55 FAIR; confidence 67, coverage 44 |
| K11 | K03 health 30 => category 30 ATTENTION_REQUIRED | 30 ATTENTION_REQUIRED; confidence 67, coverage 44 |
| K12 | K03 health 29 => category 29 CRITICAL | 29 CRITICAL; confidence 67, coverage 44 |

## Declarative state and persistence contract

These models consume **predeclared fixture expectations**, never application
responses as expected state. Qualification uses symbolic objects, no motorcycle
creation, HTTP, database or stored population.

- Actor/subject/epoch IDs are unique; exactly one current epoch per subject.
- Transfer closes the old epoch and creates a never-used epoch for the recipient;
  return does not revive an old epoch.
- Reads require an active actor, nondeleted subject and current ownership.
  An explicitly supplied stale epoch denies access. Verdicts are logical;
  no unqualified mapping to HTTP status codes is invented.
- Evidence origin must match its recorded subject/owner/epoch. Read grants are
  explicitly declared in the fixture. No blanket rule says all past maintenance
  evidence is private or all evidence transfers. Automatic provenance admission,
  workshop authority and factual ingestion policy are **not** implemented here.
- Ordinary snapshots may be appended only by the server Health writer for an
  authorized current owner/epoch. Client writes and ordinary historical mutation
  are forbidden. Authorized permanent purge is outside this model, not forbidden
  by a newly invented policy.
- Each stored snapshot belongs to a declared subject/epoch and references admitted
  sources; each has exactly ten uniquely related category rows. Legacy
  (subject,version,fingerprint) uniqueness is checked without calculating a
  fingerprint. Expected fingerprints must be separately justified before later
  production comparisons. No canonical-identity replacement is implemented.
- Exact before/after content checks retain original fields and timestamp spelling.
  A declared no-write observation may not insert/delete/mutate rows. Expected
  transitions themselves may not silently rewrite history.
- Visibility checks cover membership, not SQL ordering or the HTTP 100-row cap.
  Locked garage/billing cases, authorized purges and transport serialization
  require separate scope-specific expectations before later execution.

Trace: `healthIntelligence.ts:80–159,166–225,231–254,302–351`;
`0012_phase9_health_snapshots.sql` row constraints/immutability;
`0036_authorized_health_snapshot_purge.sql` explicit purge exception.
These bounds avoid treating a partial logical model as a complete application
authorization or identity proof.