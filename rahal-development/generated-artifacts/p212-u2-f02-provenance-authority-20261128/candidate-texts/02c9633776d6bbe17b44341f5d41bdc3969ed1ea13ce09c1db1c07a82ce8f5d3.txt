# Health V9 live admission and owning connection design gate

**BLOCKED / NOT QUALIFIED**

Read-only design. All rules described as “proposed” below are future contracts, not implemented behavior. No runtime, test, schema or migration is changed; no proposed code, SQL or qualification is run. This gate is narrower than storage activation.

## 1. Scope and exact design decision

Adopt for review a **phase-owned, checked-out connection capability**, not an Express-request-wide database transaction:

* Authenticate and detach request inputs without local Health DB work.
* Bound durable ingress side effects separately, preserving their commit semantics.
* Capture the complete numerical source collection and C0 in one short consistent transaction Y0.
* Run the unchanged pure calculation outside Y0.
* Reconstruct protected current material in a fresh transaction Y* before any identity lookup or write.
* Keep Y* protection and its checked-out connection until acknowledged completion.

A literal singular “transaction Y” across ingress, capture, calculation and persistence conflicts with the existing proposed two-phase C0/C* contract. The precise rule is therefore:

> Every operation participating in a Health phase's source collection, authorization, freshness or persistence uses that phase's connection X and transaction Y. An operation may not borrow an ambient pool or a different client. Phase receipts are not interchangeable.

Y0 and Y* need not share one checked-out client; they **must** have distinct transaction/snapshot identities. Carrying the old repeatable-read snapshot into Y* would hide the very committed change C* must detect. A single client can be reused after acknowledged Y0 completion, but that is not required for correctness.

Between phases no row/table locks are claimed. Immutable canonical material, not a retained ORM object, crosses that boundary.

## 2. Complete source-admission map

References below are repository file paths; `H` is `artifacts/api-server/src/routes/healthIntelligence.ts`, `M` is `artifacts/api-server/src/routes/maintenance.ts`, and `E` is `artifacts/api-server/src/lib/maintenanceEngine.ts`.

The table covers the fields of `lib/canonicalHealthIdentitySchema.ts:69–92`, expanding field families where all leaves share the same producer. No generic motorcycle revision or unclassified raw metadata is added.

| Option B field/path | Exact source and transformation | Actual JS representation / source kind | Proposed admission, canonical material and calculator counterpart |
|---|---|---|---|
| identityFormat/calculationVersion | Canonical constants; H imports frozen calculator version | Constant strings, derived namespace | Admit only exact literals; canonical constants, no new numerical version |
| motorcycleId | M:63–66 selected `motorcycles.id`, scoped by authenticated owner/deleted flag | SQL text string | Admit server-selected text bound to route target; canonical ID; not numerical evidence |
| ownership.epoch | H:85–90 selected current ownership `id` | SQL text | Admit only current authorized epoch; canonical ID; access boundary, not score |
| ownership.startedAt | H:85–90 selected `started_at` | Observed raw Drizzle-query timestamp string, not default-pg Date | Preserve exact literal and column origin in canonical-only source cell; reject unknown/unsupported decoder output, do not construct a Date to manufacture provenance |
| utcTimeBucket | H:143,159 from pinned asOf | `toISOString()` UTC milliseconds, derived | Exact 15-minute bucket producer; never source evidence; calculateHealth receives same pinned instant |
| motorcycle.currentMileage | M:64 `current_mileage`; H:145 `Number(...)` | Raw NUMERIC text; derived binary64 numerical argument | Preserve original SQL decimal for approved milli-km encoding; preserve Number conversion for V9. Unsupported precision/range denies canonical eligibility, not mileage repair |
| maintenance.currentMileage | E input supplied at H:94 | Number from same raw mileage cell | Approved binary64 canonical encoding; exact same Number used by maintenance; not an independently selected mileage |
| maintenance.status/knowledgeStatus | E aggregate output from saved context/facts/history | Derived enum strings | Canonical derived outcome; Health mapping uses that same output, never a second calculator selection |
| maintenance.items ruleId/ruleKey/eventKey | M:77–107 selected facts, E rule parsing/occurrence selection | SQL-derived IDs and parsed/generated keys | Preserve exact selected/generated values and order; these cannot attest a physical component |
| items.item.key/label/action/serviceGroup | M facts `value_json`, accepted E rule | JSON strings and derived action enum | Admit only the accepted rule branch; same strings drive H:105 category mapping. Label changes cannot be blindly excluded because category mapping consumes them |
| items.status | E rule scheduling output | Derived enum | Canonical exact status; H:104,107–109 skip/score mapping unchanged |
| items.dueMileage/remainingKm/warningThreshold | E selected interval/severe-use/history arithmetic | Derived Number, optional absence | Canonical approved binary64; preserve exact numerical output and optional absence |
| items.dueDate/remainingDays/timeWarningThresholdDays | E date arithmetic/asOf/interval | Derived ISO milliseconds and Number, optional | Derived canonical contract, not original timestamp authority; do not replace consumed original date text with the computed dueDate |
| items.dueBasis/nextBy/breakIn/oneTime | E accepted rule and output | Derived enums/booleans | Preserve exact outputs; no reconstructed substitute rule |
| items.severeUseApplied/supportedSevereUseConditions | Saved applicable fact rule plus validated requested conditions | Derived boolean and ordered JSON strings | Preserve rule/output order; capture requested conditions independently before awaits; request variant/market/language cannot replace saved configuration |
| items.provenance factId/sourceId/sourceVersionId/sourceChunkId/verificationState | M:78–84 joins facts/source/version; E provenance projection | SQL strings/null, selected fact state | Canonical selected original locators/state; no OCR/evidence-tier promotion; provenance claims remain those of current adapter |
| items.provenance.applicability manufacturer/model/modelYear/engineSize/variant/market/language | M:71–100 persisted `configuration_id` and exact matching fact applicability | SQL configuration fields and selected JSON applicability, Number year | Admit persisted context plus matched accepted fact; preserve selected applicability; reject unresolved context, no “UNKNOWN” invented from missing historical context |
| lastCompletion id/ruleId/ruleKey/eventKey | M:148–201 aggregate selected anchor | JSON-produced strings/null; synthetic identifiers if no anchor | Preserve branch and ID; no inference from ID alone; synthetic branch requires actual no-anchor producer receipt |
| lastCompletion completedMileage | `jsonb_build_object` at M:180–181 then Number at M:199; synthetic 0 at M:194 | JSON scalar transformed to Number, or derived Number | Same Number used by E/H; preserve approved safe-integer requirement; unsupported original denies eligibility without rounding |
| lastCompletion.completedAt | JSON anchor at M:180–192; synthetic ISO at M:194 | PostgreSQL JSON timestamp string, or generated ISO epoch | Keep JSON lexeme distinct from raw query text. Synthetic ISO is derived only, with branch receipt; never label it a genuine JSON/database timestamp merely because it is a string |
| lastCompletion.verification | Selected JSON anchor or absent synthetic value | JSON string/null/absence | Preserve distinctions; H:113 mapping unchanged |
| lastCompletion.calculationMetadata.interval.dueMileage | Original selected anchor metadata; E:320–340 consumes conditionally | JSON scalar/null/absence, possibly unsupported | Admit dependency-local approved anchor outcome; safe integer when consumed. Unsupported consumed value denies eligibility; do not substitute absent/zero |
| lastCompletion.calculationMetadata.interval.dueDate | Same original metadata; E:323,339–340 | Original JSON string/null/absence | Preserve original accepted lexeme. A value accepted by permissive V9 Date.parse but outside approved canonical grammar can have numerical meaning while denying canonical eligibility |
| lastCompletion.calculationMetadata.lineage sourceId/sourceVersionId/sourceChunkId/historyAnchor | Original command context retained in metadata | Original JSON strings/null/absence where independently established | Preserve original lineage, not current fact provenance substituted retrospectively; unknown lineage must not be manufactured from current fact |
| lastCompletion.occurrenceSummary legacyCount/numericCount/numericDistinct/numericMin/numericMax/malformedCount/duplicateCount | M:149–190 SQL aggregate and Number mappings | SQL integers transformed to Numbers, optional min/max | Canonical approved safe integer values; exact all-occurrence query, not 500-row display history reconstructed as equivalent |
| maintenance.history | E base history from H:98 `loaded.calculationHistory` | Ordered selected aggregate completions | Canonical projection of these completions with their own producer receipts. This is not M:135 direct history even if IDs overlap |
| maintenance.nextMaintenance | E selected ordered item | Derived selected item with optional completion | Same projection rules as item; reject contradictory duplicate completion metadata without changing selection |
| maintenance.breakIn active/endpointMileage/eventKey | E break-in selection | Derived boolean/optional Number/string | Same accepted output and absence; not current component wear |
| maintenance.warningThresholds | E selected rule outputs | Ordered derived Numbers | Approved encoding and order; no sorting merely for easier identity |
| maintenance.conflicts conflictId/factId/conflictingFactId/conflictType/status | M:108–134 exact active conflict joins/order/limit | SQL text rows transformed to camelCase | Preserve current selected conflict tuple; H:146–147 maintenance warning mapping unchanged |
| maintenance.discrepancies rule/fact/source/version/type fields | E comparison of selected applicable facts | Derived ordered comparison tuples | Preserve producer output; no new discrepancy calculation or extra catalogue context |
| safeEvidence id/sourceKey/category/provenance/health | H:103–120 schedule, completion and direct service mapping | Derived strings/enums/Numbers | Same ordered evidence list used by calculateHealth, with established derivation path for each entry |
| safeEvidence.recordedAt — completion | H:113 from selected JSON/synthetic completion | JSON-produced or synthetic ISO string | Same string fed to numerical V9; canonical source tag/receipt must retain actual origin |
| safeEvidence.recordedAt — direct service | H:115–120 raw `maintenance_records.completed_at` | Observed raw query string | Same string fed to V9; exact raw literal/column tag in canonical representation |
| safeEvidence.recordedAt — decoded source | No actual live Date producer established in this path | Genuine Date in older fixtures only | Keep old fixture boundary separate. Reject a live “decoded-date” claim without an actual proven decoder branch |
| safeEvidence.recordedAt — schedule/coverage | H:109,140 omit recordedAt | Property absent, not null/epoch | Preserve absence; do not fabricate a timestamp |
| safeEvidence.recordedMileage | H:113 completion Number; H:120 direct Number | Number or absent | Same Number from the recorded mileage source; no ride/AI mileage substituted |
| safeHistory | H:125–130 ordered active event_type query with tombstone/correction exclusion | SQL strings | Preserve exact selected types/order. H:134–138 derives warning/uncertainty from the same list |

### Admission policy, without changing numerical semantics

**Admit:** source producer is independently established, transformation is exactly the existing transformation, required authority/lineage is established, and representation fits the approved canonical domain.

**Quarantine:** unsupported/unproved historical leaves outside the actually consumed dependency stay retained in their original roots but excluded from current canonical authority. Use the approved dependency-local `excluded` outcome only where nonconsumption is established—not because parsing failed.

**Reject the persistence attempt:** consumed dependency is ambiguous/unsupported; required original lineage is unproved; ownership/saved context is missing; collection mixes clients/snapshots; unsupported decoder/source kind; inconsistent duplicate completion metadata. Do not drop the evidence and recalculate a cleaner score.

Numerical execution and canonical eligibility are distinct. The adapter retains originals even when eligibility fails; no fallback legacy write is permitted.

The proposed raw-query validator in the earlier bundle is still only a proposal. PostgreSQL JSON output is a separate producer; synthetic epoch requires an explicit derived-source receipt. No new source kind is approved by this gate.

## 3. Source collection, numerical inputs and immutable capture

Future collector records a private entry for each query with: phase capability identity, logical producer/query identifier, ordered returned rows, selected branch, and real result type metadata when available. Static SQL selects known column paths; SQL field OID/driver configuration evidence supplements, not replaces, the code path. Drizzle's raw execute wrapper may not expose all result fields; if absent, the adapter must obtain a qualified same-client descriptor or reject the claim. Do not insert fabricated OIDs.

One closed assembler performs:

1. Detach the raw result collection with a data-only copy, rejecting getters/proxies/unsupported prototypes.
2. Perform the **existing** mappings and call unchanged maintenance.
3. Build numerical Health input from that maintenance result, direct services and active history.
4. Build canonical projection from those same values, retaining original lineage and attaching source origin in the **canonical-only** ledger/cells.
5. Validate the complete projection and provenance before creating a capture.
6. Retain numerical input, canonical bytes, scope and origin ledger privately.

This assembler must not accept a request-supplied “already admitted material” plus an unrelated Health result. Source collection identity is an internal capability, not a caller string or `proven` enum.

Frozen Dates are mutable internally. Store the pinned instant as an integer; reconstruct a new Date only inside calculation/reconstruction. Keep bytes in a private copied Buffer; comparisons do not expose that buffer. Retain raw timestamp strings unchanged.

The public DTO does not contain the origin ledger, source IDs or canonical bytes. No source wrapper is passed to calculateMaintenance/calculateHealth.

**Proof boundary:** the same-collection construction above is a proposed enforceable module contract. The current code has no such assembler, so this report does not claim the construction has been demonstrated or tested.

## 4. Ingress and pre-route DB inventory

| Ingress operation | Current caller/connection/state | Read/write and race relationship | Proposed bounded boundary |
|---|---|---|---|
| Request parsing/origin/rate key; Clerk authentication; authenticatedUserId | app.ts/authenticatedUser; no local Health query established | Principal determines scope; detach after authentication | Keep auth unchanged; do not put network authentication inside a DB transaction |
| Development mock provisioning | developmentMockAuth.ts:17–47; imported shared `db.transaction` | Inserts user/owner state and provisions AI credits on that tx; method-independent mock requests | Separate bounded bootstrap phase before source capture; acknowledge or reject before C0. No AI truth enters Health; do not bypass/repeat bootstrap inside Y* |
| Distributed rate limit | rateLimit.ts:132–177; shared `pool.query`, statements outside explicit transaction | Writes durable quota counter; cleanup DELETE launched without awaiting. Not Health canonical input/garage entitlement | Separate bounded ingress service phase; failed Health must not roll back consumed abuse quota. Remove unowned fire-and-forget DB work from Health ingress by a separately owned bounded cleanup task or await its bounded completion |
| Garage middleware GET current/categories/explanation/history | garageAccess.ts middleware; shared Drizzle transaction | Owner initialization + reconciliation reads/writes; checks capacity/subscription before handler | Health-specific coordinator owns this phase; no middleware independently borrows the shared pool |
| Garage middleware POST recalculate | existing method-specific bypass | No garage middleware query; handler currently does later check | Preserve coalescing/rate semantics but perform actual access within Y0 and Y* |
| Access reconciliation helper | lib/garageAccess.ts:35–100 | Entitlement/subscription/bike reads and classification writes; can race with ownership/access | All helper calls receive the exact phase's transaction facade. It is not a READ ONLY transaction |
| Current Health route | H:174,184–206 | C0 currently outside final transaction; final check lacks material reconstruction | Replace with Y0→pure calculation→fresh Y* |
| Health history route | H:325–336 | Access transaction followed by outer-pool data reads | Separate classification in §8; do not silently incorporate code changes |

The limiter is an **additional concrete preliminary pool path**, not covered by the earlier source trace. Its quota is an ingress security side effect, not ownership authority. Independent bounded ingress transactions are compatible with phase ownership only because no capture claims their locks/snapshot remain active. If the requested rule instead requires even the quota and provisioning phases to share one physical X, acquire one lease and run separate acknowledged transactions on it; never merge their rollback semantics with Y0/Y*.

## 5. Exact owning-connection lifecycle

Proposed core capability has only phase-bound query/ORM operations, never `pool`, `connect`, `transaction` or an ambient `db` getter.

State sequence:

`ACQUIRING → CLIENT_OWNED → BEGIN_SENT → ACTIVE → COMMIT_SENT → COMMITTED → RELEASED`

Failure states:

`ACTIVE → ROLLBACK_SENT → ROLLED_BACK → RELEASED`

`BEGIN/COMMIT/ROLLBACK delivery uncertain → UNKNOWN → CLIENT_DISCARDED`

Requirements:

* Acquisition is bounded by a qualified lease provider that safely disposes late arrivals; Promise.race alone is not sufficient.
* Before application relations, install validated positive local lock/statement settings. No default value; qualification evidence is required, not just a config flag.
* Construct Drizzle with the actual checked-out client and schema imported without selecting the shared pool. The schema-only import path must be verified against package exports.
* Retire the capability after phase completion. A callback retaining it gets a closed-capability error.
* Serialize/await every issued query. No unawaited cleanup and no released client with pending work.
* A helper requesting nested `transaction()` is rejected; an explicitly supported savepoint could remain on X/Y, but no savepoint retry policy is introduced here.
* Y0 uses a qualified consistent snapshot and accounts for reconciliation writes. Y* uses a fresh snapshot and protected reload; do not import Y0 snapshot or start Y* early.
* Keep final protection until actual COMMIT acknowledgement; do not release at callback return or Express `next()`.
* Preserve native errors as causes/structured private SQLSTATE. Check COMMIT command outcome; a failed transaction returning a rollback tag is not a successful commit.
* A COMMIT send followed by transport loss remains UNKNOWN, even if a later best-effort rollback fails/succeeds on a different client.

**No-pool-escape proof:** capabilities prevent an accidental acquisition through their API, but current helpers can still import the global pool. Static import restrictions plus per-query client-identity instrumentation and negative tests are mandatory. TypeScript branding alone is not proof and not a security boundary.

**Smallest necessary refactor:** introduce the phase executor and closed source assembler; parameterize applicable provisioning/limiter/garage work with owned query/transaction ports; Health coordinator invokes those ports at explicit phases. Non-Health middleware retains existing behavior. No application-wide AsyncLocalStorage transaction or blanket pipeline transaction.

Current architecture lacks that coordinator, bounded lease/cancellation implementation, driver outcome observation and closed admission assembler. Those are missing implementations, not existing facilities.

## 6. Exact C0 placement

1. After authenticated identity and route validation, capture immutable owner ID and copied motorcycle/view/severe-use parameters. Resolve saved applicability from DB, not request substitutions.
2. Create integer pinned evaluation instant immediately before Y0 admission; quota/bootstrap delays do not repeatedly move it.
3. On Y0 acquire qualified initialization/access protection before reconciliation. Capture actual current epoch/start and saved configuration.
4. Execute all fact/conflict/aggregate/service/active-history queries on Y0. Preserve original query ordering/limits.
5. Apply origin rules at query and selected-anchor branches; synthetic origin is created only at the actual no-anchor branch.
6. Assemble canonical bytes and numerical input privately from that single collection; abort on admission failure.
7. Acknowledge Y0 completion. Calculate only from the private detached input at pinned time; no database/request/profile access inside calculation.

Y0's own writes must be accounted for. Committed bootstrap/reconciliation is not a “partial snapshot”: these are existing durable access effects, but the decision to retain or roll back reconciliation on failed admission must be explicit. Proposed default is rollback of Y0 reconciliation if admission fails; earlier separately committed bootstrap/quota remains committed.

## 7. Exact C* placement and writer protection limits

Begin Y* only after the pure calculation is available. Before loading:

1. Install phase settings.
2. Acquire approved relation preclaims and nonwaiting application protection.
3. Revalidate owner/access/epoch including initialization/reconciliation, on X*/Y*.
4. Re-read saved configuration, applicable facts/conflicts, occurrence summaries, service evidence and active history on that same capability.
5. Rebuild with the same pinned instant and copied severe-use request inputs. Use **current saved context**; reject changed applicability through canonical equality rather than substituting captured old context into a new configuration.
6. Reapply exact producer/metadata admission and compare full private bytes and trusted scope—not digest/output/revision alone.
7. On mismatch throw before **any** identity lookup/reuse/insert. No retry/fallback.
8. Hold protection through acknowledged commit of future persistence. Storage activation is outside this gate.

Candidate order from the prior design remains catalogue relations → local relations → owner/user → deterministic motorcycle/complete children → output relations. This order is not newly qualified here.

| Ordinary writer | Code evidence | Conditional coverage / gap |
|---|---|---|
| Garage, maintenance, billing, sync | lockGarageOwner calls in respective routes; garageAccess reconciliation writes | Owner NOWAIT prevents Health waiting on cooperating existing owner holders; full bike/entitlement protection still needed for native/noncooperating DML and inserts |
| Ownership transitions | ownership.ts owner locks plus row FOR UPDATE | Current epoch, parent and new-epoch insertion protection needed; A→B→A must invalidate |
| Ride mileage updates | ride.ts uses row FOR UPDATE; not established as owner-lock participant | Owner lock alone does not cover mileage authority; actual motorcycle row conflict/protection required |
| Active history/corrections | history.ts owner/bike locks; H correction-aware query | Complete set/zero-child/reparented correction protection required; only locking selected 200 rows is inadequate |
| Manufacturer catalogue edits | fact/source/version/conflict joins in M | Owner lock supplies no catalogue DML exclusion; relational scope and inserted applicable rows must be protected |
| Index/REINDEX/provider maintenance | prior failing native observations | Relation NOWAIT does not universally prevent index waits. Qualify bounded implicit failures and writer-victim behavior; no maintenance gateway invented |

These are coverage **conditions**, not a statement that any full protection set is proven. No new table-wide SHARE design is selected by this gate.

## 8. History gap classification

**HEALTH BLOCKER**

Exact path: `GET /motorcycles/:motorcycleId/health/history`, H:302–347. Its Y transaction at 325–328 checks/reconciles access and ends; H:329–336 then performs owner, current epoch, snapshot and category reads through outer `db`.

The owner and epoch predicates prevent a simple unfiltered cross-owner read. However, entitlement classification can become inaccessible after the transaction ends while owner/epoch stay the same. The later reads do not repeat that access predicate. Therefore a plausible access downgrade schedule can expose the **Health historical DTO** despite current garage access denial.

Relation to this task: the prior approved recovery design §3/§6 requires current authorization and covers preliminary Health DB work; this endpoint is an actual Health consumer. It is a Health **security/access** blocker, not a cause of stale numerical calculation, canonical identity or snapshot persistence. Do not expand this finding to the unrelated `routes/history.ts` resource.

This is code-grounded check/use analysis, not an executed exploitation receipt. No history code is modified. Any repair needs separate literal review authorization; it is intentionally excluded from the focused diff below.

## 9. Literal proposed diff scope

See `live-boundary-contract.patch.txt`. This is literal **V4A patch syntax**, not an applied edit.

It specifies boundary types, producer-specific timestamp representation validation, deterministic detached capture/comparison and focused pure tests. Its timestamp validators are explicit proposed domains, not approved source policy. It deliberately does not import a pool, fabricate source attestations, select a timeout, change schema/storage, alter historical readers or claim live middleware is integrated.

**Incomplete portion:** a safe literal adapter/owning-driver/middleware implementation is still blocked on the mixed-origin encoding contract, dependency-local admission assembler and qualified native protection/lease provider. Consequently the attached narrow contract diff is **not** the requested complete live-boundary implementation and not ready to apply. Its abstract ports describe missing obligations, not mock production behavior.

## 10. Exact focused test design

The contract diff supplies only deterministic timestamp/capture/port guard unit tests. Required live cases below need real adapter and driver implementations, not tests that set proof literals:

| Exact future test | Fixture/barrier and assertions |
|---|---|
| timestamp_raw_query | Same-client direct ownership/service result; validate actual driver contract, preserve six-digit literal; do not derive expectation via SUT |
| timestamp_json_anchor | Real numeric and legacy jsonb_build_object anchors; preserve JSON spelling and selected branch |
| timestamp_synthetic | No real anchor branch; exact epoch ISO marked derived, never direct SQL/real JSON evidence |
| timestamp_decoded_fixture | Genuine decoded Date fixture retains old kind; raw string may not be relabeled |
| timestamp_mixed | One collection has all producer kinds; positions/branches retained even for duplicate completion ID |
| timestamp_unsupported | Infinity, BC/expanded year, unsupported DateStyle/offset, getters/nonfinite values; reject eligibility without repairing numerical inputs |
| preroute_methods | GET current/categories/explanation and POST recalculate; trace bootstrap, limiter and garage phases and their client identities |
| classification_write | Null-classification and promotion fixtures; writes use Y0; failed admission rolls Y0 back; no change to non-Health behavior |
| same_connection | Every loader/helper query reports same backend/capability per phase; Y0 and Y* are separate acknowledged snapshots |
| pool_escape | Mutated helper imports/calls shared pool; static/identity guard must fail, including unawaited cleanup and nested transaction |
| capture_mutation | Mutate original request/rows/Date/bytes after seal; numerical input and C0 remain unchanged; mutate C* consumed material and reject before lookup |
| epoch_mutation | A→B and A→B→A between phases; reject old epoch regardless of owner string returning |
| access_mutation | Entitlement or classification downgrade between Y0/Y*; revalidation denies output/persistence |
| evidence_history_mutation | Service verification/date and active correction/tombstone changes, including inserted zero-child rows; invalidate consumed material |
| concurrent_writer | Actual garage/maintenance/billing/sync/ride/ownership/catalogue writers at deterministic preclaim/reload barriers; verify writer waits/victims and Health failures |
| rollback_admission | Unsupported consumed metadata after access reconciliation; native rollback acknowledged, no snapshot/category side effect, no falsely claimed rollback on transport loss |
| pristine_control | Same real operation without actor; independent numerical/identity agreement and successful runner exit before attack result is trusted |

No tests were run. Existing closure populations/catalog/oracle requirements are retained, not replaced by these focused cases.

## 11. Gate result

**BLOCKED / NOT QUALIFIED**

The source and phase design are now explicit. Current code cannot meet them without the named smallest refactor. The narrow contract diff does not remove those missing capabilities and must not be represented as the complete live implementation.

No runtime, migration, SQL execution, Main change or qualification resumption. Health and task remain incomplete.