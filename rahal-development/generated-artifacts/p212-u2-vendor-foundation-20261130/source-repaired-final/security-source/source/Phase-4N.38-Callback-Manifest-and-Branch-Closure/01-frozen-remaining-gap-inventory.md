# Frozen remaining gap inventory

## Scope and interpretation

This is the requested first step: inventory only. No fixture implementation or closure is claimed.

Authority: Phase 4N.37 Reports **03–06**, under `Phase-4N.37-Physical-Effect-Manifest-and-Branch-Completion/`. References below use R03, R04, R05 and R06 for those reports. R04 contains 48 branch rows; items **01–48** preserve their order and scope. Items **49–59** preserve the 11 R05 generated-value limitations, cross-referencing their callback branches rather than inventing additional branches. R03 integration limitations and R06 payload/child details are incorporated in those same items.

**59 numbered entries: 48 branch entries and 11 cross-cutting relationship entries.** These are not 59 independent branches or 59 failing tests. All are OPEN for full-manifest closure; PROJECTED means some selected behavior already has evidence, not that it should be discarded or rewritten.

Only five callbacks are included: sync mutate, sync clear, raw ride, motorcycle create and legacy ride create. No additional class of work is admitted by this inventory.

## Numbered inventory

### Sync mutate — R04 rows 1–16

| ID | Frozen branch | Exact remaining closure requirement | Existing evidence / report anchor |
|---|---|---|---|
| 01 | Schedule insert/update/delete/null | Complete field/default/null variants and independent insert, existing update, delete and absent-row no-op bundles, with exact Y and receipt. | R03 child row; R04 Schedule; R06 schedule and child bundles. Six-schema admission is not branch proof. |
| 02 | Maintenance insert/update/delete/evidence | Complete positive legacy maintenance branches and evidence-authority denial; retain rejection of all three immutable markers. Include attachment-bearing paths through 07 and exact Y/receipt. | R04 Maintenance; R06 evidence authority and positive branches. |
| 03 | Fuel insert/update/delete | Independent full physical positives and negatives, existing-row revision handling, absent-row delete/no-op and rollback through the child manifest. | R04 Fuel; R06 fuel and child bundles. |
| 04 | Expense insert/update/delete | Preserve retained literal positives; qualify absent delete/no-op, collision rollback and full callback integration rather than treating expense as proof for other children. | R04 Expense; R06 absent delete and integration. |
| 05 | Part insert/update/delete/attachment | Independent full row-operation bundles, conditional photo attachment claim and consumption, non-reuse, no-op and rollback. | R04 Part; R06 part/attachment/child bundles. |
| 06 | Document insert/update/delete/attachment | Independent full row-operation bundles, authority guards, storage attachment consumption, no-op and rollback. | R04 Document; R06 document/attachment/child bundles. |
| 07 | Attachment MIME/expiry/consumption race | Complete type/MIME, omitted/null attachment, expiry, consumed-claim and conditional-update race matrix; couple claim effects to the applicable child and receipt, with no fabricated success. | R04 Attachment; R06 attachment consumption. |
| 08 | Ride insert/update/delete/finalization | Dedicated complete ride branch manifests, finalized-mileage eligibility, conditional motorcycle Y, child Y/receipt and no duplicate mileage. | R03 child row; R04 Ride; R06 sync ride. |
| 09 | State-API exclusion | Independently qualify rejection of a competing legacy official ride stream with the same stable clientRideId and no committed competing write. | R04 State-API; R06 state-API exclusion. |
| 10 | Semantic duplicate | Exact existing-ride response/revision relationship, semantic mismatch rejection, and no new ride/Y/mileage on duplicate. Include the source numeric/date comparison, not direct equality. | R04 Semantic duplicate; R06 semantic duplicate. |
| 11 | Catalog create / mileage absent versus present | Full sync-specific supported catalog and identity checks, reservation/ownership/bike/mileage/profile/Y/receipt coupling and conflicts; distinguish UNKNOWN from INITIAL_OWNER_REPORTED. Do not substitute garage-create rules. | R03 Create/capacity; R04 Catalog create. |
| 12 | Profile changes | Join physical profile, per-field generated audit, Y and receipt into the full callback. Preserve null-to-empty no-audit behavior and keep audit distinct from history. | R03 Profile; R04 Profile; R05 audit limitation. |
| 13 | Motorcycle delete | Complete callback around selected tombstone/privacy/Y/receipt projection, including absent-bike behavior and generated clocks. Preserve no child cascade and no component-evidence unlink. | R03 Existing motorcycle delete; R04 Motorcycle delete. |
| 14 | Classification/capacity | Derive conditional classification and create-only capacity entitlement effects from actual baselines and join them to child/profile/delete/create paths. Existing entitlement is a no-insert branch; not every access mutates classification. | R03 Create/capacity; R04 Classification; R06 indirect child garage writes. |
| 15 | History entity rejection | Carry the retained arbitrary-history rejection into the complete callback guard/error matrix; require no committed writes, not a history-shaped substitute. | R04 History entity, retained rejection. |
| 16 | Hash/replay/rollback | Derive request hash, exact historical receipt/result wrappers and error/rollback outcomes. Preserve route-specific guard order; do not add current-owner replay gates or epoch receipt keys. | R03 callback-wide guards; R04 Hash/replay/rollback. |

### Sync clear — R04 rows 17–20

| ID | Frozen branch | Exact remaining closure requirement | Existing evidence / report anchor |
|---|---|---|---|
| 17 | SQL NULL/subscription selection | Integrate independently qualified owner/deletion/SQL-NULL/subscription and payload-bike exclusion selection into a full clear manifest; no universal deletion assumption. | R04 selection; retained selector projection. |
| 18 | Overlapping bike/entity publications | Preserve independently tested two-loop intermediate states, earlier entity revision/change payload and bike payload behavior; complete persisted-row/generated-field representation and whole-callback integration. Do not deduplicate writes or count. | R03 Fresh overlapping loops; R04 overlap. |
| 19 | Privacy/unlink/epoch/receipt | Full independent privacy status/time/baseline matrix with selected evidence unlink, epoch increment and exact count/result/receipt coupling; distinguish SQL and application clocks. | R03 clear projection; R04 full privacy literal matrix missing. |
| 20 | Replay/rollback | Complete receipt-only historical replay, contextual hash/error wrappers and no-committed-effects rollback branch. No current-owner replay authority gate. | R04 Replay/rollback; R03 callback guards. |

### Raw ride — R04 rows 21–32

| ID | Frozen branch | Exact remaining closure requirement | Existing evidence / report anchor |
|---|---|---|---|
| 21 | No-row tombstone | Closed bike-scoped tombstone Y/change/acknowledgement manifest without inserting an official Ride row. | R03 No-row/session/SAVE; R04 No-row tombstone. |
| 22 | No-row STOPPING | Couple session discard, generated attempt audit and conditional Y/receipt; include audit conflict-do-nothing and original session relationships. | R04 No-row STOPPING. |
| 23 | No-row existing tombstone duplicate | Acknowledge while suppressing fresh Y and ride recreation; exact existing tombstone/session conditions and response. | R04 No-row duplicate tombstone. |
| 24 | Saved delete | Complete persisted ride metadata/defaults and generated captures around the retained delete/event/Y/receipt positive. Keep backdated domain time distinct from server-time Y and forbid mileage/history writes. | R03 Existing saved delete; R04 Saved delete; R05/R06 codec limitations. |
| 25 | Saved duplicate delete | Full physical no-op/response manifest preserving the original deadline and suppressing Y, not merely the retained relation test. | R03 Saved restore/duplicate; R04 Saved duplicate delete. |
| 26 | Saved restore | Independently authored full positive and negatives for restored ride, deletion-event removal, full-ride Y/change and receipt; no inverse mileage. | R03 Saved restore/duplicate; R04 Saved restore. |
| 27 | START/PAUSE/RESUME/STOP | Full session command/metadata/state-guard matrix, prepared identity and command-specific effects/receipt, without assuming symmetric transitions. | R03 No-row/session/SAVE; R04 session commands. |
| 28 | DISCARD/finalize/UNDO/RESTORE | Full recovery-overlay, audit and Trash transition matrix, deadlines, late duplicate/no-op rules and capture relationships. | R04 DISCARD/finalize/UNDO/RESTORE. |
| 29 | SAVE | Full official ride, positive-only mileage, session and receipt coupling; forbid Y; represent insertion conflict as rollback. | R04 SAVE. |
| 30 | Automatic finalization composition | Represent pre-command finalization effects combined with the subsequent command, audit conflict behavior and multiple time captures. | R04 Automatic finalization composition. |
| 31 | Microsecond/metadata/codecs | Full ride/session fields and source-supported codecs/instant ordering; independent precision edges without forcing millisecond equality. | R04 Microsecond/metadata/codecs; R03 callback codec limitation. |
| 32 | Hash/replay/rollback | Complete raw-body hash, exact receipt namespace/result, terminal errors and rollback/replay with no fresh effects or epoch receipt key. | R04 Hash/replay/rollback. |

### Motorcycle create — R04 rows 33–41

| ID | Frozen branch | Exact remaining closure requirement | Existing evidence / report anchor |
|---|---|---|---|
| 33 | Catalog/defaults/private ID | Full supported exact catalog, persisted field/default and supplied-versus-generated private/public identity relationships. Preserve fresh-command catalog validation for an existing bike. | R03 Catalog/service/classification; R04 Catalog/defaults/private ID. |
| 34 | Reservation collision/exhaustion | Complete bounded attempt/outcome manifests: reservation conflict, public collision, existing private-key return and exhaustion rollback; integrate identities and publications/results. | R03 Identity/profile/mileage/conflicts; R04 reservation. |
| 35 | Ownership conflict | Couple generated ownership ID and conflict-do-nothing write/absence outcome to the actual create/reservation branch. | R04 Ownership conflict. |
| 36 | Initial mileage contextual hash | Derive owner-reported event hash/source/operation from the request and couple generated event ID and conflict rollback to creation. | R04 Initial mileage hash. |
| 37 | Initial service present/absent/duplicate | Integrate retained service projection with full create, parser/default coercions, monotonic history baseline, generated maintenance ID and optional receipt completion key. Existing-bike duplicate skips service; service is maintenance, never arbitrary history. | R03 initial service; R04 service; R05 maintenance. |
| 38 | Knowledge profile existing/conflict | Complete configuration-scoped PENDING insert versus existing/conflict no-op, generated profile ID and transaction coupling; do not invent owner scope. | R04 Knowledge profile. |
| 39 | Classification/capacity/entitlement | Full source entitlement/subscription baselines and conditional classification/capacity effects joined to creation; existing included entitlement produces no insert. | R03 classification; R04 Classification/capacity; R05 classification. |
| 40 | Y/result/optional receipt | Created-only Y, exact returned row/result and receipt-bearing versus receipt-free creation; complete existing-row combinations and generated row relationships. | R03 create rows; R04 Y/result/optional receipt. |
| 41 | Replay/rollback | Contextual hash, historical result wrapper and no committed effects on failure; no current-owner historical replay gate. | R04 Replay/rollback. |

### Legacy ride create — R04 rows 42–48

| ID | Frozen branch | Exact remaining closure requirement | Existing evidence / report anchor |
|---|---|---|---|
| 42 | Prepared payload | Close raw-parser to prepared-row normalization: source-supported Date instances/instant syntaxes, required/optional fields, defaults and route/coordinate validation. Preserve null-point/extra-telemetry allowances and explicit null-route rejection rather than tightening source behavior. | R04 Prepared payload; R06 prepared JSON versus parser boundary. |
| 43 | Numeric/date duplicate codecs | Independently validate persisted/prepared semantic comparison, DB numeric rounding and defaults, one-decimal numeric normalization, duration-string and date/route normalization. | R04 Numeric/date duplicate codecs; R06 codecs/hash/defaults. |
| 44 | Prepared identity reuse | Bind generated prepared ID to the preparation boundary and retain it across attempts; distinguish caller identity and reject fresh unrelated generation. | R04 Prepared identity reuse; R06 generation lifetime. |
| 45 | Insert/duplicate mileage/Y/receipt | Complete retained coupled subset with full persisted rows, eligible mileage, ride/bike Y, receipt namespace and duplicate no-write behavior. | R03 Payload; R04 Insert/duplicate mileage/Y/receipt. |
| 46 | Receipt-free create | Complete insertion, duplicate/no-op and error branches without inventing a required receipt; domain/Y obligations remain branch-specific. | R03 Receipt-free/replay/rollback; R04 Receipt-free create. |
| 47 | Classification and prior Y | Join conditional garage effects and source helper prior/default epoch behavior to every applicable branch; keep generated clocks distinct. | R04 Classification and prior Y. |
| 48 | Hash/replay/rollback | Contextual request-body hash, exact historical response/receipt wrappers and terminal rollback/replay outcomes. | R03 receipt-free/replay/rollback; R04 Hash/replay/rollback. |

### Generated-value relationships — R05 rows 1–11

These entries identify integration obligations, not authenticated/native issuance.

| ID | Frozen value relationship | Exact remaining closure requirement | Branch cross-reference |
|---|---|---|---|
| 49 | Private motorcycle ID | Complete create-time capture, caller-supplied distinction and retry lifetime integration. | 11, 33–34 |
| 50 | Public motorcycle ID | Join structural identity/reservation rules to complete attempt/outcome manifests. | 11, 34 |
| 51 | Ownership UUID | Integrate separate generated row identity with write/conflict/no-op outcomes. | 11, 35 |
| 52 | Mileage event UUID | Couple capture to contextual event hash, source and operation. | 11, 36 |
| 53 | Knowledge profile UUID | Couple generated identity to configuration-scoped insertion/conflict. | 11, 38 |
| 54 | Maintenance UUID | Complete service-generation integration across create outcomes, including absence/duplicate. | 37, 40 |
| 55 | Profile audit UUID | Complete changed-field capture, profile/Y/receipt relationship and absence for unchanged fields. | 12 |
| 56 | Change-row identity | Represent generated sequence identity separately from entity ID in complete publication manifests; retained selected projections omit it. | Applicable Y branches in all five callbacks |
| 57 | Generated timestamps | Complete clock-origin/capture validation across SQL, application and publication sites; equal values are permitted but equality must not be forced. | Applicable timing/publication/audit branches in all five callbacks |
| 58 | Generated classification | Derive full classification outcomes from entitlement/subscription and ordered owner-garage baselines, then integrate into callbacks. | 14, 39, 47 |
| 59 | Receipt identity | Complete namespace, owner/operation, optionality, replay and contextual body-hash relationships; no arbitrary generated UUID substitute. | 16, 20, 32, 40–41, 46, 48 |

## Closure criteria already required by R03 and R06

These apply to the numbered entries; they are not new work categories:

- Complete callback-specific closed physical manifests, not free-form effect arrays or caller-supplied required-effect counts.
- Required/optional/forbidden writes, persisted fields/defaults, child/parent identities, authority/epoch checks, Y/change rows, exact receipts and branch guards must agree.
- For child entries 01–07: independent insert/update/delete/no-op bundles, absent-row deletes, collision rollback and indirect garage/receipt integration. Parent presence or expense-only evidence cannot discharge another child's obligations.
- Independent literal expectations and cross-dimension counterexamples must establish each high-value rule. A model path or passing selected projection does not establish full branch closure.
- Hashes are derived from source-supported inputs, not accepted solely as declared expected strings. Generation is EXPECTED fixture provenance, never native proof.
- Preserve historical replay semantics, no invented cascade for sync motorcycle delete, no universal raw-ride Y, and maintenance distinct from history.

## Fixture/source reconciliation

Read-only inspection of existing files, not initiation of the later source-review gate:

| Evidence inspected | Relationship to inventory |
|---|---|
| `contracts37/coverage.cjs` | 48 branch keys in the same callback/order groups as items 01–48; every key is still PROJECTED or UNQUALIFIED. |
| `contracts36/sync-child.cjs` | Six selected schemas and child/Y/receipt projection exist; they do not close the independent full branch matrix in 01–07. |
| `contracts37/profile.cjs`, `garage.cjs`, `catalog.cjs` | Separate profile/audit, garage and catalog validators confirm the integration gaps in 11–14 and 33–40. |
| `contracts37/clear.cjs`, `clear-check.cjs`, `privacy.cjs` | Selected overlapping clear behavior exists; it does not independently qualify every privacy/full-row branch in 17–20. |
| `contracts37/generated.cjs`, `legacy-payload.cjs` | EXPECTED ledger and prepared-payload boundary remain narrower than complete generation/codec contracts. |
| `routes/sync.ts:200–343` | Separate child fields, guards, attachment consumption and ride duplicate behavior anchor 01–10/15. |
| `routes/sync.ts:350–504,568–598` | Motorcycle profile/create/delete and clear loop differences anchor 11–14/17–19. |
| `routes/ride.ts:145–205,194–480` | Receipt/session, automatic finalization, no-row and saved/session command paths anchor 21–32. |
| `routes/garage.ts:350–421,885–945` | Creation/service and legacy ride receipt/duplicate/publication paths anchor 33–48. |
| `lib/motorcycleIdentity.ts:29–75` | Existing private-key branch, five reservation attempts and ownership conflict-do-nothing anchor 34–35/49–51. |
| `lib/syncPrimitives.ts:5–13,48–73` | Canonical hashing and publication defaults anchor hash/Y obligations. |
| `lib/privateHistory.ts:17–140` | Numeric compatibility, timestamp/route validation and semantic hashing anchor 31/42–43. |

Source paths above are relative to `artifacts/api-server/src/`; fixture paths are relative to `.qualification/phase4n24/`.

No report wording overrides the source. For example, generic retained fixture epoch assumptions must be reconciled against actual call arguments and `recordSyncChange` defaults within the already-listed Y/prior/default obligations; that does not create a sixth callback or a new broad work class.

## Evidence and boundaries

- Entry working tree was clean.
- Verified all **58** file hashes listed in retained `evidence/final-integrity.json`: **zero mismatches**.
- Read retained `evidence/new-runs.json`: eleven commands report exit 0, with **134** assertions in aggregate. These are historical evidence, **not reruns in this step**, and do not establish completeness.
- No fixture, production, Health, schema, dependency or retained evidence modifications were made for this inventory.
- No PostgreSQL, native qualification, HTTP, Clerk, merge resolution or source-review gate was run.
- **NATIVE INGESTION, VERIFIED NATIVE XID, RELEASE AND F2 REMAIN BLOCKED.**

**Inventory frozen; implementation closure remains OPEN.**
