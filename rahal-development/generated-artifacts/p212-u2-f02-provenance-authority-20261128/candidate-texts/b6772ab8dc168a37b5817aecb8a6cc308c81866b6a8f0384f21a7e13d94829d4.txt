# Health V9 Writer Admission Contract — evidence-based draft

**STEP 1 OF 6 · DRAFT FOR REVIEW · NOT APPROVED · NOT IMPLEMENTED**

**Result:** located source paths are characterizable; the authoritative admitted
writer/issuer universe is **incomplete**. Database-enforced O participation,
deployed privileges and legacy-issuer exclusion are **NOT VERIFIED**. This
document is not a manifest that can pass a readiness check. Health V9 is not
closed, and no H0–H20 gate is advanced by this document.

## A. Scope, authority and explicit non-goals

This draft inventories source-visible mutation entry points, their indirect
calls and transaction/O ordering, and separates a proposed contract structure
from existing owner decisions and unavailable deployment facts. It includes
access-population writes, Health inputs/outputs, lifecycle/privacy cleanup and
adjacent application writers; an adjacent writer is not automatically a
Health coordination dependency.

Preserved owner decisions from the current Step 1 brief:

- Health must not acquire U, I, username/email, proposal, credit, workshop or
  outbox coordination resources.
- No assumed new coordination resources, hidden Health owner initialization,
  global table locks, unapproved retries or permission-lease substitutes.
- Classification settlement remains explicit, lazy and outside Health.
  Health may return 503 while required settlement is pending. This is accepted
  policy, not a choice reopened here and not proof it is fully implemented.
- O coordination is not established as a database-enforced admission boundary.
- Preserve replay, uniqueness, clean account creation, transfer atomicity,
  ownership epochs, billing semantics and historical privacy. UNKNOWN is not
  success, and connection removal is not acknowledged transaction termination.
- Preserve the existing H0–H20 map and each gate's own evidence/authorization
  requirements. The map distinguishes proposed package identifiers from gate
  approvals; this draft neither renames them nor releases dependent work
  (`docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:3-58`).

Non-goals: no validator, final admission policy, role names/assignments, privilege
selection, enforcement mechanism, implementation/cutover plan, SQL/migration,
permission change, Health/access/settlement change, credential investigation,
deployment operation, native qualification, application tests or later-stage
design. No database, AWS or external service was contacted. No credentials were
inspected; no Git operation was performed.

The existing source inventory is a starting point, not a deployed census:
`docs/health-v9-existing-o-writer-contract-inventory.md:3-17,122-158`.
Older design descriptions must not override current code. For example, the
historical raw-ride/no-O description in
`docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/d1-d4-resolution/4I-D4-NO-U-HEALTH-DESIGN.md:20-35`
is not the current ride callback order recorded below.

## B. Evidence conventions and database assumptions

### Status definitions

- **CONFIRMED IN SOURCE:** the cited path/order/effect is visible in inspected
  source. It does not mean deployed, authorized, safe under every schedule or
  verified against an installed database.
- **PARTIAL:** some facts are established, but activation, caller coverage,
  affected-owner completeness or a required participation rule is unresolved.
- **UNKNOWN:** source cannot establish the stated fact.
- **CONFLICT:** current source behavior conflicts with a preserved owner
  requirement or an asserted universal interpretation. It is not a deployed
  experiment or a new policy decision.

In the tables, **direct** means an entry point performs database mutation;
**indirect** means a ostensibly read/access path can reach a mutating helper.
**O-first** means before relevant *domain* effects in the same transaction,
not before O's own initial insert or before every request-side operation.
All-owner coverage refers only to the owners visible in that path. Trigger/FK
effects and independent actors remain separate obligations.

### Common mechanisms and limits

| Mechanism | Source-established behavior | Limitation / status |
|---|---|---|
| Shared database access | Exports Pool, Drizzle database and D1 executor (`lib/db/src/index.ts:15-16,58-62`). Runtime callers can use ORM or raw SQL. | No per-writer PostgreSQL role assignment or mandatory O capability is established here. **PARTIAL**; deployed authority **UNKNOWN**. Existing credential separation is left untouched. |
| Ordinary O helper | `lockGarageOwner` inserts O on conflict-do-nothing, then locks owner row (`artifacts/api-server/src/lib/garageAccess.ts:178-182`). | Creation precedes row locking; helper is not existing-O-only and is not a DB-enforced admission boundary. **CONFIRMED IN SOURCE**. |
| Classification/access helper | Ordered all-owner live-bike selection, null classification assignment and permanent promotion; existing OWNED rows are not demoted (`artifacts/api-server/src/lib/garageAccess.ts:55-100`). Access resolvers invoke it; garage state also inserts included entitlement (`artifacts/api-server/src/lib/garageAccess.ts:109-145`). | Caller must supply coordination. Helpers themselves do not enforce O possession; GET/read paths can mutate. **CONFIRMED IN SOURCE**; full alignment with explicit settlement **CONFLICT**. |
| Health O helper | Parameterized existing-O `FOR UPDATE NOWAIT`; missing or invalid row rejects without insert/retry (`artifacts/api-server/src/lib/healthPublicationOwner.ts:14-33`). | Protects only proven participants; does not certify whole middleware/access path. **CONFIRMED IN SOURCE**. |
| Identity/sync/maintenance helpers | Identity helper writes reservation, motorcycle and ownership; sync helpers write entity/change/audit; maintenance insertion writes record (`artifacts/api-server/src/lib/motorcycleIdentity.ts:29-60`; `artifacts/api-server/src/lib/syncPrimitives.ts:36-68`; `artifacts/api-server/src/lib/maintenanceCommand.ts:89-133`). | Their transaction arguments are not proofs of O acquisition or deployed authority. **PARTIAL** independently; located callers appear below. |
| D1 disposition boundary | Explicit opt-in query facade; owns BEGIN/COMMIT/ROLLBACK acknowledgment and lease disposition, not business locking (`lib/db/src/transactionDisposition.ts:38-49,119-195`). | Probe receipt writes are real SQL, deliberately rolled back before fresh work. No universal writer gateway; no automatic recovery. **CONFIRMED IN SOURCE**, not native qualification. |
| Health transaction adapter | Execute-only opt-in described as unwired; COMMITTED carries value, uncertain termination is UNKNOWN (`lib/db/src/healthTransactionDisposition.ts:46-64,66-121`). | Does not enforce O/access or change the current route's ORM transaction. **CONFIRMED IN SOURCE** as an unwired component. |
| Declared O/receipt dependencies | O and receipt owner fields reference U, not an O-possession capability (`lib/db/src/schema/rahal.ts:262-306`; `lib/db/migrations/0001_sync_foundation.sql:3-11,27-31`). | FK validity does not require the caller to lock O before mutation. Installed constraints/implicit waits remain **UNKNOWN**. |
| Declared billing dependencies | Subscription/entitlement FKs reference U with cascade actions (`lib/db/migrations/0018_phase14_billing.sql:84-103`). | An otherwise valid direct first entitlement insertion need not explicitly lock O under these declarations. This is a conditional source counterexample, not evidence any deployed role can execute it. **CONFIRMED IN SOURCE** / deployed authority **UNKNOWN**. |
| Trigger/cleanup exceptions | Health purge function checks transaction setting; foundation mutation exception checks purge setting; component transition/update and cleanup rules are declared (`lib/db/migrations/0036_authorized_health_snapshot_purge.sql:5-15`; `lib/db/migrations/0047_phase1_garage_data_foundation.sql:151-199`; `lib/db/migrations/0057_component_lifecycle.sql:505-540`; `lib/db/migrations/0060_component_override_layers_and_transfer_privacy.sql:128-174`). | Settings and integrity triggers are not demonstrated issuer authentication/O enforcement. Whether a deployed role can set flags, disable triggers, bypass constraints or execute functions is **NOT VERIFIABLE FROM SOURCE**. |
| Migration readiness | Compares migration ledger count/head with committed manifest (`lib/db/src/migrationReadiness.ts:35-62`). | It is not a writer roster, role/privilege or O-participation check. The helper was read, never called. **CONFIRMED IN SOURCE**. |

A source search of the committed SQL migrations did not locate a CREATE ROLE,
ALTER ROLE, GRANT, REVOKE, SECURITY DEFINER or ENABLE ROW LEVEL SECURITY declaration
that establishes the requested admission boundary. This bounded negative result
does not establish deployed roles/privileges, PUBLIC/default privileges,
ownership, external grants or absence of installed policies.

## C. Separate source-evidence inventories

Row labels below identify findings, **not real issuer identities, admitted role
names or an authoritative required roster**. Grouped rows explicitly enumerate
the known operations sharing a source path. Application user/admin/provider
identity must not be confused with the PostgreSQL session issuer.

### C1. Ordinary API requests

| Finding / path and entry point / evidence | Affected entities; direct or indirect mutation | Transaction boundary established in source | Current O / before effects | All affected owners coordinated? | Status |
|---|---|---|---|---|---|
| Account bootstrap POST (`artifacts/api-server/src/routes/account.ts:56-117`) | Direct U insert/upsert, O creation. | One ORM transaction. | U write then O insert; no existing-O lock before those lifecycle effects. | Only authenticated user; new-O lifecycle is distinct from existing-O participation. | **CONFIRMED IN SOURCE**; admission/lifecycle classification **UNRESOLVED**. |
| Account username PUT (`artifacts/api-server/src/routes/account.ts:163-201`) | Direct username/U update. | ORM transaction; U row lock. | No local O protocol; U/uniqueness resources are application-only. | User row coordinated, not O. No Health acquisition inferred. | **CONFIRMED IN SOURCE**; inclusion/exclusion from admission scope **PARTIAL**. |
| Billing purchase sync/restore and Apple/Google notifications (`artifacts/api-server/src/routes/billing.ts:103-190,296-360`) | Direct purchase/events, first/upsert E and S, audit. | Provider result applied in ORM transaction; notification account discovery can precede it. | O acquired before `applyVerifiedTransaction` effects (`297`, `345`). | Resolved beneficiary owner; provider/session issuer and multi-process census unknown. | **CONFIRMED IN SOURCE** for located write callbacks. |
| Motorcycle POST/create (`artifacts/api-server/src/routes/garage.ts:286-358`) | Direct membership, classification, identity/epoch, receipt; indirect capacity settlement. | D1 probe then final transaction; no-operation-ID path still uses callback. | Fresh callback O-first (`302-303`); probe new receipt throws before capacity/domain effects (`304-317`). O alias at `82-84`. | Command owner; identity helper delegates ownership insert. | **CONFIRMED IN SOURCE**; probe is not an uncoordinated membership write. |
| Motorcycle PATCH / soft DELETE (`artifacts/api-server/src/routes/garage.ts:467-504,718-745`) | Direct root revisions/profile/live removal/privacy revocation; indirect classification. | ORM transaction with owner/resource checks. | O-first (`492`, `725`) before resolver/root effects. | Current owner in these callbacks. | **CONFIRMED IN SOURCE**. |
| Restore (`artifacts/api-server/src/routes/garage.ts:753-775`) | Direct live membership/classification restoration. | ORM transaction. | O-first before capacity/restoration (`760`). | Restoring owner. | **CONFIRMED IN SOURCE**. |
| Permanent motorcycle DELETE (`artifacts/api-server/src/routes/garage.ts:789-847`) | Direct deleted-root/children, snapshot/category and component/history removal; cleanup job enqueue. | One ORM transaction after confirmation. | O-first (`797`); requires previously deleted root; enables cleanup flags later. | Owner of deleted root; historical/indirect database effects not independently qualified. | **CONFIRMED IN SOURCE** for order; broader purge protection **PARTIAL**. |
| Mileage events/correction proposal POST (`artifacts/api-server/src/routes/garage.ts:522-605`) | Direct mileage events/corrections/profile/revision-related effects; indirect access settlement. | ORM transactions. | O-first (`534`, `579`). | Command owner, then owned bike. | **CONFIRMED IN SOURCE**; no odometer authority redesign proposed. |
| Photo POST/DELETE (`artifacts/api-server/src/routes/garage.ts:611-701`) | Direct upload claim, asset/photo/profile effects and cleanup enqueue. | ORM transactions. | O-first (`621`, `679`). | Current owner. Later object cleanup has its own boundary (C3). | **CONFIRMED IN SOURCE**. |
| Child resources POST/PATCH/DELETE: parts, documents, expenses, fuel logs, maintenance schedules/legacy records, rides (`artifacts/api-server/src/routes/garage.ts:85-106,858-1074`) | Direct child writes, attachment consumption, sync/audit; ride insertion may increment root mileage. | Ride POST uses D1 callback (`890-933`); other POST/PATCH use transaction delegate (`955-1029`); DELETE ORM transaction (`1056-1066`). | Fresh ride callback O-first; probe receipt only. Other resource callbacks O before access/child effects (`960`, `1007`, `1057`). | Routed owner and validated target; helper itself not an admission capability. | **CONFIRMED IN SOURCE** for located callbacks; not authority to mutate append-only service records. |
| Sync mutate (`artifacts/api-server/src/routes/sync.ts:135-222,305-325,350-469`) | Direct motorcycle/child writes, mileage, privacy changes, receipts/entity/change/audit; indirect reconciliation. | D1 released-probe/final callbacks. | Fresh callback inserts/locks O at `153-160`; receipt claim at `190`; probe ends at `200` before domain effects. | Request owner; not arbitrary direct issuer coverage. | **CONFIRMED IN SOURCE**. |
| Sync clear (`artifacts/api-server/src/routes/sync.ts:549-600`) | Direct live removals, privacy/component cleanup, tombstones, receipt and O clearEpoch update; preserves excluded subscription-only population. | D1 probe/final callbacks. | Fresh callback O at `560-563`; probe stops at `567`. | Owner's affected rows; O is updated, not deleted. | **CONFIRMED IN SOURCE**. |
| Ride state commands START/STOPPING/SAVE/DISCARD/UNDO/DELETE/RESTORE (`artifacts/api-server/src/routes/ride.ts:115-195,275-478`) | Direct session/audit/ride/trash/receipt writes and mileage on successful first save. | D1 probe/final callbacks; optional inline discard finalization. | Current fresh callback O-first (`143-156`); probe claims receipt then aborts. This supersedes historical no-O source descriptions for this path. | Command owner; target bike and private session checked in callback. | **CONFIRMED IN SOURCE**. |
| Maintenance complete (`artifacts/api-server/src/routes/maintenance.ts:295-419`) | Direct append record, receipt/sync/audit; indirect classification; optional workshop evidence reads/locks. | ORM transaction; O → optional workshop/credential → motorcycle → receipt/record. | O-first at `348-350`, before service insertion at `396-406`. | Owner/bike; workshop is separate application resource, not an owner population and not a Health lock. | **CONFIRMED IN SOURCE**; future admission exceptions **UNRESOLVED**. |
| Manual history event/correction POST (`artifacts/api-server/src/routes/history.ts:317-385`) | Direct append event/correction/tombstone and receipt/sync/audit. | ORM transaction. | O-first at `334-336`, then receipt and event insertion. | Current owner/bike. | **CONFIRMED IN SOURCE**. |
| Components create/activate/remove/replace (`artifacts/api-server/src/routes/components.ts:143-163,257-351,452-622`) | Direct instances, immutable transitions/evidence associations, receipts/revision effects; replacement includes old/new instances. | Each write uses ORM transaction and `lockOwnedBike` (`457-458`, `502-503`, `531-532`, `565-566`). | Helper O → access → bike → current epoch before lifecycle effects. | Current owner/epoch for both replaced/replacement instances. | **CONFIRMED IN SOURCE**; installed triggers not verified. |
| Passport share create/update/revoke (`artifacts/api-server/src/routes/passport.ts:316-365,403-440`) | Direct share/privacy configuration/revocation; indirect classification. | ORM transactions. | O-first at `341`, `408`, `433`. | Share's authorized current owner. | **CONFIRMED IN SOURCE**. |
| Sale create/PATCH/privacy/activate/archive/sold (`artifacts/api-server/src/routes/saleListing.ts:189-223,250-346`) | Direct listing/operation/revision/sync/audit; indirect classification. | ORM transactions. | O-first (`197`, `258`, `310`). | Current owner; marking SOLD is not itself a transfer; transfer separately archives old-epoch listings (C5). | **CONFIRMED IN SOURCE**. |
| Storage upload request/complete (`artifacts/api-server/src/routes/storage.ts:17-79`) | Direct private upload-claim insert/update; indirect motorcycle access settlement; provider operation separate from issuer proof. | ORM transactions (`23`, `44`). | O-first (`24`, `46`), then access/claim handling. | Claim's owner; associated bike when supplied. | **CONFIRMED IN SOURCE**. |
| AI conversations, messages/streaming, credits (`artifacts/api-server/src/routes/ai.ts:652-659,679-776,807-865,964-1041`) | Direct conversation/messages, grounding/audit/credit ledger/operation writes; indirect access settlement. | Multiple reservation, message, finalization and refund ORM transactions, with external inference between phases. | Local O calls at `657`, `693`, `728`, `754`, `769`, `808`, `840`, `855`, `965`, `1032`; credit helpers also acquire O (C2). | Authenticated account/context bike in each shown phase; not a claim AI owns Health truth. | **CONFIRMED IN SOURCE** for listed phases; full provider/runtime issuer coverage **PARTIAL**. |
| AI receipt extraction, proposal GET/cancel/explicit commit (`artifacts/api-server/src/routes/aiReceipt.ts:88-175,179-251`) | Direct upload consumption, proposal/credit writes; explicit user-confirmed commit appends maintenance record. | Separate setup/recheck/finalize/refund/commit transactions; inference outside them. | Setup/cancel/commit O at `103`, `206`, `228`; recheck/finalize via scanner helper (C2). | Owner plus captured epoch. User-confirmed record is an indirect AI-related core-history path, not autonomous AI truth. | **CONFIRMED IN SOURCE**; runtime roster **PARTIAL**. |
| AI image/document/sound, vision, transcription (`artifacts/api-server/src/routes/aiMedia.ts:175-263,270-445,470-556`) | Direct request/upload/credit/messages; indirect access settlement; post-processing cleanup-status writes also occur outside coordinated phase. | Multiple ORM transactions and standalone cleanup-status updates; not one transaction for whole request. | Setup O (`186`, `300`, `471`); vision/voice completion scanner/credit helpers (`411-419`, `538-552`); standalone status update at `256-259`, `424-425` has no local O. | One account/bike for coordinated phases; private cleanup owner resolution separate (C3). | **PARTIAL**; do not label every statement O-first. |
| Workshop create/QR issue/rotate/revoke (`artifacts/api-server/src/routes/workshops.ts:97-164`) | Direct workshop/admin/QR/audit writes. | ORM transactions; QR paths workshop → credential row locks. | No O in shown transactions. | Actor/workshop authority, not all bike owners. Whether admission scope requires O here is **UNRESOLVED**; no Health workshop coordination permitted. | **CONFIRMED IN SOURCE** for non-O order; overall applicability **PARTIAL**. |

### C2. Middleware, indirect access paths and reusable helpers

| Finding / path and entry point / evidence | Affected entities; direct or indirect mutation | Transaction boundary | Current O / before effects | All affected owners coordinated? | Status |
|---|---|---|---|---|---|
| Global motorcycle guard (`artifacts/api-server/src/middlewares/garageAccess.ts:11-40`; mounted `artifacts/api-server/src/app.ts:214-219`) | Indirect O initialization/classification on authenticated motorcycle-scoped requests, including GET; only health/recalculate exempted. | Guard's own ORM transaction before route. | O helper before access resolver (`24-26`); route transaction is separate. | Authenticated owner, not proof of resource owner's existence; resolver checks ownership. | **CONFIRMED IN SOURCE**; Health nonmutation/missing-O policy **CONFLICT**. |
| Health current/categories/explanation/recalculate (`artifacts/api-server/src/routes/healthIntelligence.ts:174-208,299-302`) | Direct snapshot/category output on calculation path; indirect classification via access resolver. | Input load before persistence transaction; existing-O/access/epoch and output inside ORM transaction. | Existing-O NOWAIT before resolver/output (`187-188`); not before detached load. GET paths can also hit global guard first. | Requested owner/epoch checked; all catalog/direct writers not covered by this lock. | **CONFLICT** with treating Health as fully nonmutating access/settlement; no repair applied. |
| Health history (`artifacts/api-server/src/routes/healthIntelligence.ts:303-343`) | Indirect classification through resolver; subsequent history SELECTs outside access transaction. | Existing-O/access check in ORM transaction (`326-328`), then detached history reads. | Route helper existing-O-only; earlier guard can initialize O/reconcile. | Requested owner/current epoch in shown checks; not a whole-operation history protection proof. | **CONFLICT** with universal no-hidden-Health-settlement claim. |
| Garage list/recently-deleted/owned resource reads (`artifacts/api-server/src/routes/garage.ts:45-64,259-274,435-454,858-864`) | Indirect all-owner classification; list/trash also invoke purge. | Owned-bike/list transactions; purge has separate per-root transactions. | O for resolver/list (`47`, `267`, `445`); purge not O-first (C3). | Access helper current owner; purge candidate scope separate. | **PARTIAL** for whole entry-point coordination; access callback confirmed. |
| Sync listing GET (`artifacts/api-server/src/routes/sync.ts:106-125`) | Indirect O initialization through owner helper; current callback reads epoch/changes, not classification settlement. | ORM transaction with O before state/change reads. | `lockGarageOwner` at `115`; no reconciliation call in this callback. | Request owner. | **CONFIRMED IN SOURCE**; do not inherit an older reconciliation description without current call evidence. |
| Component list/catalog/detail GET (`artifacts/api-server/src/routes/components.ts:128-141,352-403`) | Indirect classification/owner initialization; component reads later. | `ownedBikeForRead` opens separate access transaction. | O-first before resolver; not held for every subsequent read. | Owner/current epoch selected in helper. | **CONFIRMED IN SOURCE** for access writes; full read consistency **PARTIAL**. |
| Maintenance/history GET (`artifacts/api-server/src/routes/maintenance.ts:251-290`; `artifacts/api-server/src/routes/history.ts:264-312`) | Indirect global guard classification; route SELECTs are not themselves the dedicated write transactions. | Middleware transaction plus later reads. | Guard O before its effects; no inference O remains held through subsequent loader. | Guard's authenticated owner; later query filters separate. | **PARTIAL** for whole-request coordination. |
| Passport preview/list and public Passport (`artifacts/api-server/src/routes/passport.ts:299-314,388-399,484-491`) | Indirect classification/owner initialization, including unauthenticated public share access after share-owner discovery. | Access/composition ORM transactions. | O before resolver (`307`, `394`, `488-489`); public discovery SELECT precedes O. | Resolved share owner/current epoch; not a deployed all-owner census. | **CONFIRMED IN SOURCE**. |
| Sale public GET (`artifacts/api-server/src/routes/saleListing.ts:350-376`) | Indirect classification after listing/current-owner discovery. | ORM transaction (`359-367`). | O (`363`) before resolver; discovery SELECT first. | Discovered current listing owner. | **CONFIRMED IN SOURCE**. |
| Attachment GET and cleanup helper (`artifacts/api-server/src/routes/storage.ts:83-110,128-156`) | Indirect access settlement on GET; provider deletion by cleanup after tracked reference checks. | GET/access transaction; cleanup has its own transaction and provider deletion inside it. | GET O-first; cleanup sorts tracked owner IDs, skips absent U, then locks O (`135-141`). | All *tracked surviving* owners only; unknown legacy paths reject if no claim/job, but exhaustive reference ownership is not proven. | **PARTIAL**; do not equate a tracking list with complete deployed issuer coverage. |
| Billing GET state/entitlements/garage-access (`artifacts/api-server/src/routes/billing.ts:197-216,238-264`) | Direct included entitlement and indirect classification writes. | ORM transactions. | O-first (`201`, `243`, `257`), then garage state/reconciliation. | User's entire selected live-bike population. | **CONFIRMED IN SOURCE**; callers are not pure reads. |
| AI context access/scanner and credit helper (`artifacts/api-server/src/routes/ai.ts:118-128`; `artifacts/api-server/src/lib/scannerAccess.ts:7-29`; `artifacts/api-server/src/lib/aiCredits.ts:129-154,290-405`) | Indirect classification and direct credit/account/operation/ledger changes; scanner used by extraction/finalization/commit. | Caller-supplied transaction except contextual lookup opens its own. | Scanner O before access/epoch; credit ensure/reserve/increase/commit/refund acquire O. | Supplied account/bike/epoch; unknown callers not self-certifying. | **CONFIRMED IN SOURCE** for shown helpers; independent full caller authority **PARTIAL**. |
| Distributed sensitive-endpoint limiter (`artifacts/api-server/src/middlewares/rateLimit.ts:128-159`; `artifacts/api-server/src/app.ts:214-219`) | Direct raw SQL rate-window insert/upsert; occasional detached cleanup DELETE, even before bike guard. | Standalone Pool statements, not owner transaction. | No O; runs before guard by design. | Rate key, not access-population owner scope. No new Health lock proposed. | **CONFIRMED IN SOURCE**; authority classification **UNRESOLVED**. |
| Admin authentication/respond helpers (`artifacts/api-server/src/routes/admin.ts:40-84,156-172,191-193`) | Direct last-auth timestamp, denied/success audit insert on read/write requests. | Standalone writes; last-auth update detached. | No O in shown helpers. | Admin subject; application ADMIN record is not a PostgreSQL role grant. | **CONFIRMED IN SOURCE**; deployment/session authority **UNKNOWN**. |
| Generic mutation delegates (`artifacts/api-server/src/lib/privateHistory.ts:171-198`; `artifacts/api-server/src/lib/syncPrimitives.ts:36-68`) | Direct successful-first ride mileage delegate, resource/claim write delegate, entity/change/audit writes. | Caller-supplied transaction/work callbacks. | No internally enforced O; caller evidence in C1. | Owner scope comes from caller inputs. | **PARTIAL** as stand-alone admission boundaries. |

**Explicit settlement conflict:** the accepted policy is outside-Health explicit
lazy settlement, not eager writer settlement and not Health-triggered repair.
Current `resolveAccessibleMotorcycle → assertGarageBikeAccessible →
reconcileGarageClassifications` still writes assignments/promotions, and the
Health route and middleware still reach it. Locking O first does not make those
access checks nonmutating. These statements describe the current conflict, not
permission to patch it or a claim a dedicated compliant settlement operation
has been installed. Its final contract/activation evidence remains unresolved.

### C3. Background, startup, recovery and cleanup jobs

Startup schedules the following workers, including immediate invocations:
`artifacts/api-server/src/index.ts:32-95`. Source scheduling is not evidence of
deployed replica count, actual activation or old-worker termination.

| Finding / entry point / evidence | Affected entities; mutation mode | Transaction boundary | Current O / before effects | All affected owners coordinated? | Status |
|---|---|---|---|---|---|
| Motorcycle trash retention: startup/hourly plus garage list/trash (`artifacts/api-server/src/index.ts:32-40,60-62`; `artifacts/api-server/src/routes/garage.ts:156-213,266-267,443-445`) | Direct deleted root/children, Health/category/component/private-history cleanup, source detachment and private-object job enqueue. | Detached candidate SELECT; per-candidate ORM transaction rechecks/locks deleted root and sets cleanup flags. | No O in purge transaction. Delete predicate excludes live roots; not an established live-membership bypass. | Candidate owner predicate, no O acquisition; historical and reference side effects separate. | **CONFIRMED IN SOURCE** for non-O path; contract exception/protection **PARTIAL**. |
| Saved ride trash startup/hourly (`artifacts/api-server/src/index.ts:42-48,63-65`; `artifacts/api-server/src/routes/ride.ts:565-618`) | Direct deleted ride removal, retained sync payload and receipt location redaction. | Candidate SELECT outside per-ride ORM transaction; deleted ride `FOR UPDATE`, then receipt/payload mutation/delete. | No O in this worker. | Receipt updates can include returned owner/op pairs; no corresponding all-owner O set. | **CONFIRMED IN SOURCE**; required admission treatment **UNRESOLVED**. |
| Expired ride discard startup/one-second recovery (`artifacts/api-server/src/index.ts:92-95`; `artifacts/api-server/src/routes/ride.ts:522-553`) | Direct STOPPING→DISCARDED session/trash timestamps and audit. | One ORM transaction for selected batch; conditional update claims each row. | No O in worker. Inline command finalization uses parent command transaction (`artifacts/api-server/src/routes/ride.ts:502-519`). | Owner filters/conditional claims, not O locking all batch owners. | **CONFIRMED IN SOURCE**; conditional claim is not owner-state O participation. |
| AI media cleanup startup/five-minute (`artifacts/api-server/src/index.ts:51-58,66-68`; `artifacts/api-server/src/lib/aiMediaCleanup.ts:7-40`) | Direct cleanup-status/attempt/retry metadata; indirect provider object deletion through `cleanupObject`. | Candidate read and standalone status writes; object cleanup opens separate transaction (C2). | Status writes have no O; provider cleanup coordinates tracked surviving owners separately. | Row user is not proof all reference owners are known. | **PARTIAL**; mixed boundaries must not be flattened into one O-first job. |
| Private-object cleanup startup/minute (`artifacts/api-server/src/index.ts:70-84`; `artifacts/api-server/src/lib/privateObjectCleanup.ts:34-66,78-189`) | Direct job enqueue/claim/update; reference SELECTs; provider deletion and terminal/retry bookkeeping. | Enqueue in caller transaction; worker atomic SKIP LOCKED claim statement, reference statements, `cleanupObject` transaction, separate result update. | Claim/result bookkeeping no O; default deletion calls tracked-owner cleanup helper. Existing cleanup lease is not a proposed Health permission lease. | `owner_scope` metadata/tracked surviving owners; not authoritative owner/issuer completeness. | **PARTIAL**; unknown reference checks fail closed locally, not global writer enforcement. |
| Abandoned credit recovery startup/minute (`artifacts/api-server/src/index.ts:85-91`; `artifacts/api-server/src/lib/creditRecovery.ts:7-24`) | Direct refund/account/ledger and proposal EXPIRED update. | Detached candidate SELECT; one ORM transaction per candidate. | O-first (`16`) before refund/proposal effects; refund helper also acquires O. | Candidate account owner; proposals tied to refunded operation. | **CONFIRMED IN SOURCE**; no Health credit/proposal dependency authorized. |

These jobs contain existing bounded retry/lease/cleanup behavior. Recording it
does not authorize new Health retries, admission TTLs or coordination resources.

### C4. Catalog, administrative and import paths

Owner-only O is not assumed to cover a shared catalog. The Health maintenance
loader selects matching source/version/fact predicates, not a mandatory
configuration-to-source membership link:
`artifacts/api-server/src/routes/maintenance.ts:71-134`.
A new independently parented matching source/version/fact can change that
population; locking only existing configuration or fact rows is not proof
against absent matching rows. This is a source protection obligation, not a
selected catalog lock protocol.

| Finding / entry point / evidence | Affected entities; direct or indirect | Transaction boundary | Current O / before effects | All affected owners coordinated? | Status |
|---|---|---|---|---|---|
| Knowledge profile create/status/link-source (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:262-384`) | Direct configuration/profile/status/source-link, receipt/audit writes. | Per-command ORM transaction; receipt `claim/saveClaim` (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:133-145`). | No O acquisition in shown ingestion transactions or receipt helper. | Operator ID is not every owner whose catalog context could change. | **CONFIRMED IN SOURCE**; required catalog participation **UNRESOLVED**. |
| Knowledge source create (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:465-487`) | Direct applicability/provenance/source, optional motorcycle link, receipt/audit. | ORM transaction; optional bike validation before insert. | No O in source transaction. | Motorcycle owner not locked by that validation; motorcycle link is optional. | **CONFIRMED IN SOURCE**; predicate/owner admission obligation **UNRESOLVED**. |
| Source version create (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:490-531`) | Direct version/checksum/status metadata, receipt/audit. | ORM transaction. | No O in shown transaction. | Shared source may affect multiple owners; no all-owner census. | **CONFIRMED IN SOURCE**. |
| Source/version lifecycle, metadata and verification PATCH (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:537-620`) | Direct applicability/status/provenance/verification affecting matching population or evidence. | Separate metadata/lifecycle and verification ORM transactions (`568`, `606`). | No O in shown transactions. | Shared applicability population not coordinated by O. | **CONFIRMED IN SOURCE**; enforcement rule **UNRESOLVED**. |
| Chunk/fact create (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:625-718`) | Direct extracted chunks/facts/applicability/evidence and receipt/audit. | ORM transaction (`638`). | No O in shown ingestion callback. | No complete affected-bike-owner set declared. | **CONFIRMED IN SOURCE**. |
| Conflict create/status PATCH (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:724-789`) | Direct evidence-conflict membership/status plus receipt/audit. | ORM transactions (`730`, `776`). | No O in shown callbacks. | Both facts validated, not all consumers' O rows locked. | **CONFIRMED IN SOURCE**. |
| Admin configuration POST/status PATCH/profile-status PATCH (`artifacts/api-server/src/routes/admin.ts:596-644`) | Direct configuration growth/support and profile verification state; audit separate. | Standalone ORM writes plus later audit; not one joint mutation/audit transaction in these handlers. | No O in shown statements. | Admin database-backed application principal, not owner population or PG role. | **CONFIRMED IN SOURCE**; deployment role authority **UNKNOWN**. |
| Catalog request POST (`artifacts/api-server/src/routes/motorcycleCatalog.ts:50-83`) | Direct user catalog-request insertion, not immediate verified catalog promotion. | Standalone ORM insert. | No O in insertion. | Requesting user; no owner/catalog admission rule inferred. | **CONFIRMED IN SOURCE**; scope treatment **UNRESOLVED**. |
| vPIC import command/helper (`artifacts/api-server/package.json:6-14`; `artifacts/api-server/src/lib/vpicCatalogImporter.ts:130-180,184-264,316-324`) | Direct source/run/task state and configuration/spec/image/source-link creation/upsert. | Source/run/task statements plus per-task ORM transactions; external fetching between phases. | No O in shown importer mutations. | Shared catalog, no affected-owner locking set. | **CONFIRMED IN SOURCE** as runnable source; deployed/old invocation **UNKNOWN**. No command executed. |
| vPIC replace-supported-catalog branch (`artifacts/api-server/src/lib/vpicCatalogImporter.ts:265-306`) | Direct retirement and conditional unreferenced configuration DELETE. | Separate ORM transaction after completed import. | No O; explicit reference predicates, not owner/canonical-population admission proof. | Global catalog consumers not enumerated. | **CONFIRMED IN SOURCE** as optional branch; activation **UNKNOWN**. |
| Account migration/import POST (`artifacts/api-server/src/routes/account.ts:218-236,273-429`) | Direct identity/membership/classification, legacy mapping, mileage/attachments, schedules/records/rides; no legacy part→verified component inference. | One ORM transaction. | Initializes/locks O (`234-236`) before imported domain writes; capacity/identity helpers later. | Import user and owned targets; source actor's PG role unknown. | **CONFIRMED IN SOURCE** for located import path. |
| Development mock startup/request provisioning (`artifacts/api-server/src/app.ts:214-219`; `artifacts/api-server/src/lib/developmentMockAuth.ts:8-40`) | Direct U/O and mock credit establishment. | ORM transaction before routing, development/nondeployed guard. | U then O insert; credit helper supplies later coordination, not existing-O-only bootstrap. | Fixed mock account; deployed exclusion is a source condition, not an observed deployment fact. | **CONFIRMED IN SOURCE**; actual activation **UNKNOWN**. |
| Simulator registration CLI (`artifacts/api-server/package.json:13-14`; `artifacts/api-server/src/scripts/registerSimulatorMotorcycle.ts:4-25,58-119`) | Developer command invokes existing API delete/permanent-delete/create flows; DB imports/read discovery and synthetic test ingress. | No one outer writer transaction; API operations have C1 boundaries. | Delegated API domain coordination, not independently privileged source write assumed from imports alone. | Selected account; development-only guard/confirmation; runtime exclusion unverified. | **PARTIAL**; not evidence of an admitted production legacy issuer. |
| Administrator provisioning CLI (`artifacts/api-server/src/lib/provisionAdmin.ts:4-48`; `artifacts/api-server/package.json:14`) | Direct application admin principal upsert/audit, not PostgreSQL GRANT. | Raw leased client BEGIN → U/admin-principal locks → writes → COMMIT; rollback on error. | No O; explicit U here belongs to this application command, not Health. | Selected user/admin principal; authority to invoke it unspecified by source alone. | **CONFIRMED IN SOURCE**; deployed operator/role authority **UNKNOWN**. |
| Golden-road admin create/PATCH/publication (`artifacts/api-server/src/routes/admin.ts:670-736`) | Direct road/geometry/publication evidence and admin audit. | `goldenMutation` ORM transaction; raw SQL domain writes. | No O in shown transaction. | Shared road data, not a motorcycle owner set. No Health lock requirement inferred. | **CONFIRMED IN SOURCE**; admission scope disposition **UNRESOLVED**. |

### C5. Ownership transfer, credentials and account deletion

| Finding / entry point / evidence | Affected entities; direct or indirect | Transaction boundary | Current O / before effects | All affected owners coordinated? | Status |
|---|---|---|---|---|---|
| Transfer credential create/QR prepare, GET expiry, revoke (`artifacts/api-server/src/routes/ownership.ts:239-352`) | Direct credential insert/revoke/expire, receipt/audit and indirect classification. GET is a mutation candidate. | ORM transactions; credential/bike row locks after O/access. | Issuer O-first (`240`, `291`, `333`). | Credential issuer/current owner only; recipient not yet a committed membership effect. | **CONFIRMED IN SOURCE**. |
| Ownership read (`artifacts/api-server/src/routes/ownership.ts:210-223`) | Indirect classification/owner initialization. | ORM transaction. | O then access (`215-216`). | Current authenticated owner. | **CONFIRMED IN SOURCE**. |
| Transfer validation/preview (`artifacts/api-server/src/routes/ownership.ts:361-406`) | Indirect both-owner classification/capacity; direct credential expiry when observed. | ORM transaction. | Discovers credential, then `lockOwners` at `376` before affected effects. | Both source and recipient; helper sorts/deduplicates IDs (`artifacts/api-server/src/routes/ownership.ts:29-37`). | **CONFIRMED IN SOURCE** for both-owner ordering. |
| Transfer confirmation (`artifacts/api-server/src/routes/ownership.ts:408-533`) | Direct old-epoch retirement/new-epoch insertion, owner/classification change, privacy redaction, component evidence detachment, session cleanup, listing/credential transitions; indirect capacity settlement. | One ORM transaction; historical receipt handling and discovery may precede owner acquisition, domain effects after it. | Both O at `428`; effects at `466-525`; initialization allowed by ordinary helper, not authorized for Health. | Both source/destination O held in sorted/deduplicated order before live membership changes; all admitted external writers still unproven. | **CONFIRMED IN SOURCE** for callback atomic boundary; deployed complete protection **PARTIAL**. |
| Account DELETE (`artifacts/api-server/src/routes/account.ts:466-598`) | Direct child/receipt/O/E/S/M/U removal, identity reservation and cleanup jobs; workshop links detached. | ORM transaction (`511`); post-transaction cleanup separately tracked. | O-first at `516`; retained ownership causes rejection (`519-523`); O removed later (`583`) and U last (`591`). | Account owner for allowed path; cascade/other direct deletions not thereby admitted or fenced. | **CONFIRMED IN SOURCE**; installed cascade/issuer coverage **UNKNOWN**. |

Source all-owner transfer ordering is meaningful but not proof that an
uncoordinated direct first E/S/M insertion or independent actor cannot race it.
Initial O creation and U FK checking must not be described as nonwaiting merely
because no explicit U-exclusive Health lock is used.

### C6. Raw/direct SQL, migration authority and legacy issuers

| Finding / entry point / evidence | Affected entities; direct or indirect | Transaction boundary | Current O / before effects | All affected owners coordinated? | Status |
|---|---|---|---|---|---|
| Raw SQL inside current route callbacks (`artifacts/api-server/src/routes/sync.ts:153-160,320-325,558-600`; `artifacts/api-server/src/routes/ride.ts:143-156,448-456`; `artifacts/api-server/src/routes/garage.ts:890-933`) | Direct receipts, root mileage and domain/privacy effects. | Respective D1 callbacks. | Fresh domain callback O-first; provisional receipt probe separately allowed to abort. | Routed owner. SQL syntax does not create a new issuer or grant authority. | **CONFIRMED IN SOURCE**; privilege enforcement **UNKNOWN**. |
| Standalone Pool/ORM statement escape surface (common access plus C2/C3/C4 examples) | Direct rate counters, admin/audit, catalog and cleanup state; caller can submit SQL within its actual privileges. | Varies; not universally wrapped by D1 or O. | No mandatory O wrapper on shared database exports (`lib/db/src/index.ts:15-16,58-62`). | No enforced all-owner participation proof in the abstraction. | **PARTIAL**; actual deployed executable authority **UNKNOWN**. |
| Drizzle push/push-force/migrate/generate and controlled Phase-2 migration (`lib/db/package.json:7-17`; `scripts/post-merge.sh:1-6`; `lib/db/src/phase2.ts:241-260`) | Schema/DDL/backfill/ledger authority; generate is tooling, not itself evidence of applied database mutation. | Migration runner owns its transactions; Phase-2 uses migration advisory lock. | Migration lock is not owner O participation; do not reuse it as a new Health admission namespace. | No ordinary owner universe declared for maintenance. | **CONFIRMED IN SOURCE** as command surfaces; deployed maintenance issuer/privileges **UNKNOWN**. Completed credential files unchanged. |
| Declared trigger/FK/cascade effects (B) | Integrity checks, component transition setting, purge exceptions, user cascade/removal side effects. | SQL statement/transaction/constraint boundaries, not HTTP middleware coverage. | No universal O-before-effects property follows from declarations. | Cascade owners/functions/trigger order must be separately mapped in installed state. | **PARTIAL** for declared rules; installed execution/bypass ability **UNKNOWN**. |
| Disposable Phase-2 and integration fixtures (`lib/db/src/phase2.ts:15-27,341-354,555-558,604-607`; `artifacts/api-server/src/test/phase1Harness.ts:29-73`; `artifacts/api-server/src/test/replayPresentationDatabase.ts:7-23`) | Direct fixture users/O/M and administrative create/migrate/drop. | Disposable command/fixture boundaries, not ordinary route admission. | Direct fixture writes need not obey route O protocol; guards limit intended test target. | Test scope only; no inference they are live production issuers. | **CONFIRMED IN SOURCE** for fixture purpose; deployment exclusion not tested. No fixture executed/modified. |
| Old API callbacks, independently deployed workers/importers, privileged SQL sessions, external tooling and provider operators | Potential mutations within unknown actual authority; no exhaustive runtime census in repository. | **UNKNOWN** active requests, transactions, versions and termination. | **UNKNOWN**, not assumed cooperative or absent. | **UNKNOWN** affected owners and catalog populations. | **UNKNOWN**. Cannot be omitted, declared excluded or marked protected without independent evidence. |

The existence of source guards, deployment detection or migration credentials
does not prove a privileged issuer absent. Neither the current tables nor the
older inventory are exhaustive live rosters. Test code and review-only candidates
under docs are not counted as installed independent production writers merely
because they contain SQL.

## D. Proposed contract structure — not final policy

**ACCEPTED** below applies only to preserved decisions explicitly supplied by
the owner or existing settled contracts. It does not approve this document or
establish implementation/deployment success. No PostgreSQL role names, grants,
issuer count, lock namespace, enforcement mechanism or exception is selected.

| Field / proposed content | Field status | Evidence boundary / remaining input |
|---|---|---|
| Required issuer identity: non-secret process/service/operator identity, source entry-point lineage, environment and software identity; separate application subject from DB issuer. | **PROVISIONAL** structure; authoritative required roster **UNRESOLVED**. | Source row labels cannot become real issuer identities. Need independent authority for every admitted direct/old/background/maintenance actor; missing actors must not disappear by omission. |
| Permitted database authority: role assignment, allowed mutation scope and prohibited bypass authority per issuer. | **UNRESOLVED** policy; actual assignments/privileges **NOT VERIFIABLE FROM SOURCE**. | Credential-selection separation is not least privilege. No role names or grants invented. Need reviewed policy separately from deployed effective-role/membership/ownership/default/PUBLIC/function authority evidence. |
| Mutation scope: entities, operation types, protected field/predicate effects, direct/indirect calls, trigger/cascade effects and multi-phase transaction ownership. | **PROVISIONAL** structure. | C is a source-derived candidate scope, not completeness proof. Must explicitly disposition adjacent rate-limit/admin/credit/workshop/cleanup paths rather than silently excluding them or making them Health locks. |
| Required O participation for access-population effects, including first insertions and both transfer owners. | **PROVISIONAL** contract requirement; universal enforcement mechanism **UNRESOLVED**. | Located source cooperation does not enforce arbitrary helper/SQL callers. Approval cannot supply missing-row protection, wait-order or installed privilege facts. |
| Transfer owner ordering/atomicity and epochs. | **ACCEPTED** invariant; shown implementation **CONFIRMED IN SOURCE**, deployment qualification separate. | Retain source/destination coordination in sorted, deduplicated order; no target-only replacement or same-ID epoch shortcut (`artifacts/api-server/src/routes/ownership.ts:29-37,415-533`). |
| Lifecycle/missing-O for Health: existing O only, parameterized NOWAIT, missing O rejects; no Health bootstrap/retry or forbidden application resources. | **ACCEPTED**. | Local helper aligns; whole middleware/access chain remains conflict (C2). Ordinary bootstrap/O deletion/recreation and non-Health cleanup exceptions still require explicit per-path lifecycle disposition; do not invent it. |
| Classification settlement timing: explicit/lazy separate non-Health operation; pending Health may return 503. | **ACCEPTED**. | Policy settled; current mutating access paths not silently reinterpreted as compliant. No eager settlement or Health-triggered repair selected. Exact eligible operation/lifecycle coverage and activation remain unresolved. |
| Released-probe/historical replay and terminal outcomes. | **ACCEPTED** invariant, not permission for new replay gates. | Historical receipt match remains terminal; provisional receipt without domain effect must fully roll back before final callback. Preserve route-specific prechecks/errors, UNKNOWN terminal treatment and no automatic retry. Source D1 ordering/disposition is evidence, not native qualification. |
| Legacy-issuer exclusion/termination: identified incompatible old callbacks admission-fenced and old requests/transactions authoritatively terminated before new order authoritative. | **ACCEPTED** obligation; concrete issuer list/control **UNRESOLVED**; actual receipts **NOT VERIFIABLE FROM SOURCE**. | New helper, source list, restarted process assertion or connection-removal request alone cannot prove this. No rollout mechanism designed in Step 1. |
| Deployment role/privilege verification record: separately scoped, non-secret provenance/environment/issuer/role identity and installed effective authority observations. | **PROVISIONAL** record structure; facts **NOT VERIFIABLE FROM SOURCE**. | Requires separately authorized deployed evidence, including grants/inheritance, ownership, direct DML, function/trigger/setting bypass and maintenance/provider authority. No connection/query plan executed or selected here. |
| Coverage/completeness authority and unresolved-state register. | **PROVISIONAL** structure; closure **UNRESOLVED**. | Independent required universe must exist before a future validator could check omissions. A list may not declare itself complete because it validates its own entries. No validator in this step. |

Keep four kinds of evidence separate in the future reviewed structure:

1. **Source observation:** exact path, call chain, transaction/owner order and
   limitations as seen in C.
2. **Owner policy:** accepted invariant or explicitly unresolved decision.
3. **Deployed fact:** independently obtained environment/issuer/role/installed
   schema/admission/termination evidence; currently unavailable.
4. **Qualification result:** separately authorized execution with actual terminal
   outcomes; none produced by this draft.

Declaration, source confirmation and deployment verification are not alternate
spellings of PASS. A deployed-evidence field cannot be filled by an author
asserting source cooperation; UNKNOWN must remain visible.

## E. Explicit gaps: decisions versus deployed facts

### E1. Architectural/authority gaps

- **UNRESOLVED:** who authoritatively defines the required writer universe and
  scope/exceptions independently of the submitted roster. C proves located
  paths, not exhaustive actors.
- **UNRESOLVED:** the enforceable admission boundary for nonparticipating
  direct/legacy writes and the permitted-authority policy per issuer. No
  database-role assignment or enforcement mechanism follows from source
  conventions or separated credential variable names.
- **UNRESOLVED:** per-path O/lifecycle obligations for bootstrap, cleanup,
  cascades, catalog predicates and adjacent non-access mutations. Missing O
  must fail Health; this does not mean all application initialization is
  forbidden or all unrelated mutations must take O.
- **UNRESOLVED:** catalog predicate participation protecting insertion of new
  applicable sources/facts/conflicts and applicability/status changes. Finite
  existing-row locking and C0/C* equality do not themselves exclude mutation
  after final capture; no assumed configuration/source FK fills that gap.
- **CONFLICT / implementation gap, not policy reconsideration:** current Health
  middleware/resolver still initializes/settles indirectly. Explicit separate
  lazy settlement is accepted; nonmutating access parity and eligible settlement
  operation must be addressed only in separately authorized work.
- **UNRESOLVED:** specific old-issuer admission/termination obligations tied to
  actual affected callbacks, without modifying approved D1 historical replay,
  uniqueness, account lifecycle or resource prohibitions.

### E2. Facts not obtainable from this source-only task

| Missing fact | Why source cannot establish it |
|---|---|
| Actual DB login/effective roles and memberships for each runtime/import/maintenance/direct actor | Shared Pool/ORM bindings and application ADMIN/operator checks do not identify deployed PG authority. No credential inspection performed. |
| Effective grants/default/PUBLIC privileges, table/schema ownership, inheritance, function execution, trigger/policy configuration and cleanup-flag authority | Migration declarations are not a readback of installed database behavior or privilege enforcement. Migration head/count is not this verification. |
| Complete live/legacy/provider issuer roster and execution scope | Repository cannot enumerate independent clients, old deployments, external scripts or privileged provider operations. |
| Active old requests/transactions and authoritative completed termination/exclusion | Source update or client removal does not prove backend termination. No deployment/control evidence acquired. |
| Actual installed FK/index/trigger order, cascades, waits and transaction terminal/disposition behavior | Source constraints/order support conditional findings, not native/runtime receipts. No DB suites or services run. |
| Deployed implementation/version, worker activation, configuration and artifact lineage | Runnable source and guards are not deployed-state attestation. |
| Full owner-scoped or catalog-population protection under all admitted writers | Requires the missing universe, selected enforceable boundary and independent evidence, not just observed O calls. |

No conclusion here is a deployed direct-SQL prevention guarantee, least-privilege
qualification, D4 closure, H5 authorization or Health closure. H4 retains
installed-fact/protection requirements; H8/H9 retain execution/environment/native
fact requirements; H11 requires the complete ordinary-writer manifest and
independent issuers. H20 still depends on the original predecessor and inherited
gate dispositions:
`docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:32-58,104-122,144-182,254-273`.

## F. Step 2 only: review inputs and documentary validation

### Next step for Step 2

1. Review C's source findings and explicitly disposition the partial/conflict
   rows. Preserve accepted explicit settlement and all other settled decisions.
2. Identify the authority responsible for defining the independent required
   issuer/path universe, including direct/legacy/maintenance actors; obtain a
   non-secret candidate roster without representing its assertions as facts.
3. Resolve only the provisional/unresolved contract fields in D for review,
   identifying which still require separate deployment evidence. Do not mark
   unavailable facts verified or select later implementation/cutover steps.

Step 2 review is not authorization for a validator, production changes,
connections, role/grant changes, migration, qualification or deployment.

### Files reviewed and evidence method

Reviewed source is the union of explicit path references in B/C and the two
gate/inventory/design records in A/E. It covers router/middleware mounting,
owner/access helpers, direct mutation callbacks, helper delegates, startup
schedulers and workers, catalog/admin/import commands, DB wrappers/transaction
helpers, representative committed schema/migration/trigger declarations and
guarded fixtures. Multi-range references indicate focused source inspection,
not a claim every branch in every referenced file was fully audited.

Additional inspected context: current approved writer/settlement decisions in
`.agents/memory/approved-writer-contracts.md`, with no new decisions inferred
from older historical design proposals. The current owner brief is the
authority for this bounded Step 1 scope and constraints.

Document validation passed: **120 explicit path references, 118 cited references,
61 unique paths, zero missing-path or out-of-range errors**. All A–F sections
were detected. Every explicit repository path and cited line/range was checked
against current file existence/length. This checks reference integrity only, not
claim truth, runtime participation, complete call graphs, privileges or safety.
No application/native tests are required or run for this documentation-only
change. No app import, service start, workflow restart or screenshot is performed
because this task prohibits service connections.

**Only created/changed file:**
`docs/health-v9-writer-admission-contract/DRAFT.md`.
Credential-separation files, runtime source, tests, schema/migrations, permission
settings, deployment settings, other documents and Git state remain untouched.

## Step 2 review — 2026-10-11

**WRITER-PATH AND O-COORDINATION REVIEW · NOT APPROVED · NOT IMPLEMENTED**

Sections A–F above are preserved as the original Step 1 record, including its
then-current validation counts and no-tests statement. This dated addition
records the focused Step 2 source rechecks and the two tests actually executed
in this step. An earlier finding is not newly verified merely because it appears
above. Citations in this addition identify rechecked source; references to C1–C6
identify retained earlier evidence. This is not a complete issuer census,
validator, admission manifest, permission decision or Health closure.

### 2.1. Review interpretation: behavior versus participation obligation

The Step 2 statuses are **CONFIRMED**, **PARTIAL**, **UNKNOWN**, **CONFLICT**.
CONFIRMED means source behavior, not installed protection or policy approval.
A requirement below is scoped to the existing-O cooperating-writer contract:

- **O required for relevant owner effects:** a fresh change to an owner's
  purchased capacity E, subscription availability S, live membership/order/
  classification M, or owner/epoch-dependent domain output must not escape the
  affected-owner serialization being relied upon. First insertions count;
  existing-row locking alone does not cover absent E/S/M rows. For transfers,
  both populations must be coordinated in one transaction, in the existing
  sorted/deduplicated order.
- **Bounded no-O exception:** the approved released receipt probe has no fresh
  domain effect and must terminate before any final callback. A matched
  historical receipt is terminal and does not enter later owner acquisition.
  It is not an exemption for a receipt-bearing mutation generally.
- **No O in source, separate scope:** counter/audit-only or deleted-only
  maintenance effects are not automatically live access-population writes.
  Their existing purpose can explain nonparticipation without approving a
  universal exemption from history, replay, reference or issuer protection.
- **Unresolved protection:** shared catalog applicability, autonomous purges,
  direct issuers, lifecycle/cascade authority and helper callers cannot be
  admitted solely by this review. No new lock or all-owners catalog protocol is
  selected. Health must never acquire the forbidden application resources.

An O requirement for an application writer is not permission for Health to
lock that writer's U, I, receipt, proposal, credit, workshop or outbox resources.
Holding O in an earlier middleware transaction is not holding it in a later
domain transaction. Coordinating fresh writers also does not make the current
detached Health input load fresh.

### 2.2. Newly rechecked source paths and dispositions

The rows group the identified operations that share a proven boundary.
The **owners / transaction** column gives the coordinated scope, not a deployed
all-issuer guarantee. Conflicts are explicit; no automatic settlement caller is
approved just because it is outside Health.

| Path / mutation and newly rechecked evidence | Actual O-before-effects behavior | Owners / transaction | Participation disposition; accepted-decision conflict | Status |
|---|---|---|---|---|
| Motorcycle create: identity reservation, M insertion, classification, epoch and receipt (`artifacts/api-server/src/routes/garage.ts:302-320,422-433`; `artifacts/api-server/src/lib/motorcycleIdentity.ts:29-61`) | Fresh D1 callback takes O before capacity and identity effects. Probe inserts a provisional receipt, then throws before capacity/domain effects; a matching receipt returns from the original callback. Identity helper does not acquire O itself. | Command owner; separate probe and final transaction, with the D1 executor owning termination/disposition. | **O required** for fresh M/epoch effects; **approved probe exception** for receipt-only branch. Capacity helper's implicit settlement is not established as the explicit settlement operation. Do not add a replay ownership gate or change identity retry semantics. | **CONFIRMED** order; settlement eligibility **PARTIAL**. |
| Motorcycle-scoped child ride POST: receipt, ride and mileage (`artifacts/api-server/src/routes/garage.ts:865-865,890-909,940-949`; `artifacts/api-server/src/middlewares/garageAccess.ts:11-40`) | Callback has the same receipt-only probe/fresh O split. However, `/motorcycles/:id/:resource` can first execute the global mutating guard. | Owner in guard transaction, then separate D1 transactions; only the fresh callback's own O protects its domain writes. | **O required** for fresh effects; approved exception is **callback-local**, not proof that the complete HTTP request never previously acquired O or settled classifications. Preserve route-specific preliminary checks. | **CONFIRMED**; explicit-settlement alignment **PARTIAL**. |
| Sync mutate/clear: membership, revisions, mileage, privacy, tombstones, receipts and clearEpoch (`artifacts/api-server/src/routes/sync.ts:153-202,526-534,558-570,601-607`) | Fresh callback establishes/locks O; probe claims receipt then aborts before fresh effects. Mutate retains authority prechecks before receipt decision. Clear probe ends before its domain branch. | Request owner in each final transaction; no global motorcycle guard on `/sync/...`. | **O required** for fresh effects; **approved receipt exception**, not a general no-O sync writer. Existing reconciliation remains an implicit non-Health path (C1); whether it is the eligible explicit operation is not established. | **CONFIRMED** for reviewed split; settlement disposition **PARTIAL**. |
| Sync pull (`artifacts/api-server/src/routes/sync.ts:104-125`) | O helper can initialize O before state/change reads; no classification reconciler in this callback. | One owner transaction. | Lifecycle/epoch read coordination remains; **not a classification writer** in this callback. Confirms Step 1's correction of the older inventory's sync-list reconciliation description. | **CONFIRMED**. |
| Ride state commands versus recovery (`artifacts/api-server/src/routes/ride.ts:115-159,482-490,502-553`) | Fresh state callback takes O before domain branch; probe receipt aborts before branch. Inline discard inherits parent callback; independent expired-discard worker does not take O. `/ride/state` does not match the global motorcycle guard. | Command owner for fresh D1 work; worker batch transaction uses conditional per-session claims. | **O required** for fresh owner-dependent command effects. **Approved probe exception** remains. Worker claim is not O participation; its need for replay/session protection is separate and unresolved, not grounds to add Health session locks. | **CONFIRMED** split; worker admission **PARTIAL**. |
| Global guard, all motorcycle-scoped access (`artifacts/api-server/src/app.ts:214-219`; `artifacts/api-server/src/middlewares/garageAccess.ts:11-40`) | Development provisioning then limiter precede guard. Guard opens its own transaction, ordinary O insert/lock, then resolver. Only health/recalculate is exempted by path regex. Missing bike returns undefined and guard continues; locked throws 423; storage failure returns 503. | Authenticated owner; guard transaction ends before router. | **O required** while this guard still mutates classifications. Health reachability is a **conflict** with no hidden initialization/settlement. Non-Health implicit access settlement cannot be declared explicitly approved. | **CONFLICT** for Health; other caller eligibility **PARTIAL**. |
| Null assignment / permanent promotion / capacity helper (`artifacts/api-server/src/lib/garageAccess.ts:35-53,55-100,103-145,170-182`) | Reconciler reads E/S/all live M and writes null classifications or earliest permanent promotions; no internal O check. Access resolver and capacity/state helpers reach it. State also inserts included entitlement. Ordinary owner helper creates O before locking it. | Caller-supplied owner/transaction; all selected live M, not only target. Helper alone proves no caller coverage. | **O required** for classification effects. Existing OWNED never demoted; temporary Plus is not permanent purchased capacity. **Separate explicit settlement required** by accepted policy; helper invocation alone is not that operation. | **CONFIRMED** mechanism; implicit-settlement alignment **CONFLICT/PARTIAL** by caller, not approved. |
| Health current/categories/explanation/recalculate, snapshot reuse/insertion (`artifacts/api-server/src/routes/healthIntelligence.ts:174-208,269-302`; `artifacts/api-server/src/lib/healthPublicationOwner.ts:14-33`) | Inputs loaded before route transaction. Existing-O NOWAIT then mutating resolver, epoch validation, reuse/insert/category statements. GET additionally reaches guard; recalculation skips guard but not resolver. | Owner/epoch in publication transaction; coalescer outside it. | **Existing O required, no initialization**. Route-local order is not a nonmutating whole-path guarantee; no snapshot formula/fingerprint/version change is proposed here. | **CONFLICT**; detached input protection remains **PARTIAL**. |
| Health history (`artifacts/api-server/src/routes/healthIntelligence.ts:303-349`) | Guard first; handler validates view input, locks existing O and invokes mutating resolver in transaction, then queries bike/epoch/snapshots/categories outside it. | Owner access transaction, then detached SELECTs. | **Existing O required**, but access settlement conflicts. Keeping all history interpretation/epoch scope is necessary; this review does not prove protection after the access transaction ends. | **CONFLICT** for settlement; whole-history protection **PARTIAL**. |
| Billing sync/restore/provider notifications: E/S and purchase/event writes (`artifacts/api-server/src/routes/billing.ts:136-185,286-301,323-360`) | Provider verification/discovery precedes write transaction; beneficiary O acquired before applying first inserts/upserts/status/period changes. No target-only E/S row-lock substitute. | Verified/resolved beneficiary owner; provider writes in one local transaction. | **O required**, including empty E/S populations. Provider verification is not a DB-issuer grant. Shared catalog/other-owner protection not inferred. | **CONFIRMED** local participation; runtime roster **UNKNOWN**. |
| Billing reads: included entitlement, classification and permanent promotion (`artifacts/api-server/src/routes/billing.ts:197-216,238-264`; `artifacts/api-server/src/lib/garageAccess.ts:132-145`) | State/entitlements/garage-access callbacks take O before state/reconciler calls; HTTP GET is not read-only. | Account owner transaction and complete selected live M. | **O required** while classification writes remain. A billing GET does not become explicit lazy settlement merely because it is non-Health. Whether an existing operation is eligible must be decided without introducing eager promotion on capacity fluctuation. | **CONFIRMED** effects/order; explicit-operation eligibility **PARTIAL**. |
| Ownership preview/confirmation (`artifacts/api-server/src/routes/ownership.ts:29-37,367-396,415-525`) | Receipt/discovery can precede owner acquisition; current mutation decisions are rechecked after both O locks. Helper sorts/deduplicates owner IDs before acquiring. Confirmation rechecks credential, changes owner/epoch, classification and privacy in one transaction. | Source and recipient in same transaction; both owner populations affected. | **Both O required** before relevant effects; current order must be preserved. Earlier historical replay is not a fresh membership writer. Capacity/access calls remain settlement callers, not an approved explicit settlement endpoint by inference. | **CONFIRMED** ownership/order; settlement eligibility **PARTIAL**. |
| Account deletion, bootstrap and migration/import (`artifacts/api-server/src/routes/account.ts:96-117,231-236,511-523,578-593`) | Allowed deletion O-first, retained-ownership rejection before destructive domain cleanup; O removal later, U last. Bootstrap inserts/upserts U and inserts O; import establishes/locks O before imported domain work. | Account owner; respective independent transactions. Retained ownership blocks deletion even if roots are soft-deleted. | **O required** for deletion/import effects; bootstrap has distinct new-O lifecycle, not a Health exception. Source bootstrap is not proof of approved clean C2/C3 recreation/cutover; no restored history/authority allowed. | **CONFIRMED** located order; lifecycle/admission proof **PARTIAL**. |
| Maintenance complete and manual history append/correction (`artifacts/api-server/src/routes/maintenance.ts:348-375,392-406`; `artifacts/api-server/src/routes/history.ts:334-342,365-385`) | O then mutating access; completion optionally locks workshop/credential before bike and record/receipt work. History takes O before bike/events/audit/sync. | Authenticated owner/bike within each transaction; shared workshop authority separate. | **O required** for owned domain/input writes and any reconciliation. Do not generalize D1 receipt exemption to these dedicated writers or move their authorization precedence. **Health workshop acquisition remains forbidden**. | **CONFIRMED** located order; implicit settlement eligibility **PARTIAL**. |
| Component read/write boundary (`artifacts/api-server/src/routes/components.ts:128-160`) | Read helper O→resolver→epoch; write helper O→resolver→bike→epoch locks. Thus component reads can indirectly settle classifications. | Current owner/current epoch; read access transaction need not cover later reads (C2). | **O required** while indirect writes remain and for fresh lifecycle effect boundary. Replacement affects both instances under one owner, not two owner populations. Callers/operations remain as C1; this recheck is the common helper, not new exhaustive branch qualification. | **CONFIRMED** helper; complete caller/enforcement protection **PARTIAL**. |
| Passport/share, sale listing and attachment access (`artifacts/api-server/src/routes/passport.ts:299-314,484-491`; `artifacts/api-server/src/routes/saleListing.ts:350-376`; `artifacts/api-server/src/routes/storage.ts:17-26,83-110`) | Local access paths take O then resolver, including public share/listing after owner discovery. Ordinary private attachment access also goes through owned access; global regex is not their only protection. | Resolved owner in local transaction; public discovery before transaction is not itself authorization. | **O required** while resolver mutates; public/GET status is not an exemption. Explicit lazy settlement caller eligibility remains unestablished. Full share/write variants retained in C1/C2, not all newly exercised. | **CONFIRMED** shown common paths; whole-family protection **PARTIAL**. |
| AI context/scanner and explicitly confirmed receipt commit (`artifacts/api-server/src/routes/ai.ts:118-128,691-703`; `artifacts/api-server/src/lib/scannerAccess.ts:7-29`; `artifacts/api-server/src/routes/aiReceipt.ts:227-251`) | O before scanner access/proposal/bike/confirmed maintenance and credit finalization. Scanner reaches mutating resolver; ordinary conversation context can also settle. | Account/bike/captured current epoch in transaction; inference phases are separate (C1). | **O required** for owner-dependent confirmed records/indirect classification. AI is **not universally read-only**. Its proposal/credit locks remain application-only and must not become Health resources. | **CONFIRMED** shown phases; full provider/process activation **UNKNOWN**. |
| AI credits and abandoned-credit recovery (`artifacts/api-server/src/lib/aiCredits.ts:129-141,299-312,340-364,384-405`; `artifacts/api-server/src/lib/creditRecovery.ts:7-24`) | Credit helpers acquire O; recovery per candidate O→refund→proposal expiry. | Account in caller transaction or per-candidate worker transaction. | Retain existing O cooperation; credit/proposal writes are not automatically E/S/M changes. No independent reason here to make Health acquire credit/proposal resources or rewrite credit semantics. | **CONFIRMED** shown order; admission/exemption classification **PARTIAL**. |
| Catalog/knowledge source/version/fact/conflict and admin/import writers (`artifacts/api-server/src/routes/manufacturerKnowledge.ts:133-145,472-485,568-574,606-618,638-651,730-744,776-786`; `artifacts/api-server/src/routes/admin.ts:596-644`; `artifacts/api-server/src/lib/vpicCatalogImporter.ts:136-177,195-199,259-306`) | No local O in reviewed catalog mutations. Knowledge claims are normal transactional receipt writes, **not D1 released probes**. Admin catalog writes/audits can be separate statements; importer has standalone source/task/run and per-task/retirement transactions. Optional source motorcycle link is not mandatory scope. | Operator/admin/importer subject, not all catalog consumers' owner populations. | **Protection decision unresolved**. Health loader matches configuration dimensions and source/version/fact/conflict predicates (`artifacts/api-server/src/routes/maintenance.ts:71-134`), so existing-owner O does not cover shared predicate insertion. Do not invent an all-owner or catalog lock. | **CONFIRMED** reviewed source nonparticipation; adequate mechanism **PARTIAL**, architectural choice unresolved. |
| Catalog request, admin authorization/audit/provisioning and workshop commands (`artifacts/api-server/src/routes/motorcycleCatalog.ts:50-83`; `artifacts/api-server/src/routes/admin.ts:40-84`; `artifacts/api-server/src/lib/provisionAdmin.ts:10-48`; `artifacts/api-server/src/routes/workshops.ts:97-164`) | No local O for request/admin-only/workshop mutations. Admin timestamp is detached; provisioning locks U/admin principal, not a PG GRANT. Workshop QR paths lock workshop then credential. | Applicant/admin/workshop actor, not a declared owner-population transaction. | **Separate-scope nonparticipation**, not automatically a missing E/S/M lock. Workshop evidence can affect future completions, so full dependency/admission exemption still unresolved. Health must not solve it by acquiring workshop/U. Golden-road writes and CLI details remain older C4 evidence. | **CONFIRMED** shown non-O behavior; admitted authority **PARTIAL/UNKNOWN**. |
| Motorcycle trash purge: startup and garage list/trash (`artifacts/api-server/src/index.ts:32-40,60-62`; `artifacts/api-server/src/routes/garage.ts:156-175,189-214,266-267,443-445`) | Worker per-candidate transaction locks **already deleted** root, sets cleanup flags, enqueues jobs and deletes children/root without O. A caller's later list O is not retroactive protection. | Deleted candidate owner predicate, no owner lock. | **Not a live-membership violation on this source predicate**. History/snapshot/component/catalog detachment and restore/purge arbitration are separate unresolved protection obligations; no broad cleanup exemption approved. | **CONFIRMED** deleted-only/non-O path; historical protection **PARTIAL**. |
| Ride trash retention/privacy redaction (`artifacts/api-server/src/index.ts:42-48,63-65`; `artifacts/api-server/src/routes/ride.ts:565-618`) | Per-candidate deleted ride lock then retained sync/receipt location redaction/removal; no O. | Deleted ride transaction; receipt owner/op rows can extend beyond a simplistic candidate owner assumption. | **Not an M live-member writer**. Receipt/history/privacy coordination remains unresolved; conditional deletion does not prove all-owner/issuer participation. | **CONFIRMED** local non-O; broader protection **PARTIAL**. |
| AI media/private-object cleanup and inline cleanup status (`artifacts/api-server/src/index.ts:51-58,66-84`; `artifacts/api-server/src/lib/aiMediaCleanup.ts:7-40`; `artifacts/api-server/src/lib/privateObjectCleanup.ts:78-99,136-184`; `artifacts/api-server/src/routes/aiMedia.ts:253-260,411-425`; `artifacts/api-server/src/routes/storage.ts:131-156`) | Claim/status/retry/result bookkeeping is standalone/non-O; object deletion delegates to its own transaction that sorts tracked owners, skips absent U and takes O before reference/provider deletion. Status writes after deletion are outside it. | Only tracked surviving reference owners coordinated; no one enclosing worker/request transaction. | Preserve this split; **O required for the tracked reference-consumer boundary**, bookkeeping not thereby all-owner protected. Untracked actors/reference completeness and cross-system atomicity remain unresolved. Existing cleanup leases/retries are not new Health coordination/retry authority. | **CONFIRMED** boundary split; complete references/issuer exclusion **PARTIAL**. |
| Sensitive-endpoint distributed counter (`artifacts/api-server/src/middlewares/rateLimit.ts:128-159`; `artifacts/api-server/src/app.ts:214-219`) | Standalone raw counter upsert/detached cleanup before owner guard, intentionally consuming budget even for denied attempts. | Rate key / independent statements, no O. | **Intentional separate-scope no-O behavior**, not E/S/M mutation. Preserve limiter ordering/fail-closed handling; no Health rate-counter lock introduced. Privileges/issuer scope still require independent evidence. | **CONFIRMED** source intent and nonparticipation. |
| Raw SQL/fixtures/direct and legacy actors (`lib/db/src/index.ts:58-62`; `lib/db/migrations/0001_sync_foundation.sql:3-11,27-31`; `lib/db/migrations/0018_phase14_billing.sql:84-103`) | Shared ORM/D1 exports do not impose mandatory O; declared E/S/O FKs target U, not an O-possession capability. SQL inside coordinated callbacks retains their boundary; direct fixtures/maintenance commands are distinct C6 source surfaces. | Actual independent actors, privileges, active transactions and owner sets unknown. | A direct issuer with valid E/S insert authority **would need admitted participation** for O to exclude first insertions. No such authority/cooperation/absence is verified. Old incompatible callbacks must still be authoritatively fenced/terminated. Fixture/import command existence is not production activation. | **CONFIRMED** bounded declarations; live/direct/legacy roster **UNKNOWN**. |

For remaining individual C1/C2/C4/C6 rows, their Step 1 effects, transaction,
owner order and status remain **older evidence**, not additional freshly
executed coverage. The dispositions above apply to their identified common
mutation/access boundaries, not uninspected independent call paths. In
particular, helpers accepting `tx` do not establish caller O possession;
discovering additional callers or installed implicit dependencies can invalidate
the conditional source conclusion. **All writers have not been found.**

### 2.3. Exact Health settlement conflict and smallest change boundary

#### Current chains — newly verified

```text
GET /api/motorcycles/:id/health
GET /api/motorcycles/:id/health/categories
GET /api/motorcycles/:id/health/explanation
GET /api/motorcycles/:id/health/history
  app: development provisioning → distributed limiter → garage guard → router
  garage guard:
    own transaction → lockGarageOwner [INSERT O; lock O]
    → resolveAccessibleMotorcycle → assertGarageBikeAccessible
    → reconcileGarageClassifications [E, S, all live ordered M;
       null assignment; permanent-capacity promotion]
    → commit guard transaction → next()

current/categories/explanation handlers:
  handleCurrent → calculateAndPersist/coalescer
  → loadCalculation outside publication transaction
  → publication transaction → lockExistingHealthOwner [existing O NOWAIT]
  → same mutating resolver chain → epoch check → snapshot reuse/insert/categories

POST /api/motorcycles/:id/health/recalculate:
  guard's recalculation-path exemption → explicit rate reservation/handleCurrent
  → same calculation/publication transaction and mutating resolver chain

history handler:
  view-input validation → access transaction
  → lockExistingHealthOwner → same mutating resolver chain
  → transaction ends → detached bike/epoch/snapshot/category reads
```

Evidence: global mounting and route-specific exemptions at
`artifacts/api-server/src/app.ts:214-219`,
`artifacts/api-server/src/middlewares/garageAccess.ts:11-40`;
router placement at `artifacts/api-server/src/routes/index.ts:43-61`;
handler/coalescer/publication at
`artifacts/api-server/src/routes/healthIntelligence.ts:174-225,269-349`;
mutating chain at `artifacts/api-server/src/lib/garageAccess.ts:55-129`.

Thus **changing only the O insert, or only middleware, cannot stop settlement**.
Exempting every Health path and leaving route resolver calls is still mutating.
Changing the shared resolver globally would change many non-Health consumers
(2.2/C2); it is not the smallest Health-only repair.

#### Smallest source-level boundary — proposal, not implemented

The minimum Health-facing edit surface is the shared access boundary in
`artifacts/api-server/src/lib/garageAccess.ts`, the Health dispatch branch of
`artifacts/api-server/src/middlewares/garageAccess.ts`, and both current/history
call sites in `artifacts/api-server/src/routes/healthIntelligence.ts`.
The existing `artifacts/api-server/src/lib/healthAccessDecision.ts:1-83` can
provide the **pure decision portion**, not protection/authorization by itself.
`artifacts/api-server/src/lib/healthPublicationOwner.ts:14-33` supplies the
already existing-only lock; it must not acquire initialization or retry duties.

A proposed Health-specific boundary would read the full owner-scoped E/S/M
observation without inserts, assignments, promotions, entitlement initialization,
cleanup or application-writer locks, then distinguish:

| Observation | Required preserved handling, not a current implementation claim |
|---|---|
| Valid settled population, target missing/deleted/other-owner | Keep missing-resource/non-disclosure behavior. Resolver currently returns missing before reconciliation; global guard continues for undefined and handler ultimately returns 404. Do not turn another owner's ID into entitlement evidence. |
| Valid settled population, target accessible | Keep the existing predicate and ownership-epoch validation. No authorization based merely on a stored OWNED label or target-only observation. |
| Valid settled population, target locked | Preserve 423 / `GARAGE_MOTORCYCLE_LOCKED`; do not treat pending promotion as an established denial or allow. |
| Null classification or permanent promotion pending anywhere in relevant live population | No virtual assignment/promotion, no Health settlement or automatic retry. Return pending/unavailable 503 under the **already accepted** explicit-settlement policy, not invented locked/allowed semantics. |
| Invalid/incomplete observation, missing/contended O or uncertain protection | No decision/authority, no fallback to old snapshot to bypass access. Missing/contended route-local O currently fails to 503; complete capture/protection and termination still require separate design/evidence. |

Preserve exact source predicates: E sums ACTIVE `purchased_garage_slots`
quantities without a `valid_until` filter; S uses **any** granting subscription
from ACTIVE/GRACE_PERIOD/PAST_DUE/CANCELED with strict period-end `> evaluation
time`; M is complete nondeleted owner population in database
`created_at ASC, id ASC` order. Capacity is max(permanent `1 + purchased`, Plus
five); ordering is not OWNED-first. Existing OWNED is never demoted; Plus alone
does not justify durable promotion
(`artifacts/api-server/src/lib/garageAccess.ts:3-3,35-106`;
`artifacts/api-server/src/lib/healthAccessDecision.ts:1-83`).

The existing evaluator reports reconciliation required for null classification
or permanent promotion, and missing before reconciliation; it reads no clock,
SQL or locks. It is **unwired** and assumes supplied complete/ordered observations.
Its test parity domain is settled valid observations only. Do not inline
virtual legacy reconciliation and then label the Health boundary read-only.

**Middleware parity is a required part of this boundary, not a blanket bypass.**
For GETs the present guard can reject locked access before configuration/query
validation and explicit route calculation logic. Simply moving its decision
after detached loaders could change error/authorization precedence. A
Health-specific nonmutating guard at the existing location plus protected
route-local rechecks is a concrete candidate; collapsing these into one
operation needs an explicit parity proof, not inference. Retain auth/limiter
mounting, missing-resource non-disclosure, current recalculation coalescing and
rate behavior. The accepted pending-503 change is intentional; settled allow/
deny semantics must not silently change. Development mock provisioning is
also before the guard; its activation/exclusion cannot be certified here.

This is the smallest **settlement** boundary, not a complete freshness/history/
admission fix: the input load still precedes publication O, history releases
its access transaction before reads, time can expire, shared catalog predicate
writers are not O-covered, and deployed direct issuers are unknown. O and
pure-evaluator tests do not discharge those obligations.

### 2.4. Three evidence categories — kept separate

**A. Source-proven behavior (CONFIRMED/CONFLICT).** The chains/order/side effects
in 2.2–2.3 and the observed absence of local O in the reviewed statements are
source facts. The explicit Health mutation conflict is supported. Receipt
probes are deliberately limited; middleware and route transactions are distinct.
Source jobs can mutate without O while excluding live M or touching replay/
privacy/reference state. None is a native concurrency result.

**B. Architectural choices still needing a decision (UNRESOLVED).**

- The enforceable admission boundary and authoritative issuer universe,
  including first insertions, direct helpers/SQL, lifecycle, cascades and old
  callbacks. Source participation is conditional, not universal enforcement.
- The complete protected nonmutating observation/time/epoch/terminal contract
  used by Health middleware/publication/history. A pure function is not this
  contract; target locks and final fingerprint equality do not solve phantoms.
- Which separate explicit non-Health operation is eligible to settle, how other
  implicit non-Health access/capacity callers stop doing so, and its lifecycle/
  compatibility scope. **Lazy/outside-Health/pending-503 is settled**, not a
  choice to revisit; eager writer/temporary-capacity settlement is not selected.
- Catalog predicate insertion/change protection and reviewed no-O worker/
  administrative scope exceptions. No new coordination resource is inferred.
- Exact approved edit/activation boundaries and incompatible legacy-issuer
  disposition. Step 4 candidates below do not supply H5 implementation approval.

**C. Deployed-environment facts (UNKNOWN / NOT VERIFIABLE FROM SOURCE).**
Actual issuer/role roster, grants/inheritance/default/PUBLIC/ownership/function/
cleanup-flag authority, installed constraints/trigger order/implicit waits,
process versions/activation, all reference owners and authoritative old-request/
transaction exclusion/termination remain unavailable. No database, AWS or
external service was contacted and no credentials were inspected. Source
declarations of U FKs do not prove any real actor can bypass O; they demonstrate
why O-possession enforcement does not follow from those declarations.

### 2.5. Minimum concrete Step 4 slices — candidates only

Step numbers here belong to this six-step brief, **not H-package renumbering**.
The original H0–H20 dependencies/evidence requirements remain unchanged. Each
slice needs the earlier design/authority decisions and explicit implementation
authorization before code changes; no slice is implemented or released here.

| Candidate slice / affected production files | Intended bounded behavior | Test that would demonstrate the bounded behavior / current gap |
|---|---|---|
| **Health nonmutating access observation/decision seam:** `artifacts/api-server/src/lib/garageAccess.ts`; consume but preserve pure `artifacts/api-server/src/lib/healthAccessDecision.ts` and existing-only `artifacts/api-server/src/lib/healthPublicationOwner.ts`. | Separate Health observation from ordinary mutating access/state/capacity helpers. Owner/live E/S/M filters and supplied order/time preserved; report missing/allowed/locked/pending/invalid without any initialization or settlement. Full protection/caller authority remains a prerequisite, not supplied by O alone. | Existing `artifacts/api-server/src/test/healthAccessDecision.test.ts` proves settled parity/no virtual settlement against real reconciler using fake ORM. Future **new boundary test**, not created: record all ORM/raw commands; fail on O/E insertion, UPDATE/DELETE/reconciliation calls; exercise complete population/order, missing target before pending, null/promotion, expiry equality, multiple S, downgrade, missing O. Database-free checks prove mapped commands/decisions only, not actual phantom exclusion. |
| **Health-specific global dispatch:** `artifacts/api-server/src/middlewares/garageAccess.ts`; retain mounting in `artifacts/api-server/src/app.ts` rather than weakening general guard. | Ensure all actual Health GET routes reach nonmutating access and cannot invoke ordinary O initialization/reconciliation. Preserve authenticated/limiter ordering, settled 423/non-disclosure and current recalculation exemption/coalescing behavior; no broad route bypass. | Future database-free **mounted middleware/route test**, not present in the executed suites: use real guard and resolver logic with fake DB; distinguish preliminary/route transactions, GET/categories/explanation/history/recalculate, owner/missing/locked/pending; assert no O insert or classification updates, correct error precedence, and limiter before denial. Existing route-local mocked tests are insufficient for this slice. |
| **Both Health resolver sites:** `artifacts/api-server/src/routes/healthIntelligence.ts`; use existing `artifacts/api-server/src/lib/healthPublicationOwner.ts` and the new nonmutating seam. | Replace current/history mutating access calls with protected nonmutating outcomes; explicit pending 503 without settlement, fallback or retry. Retain epoch guard, settled outcomes, rate/coalescing, V9 output/identity/history. Do not claim this alone fixes detached input/history protection. | Extend existing `artifacts/api-server/src/test/healthPublicationOwner.test.ts` only in authorized implementation: real nonmutating seam instead of stub, current/recalculate/history/GET variants, missing/contended O, pending, transferred/deleted epoch, settled 423/404 and zero settlement effects; retain exact existing-O query. Separate authorized native tests still needed for freshness/terminal/history guarantees. |
| **Separate explicit settlement / implicit-caller compatibility:** mutation kernel `artifacts/api-server/src/lib/garageAccess.ts`; eligible entry point **UNRESOLVED**, with identified existing entry-point files `artifacts/api-server/src/routes/garage.ts`, `artifacts/api-server/src/routes/billing.ts`, `artifacts/api-server/src/routes/ownership.ts`, `artifacts/api-server/src/routes/sync.ts` containing access/capacity calls. | Existing caller semantics and distinct birth/restore/transfer classification effects must be dispositioned before moving settlement. Add/use only the separately approved explicit non-Health operation; lazy timing unchanged. Do not invent its endpoint, make billing notifications eagerly promote, or globally alter shared resolver behavior. This slice is **blocked**, not fully specified by source. | Future fake-transaction test: Health pending returns 503 without write; explicit settlement alone writes deterministic classifications under affected O; Health afterward is evaluated independently; no demotion/no durable promotion from Plus fluctuation. Birth/restore/transfer capacity/replay compatibility separately checked. Existing pure evaluator tests do not prove an explicit operation exists. |
| **Remaining implicit access-caller compatibility, if the settlement split changes the shared API:** `artifacts/api-server/src/lib/scannerAccess.ts`; `artifacts/api-server/src/routes/components.ts`, `artifacts/api-server/src/routes/maintenance.ts`, `artifacts/api-server/src/routes/history.ts`, `artifacts/api-server/src/routes/passport.ts`, `artifacts/api-server/src/routes/saleListing.ts`, `artifacts/api-server/src/routes/storage.ts`, `artifacts/api-server/src/routes/ai.ts`, `artifacts/api-server/src/routes/aiReceipt.ts`, `artifacts/api-server/src/routes/aiMedia.ts`; global guard above. | These known indirect consumers cannot be silently left as implicit settlement exceptions or changed through a shared helper rename. Scope/eligible-caller selection unresolved; keep application authorization/replay/privacy separate from Health isolation. A Health-only seam avoids prematurely changing them, but does not close whole-product explicit-settlement alignment. | Future database-free tests per selected consumer: missing/locked/pending semantics, real helper no implicit settlement where required, scanner epoch, explicit OCR commit provenance, public-share non-disclosure, transfer/replay compatibility. No automatic broad test or change authorization. |

**No safe concrete code slice is selected yet** for universal direct/legacy
admission, shared catalog predicates or no-O worker/DDL privileges. Their
enforcement choice cannot be derived from source. The identified production
surfaces are catalog knowledge/admin/import modules and cleanup workers in 2.2,
plus the common database abstraction. Choosing role grants, triggers, a gateway,
new lock namespaces or all-owner scans here would invent the missing decision.
Required future tests would cover direct first E/S/M insertion and deletion,
both transfer populations, new matching catalog predicates, restore-versus-
purge, replay redaction and installed role/bypass authority—but those need
separate legitimate native/deployment evidence and authorization. No fake test
may be substituted as proof of enforcement.

### 2.6. Step 2 validation, limits and exact changed file

**Executed once, database-free, existing directly relevant suites:**

```text
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache \
  src/test/healthAccessDecision.test.ts src/test/healthPublicationOwner.test.ts

Vitest 3.2.7
healthAccessDecision.test.ts: 21 passed
healthPublicationOwner.test.ts: 11 passed
Test Files: 2 passed (2)
Tests: 32 passed (32)
Exit: 0; completed runner footer; duration 1.48 s
```

The access suite executes the real legacy reconciler against fake ORM reads/
writes, not a database (`artifacts/api-server/src/test/healthAccessDecision.test.ts:1-72,73-254`).
The route-owner suite mocks DB/maintenance and deliberately stubs the mutating
access resolver (`artifacts/api-server/src/test/healthPublicationOwner.test.ts:9-29,76-202`).
It verifies route-local existing O before access/output, missing/contended O and
epoch rejection/history failure; it **does not** demonstrate the real middleware
chain is mutation-free. Its successful assertions therefore do not contradict
the source conflict. No native/integration/provider/fixture/migration/credential
tests, app startup, workflow restart or service screenshot were run.

New source references are checked locally for existence and line bounds;
the original Step 1 text is checked byte-for-byte against its pre-review
baseline. This is documentary reference/preservation validation, not a runtime
caller census or authorization proof. Reviewed source is named at each new
finding; individually retained older C1–C6 rows are expressly not promoted to
new qualification.

**Validation passed:** Step 2 has 90 path references, including 62 cited
references across 42 unique paths; the complete document has 210 path references,
180 cited references and 65 unique paths. Zero missing-path or out-of-range
errors. The original 58,565 bytes match the Step 1 baseline, and all six dated
Step 2 subsections are present.

**Exactly one file changed in Step 2:**
`docs/health-v9-writer-admission-contract/DRAFT.md` (this appended dated section).
No second document, validator or manifest; no production, test, credential,
schema/migration, permission, deployment-configuration or Git-state edit.
The contract remains unapproved/unimplemented; Health V9 remains OPEN.

## Step 3 decision register — 2026-10-11

**ARCHITECTURAL GAP DISPOSITION · THREE DIRECTIONS SELECTED · NO IMPLEMENTATION**

**Finalized 2026-10-11** under the owner's Step 3 finalization brief. The three
former B choices below are now **A — Already decided**, selected implementation
directions. Their historical B-01/B-02/B-03 IDs are retained for cross-references,
not as unresolved ballots. Selection is not whole-contract approval, executable
protocol approval, H5 authorization, native qualification or activation.

Step 1 and Step 2 above remain unchanged. This register uses their findings
as the source baseline and does not repeat the writer inventory. Its purpose
is to separate decisions from missing proof: owner consent cannot establish
an absent source protocol, complete issuer universe or deployed privilege.

Each issue has **exactly one current classification**:

- **A — Already decided:** preserve; not an approval question.
- **B — Genuine architectural decision:** a source-supported design choice,
  with alternatives, consequences and required approval below.
- **C — Source investigation required:** the necessary source protection/
  compatibility case is not established; do not select a mechanism by guessing.
- **D — Deployed-environment evidence required:** repository code cannot settle
  the factual question. No approval or additional checklist substitutes for it.

Related issues have separate IDs so that an architectural scope choice is not
double-classified as its missing source or deployed proof. All three former B
issues are now classified A; C/D items remain **blocked/unverified**. There is
no remaining B ballot supported by the current evidence. These register IDs
do not rename any settled writer contract or H/G gate.

### 3.1. A — Preserve existing decisions; no new owner choice

| Issue | Class | Preserved disposition and implementation consequence |
|---|---|---|
| **A-01: Health isolation and forbidden substitutes** | A | No Health U, I, username/email, proposal, credit, workshop or outbox coordination; no hidden owner initialization, global table locks, automatic retry or assumed new resource. Existing-only Health O remains parameterized NOWAIT, missing O fails. Ordinary application resource use is not a Health entitlement to acquire it. See Step 1 A/D and `artifacts/api-server/src/lib/healthPublicationOwner.ts:14-33`. |
| **A-02: Settlement timing and pending Health** | A | Explicit, lazy settlement through a separate non-Health operation; pending Health may return 503. Neither Health-triggered reconciliation nor eager writer/temporary-Plus promotion is an alternative. Step 2's two mutating Health paths are implementation conflicts, not grounds to reopen timing. Existing predicates/settled allow-deny/non-disclosure and no durable OWNED demotion must be preserved (Step 2 §2.3). |
| **A-03: Approved producer/transfer ordering; no wider policy approval** | A | Preserve approved fresh D1 O-before-domain ordering and both transfer owner populations in one transaction in sorted/deduplicated order. Located billing and other E/S/M writer order remains a **source baseline**, not a new owner-approved universal policy. First insertions matter; target-only protection or locking existing E/S rows cannot replace the intended affected-population protection. This A classification does not promote Step 1's provisional general admission field to ACCEPTED; per-writer missing-O lifecycle, complete protection and issuer enforcement remain C/D. Evidence: Step 2 §2.2 and `artifacts/api-server/src/routes/ownership.ts:29-37,415-525`. |
| **A-04: Released-probe exception and historical replay** | A | Preserve the approved receipt-only released probe, terminal original-probe historical match, full rollback before a fresh callback and UNKNOWN terminal/no automatic retry. The exception is not a promise that preliminary middleware never took O. Preserve route-specific prechecks; knowledge/maintenance receipts do not acquire the exception merely by sharing a receipt table. No universal request gateway, replay ownership gate, key/generation rewrite or placeholder commit. Evidence: Step 2 §2.2; `artifacts/api-server/src/routes/garage.ts:890-909,940-949`; `artifacts/api-server/src/routes/manufacturerKnowledge.ts:133-145,472-485`. |
| **A-05: Account and historical compatibility** | A | Preserve clean C2/C3 creation only through an actual successful new-user insertion/commit, uniqueness authority, transfer epochs/privacy and deletion guard. Never restore old account history, ownership, receipts/private data or Health authority. Do not change V9 calculation/version/fingerprint/history to simplify admission. Source currently rejects deletion while any retained ownership exists (`artifacts/api-server/src/routes/account.ts:511-523`); that behavior is not a decision to permit arbitrary direct U deletion. |
| **A-06: Admission versus proof and activation** | A | O cooperation is not proven DB-enforced protection. Do not declare a complete roster from these rows. Incompatible old callbacks must be admission-fenced and affected old requests/transactions authoritatively terminated before a new order is authoritative. H0–H20 and inherited evidence/authorization gates remain unchanged; this six-step sequence is not a replacement DAG. H5 implementation and later execution/activation are still separate approvals, not consequences of selecting a B recommendation. |

### 3.2. A — Three selected implementation directions (historical B IDs)

The alternatives below are retained as a disposition record, not open choices.
Only the selected direction is authorized as policy. Unselected alternatives
are not eligible implementation defaults. C/D obligations still block unproved
mechanisms; no new resource, hidden settlement or deployed exclusion is assumed.

#### B-01 — Placement of nonmutating Health access checks

**Classification A — SELECTED:** use a nonmutating access preflight followed by
a protected route-local recheck **before protected Health output is used**.
Health GET/history must not settle classifications. Preserve settled
authorization/error/non-disclosure semantics; unsettled classifications may
yield the already accepted pending 503. A preflight alone is not concurrency
authority.

**Source basis:** the global GET guard and publication/history access
transactions are distinct; recalculation already bypasses the global guard
and uses route-local handling. The pure evaluator is unwired, not an access
grant. See `artifacts/api-server/src/middlewares/garageAccess.ts:11-40`,
`artifacts/api-server/src/routes/healthIntelligence.ts:174-208,269-349`,
`artifacts/api-server/src/lib/healthAccessDecision.ts:23-46`.

| Viable design alternative | Correctness / compatibility consequences | Required demonstration, not run here |
|---|---|---|
| **SELECTED: retain the two access positions, make both Health-specific and nonmutating.** Keep GET preflight before downstream loader/validation, preserve current recalculation exemption, and re-evaluate protected access/epoch where consumed. | Smallest Health-facing edit surface; preserves settled GET denial precedence without changing shared non-Health resolver consumers first. Preflight does not authorize later use, so route-local recheck remains mandatory. Duplicate observations/transactions and time/ownership changes between them must be accounted for. NOWAIT/no-initialization must hold throughout the Health path. | Real middleware-plus-route fake-DB traces for all Health routes: no O insert/classification write; settled 423/404 parity; pending 503; limiter/auth ordering; recalculation coalescing/rate behavior. Separately prove fresh consumption, epoch and terminal protection under C-03/D-04. |
| **NOT SELECTED: consolidate into route-owned enforcement and remove the GET preflight.** | Not the selected implementation direction. Do not broaden the recalculation exemption into a blanket GET/history bypass. | Any later proposal would need separate authorization and full parity/protection evidence; not a Step 4 candidate here. |

**Recorded direction:** retain the existing GET preflight position with a
Health-specific nonmutating boundary and protected route-local recheck; leave
the existing recalculation exemption intact. This is the least disruptive
source-supported direction, **not** proof that two O transactions solve
freshness or publication safety.

**Production enforcement boundary, design still required:** a shared
Health-only nonmutating observation/decision seam, dispatched at middleware
preflight and consumed by **both** protected route-local access sites.
Candidate affected files are
`artifacts/api-server/src/middlewares/garageAccess.ts`,
`artifacts/api-server/src/lib/garageAccess.ts`,
`artifacts/api-server/src/routes/healthIntelligence.ts`; preserve auth/limiter
mounting in `artifacts/api-server/src/app.ts`. The evaluator/Health owner helper
must not gain settlement or initialization. No blanket guard bypass or H5
implementation authorization follows from selecting the direction. The actual
complete observation, fresh-time/epoch/terminal and whole-history protocol
remains C-03; a pure evaluator plus O call is not an enforcement proof.

#### B-02 — Who may explicitly request the separate settlement operation

**Classification A — SELECTED:** initially expose settlement through an
explicit standalone non-Health command/workflow. Never trigger it from Health
reads. Billing, ownership and other workflow integrations are **not selected**
and require separate source-backed eligibility review before any proposal.

This is an **eligible-caller/compatibility choice**, not lazy-versus-eager
timing. Both alternatives keep settlement separate, explicit and outside
Health; neither permits an access getter, provider notification, AI helper or
domain write to silently invoke it.

**Source basis:** the mutation kernel and per-owner transactions exist, but
current access/state/capacity helpers invoke it implicitly. The pure evaluator
already distinguishes pending from settled access. No reviewed source proves
a compliant explicit settlement entry point. Evidence:
`artifacts/api-server/src/lib/garageAccess.ts:55-100,109-145,170-182`;
`artifacts/api-server/src/lib/healthAccessDecision.ts:60-73`;
Step 2 §§2.2 and 2.5.

| Viable design alternative | Correctness / compatibility consequences | Required demonstration, not run here |
|---|---|---|
| **SELECTED: an explicit standalone non-Health command/workflow.** Access/domain callers must not silently repair classifications. | Strongest separation from incidental reads, provider events and temporary capacity changes. Ordinary workflows that currently rely on implicit settlement can stop until the separate command completes. The exact non-Health pending/error behavior and birth/restore/transfer classification distinction must be reviewed, not silently mapped to locked/allowed. | Explicit command alone can perform existing-population settlement; Health/access calls cannot. Missing target precedes pending when appropriate; deterministic promotion/no demotion retained. Caller compatibility, replay and lifecycle cases under C-01/C-02 must be demonstrated. |
| **NOT SELECTED: integration into billing, ownership or other workflows.** | Requires a separate source-backed eligibility/compatibility review and explicit design. No automatic scheduler, provider-event trigger or implicit accessor exemption is approved. | Any later integration must prove explicit triggering, fresh continuation authorization and its failure/replay/lifecycle boundaries; not an initial Step 4 integration slice. |

**Recorded direction:** the independent explicit command/workflow as the initial contract
surface, with **no implicit eligible-caller exceptions**. Permit workflow
integration only if it is separately selected and its two-operation
compatibility case is established. This avoids inventing an exemption for the
many current indirect consumers.

**Implementation design still required:** establish the actual standalone
entry point, eligible callers, authorization and pending compatibility contract
under C-01/C-02. No endpoint name, request
field, UI trigger, receipt namespace or existing command eligibility is invented
here. C-01/C-02 can block a concrete implementation even after this high-level
selection. Do not invent a scheduler, authorization rule or transaction protocol.
Existing policy already requires lazy separate settlement; it is
**not** an option to keep arbitrary automatic non-Health reconciliation.

#### B-03 — Coordination with every affected owner for history/replay/privacy workers

**Classification A — SELECTED:** require coordination with **every affected
owner** where source establishes the relevant owner relationship and coordination
is technically possible. This is a requirement, not merely a preferred default
for a subset of existing-owner workers.

**Scope:** evaluate exact effects, including history, replay and privacy, not just
live M membership. No blanket cleanup/recovery/replay/privacy exemption. A
deleted root, missing O, absent U, claim token or status-only label does not by
itself establish technical impossibility or an approved exception. C-02/C-04 must
establish the real owner lifecycle/set and permitted coordination. Do not repair
absence through hidden O initialization or introduce a new resource; unresolved
branches are blocked, not silently exempt. Health must not acquire worker resources.

**Source basis:** credit recovery and tracked-object cleanup use owner
coordination; motorcycle/ride retention and expired-discard recovery instead
use deleted-root/ride locks or conditional claims without local O. These are
existing patterns, not proof either excludes every conflicting reader/writer.
Evidence: `artifacts/api-server/src/lib/creditRecovery.ts:7-24`,
`artifacts/api-server/src/routes/storage.ts:131-156`,
`artifacts/api-server/src/routes/garage.ts:156-175`,
`artifacts/api-server/src/routes/ride.ts:522-549,565-608`.

| Viable design alternative | Correctness / compatibility consequences | Required demonstration, not run here |
|---|---|---|
| **SELECTED: coordinate every affected owner where the relationship is source-established and coordination technically possible.** Discover/recheck the full affected-owner set before protected effects/dependent row locks; separately evaluate bookkeeping. | Aligns with current owner coordination, without assuming tracking proves completeness. Can introduce waits/failures and retention delay; must not insert missing O, reverse row-before-O order or assume every receipt belongs only to the candidate owner. No automatic absent-owner exemption. | Full owner discovery/recheck, multiple receipt owners, restore/transfer/account-delete/Health-history races, replay redaction, worker failure/retention and native order/victim evidence. |
| **NOT A DEFAULT: exact effect-specific exception where coordination is not possible or the effect is demonstrably separate.** | Requires identified effects, proved safety rationale, technical/lifecycle explanation and tests. Existing deleted-row locks/claims are evidence inputs, not an approved substitute wherever owner coordination is possible. Any consumer fencing change or exception needs reviewed scope; blanket job exemption is forbidden. | Prove exact exclusions/consumer interactions: detached history/category reads, retained receipts, restore/purge and new references. Conditional-update success/deleted-only filtering is insufficient. |

**Recorded direction:** every source-established, technically coordinatable
affected owner must participate. Any proposed exception must identify its exact
effects, safety rationale and required tests; none is approved here. Pure
bookkeeping remains a separately assessed effect, not a blanket worker exemption.
Per-worker source completeness/technical feasibility and native safety remain open.

**Implementation design still required:** exact per-worker effects/owner sets,
order, absent-owner disposition and retention consequences under C-04, and
explicit approval of any proposed exception. Known source surfaces are
`artifacts/api-server/src/routes/garage.ts`,
`artifacts/api-server/src/routes/ride.ts`,
`artifacts/api-server/src/routes/storage.ts`,
`artifacts/api-server/src/lib/privateObjectCleanup.ts`,
`artifacts/api-server/src/lib/aiMediaCleanup.ts` and
`artifacts/api-server/src/lib/creditRecovery.ts`.
Owner approval of the direction does not prove native wait order or permit
initialization, trigger/settings changes or unsafe deletion on uncertainty.

### 3.3. C — Missing source cases; do not ask the owner to invent a safe protocol

| Issue | Class | Concrete missing source case / disposition |
|---|---|---|
| **C-01: Eligible settlement command and caller compatibility** | C | No reviewed explicit entry point is established. Before B-02 becomes implementable, distinguish initialization of a newly created/restored/transferred root from settlement/promotion of the existing all-owner M population. Trace each implicit consumer's missing/locked/pending/error and replay precedence, including scanner, public share and billing getters. Identify an actual eligible operation and exact edit surface; do not name a guessed endpoint or deem every non-Health call explicit. Baseline: Step 2 §2.5 and `artifacts/api-server/src/lib/garageAccess.ts:109-145,170-182`. |
| **C-02: Ordinary O lifecycle, missing O and allowed account creation** | C | O-before-domain-effect remains required for proven cooperating membership/ownership writers; whether a particular ordinary caller is permitted to establish O must be proved against actual account birth/import/delete/recreation order. Ordinary helper currently inserts O; explicit import also initializes/locks it. These statements do not establish a blanket permitted lifecycle. Health existing-only is already A, and C2/C3 cannot be weakened. Source: `artifacts/api-server/src/lib/garageAccess.ts:178-182`; `artifacts/api-server/src/routes/account.ts:96-117,233-236,511-523,578-593`. Do not impose an existing-O-only gate on all ordinary writers or approve hidden initializer repair from this incomplete case. |
| **C-03: Protected Health observation/consumption and whole history operation** | C | Pure E/S/M evaluation assumes completeness/order/time; today's input load precedes publication O, and history releases its O access transaction before snapshot/category reads. Complete fresh-time, epoch, snapshot reuse/insertion, phantom, terminal/disposition and whole-history protection must be demonstrated with the actual source dependency graph. B-01 cannot waive this, nor may a final hash equality or stored OWNED label stand in for protection. Evidence: `artifacts/api-server/src/lib/healthAccessDecision.ts:33-46`; `artifacts/api-server/src/routes/healthIntelligence.ts:174-208,325-340`. No unproved transaction rearrangement is selected. |
| **C-04: Worker affected owners, consumers, order and absent-owner branches** | C | Ride purge discovers receipts by JSON ride identity and can update multiple owner/op rows; root purge removes history/categories indirectly; object cleanup coordinates only tracked surviving owners and has separate provider/status phases. Determine every effect/consumer and existing fence, including restore and account deletion, to implement the selected every-affected-owner direction. Scope/technical impossibility is not inferred from a single candidate owner, deleted-only predicate or claim token. Any exception needs exact effects, rationale and tests. Evidence: `artifacts/api-server/src/routes/ride.ts:565-608`; `artifacts/api-server/src/routes/storage.ts:131-156`; Step 2 §2.2. No new tombstone/owner namespace or Health worker lock is assumed. |
| **C-05: Source protection mechanism for shared catalog predicates and bypass-capable entry points** | C | Health selects matching source/version/fact/conflict predicates, not a mandatory configuration/source membership fence. Source creation can omit motorcycle ID, and knowledge receipt claims do not enforce O. Complete insertion/change/retirement/backfill and helper/SQL/DDL dependency cases are needed before any enforcement mechanism can be an owner-selectable safe alternative. Evidence: `artifacts/api-server/src/routes/maintenance.ts:71-134`; `artifacts/api-server/src/routes/manufacturerKnowledge.ts:133-145,472-485`; Step 1 C4/C6. No source-proven universal capability boundary is present; roles/row triggers/universal gateways/new catalog locks are not invented as viable choices. |

**Catalog/direct-issuer disposition:** admission enforcement is required, but
the repository does not currently supply a complete safe mechanism or
authoritative universe from which to choose. Therefore it is **C-05 plus the
distinct D facts below**, not a B ballot between “trust application helpers”
and an imagined database policy. Reject target/existing-row-only protection,
caller-supplied TypeScript tokens and self-declared completeness as solutions
to independent direct first insertions. Do not interpret the classification as
permission to leave catalog/direct writers admitted without protection.

### 3.4. D — Facts requiring separately authorized deployed evidence

| Issue | Class | Fact that cannot be settled by source or owner preference |
|---|---|---|
| **D-01: Independent authoritative issuer universe and effective authority** | D | Actual live/old API, worker, importer, SQL, migration, operator/provider actors and their effective DB authority, including ownership/inheritance/default/PUBLIC/function/settings/bypass permissions. Source row labels or application ADMIN/operator subjects are not PostgreSQL issuer assignments. No roster is asserted complete. |
| **D-02: Installed constraints/triggers/cascades and implicit acquisition behavior** | D | Which declared constraints and integrity/purge mechanisms are installed, their effective trigger/FK/unique order and allowed bypass. Declared O/receipt/E/S FKs point to U, not a possession-of-O capability (`lib/db/migrations/0001_sync_foundation.sql:3-11,27-31`; `lib/db/migrations/0018_phase14_billing.sql:84-103`). This supports a conditional counterexample, not an observed deployed privilege or bypass. |
| **D-03: Actual legacy admission exclusion and termination** | D | Real incompatible software identities, admission controls, affected active requests/transactions and authoritative completed termination before activation. A source helper, process restart assertion or connection-removal request is not the required fact. A-06 preserves the obligation; no cutover mechanism or deployed success is claimed. |
| **D-04: Native safety and terminal qualification in the accepted environment** | D | Real waits/victims, fresh time/epoch/capture observations, terminal acknowledgements, lease disposition, reader/writer outcomes and cleanup behavior under independently controlled issuers. Source tests cannot establish these. H4 installed-fact readiness and H8/H9 execution requirements remain separate (`docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:104-122,144-182`). |
| **D-05: Actual deployment activation/version/configuration and external references** | D | Which code/worker/importer versions and development provisioning are active, installed source lineage, real reference owners and any independent external operation. Repository guards/schedulers/migration ledger do not attest deployment state. No AWS/database/external connection or credential inspection performed. |

No DB role names, grant policy, fencing mechanism, hidden O creation, authority
provider identity or installed evidence is filled in to make C/D look complete.
Selection of the three directions is not a technical waiver for C/D.

### 3.5. Exact owner approvals still needed

**No further owner choice is needed on the three selected directions.** Do not
ask to choose them again. No additional safe architectural ballot can currently
be derived from C/D.

Remaining approval requirements are concrete, conditional ones:

1. A reviewed **standalone settlement implementation design**: actual entry
   point, eligible callers/authorization, transaction/termination contract and
   compatibility/error/replay behavior established under C-01/C-02. Do not
   invent these details now; any later workflow integration requires its own
   separate source-backed eligibility review and approval.
2. Any **specific worker exception** or required retention/compatibility change
   demonstrated under C-04: exact effects, why owner coordination is impossible
   or not relevant, independent safety rationale and required tests. No such
   exception is proposed as ready for approval here.
3. Any **new source-backed admission/catalog/lifecycle design choice** that C
   investigation actually reveals, followed by the exact implementation scope
   and applicable H5 approval. There is no invented role-policy option or
   self-declared enforcement mechanism to approve now.

Do **not** ask for approval of already settled lazy timing, pending Health 503,
Health resource isolation, receipt replay/probe semantics, transfer ordering,
clean-account/privacy rules or H0–H20. Do **not** ask the owner to attest unknown
privileges, invented issuer completeness or a nonexistent catalog mechanism.
After the C investigations yield a real safe design, any resulting additional
architectural choice must be identified explicitly rather than silently
considered approved here.

The directions are selected, but exact source design and applicable H5
implementation authorization are still required. **This task stops at recording
them and the implementation sequence below.** No implementation, validator,
test creation, execution campaign, permission change, cutover or next-step task
was started.

### 3.6. Original Step 3 review validation and scope (historical)

Local validation checks every new explicit path/cited range against file
existence and line bounds and compares the complete original Step 1/Step 2
99,062-byte prefix against its pre-edit SHA-256 baseline. This checks reference
integrity and preservation, not concurrency, role authority or approval.

**Validation passed:** all 37 new path references (26 cited references across
20 unique paths) resolve with zero missing-path or out-of-range errors. The
original 99,062-byte Step 1/Step 2 prefix matches its pre-edit baseline exactly.
This is the **original Step 3 review** validation, before finalization. Its six
A, three B, five C and five D classifications are superseded only by recording
the owner's three B selections as A; its preservation result remains applicable.

**No tests run or created in Step 3.** No disputed source claim required an
additional existing database-free test. The Step 2 completed 32-test result
remains prior scoped evidence only; it is not rerun, summed with other scopes or
promoted into protection/qualification for these proposed decisions. No app
import/start/restart, screenshot or external/database/AWS operation performed.

**Exactly one file changed:**
`docs/health-v9-writer-admission-contract/DRAFT.md`, by appending this dated
register. Steps 1 and 2, production code, tests, credentials, schema/migrations,
deployment settings, other documents and Git state are untouched.
The Writer Admission Contract remains **unapproved/unimplemented**.
Health V9 remains **OPEN**, with all original gates and missing proof intact.

### 3.7. Step 4 implementation sequence — bounded, not authorized or started

**Can Step 4 begin safely?** Source-only design preparation can begin under the
selected directions. **Production implementation cannot safely begin yet**:
C-01/C-02 have no concrete eligible standalone operation/lifecycle contract;
C-03 has no complete fresh-observation/output/history protection protocol;
C-04 has no complete per-effect owner/exception/order case; C-05 and D do not
establish an enforceable admitted universe. Applicable original H predecessors
and H5 authorization are not discharged by this selection.

This is a dependency sequence, **not** a new gate map or a release plan.
Resolve the relevant C design before its edit slice; do not hold out a small
access-helper edit as complete protection. Native/deployed qualification and
activation remain later separately authorized obligations under the unchanged
H0–H20 map (`docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:32-58,104-122,144-182,254-273`).

| Order / exact production surface | Intended behavior / readiness | Required tests or evidence for that slice (not executed here) |
|---|---|---|
| **S0 — Source design prerequisite.** `artifacts/api-server/src/lib/garageAccess.ts`; `artifacts/api-server/src/routes/healthIntelligence.ts`; `artifacts/api-server/src/routes/account.ts`, `artifacts/api-server/src/routes/garage.ts`, `artifacts/api-server/src/routes/billing.ts`, `artifacts/api-server/src/routes/ownership.ts`, `artifacts/api-server/src/routes/sync.ts`; worker/catalog surfaces in S4/S5. | No edits yet. Establish complete E/S/M predicate/time/ordering capture, access/error precedence, implicit callers, new-root versus existing-population settlement, ordinary O lifecycle, full owner/effect sets and terminal/source enforcement design. Select no endpoint, scheduler, role policy or transaction protocol by assumption. Each later slice needs its exact reviewed scope. | Specify deterministic cases and native race schedules against actual callers. Preserve A constraints, whole-request versus callback distinction and original H dependencies. A source matrix is not a complete issuer manifest or runtime qualification. |
| **S1 — Nonmutating Health observation/decision seam.** `artifacts/api-server/src/lib/garageAccess.ts`, `artifacts/api-server/src/lib/healthAccessDecision.ts`, `artifacts/api-server/src/lib/healthPublicationOwner.ts`. | After C-02/C-03 design/authorization: separate Health observation from the mutating ordinary resolver. Complete owner/live E/S/M scope and database order, exact settled predicates, missing-before-pending, pending 503; existing-only O NOWAIT. No initialization, classification writes, virtual settlement, fallback or retry. Pure evaluator stays a decision component, not self-authorizing protection. | Extend existing `artifacts/api-server/src/test/healthAccessDecision.test.ts` for the real observation seam's read/write traces: missing/null/promotion, expiry equality/any granting S, complete ordering, invalid/incomplete input and no writes. Existing tests already cover pure settled parity, not loader completeness/phantoms. Owner-helper cases in `artifacts/api-server/src/test/healthPublicationOwner.test.ts` must retain parameterization/missing/contended O. Native completeness/fresh-time/disposition requires separate qualification. |
| **S2 — Selected preflight plus protected route-local consumption.** `artifacts/api-server/src/middlewares/garageAccess.ts`, `artifacts/api-server/src/routes/healthIntelligence.ts`; preserve mounting/order in `artifacts/api-server/src/app.ts` and `artifacts/api-server/src/routes/index.ts`. | After S1 and C-03 protocol: Health GET/current/categories/explanation/history dispatch uses nonmutating preflight at the existing guard position. Both current publication and history require protected fresh recheck/epoch before output use. Preserve recalculation's existing exemption, explicit rate reservation/coalescing and settled 423/404/error precedence. Detached calculation loads/history reads must receive the reviewed protection design, not just a resolver substitution. | Add a future database-free **real mounted middleware/route trace**, not the existing access stub: all Health methods, zero settlement/O insertion, limiter/auth order, pending 503, missing versus locked/context errors, no fallback, rate/coalescer. Extend `artifacts/api-server/src/test/healthPublicationOwner.test.ts` with real seam and epoch/output cases. Native races: membership/entitlement/expiry, transfer/delete, reuse/insert, history plus categories/purge, terminal UNKNOWN. Preserve V9 identity/math/history regression coverage; no broad suites authorized now. |
| **S3 — Explicit standalone settlement, without other workflow integration.** Known mutation kernel: `artifacts/api-server/src/lib/garageAccess.ts`. Candidate command home: `artifacts/api-server/src/routes/garage.ts`, **not a selected endpoint/placement**. Existing implicit-call compatibility surfaces are named in Step 2 §2.5, including `artifacts/api-server/src/lib/scannerAccess.ts`, billing/ownership/sync and public/access/AI consumers. | **Blocked by C-01/C-02.** Define a source-backed explicit standalone command/workflow design first, including authorization and transaction/termination behavior. Only then expose lazy existing-population settlement through it and disposition implicit consumers without silently changing authorization or new-root classification. Do not wire billing/provider notifications, ownership, other workflows or Health to call it. Do not globally rewrite the shared resolver before compatibility is approved. | Future database-free command/caller traces: only explicit request settles; deterministic null assignment/permanent promotion, no demotion/no Plus-only durable promotion; Health pending before and independently checked after; missing O/authorization/epoch, failure/UNKNOWN/no automatic continuation, account recreation, birth/restore/transfer and receipt/replay compatibility. Actual entry-point and transaction tests cannot be finalized until the design exists. |
| **S4 — Every-affected-owner worker effects.** `artifacts/api-server/src/routes/garage.ts`, `artifacts/api-server/src/routes/ride.ts`, `artifacts/api-server/src/routes/storage.ts`, `artifacts/api-server/src/lib/privateObjectCleanup.ts`, `artifacts/api-server/src/lib/aiMediaCleanup.ts`, `artifacts/api-server/src/lib/creditRecovery.ts`; preserve startup callers in `artifacts/api-server/src/index.ts`. | **Blocked per effect by C-02/C-04.** Where source establishes an owner relationship and coordination is technically possible, coordinate **all** affected owners before protected effects/dependent rows; verify complete/rechecked owner discovery and compatible order. Assess each bookkeeping/provider/reference/redaction/history phase, not whole-job labels. Absent-owner branches and exact exceptions need a demonstrated safety case; no hidden initialization, blanket exemption or Health worker lock. Preserve both-owner transfer order and replay/probe semantics. | Future per-worker fake-command/effect traces plus separately authorized native schedules: multiple receipt owners, restore/purge, transfer/delete/recreation, detached history/categories, receipt location redaction, late reference creation and provider/claim/status boundaries. Every exception needs exact effect exclusions, safety rationale and distinguishing tests, including missing owner/O and retention/failure consequences. Row claims/deleted predicates alone do not prove safety. |
| **S5 — Catalog/direct/legacy admission, qualification and activation prerequisite.** Source design surfaces: `artifacts/api-server/src/routes/maintenance.ts`, `artifacts/api-server/src/routes/manufacturerKnowledge.ts`, `artifacts/api-server/src/routes/admin.ts`, `artifacts/api-server/src/lib/vpicCatalogImporter.ts`, `lib/db/src/index.ts`, `lib/db/src/transactionDisposition.ts`, `lib/db/src/healthTransactionDisposition.ts`. | **No concrete enforcement code slice selected.** C-05 must yield a real source-supported protection mechanism; D must establish actual issuer privileges/universe and old admission/termination. Cover new matching source/fact/conflict predicates and independent first E/S/M insertion/deletion, not only existing rows or API helpers. No role/grant/trigger/gateway/new-lock policy, credential/migration operation or cutover is inferred. Earlier slices cannot activate as a proven contract while this is unresolved. | Separately authorized independent-issuer/native evidence for catalog insertion/change/retirement, direct first writes, both ownership populations, installed bypass/settings/cascades, worker/history races, old callbacks and authoritative termination. `artifacts/api-server/src/test/healthTransactionDisposition.test.ts` provides only bounded fake terminal/disposition regression, not deployed exclusion. Native qualification is not replaced by these tests or source conventions. |

**Enforcement limit:** S1/S2 change the application Health dispatch/consumption
boundary only. They do not prevent independent SQL/legacy writers. The existing
publication resolver at `artifacts/api-server/src/routes/healthIntelligence.ts:185-208`
and history's detached reads at
`artifacts/api-server/src/routes/healthIntelligence.ts:325-340` show why a
preflight or existing O by itself is insufficient. Consumers of persisted
Health output also need inclusion in C-03's actual consumption audit; no old
snapshot may bypass current authorization. No worker exception, implicit
settlement integration or direct-issuer exemption is created by this table.

### 3.8. Finalization validation and changed-file scope

Validate every current Step 3 path/range, the selected statuses and the complete
original Step 1/Step 2 99,062-byte prefix. This is local documentary checking,
not a validator, database enforcement check or native qualification. No tests,
app import/start, workflow operation, credential inspection, service connection,
production/migration/deployment/AWS/Git operation or implementation performed.

**Finalization validation passed:** all 77 current Step 3 path references
(29 cited references across 34 unique paths) resolve; zero missing paths or
invalid ranges. The complete original 99,062-byte Step 1/Step 2 prefix is
unchanged. All three historical B issues are explicitly selected/classified A:
nine A, zero B, five C and five D. All eight subsections and S0–S5 are present.
These are documentary counts, not evidence of complete writer coverage.

**Deliverable changed:** `docs/health-v9-writer-admission-contract/DRAFT.md`,
updating Step 3 in place and adding the bounded Step 4 sequence. Steps 1 and 2
remain byte-for-byte unchanged. The selected directions are also recorded in
the **existing** `.agents/memory/approved-writer-contracts.md` so they are not
reopened later; no second report or new document is created.

Three directions are selected; the contract as a whole remains
**unapproved/unimplemented**, all C/D requirements remain open, and Health V9
remains **OPEN**. Step 4 source preparation may proceed; production edits,
qualification and activation are not authorized by this finalization.

## Step 4 implementation readiness — 2026-10-11

**RESULT: proposed Health access-isolation slice identified; NOT IMPLEMENTED.**
The Step 4 brief conditionally permits only a genuinely safe, fully specified
slice. The blockers below are concrete source control-flow/consumption gaps,
**not** a request to reopen the three selected directions or obtain unknown
role/legacy facts before any local work. No new planning document is created.
All earlier sections remain unchanged.

### 4.1. Rechecked production lifecycle and minimum edit surface

| Production position / exact function | Current behavior and required bounded change |
|---|---|
| `artifacts/api-server/src/app.ts:194-219`; `artifacts/api-server/src/routes/index.ts:43-61` | Authentication/development provisioning precedes limiter, global motorcycle guard and router. Recalculation's semantic-input guard precedes its Health handler. Preserve these positions; this slice does not authorize mock-account provisioning/initialization from Health or claim deployment activation is excluded. |
| `artifacts/api-server/src/middlewares/garageAccess.ts:11-40`, **garageAccessMiddleware** | GET health/current/categories/explanation/history enter a separate O-initializing/access transaction; POST recalculation is exempt to preserve coalescing/rate behavior. Proposed change: exact Health GET dispatch uses existing-only O and a nonmutating Health access observation at the same guard position; non-Health behavior and recalculation exemption unchanged. No whole-route bypass. |
| `artifacts/api-server/src/lib/garageAccess.ts:35-129,178-182`, **resolveAccessibleMotorcycle → assertGarageBikeAccessible → reconcileGarageClassifications**, **lockGarageOwner** | Resolver first selects this owner's nondeleted target, then null-assigns/promotes all-owner classifications; ordinary O helper inserts O. Proposed addition is a distinct Health-only observation/resolution function, **not an existing function or implemented seam**. Reuse the exact purchased ACTIVE/kind sum with no valid-until filter, every owner S row, complete live M in created_at/id database order and unchanged settled access predicate. Missing target must not cause reconciliation. Do not globally change the ordinary helpers. |
| `artifacts/api-server/src/lib/healthPublicationOwner.ts:14-33`; `artifacts/api-server/src/lib/healthAccessDecision.ts:33-83` | Existing-only parameterized NOWAIT and pure pending/settled decisions are available. The production adapter must capture real E/S/M and validate outcomes; the pure model alone is neither complete capture nor authorization. Unsettled null/promotion gives pending/unavailable 503, not virtual settlement, 423, fallback or retry. Missing/invalid/contended O fails without insertion. |
| `artifacts/api-server/src/routes/healthIntelligence.ts:174-208`, **calculateAndPersistUnshared** | Calculation inputs/epoch are loaded before publication O. Publication currently settles again, checks the loaded epoch, then reuses/inserts and reads snapshot/categories under O. Replace this access call with the nonmutating seam, preserve epoch matching and both output paths. This access repair does **not** by itself repair detached input freshness or canonical capture. |
| `artifacts/api-server/src/routes/healthIntelligence.ts:210-223,269-302`, **calculationKey**, **calculateAndPersist**, **handleCurrent** | Key contains owner/motorcycle/view dimensions but no epoch. A matching in-flight caller returns the prior promise; each handler formats the shared DTO after awaiting it, with no independent protected output recheck. Preserve rate reservation/coalescing but do not treat one producer's check as every consumer's authority. Concrete output-binding blocker below. |
| `artifacts/api-server/src/routes/healthIntelligence.ts:303-348`, **history route callback** | Validates view inputs, takes existing O and mutating resolver, ends that transaction, then reads live bike, epoch, snapshots and categories separately. A helper substitution alone is insufficient. Proposed change must assemble/revalidate the selected history output in a protected route-local operation, rather than authorize detached reads from the earlier preflight. |

**Access assumptions, not enforcement claims:** existing O excludes only
writers actually participating for that affected population. Time may advance
without a writer. An epoch check does not prove current E/S/M state, and an
access check does not prove catalog/input freshness. Do not introduce U/I or
other forbidden locks, hidden O initialization or retries to fill those gaps.
Native terminal/disposition facts and direct/legacy admission remain separately
unverified; they are not the sole reason this proposed local slice is blocked.

### 4.2. Exact blocking case: output identity and protected consumption

**Not ready to implement only the three resolver/middleware substitutions.**
Two current paths do not carry the required protection through output use,
even assuming every relevant live membership/transfer writer cooperates on O:

1. **History interleaving:** its access transaction ends at line 329. The
   subsequent bike/epoch reads can observe the old owner, a cooperating transfer
   can then change the current epoch, and subsequent snapshot/category reads
   still use the previously read epoch. There is no final protected recheck
   before line 340's response. This is a source-permitted schedule, not a
   performed native race experiment.
2. **Shared calculation consumer:** line 220 returns the prior promise rather
   than entering the publication access/epoch check again. The shared public DTO
   does not carry its originating ownership epoch; the mapper deliberately
   strips private identity (`artifacts/api-server/src/routes/healthIntelligence.ts:57-67`).
   Re-reading current access for a waiter and returning that old DTO is also
   insufficient: a transfer away/back can leave current access allowed under
   a different epoch while the shared output belongs to the earlier one.
   A callback-local producer check cannot establish fresh consumer identity.

**Missing technical prerequisite:** a reviewed production output contract for
**calculateAndPersist/handleCurrent and the history callback**, specifying:
the private origin-epoch binding for each produced/reused result; independent
fresh access/epoch validation for each shared consumer before using that result;
history's complete protected read/assembly boundary; evaluation-time placement
for expiry; and transaction-completion/response/UNKNOWN behavior. Public V9
DTOs/history/fingerprint/version must remain unchanged. Do not invent an
authority lease, retain O across uncontrolled HTTP completion or send an
uncommitted result to avoid the problem.

The source-supported **candidate design** is to carry the already loaded epoch
privately beside the coalesced value, compare it to current epoch within each
consumer's protected nonmutating access operation, and assemble history using
one protected route-local read operation with a final fresh decision. It needs
the exact completion/use boundary above; this paragraph is not a fully specified
transaction protocol. The Health disposition adapter explicitly remains
unwired (`lib/db/src/healthTransactionDisposition.ts:46-64`); wiring it or changing
lease ownership is not silently included in an access-helper patch.

**Decision status:** no new owner ballot on preflight, standalone settlement or
every-affected-owner coordination. The missing item is this precise source
protection/consumption design and its distinguishing production-path tests.
Any implementation approval remains tied to the actual reviewed scope under
the original H4/H5 requirements, not to a generic refusal to code until every
deployment unknown is resolved.

### 4.3. Existing non-Health entry points: supported, but not explicit settlement

| Existing supported entry / source | Actual effect; readiness disposition |
|---|---|
| GET `/motorcycles`; **ownedMotorcycle**-based reads; GET trash/list flows (`artifacts/api-server/src/routes/garage.ts:45-64,262-268,435-454`) | Owner-lock access/list reads implicitly reconcile; trash flow also purges retained roots. These are not an independent explicit settlement command. Do not repurpose GET or use its purge side effects as the new workflow. |
| **billingState**, GET `/billing/entitlements`, GET `/billing/garage-access` (`artifacts/api-server/src/routes/billing.ts:197-216,238-264`) | Owner-lock state getters initialize included entitlement and reconcile, sometimes twice. Existing authentication and transactions establish supported billing reads, not eligibility for the selected standalone operation. Billing integration requires separate review. |
| Motorcycle creation/restore and sync fresh mutation (`artifacts/api-server/src/routes/garage.ts:296-322,753-775`; `artifacts/api-server/src/routes/sync.ts:350-469`) | Capacity/domain commands may settle as part of unrelated effects, new-root classification and replay logic. Not a standalone settlement operation; do not graft settlement onto these, rewrite receipt namespaces or reinterpret the D1 probe. |

**Concrete outcome:** the existing mutation kernel is
**reconcileGarageClassifications** in
`artifacts/api-server/src/lib/garageAccess.ts:60-100`, but no reviewed supported
entry point implements the selected explicit standalone request. The smallest
future operation would call that kernel under its approved owner/authorization
and completion contract, separately from Health, without adding other domain
effects. **Missing prerequisite:** its actual entry point, explicit request
semantics, authorization, allowed ordinary-O lifecycle and transaction/replay
design. No public URL, scheduler, policy or protocol is selected/implemented.
Health pending 503 remains allowed; no implicit settlement fallback is approved.

### 4.4. Only specific unresolved worker effects

| Worker path / actual source | Affected data / lifecycle, not an assumed live-membership write | Recommended disposition and exact tests needed |
|---|---|---|
| **purgeExpiredDeletedMotorcycles**, `artifacts/api-server/src/routes/garage.ts:156-213` | Detached id/owner candidate; deleted root lock, cleanup flags, private-object job enqueue, snapshot/category deletion, AI/share/sale/credential/component/evidence/mileage/service/history/ownership cleanup, source detachment and selected owner sync removal. No local O. Root is already deleted; historical/privacy effects and source detachment are not neutral. | Coordinate established affected owners before protected effects/dependent row locks; candidate owner alone is not proof of the complete historical/reference set. Determine absent-owner feasibility rather than initialize O. Tests: restore versus purge, transfer epochs/historical ownership, category consistency, source detachment/new applicability, enqueue/privacy effects and owner-set/order. No deleted-root blanket exception. |
| **purgeExpiredDeletedRides**, `artifacts/api-server/src/routes/ride.ts:565-618` | Candidate/locked ride projection has id only. After retention plus replay grace, redacts retained sync payloads and recursively strips route/location from **every returned owner/op receipt**, then deletes the saved ride. No O. No motorcycle membership insertion/removal is performed. | Discover/recheck ride and all affected sync/receipt owners before effects; cannot take O after first locking ride and assume order is safe. Tests: multi-owner receipts, concurrent historical replay/redaction, restore/grace equality, sync payload privacy and no resurrection. Receipt replay authorization must not gain a current-owner gate. |
| **reconcileExpiredRideDiscards**, `artifacts/api-server/src/routes/ride.ts:522-551` | Selects STOPPING rows with due discardAt; conditional owner/client-id update sets DISCARDED/deleted/purge timestamps; audit INSERT occurs only for the returned claimed row. No O. Does not save an official ride, increment mileage or change motorcycle membership. | Coordinate source-established row owners before conditional updates, retaining the claim predicate/audit-once rule and deterministic multi-owner order. Tests: repeated/concurrent workers, command undo/save/finalize race, no mileage effect, owner disappearance and audit once. Conditional claim alone is not an owner-coordination exception. |
| **cleanupObject**, `artifacts/api-server/src/routes/storage.ts:124-156`, reached from **reconcilePrivateObjectCleanup** (`artifacts/api-server/src/lib/privateObjectCleanup.ts:78-189`) and **reconcileAiMediaCleanup** (`artifacts/api-server/src/lib/aiMediaCleanup.ts:7-40`) | Helper discovers claim/job owners, skips absent U and acquires ordinary initializing O for sorted tracked survivors, checks six reference classes/usable claims, then performs provider deletion inside the transaction. Queue worker separately claims leases/attempts, checks references and updates status/retry metadata; media worker updates cleanup status/attempt/next-time fields around that helper. Neither status phase is a live M writer. | Required unresolved scope is complete affected reference owners, absent-U/recreation behavior and ordinary O creation permission, not “all cleanup has no O.” Recommend owner coordination for source-established coordinatable privacy/reference effects. Any status/lease-only exception must be limited to the exact shown fields, prove it does not authorize deletion or skip protected rechecks, and remain unimplemented pending review. Tests: untracked/late/cross-owner references, expired versus usable claim, owner recreation, stale lease takeover, provider failure and exact bookkeeping-only effects. No blanket object-job exemption. |

**Not listed as a missing-O worker:** **recoverAbandonedCredits** already takes
owner O before refund/proposal expiry
(`artifacts/api-server/src/lib/creditRecovery.ts:7-21`).
Its ordinary initializing helper shares the still-unresolved ordinary lifecycle
question; this is not evidence of a no-O domain callback, nor native
qualification. No worker/exception is implemented in this readiness task.

### 4.5. Proposed first implementation slice, exact tests and rollback boundary

**Candidate: one coherent Health access-isolation slice**, not settlement or
worker changes. Exact existing production files/functions:

- `artifacts/api-server/src/lib/garageAccess.ts`: add the distinct nonmutating
  Health observation/resolution seam; leave ordinary reconciliation/state/
  capacity functions unchanged.
- `artifacts/api-server/src/middlewares/garageAccess.ts`:
  **garageAccessMiddleware** Health GET branch, preserving non-Health and
  recalculation routing.
- `artifacts/api-server/src/routes/healthIntelligence.ts`:
  **calculateAndPersistUnshared**, **calculateAndPersist**, **handleCurrent**
  and the history callback; protected result identity/use and both
  snapshot reuse/insert consumption paths must be included, not merely the
  two current resolver calls.
- Existing `artifacts/api-server/src/lib/healthAccessDecision.ts` and
  `artifacts/api-server/src/lib/healthPublicationOwner.ts` remain bounded
  components, not new authority/initialization/retry mechanisms.

**Exact regression scope required before calling this safe:**

1. Extend `artifacts/api-server/src/test/healthPublicationOwner.test.ts` with
   real production middleware, real nonmutating access adapter and real Health
   route callbacks against fake DB command traces. Its present resolver stub
   must not stand in for the path being tested
   (`artifacts/api-server/src/test/healthPublicationOwner.test.ts:9-29,100-103,139-143`).
   Exercise GET current/categories/explanation/history and POST recalculation;
   fail on O/E insertion, classification UPDATE, reconciliation, forbidden
   resource acquisition or retry; retain legitimate snapshot/category writes.
2. In that same focused production-path scope: settled allow/423, foreign/
   deleted/missing non-disclosure, missing-before-pending, pending null or
   permanent promotion 503, missing/contended O, malformed context versus
   locked precedence, limiter-before-guard placement, no old-snapshot fallback,
   rate reservation and coalescing semantics.
3. **Distinguishing shared-output test:** hold the first production calculation
   promise, join a second caller through **calculateAndPersist**, change fake
   current epoch/access before releasing the result, and invoke the actual
   handler consumers. Require an independent protected consumer decision and
   old-origin-epoch rejection, including away/back-to-same-owner and period-end
   equality. This tests production control flow under a specified fake schedule,
   not real DB timing.
4. **Distinguishing history test:** arrange a fake transfer/deletion/purge
   between current access and history/category operations. Assert all protected
   data assembly and final decision use the approved operation boundary,
   never a stale standalone preflight. Assert 404/empty-history semantics where
   unchanged and no old epoch output. Test successful and failed completion
   before response under the reviewed terminal contract.
5. Retain `artifacts/api-server/src/test/healthAccessDecision.test.ts` as the
   pure predicate/settled-parity oracle, **not proof of production behavior**.
   Query traces must establish exact E/S/M filters/order, multi-S and time
   semantics. No calculation/version/identity/history changes or broad/native
   suite execution is authorized by this candidate.

**Rollback boundaries:** if later implemented, treat the new Health seam,
middleware Health branch, route/coalescer/history consumption changes and
their focused tests as one reviewed reversible source set. No migrations,
credentials, API math/version/DTO, old snapshot mutations, settlement or worker
changes belong to it. Do not partially roll back only middleware, silently
restore the mutating resolver as fallback, or declare old behavior compliant.
Restoration would reintroduce the known conflict and needs a separately
approved disposition. No rollback, Git operation or pending-rebase resolution
is performed here.

**Readiness decision:** NOT IMPLEMENTED because the exact output identity/
consumption/completion contract in §4.2 is not established. A pure unused
helper, a middleware bypass or a route resolver swap would not satisfy the
selected direction. The next necessary artifact is that source-backed bounded
contract in this existing draft, with the two distinguishing production-path
tests specified above—not a new generic checklist, database-role policy or
new owner ballot on settled architecture.

### 4.6. Documentary checks and unchanged scope

All new repository paths/ranges are checked locally. The original
137,883-byte document prefix is compared with its pre-edit SHA-256, preserving
Steps 1–3 and the finalization record exactly.

**Validation passed:** 32 new path references, including 24 cited references
across 19 unique paths; zero missing paths or invalid ranges. The complete
137,883-byte earlier record is unchanged, and all six readiness subsections
are present. These checks establish documentary integrity only.

**Only deliverable changed:** `docs/health-v9-writer-admission-contract/DRAFT.md`,
appending these specific readiness findings. No production/test/memory/
schema/migration/credential/deployment/Git edit or another document; no validator,
app/workflow start, screenshot, test run or AWS/database/external connection.
No existing test was rerun as a substitute for the missing production-path
contract. The three directions remain selected; enforcement/issuer evidence
is unverified and Health V9 remains **OPEN**.

## Step 4A protected output and coalesced-result contract — 2026-10-11

**Decision:** Part A **IMPLEMENTABLE NOW — IMPLEMENTED**; Part B
**IMPLEMENTABLE NOW — IMPLEMENTED**. This is the conditional local slice
authorized by the Step 4A brief, not implementation of this draft's universal
writer-admission contract, deployment enforcement, H5 activation or Health V9
closure. Earlier sections are a preserved record of their source state and
decisions; the local implementation below supersedes the two Step 4 blockers,
not their remaining qualification obligations.

### 4A.1. Material resolution: calculation T, authorization A and completion

Calculation T remains the producer's server `new Date()` supplied to
`loadCalculation`; the existing fingerprint, bucket, immutable snapshot reuse
and public `calculatedAt`/`calculationVersion` are unchanged
(`artifacts/api-server/src/routes/healthIntelligence.ts:155-180`).
Current V9 explicitly excludes volatile `asOf` from identity inside its
15-minute bucket. Sharing an eligible original snapshot does **not** relabel it
with a waiter's clock, introduce a different exact-T identity rule, implement
future canonical identity or retroactively modify its history.

Authorization A is independent of T. Each preflight, producer publication and
consumer operation samples its own server A after protected target lookup and
before E/S/M collection, at the existing resolver's clock position. A recheck
inside that **same** history operation retains its original A. Granting expiry
must be strictly greater than A; equality denies. Expiry after A does not
revoke that operation, while a later caller obtains a new A. Commit/network
delivery time is not substituted for A, and no permission lease is introduced
(`artifacts/api-server/src/lib/healthProtectedRead.ts:35-77`;
`artifacts/api-server/src/lib/healthAuthorizationExpiry.ts:6-19`).

The existing leased-client adapter is now explicitly opted into through
`runHealthTransaction`, using the existing shared pool/schema, no new pool or
credential path (`lib/db/src/index.ts:58-66`;
`lib/db/src/healthTransactionDisposition.ts:46-121`). Only
COMMITTED + COMMIT_CONFIRMED + RELEASED_CLEAN releases a value. A clean,
acknowledged rollback preserves its business rejection; UNKNOWN, bad
acknowledgement or uncertain release yields unavailability, never a successful
DTO (`artifacts/api-server/src/lib/healthProtectedRead.ts:26-32`).

### 4A.2. Part A — concrete producer/coalescer/consumer protocol

1. Keep the producer's existing maintenance/history loading, calculator,
   identity, snapshot lookup/insert and category insertion. Before either
   publication branch, acquire existing O with NOWAIT, perform nonmutating
   current access evaluation and require exactly one valid CURRENT epoch
   matching the loaded origin epoch. The private successful result is
   `{ ownerId, motorcycleId, ownershipEpoch, value }`, returned only through
   the acknowledged adapter. No origin epoch is added to the public DTO
   (`artifacts/api-server/src/routes/healthIntelligence.ts:179-212`).
2. Preserve `calculationKey` and single-flight producer work. The map carries
   the private envelope, not an authorization result. The leader retains the
   map entry through its own consumption; a follower does not remove it or
   consume another recalculation event. No automatic contention/UNKNOWN retry
   (`artifacts/api-server/src/routes/healthIntelligence.ts:214-241`).
3. **Every** caller, leader included, independently enters a fresh leased
   operation, acquires its existing O, evaluates current E/S/M at its own A,
   and compares its unique CURRENT epoch with the envelope's origin epoch.
   Owner/motorcycle namespace mismatches are unavailable; missing ownership
   or an epoch mismatch produces no protected value. A same-owner A→B→A
   transfer cannot reuse the original epoch's result. Stored OWNED alone,
   prior preflight or another caller's publication grants no authority.
4. `handleCurrent` obtains only the public value after that consumer's clean
   acknowledged completion. Existing current/categories/explanation and
   recalculation formatters, 404/423/400/409 behavior and explicit rate
   reservation logic remain; pending classification and ambiguous state
   return 503 without settlement or old-result fallback
   (`artifacts/api-server/src/routes/healthIntelligence.ts:287-320`).

The new SQL read adapter preserves the existing settled-domain predicate:
ACTIVE purchased-slot sum without a new valid-until filter; all subscription
rows and existing Plus statuses; complete live owner M ordered by creation/id;
included limit of one plus purchased slots. Any null classification or pending
permanent promotion is unavailable, not virtually settled. Invalid/incomplete
observations and duplicate/malformed CURRENT rows cannot authorize delivery
(`artifacts/api-server/src/lib/healthProtectedRead.ts:42-91`;
`artifacts/api-server/src/lib/healthAccessDecision.ts:51-84`).

The real global Health guard now performs an independent nonmutating
preflight using existing O and the same completion contract. Recalculation's
existing guard bypass remains; its publication/consumer gates do not bypass
authorization. Non-Health middleware retains its old resolver. Development
mock provisioning is skipped for motorcycle Health paths, avoiding hidden
account/O/E birth before the guard; ordinary provisioning remains unchanged.
Limiter/auth/router order is unchanged
(`artifacts/api-server/src/middlewares/garageAccess.ts:7-68`;
`artifacts/api-server/src/app.ts:214-219`).

The dependency binder caches only the imported database module, **not** a
client, transaction facade, observation, A, epoch or authorization. Each
operation invokes the executor independently; failed loading is not retried
or redirected (`artifacts/api-server/src/lib/healthProtectedRead.ts:10-17`).

### 4A.3. Part B — protected history boundary and assumptions

After the existing view-input validation, the history operation now acquires
existing O, evaluates nonmutating access, resolves the CURRENT epoch, selects
that epoch's snapshots and their categories, and builds the complete response
using **one leased transaction facade**. Before returning it, the operation
rechecks access at its original A and compares its final epoch with the initial
epoch. Snapshot motorcycle/epoch binding is checked. No history query or DTO
assembly is detached after the access transaction. `res.json` occurs only
after clean acknowledged completion. Missing bike remains 404; a known absent
CURRENT epoch preserves empty history. Ambiguous epoch, changed epoch, failed
category reads or UNKNOWN never produce a successful partial history
(`artifacts/api-server/src/routes/healthIntelligence.ts:321-372`).

**Isolation requirement:** the executor uses ordinary BEGIN / default
PostgreSQL READ COMMITTED; this patch does not select REPEATABLE READ,
SERIALIZABLE, extra locks or a retry protocol. All reads use the same client,
but that fact alone does not give an immutable statement snapshot.

**Concurrency assumptions:** participating access/membership/ownership writers
must acquire the relevant O before their effects and retain it through
termination; transfers must coordinate both owners. Snapshot/category
publication is atomic under this owner's O. Stored history is immutable, and
the known non-O motorcycle retention purge is restricted to already-deleted
roots: a protected live target cannot concurrently become purge-eligible
through a participating deletion. These source assumptions, not merely an
open transaction, establish the scoped read consistency. A bypassing issuer,
first membership insertion without O, or arbitrary direct category purge can
violate them. The final rereads detect visible access/epoch changes; they do
not universally exclude phantoms or arbitrary snapshot/category mutation.
Deployed issuer exclusion and native concurrency remain unverified.

“Cannot deliver across an epoch change” here means no old-origin value may
pass a consumer's current protected epoch decision. O covers that operation
through its acknowledged terminal boundary for participating writers; a
subsequent transfer is a subsequent operation. HTTP byte arrival is not a
new authorization point or a promise that ownership never changes after
completion. O is not retained across uncontrolled network completion, and
no pre-ACK response, authority lease, U/I/credit/proposal/workshop/outbox
coordination, hidden initialization or new coordination resource is introduced.

### 4A.4. Exact local changes, tests and remaining boundaries

Production changes:

- `artifacts/api-server/src/lib/healthProtectedRead.ts`: stable lazy dependency,
  strict completion consumption, execute-only nonmutating access and unique
  CURRENT epoch reader.
- `artifacts/api-server/src/routes/healthIntelligence.ts`: acknowledged producer,
  private origin envelope, independent coalesced consumers and whole protected
  history read/assembly.
- `artifacts/api-server/src/middlewares/garageAccess.ts` and
  `artifacts/api-server/src/app.ts`: Health-only preflight and non-Health-only
  development provisioning; ordinary resource behavior and mounting order
  retained.
- `lib/db/src/index.ts`: bind/export the existing Health executor/type on the
  existing pool. `lib/db/src/healthTransactionDisposition.ts` and
  `artifacts/api-server/src/lib/healthAccessDecision.ts`: update their now-wired
  status comments, not their algorithms.

**Final focused command, successfully completed with exit 0:**

```text
pnpm --filter @workspace/api-server exec vitest run --no-cache src/test/healthProtectedOutput.test.ts src/test/healthPublicationOwner.test.ts src/test/healthAccessDecision.test.ts src/lib/healthAuthorizationExpiry.test.ts
```

**80 tests passed in 4 files**: 38 real guard/SQL adapter/calculator/coalescer/
route/terminal-executor cases; 11 bounded existing-O cases; 21 settled-domain
access/parity cases; 10 isolated expiry cases. Only the 38-case suite is claimed
as the integrated protected-output path evidence. Its fake leased-client rows,
acknowledgements and failures are provided by
`artifacts/api-server/src/test/helpers/healthProtectedReadFixture.ts`; auth
identity and maintenance data loading are fake, not full application/Auth or
native database qualification.

Production-path cases include all five handlers; two coalesced callers with
independent authorization; a later waiter after same-owner epoch replacement;
revocation/pending/ambiguous state after publication; fresh consumer expiry
equality, unchanged original snapshot time/version and no delivery-time A
extension; missing/contended O; no settlement/birth/forbidden-resource SQL;
legitimate snapshot/category insertion on one producer client; producer and
consumer bad COMMIT acknowledgements, bad rollback and uncertain release;
history preflight gaps, category failure, epoch change during category reads,
same-client full assembly, withheld response while ACK is pending, UNKNOWN
history completion, known empty history and preserved original version/context
absence; one-event recalculation coalescing and the existing five-event quota.
Negative completion cases assert the intended SQL phase was actually reached.

**Verification incident, not counted as evidence:** initial concurrent test
attempts bypassed the alias mock during concurrent dynamic imports and loaded
the real database module. They unintentionally performed an existing-owner
lookup for the synthetic test owner; missing O rejected before access reads or
Health writes. This violated the no-connection constraint. A hard test guard
now rejects real PostgreSQL pool construction, and the stable lazy Health
binding avoids duplicate in-progress dependency resolution. Only the final
guarded completed command above is database-free evidence; no earlier failed
attempt is counted. No further database/AWS/service connection was made.

The DB package's declaration-only build completed. Full API
`tsc --noEmit --pretty false` does **not** pass: remaining diagnostics concern
the existing pg typing in `src/test/healthTransactionDisposition.test.ts`,
native-oracle imports pulling copied sources outside rootDir, and implicit
`this` in `src/test/replayPresentationL2Allocation.ts`. After rebuilding the
DB declarations, no diagnostic names the changed production/test scope.
This is not reported as a passing full typecheck.

No migration, credential-separation, calculator/formula/version/fingerprint
rewrite, subscription policy, odometer authority, component/AI/UI behavior,
historical mutation, worker exception or settlement entry point was
implemented. No app/service/workflow start/restart, deployment, Git operation
or pending-rebase resolution was attempted. Both local Part A/B blockers are
resolved; deployed participation/exclusion, native qualification, the separate
explicit settlement entry and worker coordination remain open under their
existing gates. Rollback would have to remove this coherent slice together;
no rollback or checkpoint action was performed. H0–H20 are unchanged and
Health V9 remains **OPEN**.

## Step 4B readiness — bounded soft-delete design review

This is a source-only review of DELETE `/motorcycles/:motorcycleId`, not
implementation authorization. The three selected architectural directions,
accepted owner contracts and original H0–H20 dependencies remain unchanged.
Earlier source/status descriptions in this document are historical; the
current files cited below control this review.

### 4B.1. Route compatibility — narrow correction specified, not implemented

**Current:** `artifacts/api-server/src/middlewares/garageAccess.ts:7-8,25-32`
uses case-insensitive Health classification, prefix extraction and recalculation
bypass. Captured IDs are passed unchanged (`:41`). The prefix change also sends
uppercase non-Health paths into the initializing/mutating ordinary branch
(`:49-58`); it is not unrelated-behavior preservation.

**Proposed exact correction:** retain case-insensitive Health classification
and recalculation exemption, but select the prefix expression by classification:

```ts
const healthPath = isMotorcycleHealthPath(req.path);
const match = req.path.match(
  healthPath ? /^\/motorcycles\/([^/]+)/i : /^\/motorcycles\/([^/]+)/,
);
```

Keep the existing `!match` continuation and case-insensitive recalculation
bypass. Do not normalize paths/IDs, change Express routing settings or broaden
ordinary provisioning/guard eligibility. Accepted mixed-case Health paths still
enter the protected branch, while uppercase non-Health prefixes regain their
old middleware bypass. This does not endorse the historical non-Health bypass
as a security design; correcting it would be a distinct approved scope.

**Future focused regressions:** actual Express matching plus real middleware
and route callbacks, shared I/O guard first; all Health outputs with lowercase,
mixed-case and uppercase prefixes/segments, mixed-case IDs, trailing slash,
recalculation bypass, no O insertion/reconciliation; lowercase non-Health retains
its ordinary guard, uppercase non-Health ownership retains bypass. Include
`healthier`/`health-recalculate` negatives and neighboring restore/permanent
routes. No matching or regression tests were executed in this review.

**Remaining approval:** review/apply this narrow compatibility repair only.
No owner approval for expanded uppercase non-Health guarding is inferred.

### 4B.2. Settlement — exact compatibility prerequisite remains

**Whole request, not merely the delete callback:**

1. Auth precedes non-Health development provisioning, rate limiting, garage
   guard and router (`artifacts/api-server/src/app.ts:187-219`).
   `provisionOutsideHealth` does not exempt deletion
   (`artifacts/api-server/src/middlewares/garageAccess.ts:11-16`).
   Development mock provisioning can insert U/O and credits in its own ordinary
   transaction, but does not reconcile classifications
   (`artifacts/api-server/src/lib/developmentMockAuth.ts:17-45`). It is a separate
   account-lifecycle operation, not authority for the subsequent deletion.
2. The ordinary garage guard uses `lockGarageOwner`, then
   `resolveAccessibleMotorcycle` in a preliminary transaction
   (`artifacts/api-server/src/middlewares/garageAccess.ts:49-58`).
   `lockGarageOwner` inserts O on conflict-do-nothing and takes blocking
   `FOR UPDATE` (`artifacts/api-server/src/lib/garageAccess.ts:178-182`).
   The resolver looks up the owner-scoped live target, then
   `assertGarageBikeAccessible` calls `reconcileGarageClassifications`
   (`:60-116,122-129`). Null assignment/permanent promotion can update other
   live motorcycles belonging to this owner. The preliminary transaction ends
   before the handler.
3. Router-level configuration-truth rejection precedes handler validation
   (`artifacts/api-server/src/routes/garage.ts:26-33`;
   `artifacts/api-server/src/lib/configurationTruth.ts:57-58,83-94`).
   Keep that existing 403 boundary, including its current path sensitivity.
4. The handler authenticates, rejects odometer-authority input and validates
   expectedRevision. Its separate transaction calls `lockSyncOwner`, a direct
   delegate to `lockGarageOwner` (`artifacts/api-server/src/routes/garage.ts:35-41,
   82-84,145-148,718-725`). It reads O and the owner-scoped target, rejects missing
   target with 404 and a tombstone with 409, then invokes the mutating access
   assertion again (`:726-739`). Revision comparison is enforced by the UPDATE,
   after access. Public revocations and sync/audit follow (`:742-746`).

**Smallest proposed edit surface:** a new, deletion-scoped nonmutating access
helper (proposed home `artifacts/api-server/src/lib/garageSoftDeleteAccess.ts`),
the exact DELETE root-path branch in the middleware, and this handler only.
Keep other ordinary resolver/capacity callers unchanged. After the compatibility
repair, select the middleware branch only for method DELETE and the exact root
path `/motorcycles/:id`, including Express's optional trailing slash; do not
select restore/permanent, GET/PATCH, ownership or other subresources. Uppercase
non-Health prefixes still bypass middleware historically, but the selected
handler must always do its protected nonmutating recheck.

Both deletion access sites must use the same transaction-local observer:
target lookup first; then capture the legacy authorization instant; sum this
owner's ACTIVE purchased_garage_slots without a validUntil filter; read ALL
owner subscriptions; read ALL live owner motorcycles in database
created_at/id order. These are the existing filters/predicate
(`artifacts/api-server/src/lib/garageAccess.ts:35-52,65-71,103-116`).
The existing pure evaluator can be reused without changing its algorithm
(`artifacts/api-server/src/lib/healthAccessDecision.ts:33-84`), but it is not
itself a protected access grant. No Health executor, epoch read or new Health
coordination resource belongs in this ordinary writer.

Settled observations retain the existing decision: OWNED or granting Plus,
subject to ordered capacity. Middleware missing/live-tombstone lookup continues;
handler missing/tombstone precedence remains 404/409 before observation.
Malformed/incomplete observations must not authorize deletion. No writes,
virtual settlement, eager promotion or post-delete reconciliation are proposed.
Deletion may leave surviving classifications pending for the separate explicit
settlement operation.

**Material counterexample / prerequisite:** exact authorization compatibility
does not extend to unsettled states. With zero purchased slots and no Plus,
a sole null-classified target becomes OWNED under the current reconciliation
and can be deleted. A sole SUBSCRIPTION_ONLY target is likewise promoted and
allowed when permanent capacity is free. Using stored labels alone would deny
where the current route allows; computing provisional assignments would add
virtual-settlement semantics. The evaluator instead refuses a decision on
null/promotion-pending populations (`:68-75`), including an otherwise OWNED
target when another row is unsettled.

**Recommended compatibility disposition, NOT already approved:** return 503
for unsettled deletion access, without mutation/fallback/retry, and require the
separate explicit settlement operation before deletion can proceed. Approval
of pending HEALTH 503 does not approve pending DELETE 503. This changes
availability/error precedence: preliminary pending access can precede handler
400/403/409, whereas current reconciliation may allow the request to reach
those later checks. Invalid observations also need a reviewed fail-closed
mapping. If exact legacy availability must be retained for these states, the
nonmutating deletion contract is not yet specified; do not invent an alternate
access rule or make deletion call settlement.

**Ordinary O proposal:** retain the current ordinary initializing/blocking
helper for these two non-Health transactions, under the terminal boundary
below. Do not silently convert it to Health's existing-only NOWAIT contract.
Missing O retains on-conflict insertion with clearEpoch 0; absent U/FK/storage
failure fails the transaction rather than provisioning U here. This is a
source-compatibility proposal, not proof of bounded waiting, acyclic implicit
FK locks, deployed account-lifecycle safety or universal exclusion. A change
to O birth/wait semantics would require its own explicit design/approval.

**Future regressions:** mounted guard plus handler with real helper logic and
fake ORM/lease; O-before-observation/effects in each transaction; preflight not
reused as authority; settled OWNED/Plus/capacity order and expiry equality;
null/promotion examples above and unrelated pending row; unchanged cross-owner
404, tombstone 409, access-before-revision behavior, truth/odometer rejection;
uppercase-root handler safety, missing/contended O, clearEpoch preservation;
no classification UPDATE anywhere, no shared-helper rewrite, and successful
OWNED deletion leaving surviving SUBSCRIPTION_ONLY pending. Pending/error
assertions must implement the specifically approved compatibility decision.

### 4B.3. Terminal outcome — narrow executor opt-in proposed

**Current:** `lib/db/src/index.ts:58-62` exports both ordinary Drizzle db and
the opt-in leased executor. Deletion uses `t.db.transaction` and sends 204 only
after its promise resolves (`artifacts/api-server/src/routes/garage.ts:724-750`).
The installed Drizzle 0.45.2 implementation
(`node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js:180-194`)
awaits BEGIN before its try, awaits COMMIT in the try, attempts ROLLBACK after
rejection and releases in finally. It does not verify the command tag/idle
transaction status or classify uncertain disposition; BEGIN rejection is
outside that release finally. Awaited ORM completion is therefore not the
required acknowledged-terminal proof. The preliminary guard also uses this
ordinary transaction path.

**Narrowest proposed implementation:** opt this handler AND only its selected
middleware transaction into existing `runD1Transaction`, keeping its shared
pool/schema and serialized ORM query facade. Do not change other
db.transaction consumers or use `runHealthTransaction`: Health exposes only
execute and returns a discriminated result, while deletion/helpers require
select/insert/update/execute and ordinary domain exception identity
(`lib/db/src/healthTransactionDisposition.ts:8-35,46-64,79-118`).
This is a newly reviewed ordinary-writer opt-in, not adoption of receipt/probe
business semantics and not blanket certification of all ORM callbacks.

`lib/db/src/transactionDisposition.ts:13-15,38-49,119-149,151-195` provides the
required facade and terminal sequence: command ACK plus expected status;
COMMIT_CONFIRMED or acknowledged rollback; clean release before returning
value or rethrowing the callback error. Require 204 only after successful
executor fulfillment. Infrastructure/UNKNOWN/uncertain release uses 503 even
after confirmed COMMIT; no success, second release, automatic retry, fresh
continuation or ORM fallback. A lost ACK may leave the deletion committed;
503 must not promise that no effects occurred.

**Compatibility requirements:** every helper query must use the leased facade
and be serially awaited; no tx.transaction/rollback/session/$client, control
SQL, retained builders or detached work. The inspected lock, observer proposal,
root UPDATE, three public revocations and
`recordSyncChange`/`recordAuditEvent`
(`artifacts/api-server/src/lib/syncPrimitives.ts:38-68`) fit that method surface.
Preserve all mutation atomicity, revision checks, 30-day retention, private
children, public revocations and sync/audit content. Domain errors retain
their route mapping only after acknowledged rollback and clean release;
termination failure supersedes them with 503. Preliminary next()/423 may
likewise be issued only after clean executor completion; its lease is not
carried into the handler.

Keep ordinary O held in the SAME mutation transaction through terminal
commit/rollback; retain lease ownership through disposition. PostgreSQL locks
end at transaction termination, not HTTP byte arrival or pool release.
getTransactionStatus is present in installed pg 8.22.0
(`node_modules/.pnpm/pg@8.22.0/node_modules/pg/lib/client.js:730-732`), but package
presence/source inspection is not native qualification. The executor can
retain a lease while an operation remains pending; no unevidenced timeout or
bounded-completion guarantee is added.

**Future focused regressions:** guard and real DELETE callback with shared I/O
isolation first and actual terminal executor over fake leased clients;
positive full deletion/atomic effects, withheld 204 while COMMIT is pending,
correct command tag/idle state and release-before-response; acknowledged clean
rollback preserving each business error; failed BEGIN, COMMIT tag/status/lost
ACK, rollback failure, active-client fatal event and throwing release all 503.
Assert the intended fault phase was reached, one disposal attempt, no fallback/
retry, no successful response and no success promise after committed-but-
uncertain release. Native lock/terminal/disposition schedules require separate
authorization and do not follow from these fake regressions.

### 4B.4. Readiness and review boundary

**Not fully specified / not safe to implement yet.** Route compatibility has a
narrow correction and the terminal boundary has a source-compatible candidate.
Deletion authorization is source-proven equivalent only on settled observations;
pending DELETE compatibility/error precedence remains an exact approval
prerequisite. The standalone settlement entry/authorization/lifecycle remains
unimplemented and must not be invented or integrated here. The recommended
ordinary-O/executor opt-in and exact future edit/test scope also require review
before implementation. No blocker is silently waived by the selected directions.

This review changed this existing draft and recorded the explicit ordinary-
mutation settlement constraint in existing memory only. No production code,
tests, migrations, credentials, deployment settings or Git state were changed;
no tests/app/workflows/services were started, no AWS/database/external-service
connections were made, and the pending rebase was left untouched. Historical
test counts above are not new verification results. No new planning document
was created. Database-level writer admission and Health V9 closure are NOT
claimed; original H0–H20 dependencies remain open as previously classified.
