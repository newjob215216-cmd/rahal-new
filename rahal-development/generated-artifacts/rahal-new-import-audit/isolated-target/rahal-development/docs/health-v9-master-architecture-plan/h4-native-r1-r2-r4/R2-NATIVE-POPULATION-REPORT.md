# R2 — Eligible owner-state population

**R2 = BLOCKED. No population query or substitute fixture.**

## Provenance

Source-only workspace identity, timestamps, candidate hash, commands and entry-safety disposition are recorded in `R1-NATIVE-FACT-REPORT.md`. No runtime or installed-state-derived observation exists for R2. H4's source graph is historical documentary input, not deployment-population evidence.

## Exact answers

| Required question | Observation/result | Limitation |
|---|---|---|
| Does every eligible motorcycle have state? | Not observed | No legitimately identified eligible deployment population |
| Which lack state? | Not acquired; no IDs exported | No safe target/credential/collector scope |
| Existing/missing/duplicate counts? | Unknown, **not zero** | Cannot substitute PK declaration or sample for observed counts |
| Are duplicates structurally possible? | Not established for installed target | Declared owner-state PK is not R1 attestation |
| Exact denominator? | **Unestablished**, not an empty population | No query executed |
| Eligibility definition? | Source-dependent proposal only: live owned root, current ownership epoch, accessible classification/entitlement, resolved applicable configuration, supported source/candidate/storage | Must be adjudicated against actual target; never invoke mutating access reconciliation just to classify rows |
| Population provenance? | None acquired | No deployment binding, supported import/provisioning lineage or target time window |
| Candidate/schema applicability? | Unproven | Documentary candidate is not workspace persistence contract or deployed release |
| Stale/deleted/transfer-era records? | No rows classified or excluded | Need explicit all-root denominator plus reason-coded partitions; A→B→A must retain distinct epochs |
| Assumption-based exclusions? | None applied because no population selected | Eligibility cannot quietly exclude missing state, unresolved configuration or problematic epochs |

## Source evidence, not counts

`artifacts/api-server/src/lib/garageAccess.ts:60–129,178–182` (H4/source inventory) reconciles classifications and establishes/locks owner state. These are not read-only population tools. Candidate `healthProtection.ts:42–45` similarly attempts state establishment. Neither is invoked.

Source permits distinctions among initial missing state, committed-existing state and competing insertion. Successful capture establishes state; absence at later current phase needs separately evidenced removal. These distinctions constrain future observations but establish no population count or live provenance.

## Stop and next requirement

R1's failed mandatory entry conditions independently block R2. No rows repaired, seeded, normalized or filtered by a convenience fixture. A later approved observation must report complete denominator, inclusion/exclusion reasons, epoch/deletion/configuration/access conditions and unsupported/unknown groups separately, with legitimate deployment provenance. An observed zero missing count would not prove permanent universal existence or authorize existing-row-only admission.

## Source-only supplement — population and denominator trace

Observation: **2026-10-12T08:12:10Z**, workspace filesystem only. The preceding report retains its historical provenance. Its proposed eligibility summary did not trace the actual admission predicates, ownership transitions or denominator hazards. This supplement fills that source-documentation gap; no population query, count, collector or new eligibility policy is implemented.

Scope keys: **W** = `artifacts/api-server/src/`; **C** = `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/`; **S** = `lib/db/src/schema/rahal.ts`. W is current workspace source; C is documentary candidate source, not an installed release. All references below use those exact roots.

### Population levels must not be conflated

1. **All-root observation denominator:** a future R2 observation must account for roots before convenience filtering, with deleted, inaccessible, unresolved and unknown cases retained as classified observations. This is the report's required observation scope, **not an existing implemented all-root Health population query** (`H4-NATIVE-FACT-READINESS-PACKAGE.md`, R2; this report's original lines 17–22,32).
2. **Otherwise-eligible source population:** owner/live-root, ownership epoch, access and configuration predicates below describe which individual targets can proceed, separately from whether owner state exists. This is a source-derived characterization, not an adjudicated native denominator.
3. **Operationally admitted requests:** existing owner state and successful access/epoch/admission/disposition checks are additionally required. An unavailable request is not proof that the motorcycle is absent from the R2 observation denominator. In particular, an inner join that first removes missing owner state would erase the counterexamples R2 must measure.

There is no traced batch iterator that enumerates every otherwise-eligible motorcycle and verifies owner-state existence. Health operates on an authenticated owner and one requested internal motorcycle ID. A source schema declaration, filtered Garage response or snapshot list cannot supply the complete qualification population.

### Workspace admission: exact inclusion and failure paths

| Boundary | Exact source path/lines | Predicate, result and denominator consequence |
|---|---|---|
| Authenticated principal and root identity | W `routes/healthIntelligence.ts:48–51,287–300`; W `routes/maintenance.ts:59–75`; W `lib/healthProtectedRead.ts:45–50`; S `158–176,191–196` | Request principal is obtained by `authenticatedUserId`; target lookup uses internal `motorcycles.id`, matching `owner_id`, and `deleted_at is null`. Protected lookup rejects multiple/mismatched rows. Public `rahal_motorcycle_id`, VIN and nickname are not Health lookup predicates. |
| Existing owner state | W `lib/healthPublicationOwner.ts:21–32`; W `routes/healthIntelligence.ts:190–200,233–237,344–348`; S `302–306` | `sync_owner_state.owner_id = ownerId`, exactly one matching returned row, `FOR UPDATE NOWAIT`. Missing/malformed state or contention prevents the operation; Health does not insert O. The state's `clear_epoch` is not read by this helper and is not the ownership epoch. Missing O remains an R2 observation, not an exclusion that makes universal existence true. |
| Complete owner-scoped access inputs | W `lib/healthProtectedRead.ts:51–77` | A is sampled after target lookup. Purchased-slot input is `sum(quantity)` for this owner's ACTIVE `purchased_garage_slots` entitlements, without a `valid_until` filter. All owner subscriptions and all nondeleted owner motorcycles are selected; motorcycle order is `created_at ASC, id ASC`, with no LIMIT, OFFSET, DISTINCT or inner owner-state join. These query texts do not prove actual visibility/completeness. |
| Stable-classification decision domain | W `lib/healthAccessDecision.ts:55–83`; W `lib/garageAccess.ts:3,103–107` | Invalid quantity/time/IDs/classifications or duplicate root IDs are invalid observations. Any null classification anywhere in the owner population, or pending permanent promotion, yields RECONCILIATION_REQUIRED, not a virtual repair. `readHealthAccess` accepts only OBSERVED_DECISION. Denied access throws GarageLockedError; other nondecision outcomes are unavailable. |
| Access predicate | Same decision and Garage-access lines | `ownedLimit = 1 + purchasedGarageSlots`; Plus requires at least one ACTIVE/GRACE_PERIOD/PAST_DUE/CANCELED subscription with period end strictly later than A. `totalCapacity = max(ownedLimit, Plus ? 5 : ownedLimit)`. Target must occur before capacity in the ordered live population and be OWNED or have Plus. No numerical Health formula is changed by this delivery gate. |
| Current ownership epoch | W `routes/healthIntelligence.ts:91–97,155–165`; W `lib/healthProtectedRead.ts:80–90` | Initial loader selects `(motorcycle_id, owner_id, status='CURRENT') LIMIT 1`, without ordering. Missing epoch returns null. Protected reread has no LIMIT and rejects duplicate/malformed CURRENT rows; no epoch returns undefined. Publication requires equality with the captured epoch (`healthIntelligence.ts:194,236`). A LIMIT 1 pre-read is not a duplicate audit. |
| Saved configuration and request validity | W `routes/maintenance.ts:27–33,59–76`; W `routes/healthIntelligence.ts:86–90,303–307` | Missing `configuration_id` and missing referenced configuration explicitly fail as CONFIGURATION_UNRESOLVED/UNAVAILABLE. Context comes from that configuration, not request view dimensions or legacy loose fields. Partial variant/market/language parameters and malformed severe-condition parameters fail. Lookup does **not** additionally filter configuration `supported`, root `identity_type`, or root `status`. |
| Evidence and incomplete results | W `routes/healthIntelligence.ts:98–146`; W `routes/maintenance.ts:77–100,110–138` | Evidence queries are child inputs for one root, not joins selecting a root denominator. No requirement for an existing snapshot or nonempty service/history/fact set appears in the traced loader. Insufficient/conflicting schedule items are skipped as evidence, not excluded motorcycles; catalogue conflicts become calculation inputs. An INSUFFICIENT_EVIDENCE result must not be silently removed from a population audit. |

The workspace calculation loader runs before the final owned transaction (`healthIntelligence.ts:179–194`). Therefore configuration/initial-epoch failures and final O/access/epoch failures occur at different stages; this is not one atomic implemented population query. Historical output reading has its own O/access/epoch checks (`321–360`); absence of an epoch can produce an empty snapshot list and is not an eligible-current-calculation certificate.

**Explicit versus incidental exclusion:** wrong owner, deleted root, denied access, missing configuration and missing CURRENT ownership have explicit source handling. A root's `status` (schema default `ready`) is not an active/inactive Health filter in these paths. HISTORICAL ledger rows are excluded by the CURRENT predicate; do not confuse that with root status. Unknown/malformed state, duplicate epochs, null classifications and pending promotions are unavailable/ambiguous cases to retain, not clean eligibility exclusions. Source guard failures, request errors, quota/lock/transaction failures and absence of historical snapshots cannot be counted as absent motorcycles.

### Documentary candidate: separate applicability

C `lib/healthPhaseActions.ts:25–47,65–77` first calls protection and the legacy mutating access resolver, then canonical-storage attestation and protected source-frame admission. The original report's cited candidate state-establishment path is distinct from W's existing-O-only helper. Successful candidate capture cannot establish that state existed before capture.

C `routes/healthIntelligence.ts:81–93` loads one target and a CURRENT epoch with LIMIT 1. C `routes/maintenance.ts:59–76` also requires the saved configuration. C `lib/healthLiveAdmission.ts:53–58,110–146` requires a privately registered frame, exact operation time, canonical input admission, ownership ID/start time and separate configuration/context guard; `lib/healthPhaseActions.ts:74–77` rechecks current capture. These are candidate requirements, not a current installed population reader or native protection proof. Neither source baseline may be substituted for the other in R2 evidence.

### Ownership and lifecycle effects

| Transition / writer | Source anchors | Population effect / limit of evidence |
|---|---|---|
| Root creation and sync upsert | W `routes/garage.ts:316–328,358–373`; W `routes/sync.ts:157–160,441–480` | Owner state/configuration/capacity paths and `insertMotorcycleWithIdentity` can introduce roots. Root creation alone is not proof of a valid installed CURRENT epoch; R2 must observe ledger cardinality rather than infer it from a successful root insert. |
| Transfer and A→B→A | W `routes/ownership.ts:428–469,512–518`; S `199–218` | Both owners are locked; source requires a nondeleted old-owner root and matching CURRENT ledger. Old epoch becomes HISTORICAL and a fresh UUID CURRENT epoch is inserted for the recipient; root owner changes, internal identity remains the same. A return to A creates another epoch, not reuse of A's original epoch. Owner state is per user; ownership epoch is per ledger row. |
| Trash and restore | W `routes/garage.ts:734–745,763–775` | Trash sets `deleted_at`/`purge_at`, removing the retained root from live admission. Restore requires the retained deleted root, matching revision, unexpired purge window and capacity, then clears deletion fields. This restore code does not itself create a new ownership epoch. Retention and live eligibility are different populations. |
| Sync delete and garage clear | W `routes/sync.ts:363–366,549–597` | Clear's root selector at `568` uses nondeleted owner roots with `garage_access_type <> 'SUBSCRIPTION_ONLY'`; SQL null comparison does not include null classifications. SUBSCRIPTION_ONLY roots are separately retained at `569`. Clear increments owner `clear_epoch` (`597`), not ownership ledger IDs. Do not infer “all roots deleted” or universal state existence from the response. |
| Retention / permanent purge | W `routes/garage.ts:165–185,829–851` | Purge removes retained roots/ownership children and authorized Health history; deleted-list handling calls retention purge before returning rows (`439–448`). A current physical-root census cannot reconstruct previously purged roots without separately retained lineage. No purge is invoked here. |
| Access-state settlement and entitlements | W `lib/garageAccess.ts:35–100,178–181`; W `lib/healthAccessDecision.ts:68–82` | Ordinary paths may establish O, classify null roots or promote subscription-only roots. Billing observations and period expiry can change accessibility without deleting roots or changing ownership epochs. W Health's partial-domain decision does not settle those writes. |

W Health fingerprinting includes ownership ID/start time (`routes/healthIntelligence.ts:155–165`), snapshot selection includes epoch (`173–176`), and publication/delivery reread that epoch (`190–200,233–237`). C canonical identity similarly contains ownership ID/start time (`lib/healthLiveAdmission.ts:110–115`). Thus A→B→A cannot be flattened to owner ID or owner clear epoch. S declares one CURRENT epoch per motorcycle (`213`), but R1 must establish installed enforcement; neither declaration nor LIMIT 1 proves no duplicates in the target.

**Writer coverage is not certified complete.** This trace represents named root, O, epoch, configuration and access transitions. Maintenance/history/mileage/catalogue changes also affect consumed inputs and applicability; the retained H4 graph and R4 inventory remain the bounded source references, not a live roster. Old binaries, migrations/repair, administrative/external writes, provider actions and unobserved jobs remain UNKNOWN. The admission predicate is not a writer registry or proof that every membership mutation cooperates.

### Bounds, ordering and denominator hazards

| Mechanism | Exact source | What is bounded or hidden |
|---|---|---|
| Owner access population | W `lib/healthProtectedRead.ts:60–64`; W `lib/garageAccess.ts:65–71` | No SQL pagination/cap on fetched live owner roots; complete ordered input is required. Capacity is an access predicate, not permission to truncate observation first. Visibility, concurrent membership and database ordering still require native evidence. |
| Public Garage list | W `routes/garage.ts:262–282` | Reconciles state and filters roots to accessible IDs in JavaScript. No explicit root query limit, but inaccessible/deleted roots are absent. Not an all-root or no-mutation R2 collector. Recently-deleted list is a different, purge-capable subset (`439–448`). |
| Sync pull | W `routes/sync.ts:104–127` | Incremental changes after cursor, ordered by cursor, LIMIT 1000; owner state may default to clear epoch zero in the response. It is neither a full root census nor proof of actual O existence. Repeated paging needs its own completeness/window contract. |
| Root/epoch selection | W `routes/maintenance.ts:63–75`; W `routes/healthIntelligence.ts:91–96`; C `routes/healthIntelligence.ts:87–92` | LIMIT 1 applies to an individual target/configuration/epoch, not motorcycle pagination. It can hide duplicate epochs in the initial read; protected W epoch read checks all matches. |
| Maintenance catalogue/completion windows | W `routes/maintenance.ts:15–16,77–100,110–138,144–183`; W `routes/healthIntelligence.ts:16,121–125` | Catalogue joins active sources/versions and exact configuration plus fact-applicability dimensions: up to 200 facts ordered by version DESC/fact ID ASC, 24 conflicts by ID, and 500 completion rows by completed time DESC/ID DESC. Rule-key summaries aggregate all matching completions for keys derived from the selected facts, without the history-window LIMIT; they do not restore truncated catalogue/root coverage. |
| History and snapshots | W `routes/healthIntelligence.ts:131–136,351–354`; C `lib/healthPhaseActions.ts:133–142` | Active history excludes tombstones and corrected source events, limits 200 by created time DESC/ID DESC. Snapshot history limits 100 to the current epoch; categories limit 10. These child/output windows are not denominator counts or pages of motorcycles. |
| Deduplication/coalescing | W `lib/healthAccessDecision.ts:60–63`; W `routes/maintenance.ts:33,144`; W `routes/healthIntelligence.ts:214–240` | Duplicate root IDs invalidate access input rather than being silently deduplicated. Severe keys and rule keys are set-deduplicated; in-flight owner/bike/request-context sharing coalesces work, not motorcycle identity or epoch counts. Joining all roots to multiple children/epochs would require explicit cardinality accounting; no such R2 join is implemented here. |

### Evidence identity, verification boundary and next source task

Acquisition used targeted `rg -n`, numbered source slices and `sha256sum` only. No application code or database query was executed. The exact W source identities for the core population predicates are:

| File under W | SHA-256 |
|---|---|
| `routes/healthIntelligence.ts` | `b65f9aa5cea8192a5884838d45eb2d9a664bf7cd0370149708fe3b3e3ff91438` |
| `lib/healthProtectedRead.ts` | `b58232cceffaff0fd87c913f3f3f5261f62d5704b5e330ae4c8a2d0f23fc2bc6` |
| `lib/healthPublicationOwner.ts` | `e40ab92ebed58e8b57793b2bf420b77edebbfb2e2e290d3ed391197f211233c2` |
| `lib/healthAccessDecision.ts` | `d4105b2cc3c524f4f6edfb9cd6a7a8b9132d39c1d8c3702bfb12736dbb27d157` |
| `routes/maintenance.ts` | `e3d9e9cfd8d989940fcc1e69a9039ec84801b52dcf14361940b05c9c6625a242` |

These are local observation identities, not the original E1 manifest or an accepted installed package. The original E1 manifest remains an external custody blocker; neither it nor the checker is investigated by this work. No owner IDs, native row contents, population counts or “zero missing” claims are supplied.

**Disposition:** exact source admission/filter/lifecycle/window rules are now traced in the canonical R2 artifact. Actual complete all-root population, otherwise-eligible denominator, missing/existing/duplicate O and epoch observations, visibility, coherent observation window and provenance remain NOT ACQUIRED. R1/R2/R4 remain BLOCKED; Native Acquisition Eligible = NO; H5 = NOT STARTED; no H0–H20 dependency changes.

**Next independent Health-only source task:** complete R1's transitive structural-observation coverage map in its existing artifact, separating source-declared dependencies from installed facts and identifying omissions. This is an offline documentation task, not a checker edit, migration, metadata query or R1 PASS.
