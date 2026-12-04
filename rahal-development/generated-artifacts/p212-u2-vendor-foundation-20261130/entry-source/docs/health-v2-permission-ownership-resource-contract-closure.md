# Health V2 — permission, ownership and resource contract closure

## 1. Scope

**DOCUMENTARY SPECIFICATION ONLY — NO IMPLEMENTATION AUTHORIZATION.** Baseline: clean `472e1ba`. Governing brief: `attached_assets/Pasted-MAX-RAHAL-PERMISSION-OWNERSHIP-RESOURCE-CONTRACT-CLOSUR_1790897180796.txt`, read in full. This package specifies boundaries; it does not fix current access, close privacy, establish compliance, prove encryption or prove deletion.

CURRENT means inspected repository behavior, not deployed behavior. PROPOSED means a future normative constraint, not an implemented safeguard or an approved product/legal policy. OPEN means unresolved; UNKNOWN means evidence unavailable. “Must” below constrains the proposed contract only. Unresolved authority fails closed for the dependent operation; it does not authorize fabricated defaults.

The previous Master Architecture Review is a **supplied review conclusion**, not a repository artifact or a new independent approval. Its category-J next-package conclusion and concerns about prior-owner bytes, ambiguous grant principals, grant-revision synchronization, upload acknowledgements, cache identity and unknown copies are reconciled here with actual sources. No external approval was obtained.

Central answer: authorize an identified acting principal on behalf of an identified grantee, against exact resource versions and original/current ownership epochs, for explicit actions, planes, purposes and destinations, under a resolved current grant and policy. Access ends at the earliest applicable expiry, revocation, epoch retirement, deletion or device/account invalidation. Local leases are bounded exceptions for local work, not proof of current server authority. Previously disclosed copies cannot be recalled by a permission decision.

Paths abbreviated `routes/`, `lib/`, `middlewares/` below are under `artifacts/api-server/src/`; `schema` means `lib/db/src/schema/rahal.ts`. Citations name inspected symbols or line ranges at this baseline. All 29 numbered sections are documentary deliverables.

## 2. Current source findings

| Ref | CURRENT source and traced decision | Consequence, not proposed policy |
|---|---|---|
| S01 | `lib/authenticatedUser.ts:11–24`; `lib/developmentMockAuth.ts` | Production identity comes from Clerk; test signed identity is environment-gated, development mock has its own guard. Identity alone is not resource authority. Actual tenant/session configuration UNKNOWN. |
| S02 | `lib/garageAccess.ts:46–132`, `middlewares/garageAccess.ts:12–48`, `routes/garage.ts:45–49,87–94,849–853` | Accessible current-owner bike plus entitlement gates the generic list; list selects resource rows by bike, not originating owner/epoch. Middleware does not itself grant access when resolution returns absent; handlers must authorize. |
| S03 | `routes/storage.ts:16–71,75–112`; `lib/objectStorage.ts:9–67` | Upload request checks accessible bike; completion validates claim owner/status/provider metadata. GET joins documents, receipt URLs and part photos to current bike owner; primary/legacy bike images have separate active-image checks. Stream follows transaction. No global purpose-grant resolver. |
| S04 | `routes/ownership.ts:100–195,408–541` | Transfer locks participants, retires ownership row, creates a new epoch, changes owner, archives active/draft Sale, removes ride sessions/attempt audits and unused claims, redacts components/links; sync projections are sanitized. It does not purge retained legacy documents, maintenance records, parts or saved rides. |
| S05 | `routes/components.ts:128–172,429–547`; `schema:1227–1371` | Component commands/readers resolve current ownership; evidence must belong to bike and owner. Transfer rewrites component owner/epoch and redacts serial/source/private snapshots; not an immutable original-epoch implementation. |
| S06 | `routes/maintenance.ts:58–134,277–282,295–406`; `lib/maintenanceCommand.ts:32–144`; `lib/evidenceAuthority.ts` | Owner/context/revision/idempotency and authority-input guards exist. Invoice fingerprint deduplicates, not authenticates; OCR confirmation remains owner-recorded verification. |
| S07 | `routes/history.ts:88–226,230–302,335–345` | Bike-owner history composes maintenance notes/cost and part notes as well as sanitized component transitions. Attachment binding accepts same-bike documents or qualifying owner claims. Transfer-safe sync is not a restriction on this composer. |
| S08 | `routes/healthIntelligence.ts:80–160,167–254,302–339`; `schema:1597–1650` | V9 loader derives from retained facts; snapshots have epoch. Exact V9 lookup differs from newest persisted readers without version selection. Fingerprint is not a complete authorized replay manifest. |
| S09 | `routes/passport.ts:16–120,202–267,316–365,471–507` | Explicit consent/settings and selected IDs; public resolver checks current epoch, expiry and revoked state, then garage access. Metadata-only document sections; photos empty, not public private-object URLs. Composer mixes live facts and persisted Health. |
| S10 | `routes/saleListing.ts:158–174,298–371` | Reuses Passport; selected nonprivate document metadata receives `DOCUMENT_VERIFIED` label without an independent verification act. SOLD removes contact; public reader permits ACTIVE/SOLD only with current epoch and expiry. |
| S11 | `routes/ai.ts:127–263,780–1042`; `lib/openAiProvider.ts:13–30` | Context queries current bike ownership: maintenance excludes notes/receipts, documents require nonprivate, but rides/parts/history metadata are not universally original-epoch filtered. Health is current-epoch but context omits calculation-version identity. Conversation/provider output is not command authority. |
| S12 | `routes/aiReceipt.ts:30–48,189–222`; `routes/aiMedia.ts:277–550` | Receipt image bytes go to cloud extraction; media vision/voice also egress. Receipt proposal commit rechecks owner/revision and writes maintenance, distinct from extraction and upload completion. Provider retention cannot be inferred. |
| S13 | `routes/sync.ts:69–121,181–246,343–366,541–576`; `lib/history-sync/src/index.ts` (`appendHistoryOperation`, `drainHistoryOutboxNow`) | Hash receipts, owner locking, revisions, tombstones and account `clearEpoch`; no general original-ownership-epoch plus grant-revision envelope. Coalesced pending intent is not immutable accepted history. |
| S14 | `artifacts/rahal/context/HealthContext.tsx:66–225`; `artifacts/rahal/context/PassportContext.tsx:38–63,88–113,187–213`; `artifacts/rahal/lib/accountStorage.ts:65–115,385–403`; `artifacts/rahal/lib/activeRide.ts` (journal/persistence); `artifacts/rahal/lib/rideOutbox.ts` | Scoped AsyncStorage and cleanup-generation fencing exist; Passport strips credentials; pending rides can intentionally survive cleanup. No established encrypted transactional permission-aware local DB. Account/bike keys are not the complete epoch/version/grant tuple. |
| S15 | `routes/account.ts:466–594`; `routes/garage.ts:790–839,1030–1050`; `lib/privateObjectCleanup.ts:34–190`; `artifacts/rahal/app/account.tsx:291–306` | Account deletion locks owner and **blocks if any ownership history exists**, including historical ownership. Otherwise gathers cleanup and deletes rows. Mobile clears local state before remote success. Cleanup checks live references, retries and can become TERMINAL; account deletion success is not global byte erasure. |
| S16 | `routes/admin.ts:35–87,347–377,529–553`; `routes/billing.ts:57–59,62–214,296–361`; `lib/garageAccess.ts:3,46–132` | DB active ADMIN, not client role, gates admin; coarse scope and best-effort denied audit. Billing/garage PAST_DUE policy differs. Paid allowance is not evidential authority. |
| S17 | `artifacts/rahal/lib/passportShare.ts:19–46`; `lib/passportDocumentSigning.ts:4–10,96–103` | URL syntax permits arbitrary HTTPS host; QR/copy is a locator, not issuer trust. Signing module is contract-only. |
| S18 | `schema:158–308,507–693,762–1048,1227–1428,1431–1755`; `lib/api-spec/openapi.yaml:3428–3457,4602–4613`; `lib/api-zod/src/generated/api.ts` (`replaySyncMutationBody`, Health shapes); `lib/api-client-react/src/generated/api.schemas.ts` (`SyncMutation`, Health shapes) | Legacy documents/parts/receipts lack universal original-epoch grant fields. Generated sync reflects clearEpoch, not future grant revisions; public Health constrains 9.0.0. These drafts are not generated API/Zod/OpenAPI. |

Reconciled master study: `docs/health-v2-master-readiness-study.md` A, G–K, Q–Z, AB, AD–AF. Relevant gate sources: `health-v2-d01-catalog-authority-specification-v2-2.md` §§1–3 (prior-owner proof suppression); `health-v2-d02-component-profile-contract.md` (profile authority); `health-v2-d03-verification-policy-specification.md` (claim-specific authority); `health-v2-d04-causal-boundary.md`; `health-v2-d05-sparse-evidence-eligibility.md`; `health-v2-d06-usage-environment-telemetry.md`; `health-v2-d07-odometer-authority.md`; `health-v2-d08-aggregation-calibration-model-selection.md`; `health-v2-d09-manifest-privacy-replay-closure.md` (copy/replay limitations); `health-v2-d10-compatibility-versioning-closure.md` (synthetic versus released compatibility); `health-v2-d11-final-acceptance-and-decision-reconciliation.md:7–24,174–182`. All are in `docs/`. Their bounded engineering/documentary closure does not close whole D01–D11.

## 3. Resource taxonomy

Every row is a security boundary, not necessarily a separate table. C = CURRENT backing; P = PROPOSED split where no standalone production object exists. Copy profile references in the last column are expanded, for every row, in §18. Plane definitions are field allowlists, not permission grants.

| ID | Resource | Real source / proposed boundary | Metadata plane versus content plane | Copy profile |
|---|---|---|---|---|
| R01 | IDENTITY | C schema `motorcyclesTable`, S02 | Minimal application identity vs VIN/plate/description | D |
| R02 | CONFIGURATION | C `motorcycleConfigurationsTable`, saved `configurationId`, S06 | Catalog tuple/version vs licensed source details/private assignment proof | D |
| R03 | COMPONENT | C `motorcycleComponentsTable`, legacy `partsTable`, S05 | Type/slot/generation/install facts vs notes/source/overrides | D |
| R04 | COMPONENT SERIAL | C component `serialNumber`, S04 | Withheld-presence status vs serial string | D |
| R05 | COMPONENT PHOTO | C legacy `parts.photoUrl`; P instance attachment split | Permitted type/status vs image/object reference | O |
| R06 | COMPONENT DOCUMENT | C `componentEvidenceLinksTable`; P independent byte policy | Permitted link status vs underlying document | O |
| R07 | MAINTENANCE RECORD | C `maintenanceRecordsTable`, S06 | Work/date/mileage/provenance summary vs cost/notes/issuer detail | D |
| R08 | MAINTENANCE RECEIPT | C `receiptUrl`, invoice/OCR fields, S03/S12 | Presence/availability vs PDF/image/extracted private fields | O |
| R09 | MAINTENANCE PHOTO | P typed attachment under maintenance/evidence; C shared image upload | Status/type vs image | O |
| R10 | EVIDENCE ARTIFACT | C document/upload backing; P universal artifact resolver | Availability/version vs raw proof | O |
| R11 | EVIDENCE METADATA | C `motorcycleEvidenceTable`, links, S05 | Claim scope/status vs title/notes/custody identifying material | D |
| R12 | DOCUMENT | C `documentsTable`, S02/S03 | Allowlisted type/MIME vs name if sensitive and all file content | O |
| R13 | PHOTO | C `motorcycleAssetsTable`, `imageUrl`, S03 | Asset status/version vs image/EXIF | O |
| R14 | RIDE | C `ridesTable`, S13 | Approved technical aggregate vs personal times/speeds/locations | D |
| R15 | GPS / ROUTE | C ride `route/startLocation/endLocation`, mobile journal | Coarse availability vs coordinates and route detail | L |
| R16 | MILEAGE | C `currentMileage`, mileage events/corrections | Accepted value/as-of/authority vs observation attachments and private rationale | D |
| R17 | INCIDENT | C `motorcycleHistoryEventsTable` DAMAGE/INCIDENT | Approved category/date/severity vs narrative/attachments | D |
| R18 | HISTORY EVENT | C history composer, profile/component transitions | Approved technical event vs attribution/private details | D |
| R19 | HEALTH RESULT | C snapshots/categories, S08 | Version/as-of/availability vs authorized result detail | D |
| R20 | HEALTH MANIFEST | P master O; internal `lib/healthManifestClosure.ts:98–173` | Replay status/version vs lawful input resolver graph | F |
| R21 | HEALTH INPUT | C S08 loader; P pinned canonical input | Input kind/version/eligibility vs exact source payload | F |
| R22 | PASSPORT | C share settings + composer, S09 | Profile/settings status vs private owner preview | D |
| R23 | PASSPORT PROJECTION | C composed DTO/HTML, S09; P immutable version identity | Projection ID/as-of vs selected DTO fields | P |
| R24 | QR REFERENCE | C S17 URL helper; P trusted issuer reference | Type/issuer hint vs locator (potential bearer secret) | P |
| R25 | QR SHARE | C Passport/workshop credential URLs, S09/S17 | Revocation/expiry status vs bearer credential | P |
| R26 | AI CONVERSATION | C `aiConversationsTable/aiMessagesTable`, S11 | Owner-local title/time vs prompts/messages/context | A |
| R27 | AI INPUT MEDIA | C `aiMediaRequestsTable`, S12 | Processing status vs image/audio | A |
| R28 | AI OUTPUT | C AI messages/media response, S11/S12 | Model/status vs response/extracted text | A |
| R29 | AI RECEIPT PROPOSAL | C `aiReceiptProposalsTable`, S12 | Pending/committed/version vs OCR fields | A |
| R30 | PROVIDER COPY | C S12 provider requests; P copy registry | Destination/status UNKNOWN vs transmitted content | A |
| R31 | SYNC OPERATION | C `syncOperationsTable`, mobile outbox, S13 | Operation/hash/status vs command payload | Q |
| R32 | SYNC RECEIPT | C saved sync response, S13; P permission-aware receipt | Decision/revision vs canonical response projection | Q |
| R33 | LOCAL CACHE | C S14 Health/Passport/garage caches | Cache tuple/stale flag vs cached payload | L |
| R34 | LOCAL PENDING QUEUE | C history/ride outboxes, S13/S14 | Pending identity/status vs unaccepted command/media | L |
| R35 | AUDIT RECORD | C `auditLogsTable`, AI audits; P §19 | Action/time/outcome vs restricted references, never source bytes | S |
| R36 | PERMISSION RECORD | C Passport consent flags only; P §24 general grants | Revision/status vs restricted scope/principal references | S |
| R37 | ENTITLEMENT RECORD | C `billingEntitlementsTable`, S16 | Feature/status/validity vs account/transaction linkage | B |
| R38 | BILLING RECORD | C billing events/purchases/subscriptions, S16 | Transaction/status vs financial/provider details | B |
| R39 | PUBLIC / SALE PROJECTION | C Sale DTO/HTML, S10 | Listing status/version vs approved listing/contact fields | P |
| R40 | ADMIN OPERATION RECORD | C `adminAuditLogsTable`, S16 | Operation/outcome vs privileged target/actor references | S |
| R41 | MAINTENANCE SCHEDULE | C `maintenanceSchedulesTable`, S06 | Rule/due summary vs source/private reminder context | D |
| R42 | FUEL LOG | C `fuelLogsTable`, S02/S04 | Approved aggregate vs purchase/date/location-linked detail | D |
| R43 | EXPENSE | C `expensesTable`, S02/S04 | Approved category/aggregate vs amount/description/personal details | D |
| R44 | OWNERSHIP / TRANSFER CREDENTIAL | C ownership/transfer tables, S04 | Approved period/count/status vs owner identities and credential | S |
| R45 | UPLOAD CLAIM | C `uploadClaimsTable`, S03 | Claim lifecycle/size/MIME vs object capability/name | Q |
| R46 | RIDE SESSION / ATTEMPT JOURNAL | C ride sessions/audits/mobile activeRide, S04/S14 | Local pending/recovery status vs route and commands | L |
| R47 | DELETION / CLEANUP RECORD | C cleanup jobs/ride tombstones, S15 | Pending/terminal/deleted state vs restricted object references | S |
| R48 | WORKSHOP IDENTITY / ATTESTATION | C workshop/admin/QR association; P qualified attestation | Public business identity vs private association/proof | D |

No row's metadata is globally public: existence, names, hashes and linkability can themselves be sensitive. Resource intersection applies: R08 represented inside R07 or R21 still requires R08 content authority. Copy class never grants authority.

## 4. Actor taxonomy

PROPOSED capabilities below are ceilings. `G` = only explicit grant over resources the principal can lawfully delegate; `R` = may revoke own/delegated grants within authority, never erase disclosed copies; `m/b` = selected metadata/content only under independent grants; `c` = propose authorized domain commands, not automatic acceptance; `v` = separately qualified claim/method/act, never role alone; `–` = none. Survival columns concern *authority*, not physical copy survival.

| Actor | Identity / account / human or service | Authority source | Grant | Revoke | Metadata | Bytes | Commands | Verification | Survives transfer | Survives account deletion |
|---|---|---|---|---|---|---|---|---|---|---|
| Current owner | Authenticated user/account, human | Current epoch plus resource rights | G | R | m | b | c | – | No bike grant; only separately scoped personal retention | No user grant |
| Previous owner | Authenticated former account, human | Original personal rights, OPEN lawful retention | G personal only | R | m personal | b personal | c personal requests, no current-bike edit | – | Separate personal grant only | No user grant |
| Future owner / transferee | Recipient account, human | Minimal transfer-preview grant, then new epoch | – before acceptance | R own consent | m preview | – by default | c accept transfer | – | New authority only | No |
| Authorized delegate | Named account, human/service distinction explicit | Bounded delegator chain, non-escalation | Only if explicit redelegation | R scoped | m | b | c scoped | – | No epoch grant | No |
| Workshop / service provider | Named business principal + acting member account, human/service | Service-purpose grant; independent attestation mandate OPEN | G own artifact only | R | m | b | c service proposal | v only independently qualified | No service grant | Personal mandate ends; organizational retention OPEN |
| Public viewer | Anonymous audience/session, human | Active public-projection grant | – | – | m projection | b projection only | – | – | No old-epoch grant | Source-account deletion blocks new release; exceptions OPEN |
| Passport recipient | Named recipient or explicit bearer audience, human | Specific Passport grant | – | – | m sections | b selected projection, not underlying files | – | – | No | No source grant |
| Sale recipient | Named/bearer audience, human | Active sale-purpose grant | – | – | m listing | b listing/contact only | – | – | No | No source grant |
| AI system | Identified service/workload, not human account | Delegated analysis/extraction purpose | – | – | m DTO | b expressly selected | Proposal only | – | No inherited context | No delegated user grant |
| AI provider | Destination/tenant/model service principal | Separate processor-egress grant and reviewed terms | – | – | m request | b request | – domain commands | – | No new processing authority; copies UNKNOWN | Copy retention/deletion UNKNOWN |
| Smart Scanner | Device/workload + initiating account, service | Capture/extract lease/grant | – | – | m | b selected local/cloud | Proposal only | – | No | No |
| System worker | Workload identity, service account | Job-specific system policy/operation grant | Only designated grant issuer service, not generic worker | Only delegated invalidation job | m job | b job if needed | c job | – | Cleanup duty may survive, not content-use rights | Minimal system duty by reviewed policy |
| Sync engine | Device/service identity acting for account | Exact operation authorization | – | – | m acknowledgements | b scoped payload | Transport only; server decides | – | No old queue authority | No |
| Admin | S16 DB principal; human | Explicit operational scope; current coarse ADMIN not future blanket grant | Only approved administrative scope | R scoped | m | b only separate justified scope | c operational | – | System scope only, not bike-owner rights | Separate active admin identity required |
| Security / break-glass | Named responder + incident account, human | Reviewed exceptional purpose, step-up, approval OPEN | Incident-limited authorization only | R incident | m minimum | b necessary, explicitly justified | c containment | – | Incident authority only | Reviewed system duty, never deleted user credentials |
| Billing system | Verified provider/workload, service | Financial processing policy, not ownership | Feature entitlements, not data grants | Entitlements only | m billing | b required financial data | Billing commands only | – | Account-scoped, not bike transfer | Retention REQUIRES LEGAL REVIEW |
| Storage provider | Provider service/tenant, service | Object processing instruction | – | – | m object | b stored object | Storage operations only | – | No independent new-use permission | Erasure capability/retention UNKNOWN |
| Backup provider | Provider/workload, service | Reviewed backup instruction | – | – | m inventory | b approved encrypted backup if implemented | Backup/restore only | – | No re-serving authority | Retention/restore obligations OPEN |

Authentication ≠ authorization ≠ ownership ≠ resource permission ≠ purpose ≠ entitlement ≠ evidence authority. AI, subscriber, admin, QR reader and workshop names confer no factual truth or verification privilege. Grantor eligibility is checked independently of all those labels.

## 5. Permission model

PROPOSED decision chain: authenticated principal (or explicit anonymous projection audience) → account/device/session state → motorcycle → current epoch plus resource original epoch → resource/version/selector → action and plane → purpose and destination → resolved policy/grant revisions and revocation freshness → entitlement where applicable → checkpoint decision. Missing/ambiguous binding denies; no fallback to “current owner can read everything.”

Terminology is mandatory:

- **Subject** is the protected target of the grant: typed motorcycle/resource/account aggregate reference. It is **not** the person being authorized. Human privacy subjects, where needed, are separate restricted `dataSubjectRefs`; do not overload subject.
- **Grantee** is the principal being authorized: named account/service, or explicitly bounded public/bearer audience. **Actor** is the authenticated user/service/device actually making this request. Actor must equal grantee or prove a current delegation chain to it. For public audiences, actor is anonymous session/request identity, not an invented authenticated owner.
- **Grantor** is the principal issuing the grant, with independently resolved authority reference. Motorcycle ownership cannot let a grantor dispose of previous-owner personal bytes.
- **Resource** is what is acted upon, by immutable typed ID, version and original epoch. **Scope** is field/plane/operation/audience constraints. **Purpose** is a closed policy-defined processing reason, not arbitrary user text. Provider destination is a separate exact binding.

Every grant carries identity, grantor and authority reference, grantee, allowed acting/delegation constraints, subject, motorcycle or explicit non-bike scope, epoch binding, selector, action, purpose, scope, policy revision, grant revision, issue time, expiry policy, revocation state, revalidation rule, plane, offline rule, destination if egress and audit reference. Exact enum sets and duration values remain OPEN, not implicit unlimited grants. An approved explicit non-expiring policy would require a named review; null does not silently mean forever.

Selector semantics:

| Selector | Membership and evolution | Required controls |
|---|---|---|
| Static | Enumerated IDs + versions + original epochs, resolved at issuance | One receipt/photo/record/component or exact evidence IDs; additions/version replacements require grant revision/consent; delete retains only a nonresolving tombstone reference |
| Dynamic bounded | Explicit predicate version, domain, current epoch fixed **at issue**, field allowlist, sensitivity ceiling and membership policy | Example “new technical maintenance summaries within E3”; only if grant explicitly authorizes future membership. Each member still checked at release; predicate evaluation records membership digest and source revisions |
| Projection selector | Exact section/field set, projection version and source membership policy | “All public Passport sections” means enumerated approved section schema, not future sections; underlying bytes never inferred |
| Domain selector | Exact domain vocabulary and operations, not wildcard table traversal | No implicit recursion into attachments, related actors, linked bikes, future generations or new sensitive fields |

Static is default. Dynamic selectors must exclude private/unknown-classification resources. Reclassification to private removes membership; reclassification to public does not expand a static grant. Transfer never rebinds “current” to a new epoch. Deleted references stay denied; restoration, if lawful, is a new version requiring explicit review. Membership growth beyond the approved predicate needs a new revision. Grant revision changes must be synchronized as first-class invalidations (§20), not inferred from resource updates.

UX **PRODUCT DECISION, NOT APPROVED**: PRIVATE = account-local purposes, no sharing/cloud egress by default; SHARED = reviewed audience/sections, never all bytes; LIMITED = selected IDs/actions/purpose/expiry/destination; OFF = no future optional use, revoke affected grants, not erase already disclosed copies. Backend still distinguishes original epoch, metadata/content, processor destination, duration, entitlements, personal rights, selector growth and deletion. No proposal for dozens of user switches; system-required processing and its lawful basis cannot be silently disguised as user consent.

## 6. Metadata vs bytes

PROPOSED `discover`, `read_metadata`, `read_content`, `create_pending`, `submit`, `bind_attachment`, `replace`, `delete`, `share`, `derive`, `egress_provider`, `verify_claim` are distinct actions. Approval of one does not approve another. “Content” includes JSON notes/routes/extraction text, not only binary downloads.

| Example | Potential permitted metadata | Separately denied without content grant |
|---|---|---|
| Receipt/document | Type, availability, approved service linkage | PDF/image, issuer address, amount, filename, OCR text |
| Component | Type/generation/install date | Serial, personal source, evidence photo and override rationale |
| Evidence | Scoped claim state/method limitations | Proof, custody identities, raw image, correlatable digest |
| Ride | Approved mileage contribution | Coordinates, exact times, start/end and route |
| Health | Result version/as-of and replay limitation | Manifest graph/private inputs; score display itself needs purpose permission |
| Passport/public | Approved sections | Underlying receipt bytes, private photos, private history, grant references |
| Permission/audit | Minimal authorized status | Cross-account scope, sensitive principal/resource links, bearer token |

If metadata alone is identifying or linkable, treat it as restricted content or suppress the field. No universally discoverable object-exists response; denial response must not expose existence. A hash proves neither lawful access nor independent human authority.

## 7. Ownership epoch model

PROPOSED immutable `epochId` identifies one continuous accepted ownership interval for one motorcycle and owner binding. Current epoch is resolved server-side, never taken from client owner ID. Original epoch belongs to the record at creation/acceptance and remains provenance even when a new projection is issued. Unknown legacy origin stays UNKNOWN and restricted; do not backfill from today's owner, timestamps alone or component's rewritten current assignment.

Before transfer, each read still checks original-resource rights. During transfer, preview is minimal, acceptance is server-only, participants and relevant aggregate revisions are fenced. A transfer has one atomic commit point: retire old epoch, create new, record per-resource TransferDecisions, revoke/fence affected grants/leases, publish invalidations and tombstones, and activate only approved continuity projections. Until commit no new-owner authority; after commit no old-epoch commands. Actual distributed release fencing is an implementation/security prerequisite, not proven by this document.

Technical continuity may preserve meaning without preserving attribution or bytes. Current code's component redaction is not future permission to reconstruct erased context. A↔B transfer and A reacquisition create E1, E2, E3; E3 is never E1. Old public shares, Passport private sections and AI contexts remain retired. Deleted old-owner data is not recreated. Original personal access, where lawful, uses an account/resource-specific grant independent of current bike authority; rights and retention remain OPEN.

Logout ends active session and locks local account partition; device replacement requires new device authorization and fresh leases. Neither event erases recipient copies or restores unbacked pending work.

## 8. Transfer matrix

**PROPOSED, not current behavior.** Every resource in §3 has all fourteen dimensions below. Codes carry exact semantics, not a global “transfer everything” rule.

Actors: `O` = original personal access only if lawful independent grant; `T` = approved technical subset; `N` = no original-resource access; `S` = system-scoped only; `P` = newly issued projection; `A` = account-scoped, not bike right. Transferred: `t` technical projection only; `n` no; `p` replace projection, not old grant. Metadata/bytes: `t` allowlisted technical metadata; `g` exact fresh resource/plane grant; `n` none; `s` scoped system; `p` new projection content. Private: `y` restricted default; `mix` requires field split; `pub` explicit public projection only.

Technical continuity: `t` candidate lawful technical facts, not verification; `n` none; `r` lawful original result only; `s` restricted state prevents resurrection. Original epoch: `y` required when bike-attributable; `a` account scope with explicit bike/epoch references where present. New grant: `y` required for new-epoch use; `a` separate account/system authorization, never inherited. Auto-revoke: `e` all old-epoch derived access; `p` public grant retired; `a` personal/system mandate is independently evaluated, no bike inheritance.

Replay: `x` old-epoch command denied, historical reconstruction only if lawful exact inputs; `l` denied if private input unavailable, report REDACTED/STORED_RESULT_ONLY/UNAVAILABLE; `i` immutable receipt may describe past acceptance but cannot re-execute or re-release private payload; `n` no authoritative replay. Deletion: `d` tombstone/deny future content, copies tracked; `r` retention/erasure OPEN with restricted access, no assumed forever; `u` outside-control copies UNKNOWN. Offline: `q` quarantine old-epoch commands/cache; `e` evict/lock managed cached projection; `s` server only; `u` unmanaged copy cannot be recalled.

| RESOURCE | ORIGINAL OWNER | NEW OWNER | TRANSFERRED? | METADATA ACCESS | BYTE ACCESS | PRIVATE? | TECHNICAL CONTINUITY | ORIGINAL EPOCH REQUIRED? | NEW GRANT REQUIRED? | REVOKED AUTOMATICALLY? | REPLAY IMPACT | DELETION IMPACT | OFFLINE QUEUE IMPACT |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R01 IDENTITY | O | T | t | t | g | mix | t | y | y | e | x | r | q |
| R02 CONFIGURATION | O | T | t | t | g | mix | t | y | y | e | x | r | q |
| R03 COMPONENT | O | T | t | t | g | mix | t | y | y | e | l | d | q |
| R04 COMPONENT SERIAL | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R05 COMPONENT PHOTO | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R06 COMPONENT DOCUMENT | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R07 MAINTENANCE RECORD | O | T | t | t | g | mix | t | y | y | e | l | r | q |
| R08 MAINTENANCE RECEIPT | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R09 MAINTENANCE PHOTO | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R10 EVIDENCE ARTIFACT | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R11 EVIDENCE METADATA | O | T | t | t | g | mix | t | y | y | e | l | r | q |
| R12 DOCUMENT | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R13 PHOTO | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R14 RIDE | O | T | t | t | g | mix | t | y | y | e | l | d | q |
| R15 GPS / ROUTE | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R16 MILEAGE | O | T | t | t | g | mix | t | y | y | e | l | r | q |
| R17 INCIDENT | O | T | t | t | g | mix | t | y | y | e | l | r | q |
| R18 HISTORY EVENT | O | T | t | t | g | mix | t | y | y | e | l | r | q |
| R19 HEALTH RESULT | O | P | p | g | p | mix | r | y | y | e | l | r | e |
| R20 HEALTH MANIFEST | O | N | n | g | g | y | n | y | y | e | l | r | q |
| R21 HEALTH INPUT | O | T | t | t | g | mix | t | y | y | e | l | r | q |
| R22 PASSPORT | O | N | n | g | g | y | n | y | y | e | n | d | e |
| R23 PASSPORT PROJECTION | N | P | p | p | p | pub | t | y | y | p | n | u | e |
| R24 QR REFERENCE | N | N | n | g | n | mix | n | y | y | p | n | u | e |
| R25 QR SHARE | N | N | n | g | n | y | n | y | y | p | n | u | e |
| R26 AI CONVERSATION | O | N | n | g | g | y | n | y | y | e | l | u | q |
| R27 AI INPUT MEDIA | O | N | n | g | g | y | n | y | y | e | l | u | q |
| R28 AI OUTPUT | O | N | n | g | g | y | n | y | y | e | l | u | q |
| R29 AI RECEIPT PROPOSAL | O | N | n | g | g | y | n | y | y | e | x | d | q |
| R30 PROVIDER COPY | O | N | n | g | g | y | n | y | y | e | l | u | u |
| R31 SYNC OPERATION | A | N | n | g | g | y | s | y | y | e | i | r | q |
| R32 SYNC RECEIPT | A | N | n | g | g | y | s | y | y | e | i | r | q |
| R33 LOCAL CACHE | O | N | n | g | g | y | n | y | y | e | n | d | e |
| R34 LOCAL PENDING QUEUE | O | N | n | g | g | y | n | y | y | e | x | d | q |
| R35 AUDIT RECORD | S | N | n | s | s | y | s | a | a | a | i | r | s |
| R36 PERMISSION RECORD | A | N | n | g | g | y | s | a | y | e | i | r | q |
| R37 ENTITLEMENT RECORD | A | N | n | g | g | y | n | a | a | a | i | r | e |
| R38 BILLING RECORD | A | N | n | g | g | y | n | a | a | a | i | r | s |
| R39 PUBLIC / SALE PROJECTION | N | P | p | p | p | pub | t | y | y | p | n | u | e |
| R40 ADMIN OPERATION RECORD | S | N | n | s | s | y | s | a | a | a | i | r | s |
| R41 MAINTENANCE SCHEDULE | O | T | t | t | g | mix | t | y | y | e | x | r | q |
| R42 FUEL LOG | O | T | t | t | g | mix | t | y | y | e | l | d | q |
| R43 EXPENSE | O | N | n | g | g | y | n | y | y | e | l | d | q |
| R44 OWNERSHIP / TRANSFER CREDENTIAL | O | T | t | t | g | mix | t | y | y | e | i | r | s |
| R45 UPLOAD CLAIM | O | N | n | g | g | y | n | y | y | e | i | d | q |
| R46 RIDE SESSION / ATTEMPT JOURNAL | O | N | n | g | g | y | n | y | y | e | x | d | q |
| R47 DELETION / CLEANUP RECORD | S | N | n | s | s | y | s | a | a | a | i | r | s |
| R48 WORKSHOP IDENTITY / ATTESTATION | O | T | t | t | g | mix | t | y | y | e | l | r | q |

`g` in a new-owner-denied row means **only a later, independently valid exact grant could allow access**, not that transfer implicitly supplies one. Public catalog/business data may be independently public; motorcycle-private associations do not inherit that status. Technical allowlists and personal-retention rights require §25 decisions before production. Every transfer carries old→new resource projection lineage without copying private content into TransferDecision.

## 9. Reacquisition matrix

PROPOSED A/E1 → B/E2 → A/E3:

| Artifact/state | E3 treatment | Forbidden revival | Required evidence |
|---|---|---|---|
| Old permissions/grants | Remain retired; issue new E3 scope | Account equality as permission | Current grantor, grantee, purpose, resource versions |
| E1 pending queues | Quarantine; new user-reviewed intent only if lawful | Relabel old operation as E3 | New operation ID, base revision, E3 and fresh grant; retain rejected lineage |
| E1 cache | Lock/evict managed content; independently retained personal archive separate | Display as fresh E3 | Full cache tuple and invalidation cursor |
| E1 Passport/public links | Continue unavailable | Reactivate old locator/token | New E3 projection/grant/locator |
| E1 AI context/output | No automatic E3 context; personal archive only under rights | Provider replay as fresh context | Filtered source selection and new egress decision |
| E1 device state | New device/session lease validation | Cached owner match | Device key/session, epoch, grant revision and deletion frontier |
| E1 sync receipt | Restricted historical decision, not new authorization | Re-execute or return former private payload | Receipt hash and release-time authorization |
| Deleted/redacted evidence | Stay unavailable/redacted | Backup/cache restoration into E3 | Lawful new artifact/version, never fabricated old input |

Same-account reacquisition does not override original epoch, immutable operation identity, revocation tombstones, account-clear epoch or source erasure.

## 10. Revocation model

PROPOSED affected scope is explicit; revoking one grant does not delete unrelated rights.

| Cause | New reads | In-flight reads | Queued work | Managed cache | Provider copies | Downloaded bytes/screenshots/recipient copies |
|---|---|---|---|---|---|---|
| GRANT REVOKED | Deny affected scope | Fence before release; stop future chunks when observable | Reject dependent commit/egress | Invalidate/lock | Request cancellation/deletion if available; status UNKNOWN until evidenced | Cannot recall; record disclosed |
| EPOCH RETIRED | Deny epoch grants | Recheck epoch fence | Quarantine old-epoch commands | Invalidate all epoch keys | Stop new use, request downstream action | Not erased |
| RESOURCE DELETED | Deny; optionally minimal authorized tombstone | Cancel unreleased content | No resurrection | Evict and retain minimal tombstone | Track deletion acknowledgement/unknown | Not erased |
| RESOURCE REDACTED | Allow only new reduced version | Original-version release denied | Re-evaluate against redacted version | Replace/evict original | Track redaction limits | Old copies may persist |
| ACCOUNT DELETED | Revoke identity/delegations once accepted; CURRENT may block deletion | Cancel affected releases | Reject pending authority | Lock/erase per approved lifecycle | Separate copy request/status | No global-erasure claim |
| DEVICE REVOKED | Deny that device/session | Cancel that device releases | Deny device-bound commands/leases | Lock on managed reconnect; remote erase not guaranteed | No unrelated provider recall | Offline unmanaged copies persist |
| PROVIDER COPY UNAVAILABLE | No retrieval/replay requiring it | Fail release if input unavailable | Fail dependent processing | Mark dependent derivations limited | Unavailable is not proof of deletion | Other copies unaffected/UNKNOWN |
| PUBLIC COPY ALREADY DISCLOSED | Managed source can deny future release | Stop uncommitted release | No new share processing | Best effort managed eviction | Destination-specific obligations OPEN | Disclosure irreversible in general |

Revocation time is server-observed effective state, not user wall clock. In-flight bytes already handed to transport buffers may still arrive. A release audit records authorized version, fence time, cancellation outcome and disclosed/unknown extent, not a false atomic all-network recall. Logout locks session access even if lease was otherwise valid. Expiration behaves like a grant-scoped denial without pretending it erased data.

## 11. Admission/commit/release

PROPOSED checkpoints are separately audited. Admission establishes may-start, commit establishes may-accept authoritative state, release establishes may-disclose this exact payload. Commit is transactional with resource/revision/epoch/grant checks and durable receipt; release checks current relevant fences after composition. Authorization material captured at admission is evidence of that past decision only.

| Flow | ADMISSION | COMMIT | RELEASE |
|---|---|---|---|
| AI provider egress | Actor/grantee, selected inputs, purpose/destination, allowance | Reserve request/operation with epoch/grant/source versions; no domain truth write | Revalidate immediately before send; cancellation cannot recall already sent bytes |
| Document download / storage GET | Discover/read planes and exact object generation | No domain mutation; reserve scoped read decision/fence (not “accepted receipt”) | Recheck content grant and generation; abort if revoked; streaming limitation §10 |
| Passport generation | Selector/recipient/purpose | Persist projection identity + source/as-of/version references if approved | Recheck every field's eligibility and share/epoch state; discard stale composition |
| Public share | Grantor rights and audience | Revisioned share decision, not source authority | Fresh share/source/epoch/expiry check for each served projection |
| Sync acceptance | Parse supported envelope, identity, hash, lease history | Fresh server grants, both epochs, base revision, tombstones; atomic domain command+receipt | Receipt/result payload filtered under **current** access, even on exact retry |
| Attachment binding | Upload-purpose permission and scope | Completed validated object + owner/grantee + epoch/grant + record version + single consumption | No public object URL; later GET requires separate content decision |

**Upload completion ≠ accepted domain receipt.** CURRENT S03 completion acknowledges validated object metadata/claim status and can replay it; it is not proof of attachment consumption, record creation, service completion, evidence verification or sync acceptance. PROPOSED states: local capture → staged/uploading → upload completed → attachment binding pending → domain accepted/rejected → released projection. Each has its own identity/receipt. Transfer/revocation between stages blocks binding, quarantines staged data and schedules reviewed orphan cleanup. Existing completion does not itself re-resolve the whole future epoch/grant model.

A race-safe future implementation needs a serialized authorization revision/fence across commit and release, not merely a second optimistic read. Exactly where a byte becomes irretrievably disclosed is a transport/security question; contracts require truthful reporting, not impossible rollback.

## 12. Offline grants

PROPOSED lease = authenticated server issuance bound to account, device/session, exact grant/policy revisions, epoch, actions, cache tuple, issuance/expiry and last revocation frontier. It permits specified local work only. Maximum duration, trusted-time mechanism, device key storage and revocation SLA are **OPEN / SECURITY REVIEW**; no durations invented. Until approved, privileged offline content authority is not enabled.

Trusted server time can anchor a monotonic elapsed interval while a process/device preserves it; reboot, clock rollback, restored backup or uncertain monotonic continuity requires online renewal. Device wall clock cannot extend expiry. Last-known revocation frontier is explicitly stale offline.

| Resources/actions | Classification | Bounds |
|---|---|---|
| R01–R03/R07/R16–R19/R41 approved cached summaries; R23 cached projection | ALLOW OFFLINE only under approved valid lease | Stale/as-of labels, authorized field tuple, no new disclosure or verification; otherwise lock |
| R04–R13/R15/R26–R29 existing private content reads | DENY UNTIL ONLINE unless an explicit reviewed offline-content lease exists | No implied lease from downloaded file; managed viewer can restrict, uncontrolled copies cannot |
| R07/R09–R18/R41–R43/R46 new capture/notes/ride intent | ALLOW OFFLINE AS PENDING | OS capture permission + account/device local scope; no canonical mileage/verification; quota/encryption policy prerequisite |
| R31/R34 queue edits | ALLOW OFFLINE AS PENDING | Original epoch/grant revision and immutable submission identity preserved; changed payload gets new ID |
| R24 QR parse | ALLOW OFFLINE | Parse untrusted locator only; no ownership/current grant inference |
| R25/R22–R23/R39 new sharing, R30 provider egress | DENY UNTIL ONLINE | Fresh audience/destination/epoch decision |
| R45 attachment upload/binding; R32 authoritative acceptance | SERVER ONLY | Local staging can be pending; upload-complete is not domain accepted |
| R35–R38/R40/R44/R47 permission/transfer/billing/admin/deletion acceptance | SERVER ONLY | Request intent may be drafted locally, never enforce shared state locally |
| R20/R21 replay/Health calculation, R48 verification | DENY UNTIL ONLINE; separate implementation approval also required | No local evaluator/qualified verifier authority established; public catalog/QR parsing is not verification |
| R33 cache deletion/locking; all local logout handling | ALLOW OFFLINE | Reduce access, never widen it; cannot claim server/provider deletion |

Receipt lookup after reconnect distinguishes lost response from lost operation. Exact retry can return minimal past status, but fresh release permission still applies. Account-clear epoch and ownership epoch are distinct and both required; device replacement cannot claim old lease validity.

## 13. AI access mapping

PROPOSED AI uses the same grant resolver and resource field policies, not a separate permission universe. User-visible data is not automatically AI-visible, and AI-visible local data is not automatically provider-visible.

| Actor/function | Inputs permitted only with grants | Output and forbidden promotion |
|---|---|---|
| Assistant | Minimum current-purpose maintenance/component/Health DTOs, scoped conversation | Answer/proposal with allowed citations; cannot write domain facts, verify or recover withheld history |
| Analyzer | Exact authorized historical versions, original epochs, comparability and replay availability | Derived analysis; no inference of missing private facts or merged incomparable Health versions |
| Extractor | Specific chosen artifact/content version | Candidate fields with unknowns; OCR confidence and confirmation not authentication |
| Smart Scanner | Local capture/selected evidence plus OS permissions | Parsed/normalized candidate; separate command acceptance; plate/QR not ownership |
| Local AI | Explicit local-use lease over selected cache/inputs | No network egress; local model/capability/license/device evidence not established |
| Cloud AI | Intersection of source content permission, AI-purpose grant and destination-specific egress grant | Provider request manifest with exact disclosed field refs; never hidden previous-owner bytes |

CURRENT S11 includes useful minimization: no maintenance private notes/receipt URLs, only nonprivate document metadata, current-epoch Health. It still inherits current-bike joins for retained ride/part/history context; no universal original-epoch policy is demonstrated. Do not claim all receipt bytes automatically enter chat. CURRENT extraction/media explicitly send bytes (S12). Receipt proposal confirmation writes through a separate domain path and does not independently verify service.

On transfer, context caches expire; old messages cannot silently become new-owner context. If an original owner lawfully reads their archived conversation, quoting it into a new provider request still requires new purpose/destination authorization. Source deletion/redaction marks dependent output limited; it cannot prove the provider forgot earlier requests.

## 14. Passport/public/sale mapping

CURRENT S09/S10 publish allowlisted live sections and persisted Health, not a signed immutable single-time record. PROPOSED every projection pins schema/projection version, grant revision, source versions, original epochs, current issuing epoch, generated/section-as-of times, purpose/audience and expiry; source changes invalidate old managed release until regenerated or explicitly authorized historical-snapshot treatment. Immutable archival/public survival policy remains OPEN; default is no continued managed serving after source permission loss.

The following is a field-family inventory of the inspected composers. Each family uses common rule `P`: current issuer needs source rights including original-owner restrictions; purpose Passport or Sale (not interchangeable); grant expiry is the earliest source/grant/epoch expiry; version/epoch tuple pinned; revocation denies new managed release; caching only as stale projection under lease/no fresh public authority; transfer/deletion deny old managed projection, recipient copies persist. `P` applies to **every row**, including title/attribution.

| Fields / source | Plane | Issuer/original-owner rule in addition to P | Additional restrictions |
|---|---|---|---|
| Public ID, manufacturer, model, year, engine, currentMileage / R01,R02,R16 | Metadata/technical content | Current owner may share approved identity subset, not VIN/plate | Exact field allowlist, no physical authentication |
| Maintenance type/date/mileage/provider/work/provenance/workshop public ID / R07,R48 | Technical projection | Original-personal issuer/notes/receipt fields withheld unless separately granted | Service description may contain personal text; minimize; no bytes |
| Part name/brand/part number/install date/mileage/provenance / R03 | Technical projection | No previous-owner serial/photo/note authority | Legacy parts not installed-generation verification |
| Expense category/amount/mileage/date/provenance / R43 | Sensitive metadata/content | Current owner cannot grant prior-owner expenses by bike ownership | Default exclude prior-owner amounts; product/legal continuity decision OPEN |
| Damage/incident type/date/mileage/provenance / R17 | Technical projection | No private narrative/attachments | Approved technical subset only |
| Document type/name/MIME / R12 | Metadata, name may be sensitive | Exact selected IDs, source metadata permission; CURRENT Passport can select private metadata while Sale filters nonprivate | No underlying file bytes; nonprivate ≠ DOCUMENT_VERIFIED |
| Photos / R13 | Bytes if later supported | Explicit original-resource content grant | CURRENT empty sections; no proposed automatic public storage URLs |
| Ownership period count/previous count/currentSince / R44 | Metadata | Minimized periods, no owner identity | Linkability review |
| History category and selected event fields / R18 + source rows | Projection content | Same per-field source restrictions, not separate history authority | No NOTE/RIDE/FUEL by current composer |
| Health result/categories/warnings/coverage/confidence/calculatedAt/version / R19 | Derived content | Exact permitted result, not manifest/input right | Version/as-of/limitations; no recalculation from withheld proof |
| Sale description/sellerDisplayName/contact method/value/status / R39 | Personal content | Seller-specific consent, not transfer asset | Active contact purpose only; SOLD removes contact CURRENT; no resale reuse |
| Attribution, profile, expiresAt, publicShareId/canonicalUrl / R22–R25 | Metadata or bearer reference | Issuing grant and audience; URL may confer projection access | Avoid token logging; no ownership/issuer-authenticity claim |

Public means “this selected projection may be disclosed to this audience,” never “all source bytes public.” A public recipient cannot traverse source IDs. Deletion may leave an already downloaded projection elsewhere, which must not be described as managed current truth.

## 15. QR mapping

PROPOSED status dimensions are independent: PARSED; ISSUER-INTEGRITY VERIFIED (only if actual reviewed signature/trust root exists); CACHE FRESHNESS; ONLINE STATUS; CURRENT OWNERSHIP; CURRENT GRANT. None implies the next. A locator carries no ownership or evidence authority.

CURRENT URL helper checks syntax, path shapes and credentials/protocol but not an issuer allowlist (S17). Clipboard is a copy population. Signing interface is not deployed signature proof. Workshop QR association is not authenticated maintenance performance.

Offline parsing may display an untrusted locator or stale authorized projection with last check time; online unavailable means current ownership/grant UNKNOWN and protected access denied. Online resolver must validate trusted origin/type, audience, original/issuing epoch, grant revision, expiry and resource release; do not auto-open arbitrary scanned URLs. Retired-epoch QR remains retired after reacquisition. Issuer key lifecycle, trust policy and locator revocation are SECURITY REVIEW; no cryptographic authenticity inferred from a hash.

## 16. Storage mapping

CURRENT exact byte route `GET /storage/objects/*path` uses S03 joins: `documents.storageKey`, `maintenanceRecords.receiptUrl`, `parts.photoUrl`, active primary `motorcycleAssets.objectPath`, or legacy `motorcycles.imageUrl` only when no active primary asset supersedes it. It checks accessible current bike ownership, path/MIME/size constraints, then streams outside authorization transaction. Document `isPrivate`, original owner and originating epoch are not included in document/receipt/part GET authorization. This is the confirmed cross-owner resource-policy gap, not a demonstrated exploitation.

PROPOSED inventory:

| Object family | Discover/metadata | Download | Upload/bind | Replace/delete | Share | Transfer/revoke/account deletion |
|---|---|---|---|---|---|---|
| R05–R13 document/receipt/photo/evidence bytes | Exact metadata grant; suppress private names/paths | Exact content grant/object version | Selected actor/grantee, upload-purpose grant, epoch and validated claim; bind separately | Resource-authorized new version/tombstone; cannot overwrite previous-owner proof by ownership | Separate content audience/purpose, default denied | No automatic transfer; fence new releases, managed invalidation, cleanup status not global erase |
| R27 AI image/audio | Processing-job metadata only | Selected AI content-purpose grant, no generic bike download right inferred | Device/user capture plus destination decision | Job lifecycle and cleanup policy | No public sharing implicit in AI upload | Cancel new use; provider copies separately tracked |
| R17/R18 history attachments | Metadata plane only under event grant | Underlying object grant still required | CURRENT same-bike document/claim guard S07 is narrower than universal resource policy | Source and attachment linkage permissions separately | No transitive history-to-file access | Redact unlinking does not prove object deletion |
| R45 staged uploads | Claim owner/job sees status, not public discoverability | Not yet domain-bound; no domain-read permission | Complete checks bytes/metadata; bind checks current domain authority | Orphan cleanup, reviewed retention; no silent re-use | Denied until separate accepted share/content grant | Transfer invalidates authority even if signed upload may already have occurred |

All protected object actions check account/device, current and original epochs, grant revision and exact storage generation at relevant checkpoints. Content hashes detect integrity changes, not upload-author authenticity. Replacement produces a new version and does not mutate a pinned static selector. In-flight streaming follows §10 limitations; revocation cannot retrieve bytes already delivered. CURRENT object adapter has path and metadata protections, not a deployed global release-time revocation protocol.

## 17. Provider-copy boundaries

CURRENT lifecycle: local selected image/audio → private upload/server buffer as applicable → provider request → processing → response/proposal/message → provider retention/copy **UNKNOWN**. `lib/openAiProvider.ts:17–30` uses the workspace OpenAI integration for grounded JSON; `routes/aiReceipt.ts:30–48` sends base64 image through OpenAI client; `routes/aiMedia.ts:277–550` covers voice/vision. These source calls establish egress, not deployed provider-account configuration or retention settings. Storage defaults to the Replit adapter (`lib/objectStorage.ts:22–25`); `lib/storage/replitAdapter.ts` uses the Google Cloud Storage client, configured private directory and sidecar-backed upload URLs, with idempotent named-object deletion. This identifies source integration, not actual bucket/region, backup inventory or provider-wide erasure capability; no environment values or secrets were inspected.

| Fact | Evidence status | Required resolution |
|---|---|---|
| Requested model/provider code path and payload construction | CURRENT source-known | Runtime destination/tenant routing confirmation separately |
| Receipt cloud-image disclosure | CURRENT source-known | Purpose/consent and minimum fields SECURITY/PRIVACY review |
| Processing region, subprocessors, training use, logs, retention period | UNKNOWN | External provider/account contract confirmation; no invented duration |
| Cancellation before/after request transmission | Local intent possible; provider capability UNKNOWN | Provider API behavior and acknowledgement evidence |
| Deletion of request, response, logs, replicas and backups | UNKNOWN | Copy-specific capability, acknowledgement and exceptions |
| Provider request timeout/error | Not proof request never arrived | Record indeterminate disclosure, reconcile if possible |

PROPOSED copy registry holds provider/destination/job IDs, resource/version refs, disclosed field set, purpose/grant revisions, sent/acknowledged times, cancellation/deletion status and evidence references, never a duplicate raw prompt. RAHAL revocation controls future RAHAL egress, not the provider's actual deletion. Responses are private derived resources with their own access policy, not automatically transferable facts.

## 18. Backup/device-copy boundaries

All R01–R48 are mapped by §3 to one profile below. This is an exhaustive **copy-discovery and proposed handling inventory**, not a claim that every listed possible copy exists. `C` = observed code population; `P` = proposed or potential, must inventory; `U` = deployed extent/capability UNKNOWN; `–` = not a permitted normal destination, not proof of physical absence. Server means request/worker memory; database means canonical/operational persistence; mobile local DB is separately listed because AsyncStorage is not the proposed transactional DB.

| Profile / exact resources | SERVER | DATABASE | OBJECT STORAGE | BACKUP | QUEUE | MOBILE CACHE | MOBILE LOCAL DB | EXPORTED FILE | AI PROVIDER | PUBLIC SHARE |
|---|---|---|---|---|---|---|---|---|---|---|
| D: R01,R02,R03,R04,R07,R11,R14,R16,R17,R18,R19,R22,R41,R42,R43,R48 | C | C | P linked only | U | C selected sync payloads | C selected projections | P | U | C selected S11 fields; others P explicit grant only | C selected S09/S10 fields; others denied |
| O: R05,R06,R08,R09,R10,R12,R13 | C bytes/refs | C refs; P typed splits | C existing paths; P proposed families | U | C refs/P staged content | C refs/local selected media; U downloads | P vault | U | C receipt image; P other selected inputs | C document metadata only; bytes denied |
| F: R20,R21 | C transient inputs; P production manifest | P pinned manifest; C source rows | P resolver links | U | P | P | P | U | P only approved DTO, not raw manifest | – raw; P minimal projection |
| P: R23,R24,R25,R39 | C | C share/listing state; P projection identity | – normal private bytes | U | P | C Passport; U browser/clipboard | P | U | P explicit purpose only | C |
| A: R26,R27,R28,R29,R30 | C | C messages/proposals/status; U provider copy | C selected media | U | C jobs/status | C selected UI/history; U device extent | P | U | C requests; U retained copies | – default |
| Q: R31,R32,R45 | C | C | C R45 object only; other rows refs | U | C | C pending/ack state | P | U | – raw operations; R45 AI use requires new grant | – |
| L: R15,R33,R34,R46 | C synchronized subset | C route/session subset; no claim all local caches replicated | P local media backing | U | C | C AsyncStorage/journals | P transactional DB | U | C selected ride summaries only; raw route denied default | – raw; explicit minimized projection only |
| S: R35,R36,R40,R44,R47 | C existing/P future grants | C existing/P future contracts | – source bytes in audit | U | C cleanup/P invalidations | P minimal status | P | U restricted operational exports | – | C minimized ownership periods only; credentials never public data |
| B: R37,R38 | C | C | – | U | C provider events | C billing cache | P | U | – | – |

For proposed resources C marks real backing/source, not a claim the proposed canonical object already exists. Local capture can create copies before server acceptance. Debug/analytics/log/clipboard/screenshot/OS backup populations remain U and require investigation for every profile, including those marked “–” for intended destinations.

CURRENT S14 has account partitions and stale/cleanup guards; no claim encryption, device backup exclusion, hardware keystore, remote wipe or all-device deletion is established. CURRENT S15 cleanup can complete for a named object, fail, be blocked by a live reference or become TERMINAL; no provider backup erasure follows. Account deletion can be blocked before canonical purge. Current bike-resource deletion may enqueue bytes without locating all prior exports.

PROPOSED deletion receipt separately reports access revoked, canonical purge/redaction, object cleanup pending/completed/terminal, provider pending/unknown, backup unknown/pending, device acknowledged/unreachable and public disclosed. Restore must reapply deletion/epoch/grant tombstones before re-serving; backups never authorize resurrection. Retention durations, restore processes, actual providers and device populations remain OPEN/UNKNOWN. A lawful retained record can still have no user-facing read permission.

## 19. Audit model

PROPOSED PermissionAuditEvent records event/operation/decision IDs; authenticated actor and acting-for grantee; grantor authority reference when relevant; target resource/selector version; original/current epoch; action/plane; purpose/destination; checkpoint; server time and client-observed time separately; policy/grant revision; result/reason; previous/new revision when changing permission; revocation frontier; disclosed/cancelled/unknown copy outcome; linked transfer/deletion/receipt decisions.

Allow and deny, stale lease, scope mismatch, epoch retirement, replay receipt disclosure, provider egress and break-glass all need explicit outcomes. Audit must not include receipt contents, routes, document names if sensitive, private notes, prompts, bearer credentials or file bytes. Use opaque bounded references and access-controlled reason codes. Even hashes can correlate sensitive records; public responses do not receive unrestricted audit linkage.

Audit is a restricted resource R35/R40, not authorization. Retention/access/legal holds are OPEN; “append-oriented” does not mean immutable personal data forever. An audit failure must fail closed for operations requiring durable permission acceptance; denied access still remains denied if the audit sink fails, with a safe operational failure signal. CURRENT admin denial logging is best effort (S16), not the proposed complete audit.

## 20. Grant resolution semantics

PROPOSED request reference includes grant ID **and expected revision**, policy revision, grantee/acting delegation, selector identity/revision, resource versions, ownership epoch and purpose/action/plane/destination. Resolver:

1. Resolve identity/session/device and explicit audience. Reject actor/grantee mismatch without current delegation.
2. Load authoritative grant and grantor authority, policy version and revocation state; reject missing/unknown policy or authority.
3. Match expected revisions exactly; a newer revision is not silently substituted. Return revalidation-required, then obtain a fresh explicit decision.
4. Resolve selector membership against exact resource versions; validate original/current epochs, source privacy, deletion/redaction and purpose. Cross-linked resources need separate checks.
5. Check server time, expiry, account/device status and entitlement where relevant; reject incompatible/unknown time semantics.
6. Bind decision to checkpoint/fence and record audit. Re-resolve affected state at commit/release, including retry response disclosure.

**Explicit grant-revision sync requirement:** publish grant/policy/epoch/resource revocations and membership-changing revisions on a durable account/device invalidation stream with ordered cursor/frontier. Reconnect processes invalidations before releasing cache or submitting work; local DB atomically updates frontier and locks affected caches/queues. Outbox retains the revision used when authored and sends it; acceptance resolves current revision, never merely grant ID. Lost/gapped cursors require resnapshot/revalidation and fail closed, not “no changes.” Leases include frontier and cannot renew themselves. Cache key includes account/grantee, device where bound, bike, current/original epochs, resource/version, projection/calculation/configuration/profile versions, purpose/plane, grant revision, policy revision and expiry/as-of. Late responses must match generation and this tuple.

Signed immutable reference material, if later approved, proves only that a verified issuer key signed that exact bounded payload under a trust policy. It does not prove current revocation, human eligibility, rightful grantor, actual ownership now, legal retention, physical truth, source authenticity or current entitlement. A plain hash proves only content identity. Online freshness or an explicitly bounded offline lease remains necessary. Cryptographic/key formats and real device trust are OPEN.

## 21. Positive/negative acceptance matrix

Executable-design cases, **not executed tests**. Fixture default: A owns E1, B later owns E2; resources/grants/version IDs are stable; no authority inferred from an account name. `audit` always means §19 checkpoint/outcome with refs and no bytes. `copies unchanged` means prior disclosure is not recalled; managed invalidation may still occur. `exact` replay means original operation status only if still authorized to see it, never re-execution or automatic payload release. Each row states all eight outcomes.

| # / case and precondition | EXPECTED ACCESS | EXPECTED DENIAL | EXPECTED STATE | AUDIT | OFFLINE | EPOCH | REPLAY | COPY IMPACT |
|---|---|---|---|---|---|---|---|---|
| 1 Current owner/current receipt, exact active content grant | Allow content | Deny extra attachments/provider use | Available exact version | Allow/read/release | Lease-only cached read | E1 matches original | Exact, recheck release | New disclosed copy recorded |
| 2 Current owner/private receipt, metadata-only grant | Metadata only | Deny bytes despite ownership | Restricted content | Deny plane mismatch | No cached-permission escalation | E1 does not waive plane | No extra bytes on retry | Existing copies unchanged |
| 3 Previous owner/old receipt, separately lawful personal grant present | Allow original personal copy | Deny current-bike edits; absent personal grant deny read too | Personal archive, not current-bike view | Personal-purpose decision | Explicit personal lease only | Original E1, current E2 | Exact authorized archive only | No transfer to B |
| 4 New owner/old receipt, no original-resource grant | No bytes; only independently allowed presence | Deny old receipt | Withheld | Deny original-rights mismatch | Lock prior cache | E1 source/E2 actor | No old-payload replay | Existing disclosed copies not erased |
| 5 New owner/technical maintenance summary, approved projection grant | Allow approved fields | Deny notes/cost/receipt | Technical continuity, claim status preserved | Allow projection lineage | Stale leased projection only | E1 source/E2 projection | Cannot reconstruct withheld inputs | Minimal new projection copy |
| 6 New owner/old private photo | No content | Deny thumbnail/full image/EXIF | Withheld | Deny photo grant | Managed cache locked | E1 remains original | No fallback via object path | Prior copies unchanged |
| 7 Old owner reacquires, old Passport link | New E3 grant may create new link | Deny E1 link | Old link retired | Epoch denial/new issue separately | Old cache stale/locked | E1 ≠ E3 | No revival | Old screenshots persist |
| 8 Old device uploads after transfer | Local pending status only | Deny authoritative binding/command | Quarantined staged object | Old-epoch rejection | Keep pending restricted or discard by reviewed choice | E1 retired/E2 current | Exact rejection, no auto relabel | Orphan cleanup separate |
| 9 Grant valid at admission, revoked before release | Minimal denial status | Deny undisclosed bytes | Cancelled/revoked | Both admission and denied release | Lease cannot authorize server egress | Same epoch, newer revocation | No re-release on retry | No new content; already disclosed unaffected |
| 10 Public Passport exists before transfer | No old managed release after transfer | Deny old public locator | Retired projection | Public epoch denial | Cached copy stale, not current authority | E1 retired | No old-link reactivation | Public copies cannot be recalled |
| 11 Private Passport section before transfer | Only independent lawful personal archive | Deny new owner section/source bytes | Restricted/retired grant | Private-section denial | Lock managed private cache | Original E1 retained | No implicit projection expansion | Copies tracked, not erased globally |
| 12 AI requests previous-owner context without grant | Approved technical DTO only if separately granted | Deny private context and old messages | Filtered/unavailable | Per-field/purpose exclusion | Local stale cache not AI grant | Source E1/current E2 | No context resurrection | No new private provider copy |
| 13 AI provider request after revocation | Denial/job status | Deny egress | Cancelled before send | Destination + revoked revision | Cloud denied offline | Epoch insufficient without grant | Same request cannot bypass revoke | Prior provider copies UNKNOWN |
| 14 Storage download starts before revocation | Only bytes validly released before fence | Deny unreleased continuation when cancellation observed | Partial/cancelled; transport remainder may arrive | Fence/cancel/disclosed extent UNKNOWN if needed | No new server authority offline | Bound epoch checked | Restart requires new decision | Received/buffered bytes unrecoverable |
| 15 Storage download starts after revocation | Minimal denial | Deny all new bytes | Unavailable under grant | Revoked read denial | Managed cache locked on invalidation | Epoch match not sufficient | No cached signed-ref bypass | Previous downloads unchanged |
| 16 Evidence deleted before replay | Lawful stored result if separately permitted | Deny input/reconstruction | UNAVAILABLE or STORED_RESULT_ONLY | Deleted-input reason | Tombstone dominates local queue | Original epoch still recorded minimally | No resurrection/recalculation claim | Cleanup/copy statuses separate |
| 17 Evidence redacted before replay | Approved reduced metadata/result | Deny old content/full replay | REDACTED | Redaction/version denial | Evict original cached version | Original epoch not rewritten | Reduced representation not REPLAYABLE | Original exports may remain |
| 18 Resource exists, bytes deleted | Authorized existence/availability | Deny content, no fabricated file | Bytes unavailable | Missing-byte result | No promotion of stale local copy to canonical | Original/current both checked | Exact replay unavailable if bytes required | Other copies UNKNOWN, not proof deleted everywhere |
| 19 Metadata public, bytes private | Allow public fields | Deny byte traversal | Split-plane policy | Separate allow/deny | Public stale metadata only | Projection bound to issuing epoch | No metadata-token byte access | Metadata disclosed, bytes not newly sent |
| 20 Account deleted with pending work (accepted deletion fixture) | Deletion status via approved recovery channel | Deny pending writes/content | Revoked/quarantined; CURRENT may instead block deletion S15 | Deletion decision + pending rejection | Lock queue; no auto submission | All affected account epochs fenced | No recreate account data via retry | Local/provider/backup separate, some UNKNOWN |
| 21 Same account reacquires and replays E1 command | E3 fresh command only after review | Deny E1 mutation | Requires new intent/ID | Reacquisition replay denial | Quarantine E1 queue | E3 ≠ E1 despite same A | Past receipt not fresh authority | E1 cache not current |
| 22 Two devices with different grants, D1 revoked/D2 active | Allow D2 within its scope | Deny D1; no grant borrowing | Device-specific validity | Actor/device/grantee checks | D1 locks on invalidation; disconnected stale lease limit explicit | Same epoch, distinct grant/device refs | D1 retry denied | D1 disclosed copy not recalled |
| 23 Grant revision changes offline | Bounded local pending work only | Deny server commit under old revision | Revalidation required | Stale revision/frontier | Process invalidations before replay | Preserve authored epoch | No silent upgrade to new grant revision | Evict/lock mismatched cache |
| 24 Subscription expires, history retained | Reviewed retained-history read/export path if approved | Deny newly paid action; not factual history | Facts unchanged, entitlement expired | Entitlement decision separate | No client-declared renewal | Epoch unchanged | No score/verification mutation | No automatic history deletion; CURRENT garage may lock |
| 25 Public share revoked | Minimal unavailable response | Deny new public release | Revoked | Share revision/denial | Cached copy not fresh grant | Issuing epoch remains historical | No token replay access | Public screenshots/downloads persist |
| 26 QR parsed offline, online unavailable | Parse locator and allowed stale label | Deny current-grant/owner assertion | PARSED; freshness UNKNOWN | Local parse; later server check audit | Parse only | Epoch unconfirmed | No cached permission promotion | Existing QR copy unchanged |
| 27 QR points to retired epoch | Minimal unavailable status | Deny protected projection | Retired locator | Epoch mismatch | Old cache stale/locked | E1 retired | Same-account return no revival | QR image still exists |
| 28 Sale ends (SOLD fixture) | Only approved historical sale subset, policy OPEN | Deny contact/new active-sale purpose | SOLD; CURRENT removes contact | Sale transition/release scope | Invalidate active-sale cache | Current issuing epoch still required | No replay restoring contact | Previously copied contact cannot be erased remotely |
| 29 Workshop grant expires | Minimal status; independently public business identity | Deny evidence bytes/new service command | Expired mandate | Expiry and purpose denial | Pending proposal only, no verification | Grant's epoch fixed | Fresh grant/operation needed | Prior service copies retention OPEN |
| 30 Admin emergency access | Minimum incident scope only with approved break-glass mandate | Deny role-only private access or evidence verification | Time-bounded incident access; if mandate absent DENY | Actor/approval/reason/checkpoints; mandatory durable audit | Server only | Exact resource/original epoch scope; not owner substitute | No repeat outside mandate | Track any disclosure; no global recall |

Additional required adversarial extensions before implementation: static selector future-member exclusion; dynamic private-field exclusion; upload completion without domain receipt; logout late response; device replacement/reboot clock rollback; grant-cursor gap; source change during public composition; account deletion blocked by historical ownership; cleanup TERMINAL; provider timeout with indeterminate send; backup restore tombstone enforcement. These are designs, not claimed passes.

## 22. Current-reader map

All fourteen requested readers are explicit. “No” means no general proposed mechanism in the inspected path, not absence of every local guard.

| Reader | Current authorization rule | Resource scope | Ownership dependence | Epoch awareness | Grant awareness | Metadata/byte distinction | Version awareness | Known gap |
|---|---|---|---|---|---|---|---|---|
| Garage | Auth + owned accessible bike S02 | Generic resources, bike/assets | Current owner | Not universal legacy rows | No global grants | Full legacy rows include content/path refs | Resource/sync revisions | Prior-owner retained fields reachable |
| Storage | Auth + attachment join + accessible bike S03 | Document/receipt/part/bike objects | Current owner join | Not original-object epoch | Upload claims, no content-purpose grant | Metadata validates object; GET releases bytes | Provider generation on completion, not grant tuple | Legacy bytes cross-owner; release outside lock |
| Maintenance | Owner/context loader and command checks S06 | Rules/completions | Current owner | Not universal original-resource rights | No global grants | Summary vs stored receipt fields not global policy | Rule/context and command revisions | Retained facts/receipt boundary inconsistent across readers |
| History | Owned bike + source composer S07 | Events/maintenance/parts/ownership | Current owner | Component redaction; not universal | No global grants | Notes/cost are content in JSON | Event revisions/corrections | Legacy private details in owner history |
| Health | Owner/garage loader, snapshot epoch S08 | Facts and derived snapshots | Current owner | Snapshot current epoch | No global input-purpose grant | Derived output excludes raw byte files, not input rights proof | V9 exact calculate; newest readers versionless | Complete lawful input/replay manifest absent |
| Passport | Owner settings; public token/ID + epoch/expiry/revocation S09 | Selected section metadata/Health | Issuer current owner | Yes share/snapshot | Local sharing flags, not general grants | No private object URLs; photos empty | Mixed-as-of, no full projection tuple | Prior-resource field rights/late release not globally resolved |
| Sale | Current issuer/listing credential/status S10 | Passport subsets + seller contact | Current owner/current epoch | Yes listing | Contact consent/settings, not global | Metadata only docs; contact content | Listing revision, no universal source tuple | Legacy document verification label; prior-owner metadata rights |
| AI | Owner joins, credits/rate/job checks S11/S12 | DTO, conversations, media/proposals | Bike owner for context; conversation owner | Health current epoch; not all context | No global egress grant | Some minimization; receipt/media bytes explicit | Context Health lacks calculation version | Prior-owner metadata inheritance/provider-copy uncertainty |
| Admin | DB active ADMIN S16 | Operations/catalog/account/billing views | Administrative, not owner-based | No universal per-resource epoch policy | Coarse role, not future scoped grants | Operational DTOs/audit, not blanket private-byte authority | Endpoint-specific | Least privilege/break-glass and durable denial evidence incomplete |
| Mobile cache | Account partition + cleanup generation S14 | Cached Health/Passport/garage, journals | Account/bike key | Not full ownership-epoch tuple | No grant-revision lease stream | Cached content can be sensitive | Cache prefix/stale time, not full calculation/config tuple | Reacquisition/revocation freshness and encryption unestablished |
| Sync | Auth/owner locks/hash/clearEpoch/revisions S13 | Mutation, pulls and saved receipts | Current owner for new writes | clearEpoch is account clear, not ownership epoch | No general grant revision envelope | Sanitized transfer payload differs from canonical readers | Revisions/tombstones/hash | Old epoch/revision/cached receipt re-release requires contract |
| Public viewer | Public Passport/Sale resolvers S09/S10 | Allowlisted DTO/HTML | Issuer owner and epoch | Yes current share/listing epoch | Bearer + local share settings | No underlying document bytes | Listing state; no complete projection version negotiation | Copies irreversible; source/grant release race requires validation |
| QR helpers | URL construction/parsing/copy S17 | Locator/clipboard | None proved by QR | None from parse | Locator is not resolution | Reference may be secret | Shape validation, no deployed signature trust | Arbitrary HTTPS issuer acceptance; offline freshness unknown |
| Account deletion | Auth + owner lock + ownership-history blocker S15 | Account rows/cleanup/local storage | Ownership history blocks deletion | Ownership rows checked, not complete grant lifecycle | No general grant revocation engine | DB deletion vs byte jobs separate | Job retries/status, no universal copy revision | Local pre-purge, provider/backup/device erasure UNKNOWN |

## 23. High-risk current gaps

**Confirmed source-policy gap, HIGH:** S02 generic `GET /motorcycles/:motorcycleId/:resource` selects maintenance records, documents, parts, rides, expenses/fuel/schedules by motorcycle after current-owner access. S04 retains those canonical rows and sanitizes *sync projections* rather than imposing canonical per-resource privacy. S03 then authorizes document `storageKey`, maintenance `receiptUrl` and part `photoUrl` through the new current bike owner, without original-epoch/source-owner check. Therefore a valid current-owner request can satisfy those code checks for retained legacy resources. `isPrivate` is not checked for the storage document join. No production data access, exploit execution or victim disclosure is claimed.

Additional exact consequences:

- S07 history includes maintenance notes/cost and part notes; component transition redaction does not redact these legacy domains.
- S11 chat inherits retained ride/part/history and selected nonprivate document metadata through bike-owner joins, but **does not** include maintenance notes or receipt bytes in that context; its current-epoch Health join is a real safeguard.
- S09 Passport selected document metadata and maintenance/part/expense summaries originate in retained tables; photos and private document bytes are not exposed by the composer. Old share public access is already blocked by current-epoch join after transfer, while a new owner's newly created share still needs original-resource field policy.
- S10 Sale archives active/draft entries at transfer; even SOLD entries fail retired-epoch public resolution. Its `DOCUMENT_VERIFIED` label is an authority problem, not proof that storage bytes are public.
- S04 component serials/source/private snapshot attribution are redacted, evidence links removed, current assignment rebound; do not generalize the legacy gap to claim those specific redacted values survive.
- S15 account deletion is blocked by **any** ownership row. Transfer alone leaves historical ownership and is not proof the former owner can delete their account. For permitted deletions/permanent bike purge, references are gathered and cleanup queued; physical object and external copy deletion are separate. Live-reference checks can prevent cleanup.
- S14 cached data has account cleanup-generation protections but not a complete epoch/grant/version key. Sanitized pull, logout cleanup and server revocation cannot prove stale device bytes vanished; pending rides deliberately survive some cleanup.

**Other HIGH gate gaps:** incomplete original-epoch/grant-revision sync; current-owner attachment binding and upload acknowledgement versus authoritative receipt; absent universal AI-purpose/destination grants; provider/device/backup deletion unknown; sensitive local encryption not established. **MEDIUM design/security risks:** storage/public release races, versionless latest readers, coarse admin, inconsistent entitlement grace. Severity is architectural impact, not a demonstrated exploit rating. No gap is fixed here.

## 24. Contract drafts

Exactly nine documentation-only contracts follow. Common fields are mandatory **by reference and by the dimension table**, not optional examples. These are not TypeScript/Zod/OpenAPI schemas or approved enums.

Common semantics `K`: typed immutable ID, versioned record; subject = protected target; actor = executing principal plus account/device/session or workload; grantee = authorized principal/audience (not subject); resource = typed ID/version or selector; scope = fields/planes/audience/destination; epoch = original and current, or explicit non-bike account/system scope; purpose/action enumerated by reviewed policy; revision = exact record plus grant/selector/source revisions as relevant; policy = pinned policy ID/revision; time = server issue/decision/effective plus separately labelled client observation; expiry explicit and unresolved durations OPEN; revocation resolved authoritative state; offline = no authority except explicit lease; audit = opaque decision/event refs; deletion = tombstone/restrict and copy limitations; replay = immutable identity/hash, fresh authorization for new release.

Each table cell explicitly defines the requested dimension, uses K with a named specialization, or states not applicable and why. An OPEN value denies dependent privileged use rather than selecting a default.

### A. PermissionGrant@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `grantId`, immutable; grantor principal + independently resolved authority ref; no source bytes |
| Subject | Typed protected motorcycle/resource/account aggregate, never grantee |
| Actor | Allowed principal/delegation constraints; actual actor captured per decision |
| Grantee | Exact account/service or explicit bounded audience; no ambiguous `user` field |
| Resource | Selector ID/revision and exact member/version resolution |
| Scope | Plane/field/audience/delegation ceiling; provider destination when egress |
| Epoch | Issuing/current epoch fixed at issuance and permitted original-epoch resources; account scope explicit |
| Purpose | Reviewed purpose ID; no reuse between local display, AI and public sharing |
| Action | Explicit allowed actions; no transitive attachment rights |
| Revision | Monotonic grant revision, expected revision required |
| Policy | Exact policy revision; grantor cannot override deny floor |
| Time | Server-issued/effective timestamps and last validated frontier |
| Expiry | Explicit approved expiry rule; duration OPEN, missing approval denies |
| Revocation | Resolved revoke/status ref; epoch/resource/account/device invalidation intersects |
| Offline semantics | Lease policy reference only, no offline right from grant ID |
| Audit linkage | Issue/change/revoke/decision event refs |
| Deletion impact | Invalidate applicable grants; minimize retained authority history; retention OPEN |
| Replay impact | Past grant never current authority; revision mismatch revalidation |

### B. PermissionSelector@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `selectorId`, immutable revision identity |
| Subject | Target aggregate/domain with typed membership universe |
| Actor | Authoring principal in audit; resolution actor in PermissionDecision, not a grant |
| Grantee | Bound via referring grant; not independently authorized by selector |
| Resource | Static IDs+versions or explicit versioned bounded predicate and membership snapshot/digest |
| Scope | Fields/planes/sensitivity ceiling; no recursive linked objects |
| Epoch | Fixed issue epoch and original-epoch filter; no rolling current-owner substitution |
| Purpose | Allowed selector purpose via grant/policy; no universal reuse |
| Action | Actions constrained by referring grant; selector alone authorizes none |
| Revision | Membership rule/schema revision; static additions/new versions require revision |
| Policy | Exact classification/predicate policy version |
| Time | Creation and each resolution timestamp/source frontier |
| Expiry | Effective selection lifetime capped by grant/source validity; independent duration not applicable because selector is not authority |
| Revocation | Invalid selector/reference disables resolution; grant revocation still checked |
| Offline semantics | Only pinned lease membership; no offline dynamic expansion |
| Audit linkage | Authoring/change/resolution refs and membership digest, no payload |
| Deletion impact | Deleted IDs remain nonresolving minimal tombstones, not replaced members |
| Replay impact | Historical membership may be inspected lawfully; does not restore source content |

### C. PermissionDecision@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `decisionId` + operation/request ID and checkpoint |
| Subject | Exact protected target resolved from grant |
| Actor | Actual authenticated actor/device/session/workload |
| Grantee | Resolved authorized principal and delegation chain outcome |
| Resource | Exact evaluated resource versions/member set |
| Scope | Evaluated fields/plane/audience/destination plus constraints |
| Epoch | Evaluated current and original epochs, account-clear epoch where relevant |
| Purpose | Exact evaluated purpose |
| Action | Exact evaluated action; result ALLOW/DENY/PENDING_LOCAL with reason |
| Revision | Evaluated grant/selector/resource revisions and authorization fence |
| Policy | Exact policy revision evaluated |
| Time | Server decision/checkpoint time and revocation frontier |
| Expiry | Valid only for bounded checkpoint/operation; fence lifetime mechanism OPEN, never reusable indefinite token |
| Revocation | Revocation state evaluated; later change requires new release decision |
| Offline semantics | Server decision not proof of future freshness; lease-backed local decision labelled local |
| Audit linkage | Required audit event and preceding checkpoint IDs |
| Deletion impact | New reads denied; retain minimized decision if lawful |
| Replay impact | Can report past outcome, not authorize replay of former response bytes |

### D. PermissionAuditEvent@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `auditEventId`, operation/decision correlation |
| Subject | Protected target reference, not copied target data |
| Actor | Actual actor and initiating account/workload refs |
| Grantee | Resolved acting-for principal/audience reference |
| Resource | Typed opaque refs and versions; restricted membership digest |
| Scope | Plane/changed scope/recipient class, not private payload |
| Epoch | Original/current epoch or explicit non-bike operational scope |
| Purpose | Recorded purpose/reason code |
| Action | Attempted/completed action and checkpoint/result |
| Revision | Before/after grant revisions and evaluated source/policy versions |
| Policy | Exact audit/access and decision policy references |
| Time | Server event time, observed client time separately |
| Expiry | Event retention OPEN / REQUIRES LEGAL REVIEW; not an access-token expiry |
| Revocation | Records revocation outcome; is not itself a revocation authority |
| Offline semantics | Local buffered audit untrusted until accepted; critical server egress requires durable server record |
| Audit linkage | Decision, predecessor/change, deletion/copy-status refs; no infinite copied history |
| Deletion impact | Minimize/pseudonymize/restrict under reviewed retention; never promise eternal personal audit |
| Replay impact | Audit may evidence past action, never grants current resource access |

### E. OwnershipEpoch@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `epochId`, motorcycle ID, predecessor and accepted transfer decision ref |
| Subject | Protected motorcycle ownership interval |
| Actor | Transfer initiator/acceptor/system commit actors as distinct refs |
| Grantee | Owner binding principal for interval; epoch alone not resource grant |
| Resource | Motorcycle; original-resource bindings reference this epoch |
| Scope | Ownership interval only, not all attached data |
| Epoch | Self identity; current/retired status and predecessor, never reused |
| Purpose | Ownership management; does not imply AI/public purposes |
| Action | Create/accept/retire interval under transfer command |
| Revision | Immutable identity; lifecycle revision/fence monotonic |
| Policy | Transfer/resource-classification policy versions |
| Time | Accepted start/end server times; transfer-in-progress not current ownership |
| Expiry | Ends on accepted retirement; credential expiry separate; retention duration OPEN |
| Revocation | Retirement invalidates epoch authority, not historic fact of interval |
| Offline semantics | Server only accepted ownership; offline preview not authority |
| Audit linkage | Transfer/acceptance/retirement events |
| Deletion impact | Restricted minimal historical lineage if lawful; CURRENT account-history blocker not future legal approval |
| Replay impact | Same account receives new epoch on return; old commands denied |

### F. ResourceAccessPolicy@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `policyId` + immutable policy revision |
| Subject | Resource class/field boundary, not authorized user |
| Actor | Policy author/approver refs; eligible governance authority OPEN |
| Grantee | Permitted principal classes, eligibility predicate; no role-wide automatic grant |
| Resource | R01–R48 typed classes and explicit field schema |
| Scope | Metadata/content separation, sensitivity and destination restrictions |
| Epoch | Original/current binding, transfer and reacquisition rules by class |
| Purpose | Allowlisted purpose mappings; exact enums OPEN pending review |
| Action | Allowed action/plane combinations and deny precedence |
| Revision | Immutable policy version; incompatible change forces revalidation |
| Policy | Governing legal/product/security decisions referenced, not self-approval |
| Time | Publication/effective/superseded times |
| Expiry | Policy validity/supersession explicit; operational lease/retention durations OPEN |
| Revocation | Withdrawn policy denies dependent use until approved replacement |
| Offline semantics | Defines lease ceilings, not actual lease issuance |
| Audit linkage | Policy review/publication and affected grant-invalidation refs |
| Deletion impact | Defines per-class purge/redaction/copy handling; legal exceptions OPEN |
| Replay impact | Historical interpretation pinned; fresh lawful access still required |

### G. TransferDecision@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `transferDecisionId`, transfer operation ID/hash, per-resource decision refs |
| Subject | Motorcycle and exact affected resource set |
| Actor | Initiating owner, accepting recipient and committing service refs |
| Grantee | Recipient for approved new projections; old personal rights separate |
| Resource | Exact versions, original epochs and new projection refs, no payload copied |
| Scope | Per-resource transfer/withhold/redact/retire decisions (§8) |
| Epoch | Old retired ID and new ID, original-resource epochs preserved |
| Purpose | Ownership transfer/technical continuity only |
| Action | Atomic acceptance/retirement and grant invalidation; no evidence verification |
| Revision | Expected ownership/resource/grant revisions and commit fence |
| Policy | Exact transfer/resource policies and reviewed exceptions |
| Time | Server admission/commit/effective times |
| Expiry | Precommit credential/intent expiry explicit; accepted decision has no authority-token lifetime, retention OPEN |
| Revocation | Precommit cancel; postcommit reversal requires a new transfer/epoch, never edit past authority |
| Offline semantics | Server-only commit; old pending queue quarantined |
| Audit linkage | Both participant acts, per-resource outcomes and invalidation receipt |
| Deletion impact | Do not transfer erased content; retained minimal lineage requires lawful policy |
| Replay impact | Exact operation receipt once; changed hash rejected, old bytes not re-released |

### H. RevocationState@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `revocationId`, scoped target and durable invalidation sequence |
| Subject | Grant/resource/epoch/account/device/projection being invalidated |
| Actor | Authorized revoker or system event principal |
| Grantee | Affected principal/audience refs, not the revoker |
| Resource | Exact affected resource/selector revisions, dependencies |
| Scope | Cause-specific denial and managed-copy invalidation (§10) |
| Epoch | Original/issuing/current epochs where bike-related; account/device scope explicit otherwise |
| Purpose | Access withdrawal, security containment, deletion or lifecycle reason |
| Action | Revoke/expire/retire/redact/delete; distinguish provider unavailable and publicly disclosed |
| Revision | Monotonic revocation frontier; never reset by reacquisition |
| Policy | Revocation and lawful-retention policy revisions |
| Time | Server effective/published/acknowledged times separately |
| Expiry | Revoked IDs never silently reactivate; tombstone retention duration OPEN, must prevent unsafe reuse |
| Revocation | Self describes target state; undo requires new authorized grant/version, not erasing record |
| Offline semantics | Device acknowledgement tracked; unreachable state UNKNOWN, lease expiry still bounded |
| Audit linkage | Revocation decision, affected checkpoint and copy acknowledgement refs |
| Deletion impact | Removal of bytes distinct from revocation; minimize retained target refs |
| Replay impact | Old operations/leases denied; prior acceptance cannot override current release denial |

### I. OfflineGrantLease@contract-draft-1

| Dimension | Contract |
|---|---|
| Identity | `leaseId`, issuer reference and device-bound issuance nonce |
| Subject | Protected locally cached resources/pending-work aggregate |
| Actor | Exact account/device/session or approved local workload |
| Grantee | Named authorized principal matching grant; no transferable device bearer authority |
| Resource | Exact grant/selector/resource versions and cache tuple |
| Scope | Explicit local read/capture/pending actions only; no shared authoritative commit |
| Epoch | Issuing/current and original resource epochs; account-clear epoch separate |
| Purpose | Approved local-use purpose, not cloud/public egress |
| Action | ALLOW OFFLINE or ALLOW OFFLINE AS PENDING subset |
| Revision | Grant/policy/selector/device revisions and invalidation frontier |
| Policy | Exact offline policy; time/key implementation OPEN / SECURITY REVIEW |
| Time | Server issue/time anchor plus monotonic elapsed tracking; reboot/rollback uncertainty locks |
| Expiry | Explicit approved maximum; duration OPEN; no wall-clock extension |
| Revocation | Invalidated at server; device enforcement on receipt or lease expiry; stale offline window disclosed |
| Offline semantics | §12 limits, no fresh authority claim; missing approved lease denies privileged local use |
| Audit linkage | Issue/use/local queue/reconnect decision and device acknowledgement refs |
| Deletion impact | Lock/evict managed data; unacknowledged device copy UNKNOWN |
| Replay impact | Cannot submit as current grant or survive replacement/reacquisition; server revalidates operation |

## 25. Open decisions

Documentary precision is not independent approval. The following decisions remain OPEN with required accountable remits, not invented named authorities.

| Decision | Owner/remit required | Dependency / fail-closed disposition |
|---|---|---|
| J01 Exact technical continuity allowlists, personal archive rights, sensitive metadata linkability | Product + privacy/legal + domain | §8 candidate projections not production-approved; no previous-owner byte transfer default |
| J02 Grantor eligibility, redelegation, anonymous/bearer audience policy | Security + product + privacy/legal | No implicit authority chain |
| J03 Purpose/action vocabularies and static/dynamic selector presets | Product + security/privacy | Unknown purpose or expansion denied |
| J04 Expiry, offline maximum authority, revocation freshness and trusted time | Security + mobile/product | No guessed duration; privileged offline policy blocked |
| J05 Retention/erasure/holds across personal, technical, financial and audit populations | REQUIRES LEGAL REVIEW | Restricted retention not assumed consent; no global deletion claim |
| J06 Provider destinations, processing/training/region/subprocessors/deletion evidence | Privacy/legal + security + provider | Unconfirmed provider terms/copies UNKNOWN |
| J07 Storage/public release fences and streaming cancellation boundary | Security + API/storage operations | Race safety not source-proven |
| J08 Real device vault, keys, backup exclusion, logout/erase/replacement and cache migrations | Security + mobile/release | Existing AsyncStorage not encryption evidence |
| J09 Grant revision sync, dual epochs, cursor gaps, receipt re-release and orphan uploads | API/mobile/security | No permission engine/sync rewrite approved |
| J10 Public/Sale historical projection survival, contact expiry and simple presets | Product + privacy/legal | Default deny old managed shares; SOLD subset policy not finalized |
| J11 Admin least privilege/break-glass/separation/audit durability | Security + accountable operations | Role alone not exceptional data access |
| J12 Entitlement expiry read/export/grace policy | Product/billing + legal | Preserve truth; actual garage locking remains CURRENT |
| J13 Legacy origin resolution and compatible readers/version negotiation | Data/API/release + privacy | No backfill or current-owner inference |

Whole gate register remains: **D01 OPEN** exact catalog/physical authority; **D02 OPEN** calibrated profiles; **D03 OPEN** independent claim verification; **D04 OPEN** causal mapping; **D05 OPEN** sparse/public eligibility; **D06 OPEN** instrumentation/usage rights; **D07 OPEN** mileage/as-of authority; **D08 OPEN** model/field validation; **D09 OPEN** lawful sufficient replay and real copy evidence; **D10 OPEN** actual compatible released readers/cache/rollback; **D11 OPEN**, NOT_READY final independent acceptance. This package closes none of these whole gates and selects no scoring policy.

## 26. Legal/privacy/security review items

| Classification | Required review evidence | Not supplied by this package |
|---|---|---|
| REQUIRES LEGAL REVIEW | Lawful original-owner rights, technical continuity, account-history deletion block, retention/holds, financial/audit records, public disclosures, processors and cross-border processing as applicable | No law, lawful basis, compliance conclusion or retention period invented |
| PRODUCT DECISION | Sharing presets, purpose previews, field allowlists, historical Sale experience, retained-history export, offline promises and visible pending/copy status | Product approval cannot grant legal rights or verifier authority |
| SECURITY REVIEW | Principal/delegation binding, issuer keys, least privilege, break-glass, epoch fences, stream cancellation, bearer logging, cursor gaps, device storage/clock/restore, provider egress and abuse cases | No penetration test, encryption certification or deployed configuration audit |
| PRIVACY REVIEW | Minimized metadata, grouped linkability, private notes/names, AI filtering, consent scope and recipient-copy disclosure | No exhaustive all-copy privacy closure |
| SCIENTIFIC / EVIDENCE AUTHORITY REVIEW | Claim/method independence, attestation eligibility, retained facts vs condition inference | No mechanic/verifier approval or Health V2 scientific validation |

Do not place one giant private motorcycle payload inside grants, selectors, decisions or audits. Reference-only records are still sensitive and need access/retention policy. Diagnostics must not log raw media, routes, prompts, receipt text or bearer locators. Provider deletion capability must be confirmed externally, not inferred from RAHAL consent controls.

## 27. Implementation prerequisites

This is a dependency checklist, **not permission to implement**:

- Independent documentary adversarial disposition of this exact nine-contract package, resource matrices and OPEN decisions by accountable product/security/privacy/legal remits.
- Resolve per-resource transfer/retention authority before proposing a scoped enforcement change. High-risk source gap can be prioritized independently of scoring research, but needs separately bounded authorization.
- Define supported wire/version negotiation across actual routes, generated TS/Zod/OpenAPI, mobile binaries, Passport/Sale/AI/admin/public readers; do not mistake internal D09/D10 simulators for shipping coverage.
- Design transaction/fencing and grant-revision invalidation semantics, exact receipt release authorization, source version pinning and cache tuple. Preserve existing owner/garage/epoch/authority guards.
- Obtain provider/copy/backup facts, device encryption/key/time/restore evidence and reviewed deletion receipts; do not promise recovered unbacked queues.
- Later, separately authorize executable tests for all §21 cases, all R01–R48 policies, multi-device/reacquisition, streamed release races, lost acknowledgements, replay/hash mismatch, cursor gaps, obsolete clients, rollback and lawful redaction.
- Separately review actual admin scopes, break-glass approvals, audit reliability, storage malware/content validation and observability; audit data remains minimized.

No database, provider, deployed binary, device or secret inspection was authorized or performed in this package. No implementation follows automatically from documentary completeness.

## 28. Explicit exclusions

No runtime code, tests, schema, migration, endpoint, permission enforcement, grant table, ownership behavior, storage behavior, Passport, QR, AI, Billing, Sync, Offline, UI or Health V9 change. No backfill, “fix” of the documented gap, production permission engine, scoring formula, model winner, local AI deployment, legal duration or evidential authority invented. No app workflow run/restart and no tests needed for this documentation-only authoring.

Integrity baseline and handoff: only this new documentation file was added; all 1,456 pre-existing tracked files were checked byte-for-byte by SHA256 against the clean `472e1ba` baseline and remained unchanged. Final integrity checks also verified tracked diff/status and the five frozen V9 hashes below. A changed pre-existing file is a stop/report condition, not permission to repair it.

| Frozen file | SHA256 checked at source baseline |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Authoring coverage checks: 29 consecutively numbered sections; 48 taxonomy rows and corresponding 48 fourteen-column transfer rows; all 18 requested actor classes; 9 exact draft contracts with all 18 requested dimensions; 30 acceptance cases with eight outcome columns; all 14 requested current readers; every taxonomy row linked to ten-location copy inventory. Final structural checks confirmed section order, unique taxonomy/transfer rows, ordered cases, contract headings, reader coverage and consistent Markdown table widths. Tracked diff against baseline is empty and status shows only this new document; the five V9 hashes match the listed baseline. Thus no migration, API, enforcement, ownership, storage, Passport, QR, AI, Billing, Sync or Offline file changed. Tables and code references are documentation, not executed acceptance tests. A screenshot of the running development health endpoint returned `{"status":"ok"}`; this does not verify product flows or production. Integrity verification is complete; independent adversarial disposition remains unclaimed.

## 29. Final status

The documentary package defines the requested target boundaries and makes unresolved decisions explicit. Its completeness is limited to this specification and source inventory; independent adversarial disposition remains the next handoff, not a claimed independent pass. Current risky authorizations are unchanged.

PERMISSION + OWNERSHIP RESOURCE CONTRACT STATUS

CLOSED: Bounded documentary specification: resource/actor taxonomy, two planes, epoch/transfer/reacquisition/revocation semantics, checkpoint/lease/grant-resolution contracts, copy inventory and executable-design acceptance cases. This is authoring closure only, subject to independent disposition.

OPEN: J01–J13 product/policy/authority decisions; whole D01–D11; real provider/device/backup evidence, exact retention/lease values and actual released-reader compatibility.

BLOCKED: Production permission/ownership/sync/offline/storage/AI/Passport changes and Health V2 activation without separate reviewed scope and authorization.

UNKNOWN: Actual provider retention/deletion/training configuration, all backup/recipient/device copies, real device protection, deployed authentication/security settings and distributed release guarantees.

REQUIRES SECURITY REVIEW: Principal/delegation binding, all-reader fences, streaming races, grants/revision sync, cache/device/key/time behavior, admin break-glass, audit and bearer disclosure.

REQUIRES PRIVACY/LEGAL REVIEW: Previous-owner resource rights, transferable technical allowlists, personal/financial/audit retention, account deletion restrictions, AI/provider purposes, copy deletion exceptions and public disclosure survival.

CURRENT PRODUCTION GAPS CONFIRMED: Source-level current-owner authorization reaches retained legacy document/receipt/part byte references; generic/history readers retain private-field exposure paths; global original-epoch/purpose/grant-revision checks and complete cache identity are absent in inspected paths. Upload completion is not domain acceptance. These are source findings, not proof of deployed exploitation or full production inventory.

SAFE TO IMPLEMENT LATER: Only a separately authorized, reviewed and tested bounded package after prerequisite decisions; this document itself authorizes no runtime implementation.

DO NOT IMPLEMENT: A global permission engine, grant schema, backfill, changed transfer/storage/Passport/QR/AI/Billing/Sync/Offline behavior or Health V2 under this authoring task.

ONE NEXT GATE: Independent documentary adversarial disposition and integrity verification of this category-J contract, including explicit OPEN decision ownership, before selecting any single bounded implementation package.