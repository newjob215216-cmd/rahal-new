# 4E — expanded writer roster

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Evidence, notation and scope

This is a new source inspection, not adoption of the 4D graph as fact. Source references are relative to `artifacts/api-server/src/`, except explicitly workspace-qualified schema paths. Mounted routes: `routes/index.ts:32–62`. Scheduled writers: `index.ts:32–99`. The serving-source boundary includes mounted legacy routes and privileged operators; it does not attest which build is deployed.

A = application writer in contract; B = proven nonmutating to V9 material in isolation, retained where it participates in the resource graph; C = unknown enabled relevant issuer, blocking; D = isolated development/test executable; E = migration/repair; F = provider/autonomous SQL; G = documentary. An A label is not a safety finding.

O includes owner INSERT uniqueness/FK, then row lock, not just the latter. U is the user parent, **including email and username uniqueness**, not only its primary key. I is `(owner_id,operation_id)` in sync_operations. P/M/E/H/S/R/K/Q/W/BIL/CR/Y/J/X/C denote motorcycle, maintenance, ownership epoch, history, session, saved ride, catalog, credential, workshop, billing, credits/proposals, sync state, outbox, snapshot/category. `UF` means actual parent-FK work on U, not an explicit U FOR UPDATE; its occurrence depends on an INSERT/update actually taking place. Ordinary reads are not lock arrows.

Schema: `lib/db/src/schema/rahal.ts:46–62,262–271,302–307`. U has unique email and unique usernameCanonical. O has PK owner_id and U FK. I has owner/operation uniqueness and U FK, **not O/P/E FK**. Thus committed I can exist without O; absence of U is a different condition.

Lifecycle profiles below are part of each table row:

* **O-profile:** existing U/missing O can initialize O, subject to route prerequisites; existing U/O can execute; absent U cannot successfully create O through its FK. Does not create U. Can overlap bootstrap/delete, transfer and receipt issuers; overlap is not proof both succeed. Target-dependent routes still require their P/E.
* **I-profile:** can claim I with existing U and no O; absent U new claim fails FK; a pre-existing matching I can replay only where the route's earlier checks allow it. Does not create U. Can overlap all three actor groups.
* **U-profile:** bootstrap alone creates U; username/admin provision require an existing U. Their parent locks can overlap all owner/receipt/transfer writers.
* **N-profile:** no U/O initializer or shared-I claim; existing/absent U affects authentication or referenced parents as indicated. Overlap with delete/transfer/receipts remains possible through listed resources; no fictitious U-creation capability.

Every tx releases at COMMIT/ROLLBACK. Response wrappers and auth checks are not dropped from replay simply because a receipt is found.

## All shared receipt claim families, reconstructed

`h` below means SHA256 of recursive canonical JSON (`lib/syncPrimitives.ts:4–12`). Ownership uses SHA256 of ordinary JSON.stringify instead (`ownership.ts:39–58`). All caller IDs remain owner scoped. Fixed prefixes differ from maintenance, but raw issuers can choose the complete prefixed string.

| Writer / classification / source | Key, caller control, normalization and hash | Actual tx prefix; replay; lifecycle/overlap |
|---|---|---|
| Sync mutate A `sync.ts:135–198,209–515` | Raw caller nonempty ≤256; no trim; h(entire body); can equal maintenance key | Preclaim authority/immutable checks → I[UF] → replay → O[UF] → fresh epoch/access/P/child M,R,Y. I-profile then O-profile; clear/delete dispatch included |
| Sync clear A `sync.ts:533–579` | Raw caller ≤256, h(entire body); can equal maintenance | I[UF] → replay → O → selected P/share/listing/Q/evidence/Y → I response → epoch increment. I/O profiles; clear is not ordinary mutation |
| Ride state A `ride.ts:114–187,438–476` | Raw caller ≤256, h(original body), not uppercased-command replacement body; can equal maintenance | I[UF] → replay → P before existing S; new START S INSERT/P FK; SAVE R/P mileage. **No current O**. I-profile; transfer revalidation after receipt |
| Motorcycle create A `garage.ts:295–423` | Optional raw caller; motorcycle-create:op; h({kind:"motorcycle-create",body}) | Optional I[UF] → replay → O → capacity/configuration/identity/P/E/assets/Y. I/O profiles; supplied id permits no-I path; current owner population creation |
| Mounted legacy ride create A `garage.ts:856–927` | Optional raw caller ≤256; ride-create:op; h({kind:"ride-create",motorcycleId,body}) | **Separate** O/access preflight tx → new tx I[UF]/replay → O → P access → R/clientRequestId dedup → mileage/Y. O-profile preflight, I-profile actual callback; not D |
| Maintenance A `maintenance.ts:304,348–418` | Caller trim/slice128; maintenance-complete:bike:op; h({ownerId,motorcycleId,action:"maintenance.complete",request:cleanBody}) | O/access → W/QR when needed → P → current state/mileage/catalog → I → M/audit/Y. O-profile; replay requires earlier current authorization/state; invoice/event/completion uniqueness |
| Photo attach/remove A `garage.ts:605–697` | Caller strings; photo-attach:op / photo-remove:op; route-local h body/envelope, unchanged | O → bike → I/replay → claim/asset/P. O-profile; asset/claim uniqueness/FKs; transfer can change access; no transfer execution |
| History create/correct A `history.ts:306–372` | Trim ≤128; history-event:bike:op; h({ownerId,motorcycleId,action,request:clean}) | O/access → P/attachments → I/replay → correction H lock → H/self-FK/operation uniqueness/Y. O-profile; deletion/tombstone history is dedicated, not raw sync |
| Component create/activate/remove/replace A `components.ts:143–157,223–239,452–621` | Validated bounded/trimmed op; component:bike:op; h({action,ownerId,motorcycleId,componentId where applicable,request:input}) | O/access → P → E → I/replay → component transitions/profile/evidence. O-profile; replay returns idempotent wrapper; transfer redacts transition operation fields, not all I |
| Transfer credential create/revoke A `ownership.ts:239–272,332–353` | Caller nonempty; transfer-credential:bike:op / transfer-revoke:credential:op; local JSON body hash | O → I/replay → Q → P/access. O-profile; credential creation/revocation, not owner transfer itself |
| Transfer confirmation A `ownership.ts:415–543` | Caller nonempty; ownership-transfer:credential:op under recipient; JSON({credentialId,credential:credentialHash}) | Plain I replay read → sorted distinct all O → Q → replay reread → P/access → E → I[UF] → epoch/private/P/Y updates. O-profile for both owners; old-owner receipts not rekeyed |
| Knowledge commands A/B `manufacturerKnowledge.ts:103–105,133–143,275–777` | Trim caller op; knowledge:op; h({method,route,resources:req.params,body}) | I[UF]/replay → K/profile/source/version/fact/conflict; optional source P FK; audit UF. **No O**. I-profile; source may target another owner's exactly matching P |

Knowledge claim callers are 276,299,352,473,499,569,607,639,731,777: profile/config creation; profile status; profile-source association; source create; version allocation; source/version verification; source/version lifecycle aliases; version chunks/facts; conflict create; conflict edit. Profile-only/link/chunk payload is B in isolation; configuration/source/version/fact/conflict effects are A. All are mounted privileged serving routes, not test-only. Source FOR UPDATE precedes version allocation at 505–518.

Exact less-common hash/replay constructions:

* Photo attach: h({motorcycleId:bike.id,claimId,expectedRevision:expected}); remove: h({motorcycleId:bike.id,operationId:req.body.operationId,expectedRevision:expected}) (`garage.ts:615,673`).
* Transfer credential create JSON body is {motorcycleId,expiresInMinutes}; revoke is {motorcycleId,credentialId} (`ownership.ts:242,335`). These are not entire-request canonical hashes.
* Passport uses **settings equality, not a stored request digest**: `idempotentSettingsMatch(prior,parsed.profile,parsed.settings,expiresAt,expiresInDays)` at `passport.ts:347–350`; replay never recreates the secret token.
* Sale hashes JSON({type,body:canonicalBody(body)}) at `saleListing.ts:153`; CREATE uses req.body, edits use operationType/req.body, status uses {status,operationId,expectedRevision} at 193/269/315.
* Billing event hash at `billing.ts:32–42` is SHA256 JSON of provider, transaction, product, event, originalTransactionId, ISO event time, normalized version, status, numeric quantity, purchaseType, purchasedAt, subscriptionId/status, period end and canceledAt with explicit null/default handling. It is not a raw I body hash.
* OCR setup uses SHA256 JSON({motorcycleId,objectPath,kind:"receipt"}) (`aiReceipt.ts:97`); the credit request identity is separate. Other AI credit calls retain their operation-specific requestId/requestHash (`lib/aiCredits.ts:295–337`), not shared-I namespaces.

## Additional U/O/I and source/output actors

| Writer / exact boundary | Class, initialization/replay/key behavior | U/O/P/M/H/E/resource positions and overlaps |
|---|---|---|
| Account bootstrap `account.ts:44–119` | A owner initializer; U-profile; no I/op/hash | One tx **U upsert(email unique) → O INSERT**, no O FOR UPDATE. Creates new U; initializes missing O; existing O no-op. Overlaps deletion/transfer/receipts, no P itself |
| Username update `account.ts:170–211` | B user presentation payload, **required U graph participant**; U-profile; no I | U FOR UPDATE → cooldown/window checks → usernameCanonical unique UPDATE. Missing U gives ACCOUNT_NOT_BOOTSTRAPPED. No O/P; eligible cross-account name exchange exposes R4 |
| Account import `account.ts:233–406` | A mounted import, O-profile, no shared I; owner/local-ID dedup | O[UF] → epoch zero → identity/capacity/BIL/P/E/R/schedule/M; imported M evidence downgrade. Not E merely because called migration |
| Account deletion `account.ts:511–592`; `privateHistory.ts:258–270` | A, O-profile; no receipt replay protocol | O → any-retained-E denial → dependent/J/workshop cleanup → I DELETE → Y/O DELETE → BIL/P/**U DELETE**. Empty accounts can succeed; transferred accounts retaining E cannot |
| Garage edit/state/restore/resource/mileage `garage.ts:479–838,931–1051` | A, O-profile; table-local event/asset operation IDs, not I | O/access → P/resource/M/claim/evidence/Y/J. Observations/proposals do not independently confer official mileage authority |
| Access helper `garageAccess.ts:60–100,178–181` | A helper, O-profile through callers | O init[UF]/row precedes callers' reconciliation P updates; updates classification/updatedAt only. “Read” route can therefore be A |
| Sync pull `sync.ts:104–128` | A owner boundary, O-profile, no I | O before current clear state/Y reads; does not increment epoch |
| Billing `billing.ts:139–182,200–258,296–300,344–346` | A, O-profile, provider transaction/event and subscription keys, separate payload hash/order | O → BIL[UF]/unique events/purchases/entitlements → access P. Cross-account association denied; external verification F, application DML A |
| Passport `passport.ts:305–448,485–491` | A via access, O-profile; trim ≤128 operation; separate share uniqueness, not I | O/access → P/E/share. Public discovery plain SELECT then O, not share lock → O. Transfer/expiry can deny current access |
| Sale `saleListing.ts:91–118,196–327,359–365` | A via access, O-profile; trimmed op; separate listing-operation owner/op uniqueness and local action/body hash | O/access → P/E or listing/E FOR UPDATE → operation receipt/revision/privacy updates. Public discovery is a read; transfer archives |
| OCR confirmation `aiReceipt.ts:223–249` | A, O-profile; proposal/credit request IDs, not I | O → proposal → current scanner access/epoch → P → M → credit/proposal/Y/audit. No confirmed evidence from unaccepted proposal |
| Other AI/OCR/media `ai.ts:121–124,807–1035`; `aiReceipt.ts:102–167`; `aiMedia.ts:186,300,471` | A through access; pure CR bookkeeping B; O-profile setup, N-profile provider/finalization phases | Separate O/access/CR/claim/conversation txs; provider call not retained transaction. Pure proposal finalization does not subsequently lock O |
| Storage `storage.ts:23–29,44–74,131–156` | A access, B pure cleanup; O-profile; UUID/path/generation dedup, not I | O/access/claim. Cleanup discovery reads → sorted owners O → liveness rechecks; no pre-O claim tuple lock |
| Workshop create/QR issue/rotate/revoke `workshops.ts:104–155` | B to V9 material alone, W dependency of A completion; N-profile | W → QR/admin/user-FK/audit resources; no O/I. Operator auth is not serving exclusion |
| Admin config `admin.ts:596–630` | A N-profile; normalized catalog unique key, no I | Statement configuration INSERT/status UPDATE then separate audit. Profile-only admin status is B in isolation |
| Catalog request `motorcycleCatalog.ts:70` | B request payload, N-profile | Request INSERT/user FK where declared; no new configuration/Health receipt by merely requesting catalog support |
| vPIC `vpicCatalogImporter.ts:136–169,195–284,316–321` | A executable importer, N-profile; deterministic catalog IDs/checksums, no I | Task tx K insert/update/source/spec/image links; separate task/run/source phases and retirement K transaction. No O; development command label not production-data exclusion |
| Current Health `healthIntelligence.ts:173–223,325–340` | A output, O-profile; semantic snapshot/category identity, **not I** | Detached work → O/access/E → X unique/P FK → C; current body unchanged and not the H4 protected candidate |
| Motorcycle retention `garage.ts:156–214` | A scheduled, N-profile; no I claim/delete-all | P FOR UPDATE → J/AI → C/X purge → source unlink/children M/H/E/P deletes. No O |
| Saved ride retention `ride.ts:554–604` | B numerical payload alone, required receipt cleanup; N-profile | R FOR UPDATE → Y redaction → existing I response UPDATE across owners → R DELETE. I response SELECT is not a reservation |
| Discard recovery `ride.ts:511–539` | B, N-profile | S conditional UPDATE → attempt audit uniqueness; audit has **no P/U FK** (`schema/rahal.ts:878–893`, migration 0053). No imaginary S→P edge |
| Credit recovery `creditRecovery.ts:9–20` | B bookkeeping/A through relevant helpers; O-profile | Candidate read → per-owner tx O → CR → proposal expiry |
| Private/media cleanup `privateObjectCleanup.ts:78–106`; `aiMediaCleanup.ts:7–35` | B, N-profile then sorted O callback where applicable | Completed J claim statement → callback/provider/owner tx → later token-conditioned job update; no retained J→O across commits |
| Admin activity I read `admin.ts:292` | B, N-profile | SELECT aggregate only, no I modification |
| Admin provision `lib/provisionAdmin.ts:10–40` | E operator repair; explicitly retained U participant if admitted alongside service | Existing U FOR UPDATE → admin-principal row/upsert → audit → commit; creates no U/O/I; do not call it harmless because uncommon |

N-profile workers can overlap deletion/transfer/receipt writers on listed rows; a target removed before their current recheck can make them no-op. Absence of an initializing U/O call does not mean they cannot block U/O writers.

## Repository admission search

Searches for sync_operations/syncOperationsTable, owner initializers, U INSERT/UPDATE/DELETE, transaction/lock calls, route mounts, scripts and timers found the eight shared-I claim source files above; account deletes I and ride edits retained responses. Metadata/schema-generation reads in sync remain reads. Dynamic sync dispatch does not expose arbitrary tables.

Development mock bootstrap (`lib/developmentMockAuth.ts:9–40`) uses U INSERT DO NOTHING → O INSERT → development credits; D because its predicate rejects deployed runtime. Its delegated application routes remain their actual classifications. Simulator registration (`scripts/registerSimulatorMotorcycle.ts:14–24,92–142`) rejects deployed runtime, enables test auth and delegates HTTP mutation; D, not a direct alternative receipt issuer. Voice E2E delegates AI HTTP (D). Tests/fixtures D; `lib/db/src/phase2.ts` and migrations E; previous proposals G. Arbitrary DBA SQL/REINDEX/providers F, outside the guarantee.

No specific uncharacterized enabled issuer was found in inspected entry points. This is not an assertion that arbitrary executables may be enabled safely. An added/mismatched enabled relevant issuer becomes C and blocks completion. Runtime qualification not having occurred is **not** by itself BLOCKED.
