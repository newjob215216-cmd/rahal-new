# RAHAL Health V2 Master Readiness Study

**DESIGN / AUDIT ONLY — NO PRODUCTION AUTHORIZATION**

Source baseline: `2bf026e4831fca23898d21d2aa91165c69e7c7a2`, inspected 2026-10-02 (user timezone). Scope: the attached MAX master-readiness brief, outputs A–AF. This document supersedes neither frozen V9 nor any gate's evidence requirements. No formula, weights, model winner, migration, API, production contract, or feature is selected or activated.

**Reading conventions:** CURRENT = source-observed behavior, not verified deployment behavior. PROPOSED = unimplemented future contract. RECOMMENDATION = direction requiring review. UNKNOWN = evidence not established. OPEN = decision unresolved. CLOSED below always names a bounded scope, never means production approved. Paths beginning `routes/` or `lib/` in citations mean `artifacts/api-server/src/`; mobile paths are written in full. Source observations were collected by four parallel read-only investigations and direct checks of material cross-boundary findings. Tests were inspected, not executed during this study. External references are separated in AC.

The governing principles remain: “Other apps know the rider. RAHAL knows the motorcycle.” “Simple on the surface. Deep underneath.” AI explains; core decides; evidence supports specifically scoped claims; history records; catalog defines applicability; algorithms calculate. Neither confidence, reputation, payment, extraction nor an administrator confers physical authority.

## A. Current Architecture Inventory

| Layer | CURRENT responsibility and evidence | Limits |
|---|---|---|
| Identity/configuration | Permanent application ID: `lib/motorcycleIdentity.ts:1–52`; saved configuration on create and identity patch restrictions: `routes/garage.ts:320–364,466`; exact maintenance context: `routes/maintenance.ts:58–134` | Application ID is not VIN authentication; catalog row is not physical fitment proof |
| Ownership | Credential/recipient validation, ordered locks, epoch rotation, audit: `routes/ownership.ts:231–283,361–541` | Current owner is not automatically entitled to all previous-owner personal content |
| Component foundation | Instances, pinned profiles, stages and transitions: `routes/components.ts:165–170,429–547`; `lib/db/src/schema/rahal.ts:1231–1362` | No calibrated wear implementation follows from lifecycle structure; transition attribution is redactable |
| Maintenance | Saved-context rules, revision/idempotency validation, record/sync/audit transaction: `routes/maintenance.ts:295–406`; `lib/maintenanceCommand.ts:32–144` | Owner confirmation, OCR and workshop association do not establish performed work/condition |
| Mileage/rides | Application mileage column; ride commits add distance: `routes/ride.ts:448`; response distinctions: `lib/odometerAuthority.ts:10–40` | Application authority differs from authenticated physical odometer and historical correction authority |
| History | Source composition, corrections and tombstones: `routes/history.ts:94–102,138–226,264–290,367–385` | Not universal event sourcing; historical labels and mutable/redacted sources remain |
| Health V9 | Pure `9.0.0` calculator: `lib/healthEngine.ts:1–186`; loader/persistence/readers: `routes/healthIntelligence.ts:80–339` | Current API GET can calculate/persist; immutable score is not replay manifest |
| Internal V2 research | Candidate/profile/causal/sparse/calibration/math research; D09 `lib/healthManifestClosure.ts:98–173,226–327`; D10 `lib/healthCompatibilityClosure.ts:9–40,95–202` | Internal simulators; production replay/selector boundaries deny authorization; no production routing found |
| Mobile/offline | AsyncStorage projections, multiple outboxes, durable ride journal; `artifacts/rahal/context/HealthContext.tsx:66–225`; `artifacts/rahal/lib/activeRide.ts:77–218,921–955` | No local Health evaluator; account scoping is not encryption or transactional database |
| Passport/Sale/QR | Explicit share settings, public allowlists and current-epoch lookup: `routes/passport.ts:16–120,202–284,316–365,471–507`; `routes/saleListing.ts:158–172,321–371` | Live facts plus older Health; bearer routing, not ownership attestation |
| AI/media | Grounded read context, provider JSON response, credits; receipt proposal/commit: `routes/ai.ts:119–263,780–1042`; `routes/aiReceipt.ts:30–222` | Conversational tools do not directly write core, but confirmed extraction does |
| Billing | Verified transaction ingestion, entitlement rows, garage access: `routes/billing.ts:62–214,296–361`; `lib/garageAccess.ts:46–132` | Plan-gated access does not mean plan-dependent formula; policy discrepancies remain |
| Admin/web | Server ADMIN check: `routes/admin.ts:35–87,191`; catalog writes `:596–633`; public HTML and Expo redirects `artifacts/rahal/server/serve.js:384–392` | No direct Health score editor found; no separate public website app found; deployed routing UNKNOWN |
| Storage/deletion | Metadata-bound claims and authorized downloads: `routes/storage.ts:16–112`; deletion queue: `lib/privateObjectCleanup.ts:34–190` | Metadata is not authentication; canonical purge is not all-copy erasure |

### Current V9 calculation and data flow

`motorcycles.configuration_id` → saved catalog tuple → exact active sources/versions/facts/conflicts → maintenance engine using `current_mileage`, completion history, requested severe-use conditions → V9 evidence adapter → pure calculator → snapshot/category rows → Health/mobile/history/Passport/AI. Variant/market/language query input cannot substitute a different saved configuration. Severe-use input remains distinct from authenticated telemetry. Earlier request-authority audit descriptions are historical, not current (`routes/maintenance.ts:58–134`; `routes/healthIntelligence.ts:80–100`).

| Source/input | Transformation and contribution |
|---|---|
| Applicable maintenance item/status | Skip insufficient/conflicting items. System maintenance evidence: overdue 20, due 45, approaching 65, completed 90, other eligible status 78; source key per rule |
| Completion verification/date/mileage | Regex category assignment, score 85, provenance from **verification**, time/mileage decay; source key completion rule, not installed generation |
| Latest ≤500 maintenance rows | Service history score 80; date/mileage; grouped by mapped provenance, not independent service act |
| Active uncorrected, non-tombstoned latest ≤200 history events | DAMAGE/INCIDENT add uncertainty and generic warnings, not diagnosed component damage |
| Any evidence present | System evidence-coverage category score 60; does not constitute a physical inspection |
| Applicable catalog conflict | Maintenance-category conflict penalty and warning |
| Clock/current mileage | Explicit calculator inputs; no internal clock access |
| Not consumed here | Installed profiles/generations, raw evidence contents, ride telemetry/weather, paid tier or AI answer |

Exact adapter: `routes/healthIntelligence.ts:24–40,103–160`. Missing evidence is not neutral or positive. Generic legacy `verified` maps to workshop provenance; new owner command records use `owner_recorded`, even when OCR provenance strings say DOCUMENT_VERIFIED. Therefore **do not claim new receipt records automatically obtain document weighting in V9** (`lib/maintenanceCommand.ts:116–128`; `routes/healthIntelligence.ts:24–29`).

Frozen calculator details (`lib/healthEngine.ts:19–30,94–185`):

- Provenance weights document/workshop/manufacturer-completion/system/owner/unknown = 1/.85/.75/.6/.4/0.
- Category weights maintenance/engine/brakes/tires/chain/fluids/electrical/suspension/service-history/evidence-coverage = 18/14/11/10/9/9/8/8/8/5.
- Time decay `max(.25, 1 − floor(ageDays)/730)`; absent/invalid/future date has zero age. Mileage decay `max(.25, 1 − max(0,current−recorded)/10000)` only when relevant and finite. Despite HALF_LIFE names, these are linear, not exponential.
- Per category deduplicate sourceKey (fallback provenance:id), retain stronger provenance; equal-weight ties keep first. Effective weight = provenance × both decays. Score = rounded weighted clamped-health mean, multiplied .8 for any category/global conflict.
- Corroboration = `.5 + .5 × min(1,distinctSources/3)`. Coverage = rounded `min(90,effectiveWeight/1.5×100×corroboration)`. Quality = mean provenance × time decay; confidence = rounded `min(90,quality×corroboration×100) × conflictFactor × adverseFactor`, with conflictFactor .6 or 1 and adverseFactor `max(.7,1−min(.3,.1×uncertaintyEvents))`.
- Coverage <35 suppresses category score. Overall mean weights supported category scores by category weight × coverage. Overall coverage weights all categories and applies adverseFactor. Overall confidence weights supported categories and applies adverseFactor again. Fewer than three supported categories or overall coverage <35 means null/INSUFFICIENT_EVIDENCE.
- EXCELLENT requires score ≥90, coverage ≥80, confidence ≥80; otherwise ≥75 GOOD, ≥55 FAIR, ≥30 ATTENTION_REQUIRED, else CRITICAL. Finite explanation-code allowlist; positive/negative maxima 10, warnings/missing 20.

Fingerprint is SHA256 of JSON containing revision/mileage, ownership epoch/start, maintenance minus volatile asOf, selected evidence, history event types, V9 version and 15-minute bucket. Snapshot uniqueness/dedup and category inserts are transactional; inputs loaded before persistence are not revalidated as an exact revision/epoch set at commit. Source references are generic PHASE7/PHASE8, not complete retained inputs (`routes/healthIntelligence.ts:143–222`). Current exact lookup filters V9; Passport/history/AI newest-row readers lack corresponding version selection (`:231–254,302–339`; `routes/ai.ts:212–226`).

### Reconciliation of D01–D11 and later records

Whole gates remain OPEN; production integration remains BLOCKED. Existing bounded engineering work is real, but narrower:

| Gate | Present evidence versus unresolved closure |
|---|---|
| D01 catalog/domain | Exact configuration and catalog specifications exist; physical ontology, fitment, primary-domain authority and manufacturer evidence remain OPEN |
| D02 profiles | Versioned structure and overrides exist; calibrated units/ranges/families and real held-out mechanical outcomes OPEN |
| D03 verification | Intake guards and response-only honesty exist; independent issuer/claim/procedure authority, physical act and trust root OPEN |
| D04 causal mapping | Internal contract exists; typed generation-specific incident/inspection/repair attribution OPEN |
| D05 sparse eligibility | Internal eligibility design exists; scientifically/publicly approved missing/conflict/unsupported/not-applicable policy OPEN |
| D06 usage/environment | Research contract exists; attributable instrumentation/causal effects and rights OPEN; explicit exclusion is possible, not validation |
| D07 mileage | Application mileage and internal adjudication distinctions exist; physical/as-of correction and duplicate-distance authority OPEN |
| D08 model | Bounded SOFTWARE_FRAMEWORK_PASS recorded; model/weights/thresholds/field validity OPEN |
| D09 manifest/privacy | Internal canonicalization/copy/replay simulations exist; lawful sufficiency, resolver, actual copies and erasure OPEN |
| D10 compatibility | Internal engineering fixes and synthetic readers exist; released clients, APIs, caches, rollback and production compatibility OPEN |
| D11 acceptance | Reconciliation document present, NOT_READY; scale/numerical acceptance and final reconciliation share a historical name but neither closes the other |

Sources: `docs/health-v2-d11-final-acceptance-and-decision-reconciliation.md:7–24,122,174–182`; `docs/health-v2-d08-final-adversarial-review.md:229–245,340–349`; `docs/health-v2-d09-manifest-privacy-replay-closure.md:39–85,143–150`; `docs/health-v2-d10-compatibility-versioning-closure.md:312–344`. D11 statements that particular internal frameworks were absent are historical where later code now exists. They do not become production passes.

Later D03 documentary reconciliation also does not close the gate: `docs/health-v2-next-actionability-split.md:7–11,70–103` distinguishes documentary work from independently eligible human decisions; `docs/health-v2-d03-f1-a01-final-closure-reconciliation.md:343–356` retains global U17 PARTIAL/F1 OPEN. Namespace-local D numbers must not be confused with top-level D01–D11. Prior test counts and completion-system state are historical evidence, not a new independent approval here.

## B. Target Architecture

**PROPOSED; no module in this diagram is authorized for implementation by this report.**

```text
MOBILE
  UI / Owner Intelligence [PROJECTION, read-only analytical output]
    ├─ encrypted local DB + attachment vault [local accepted replicas + USER_CLAIM pending]
    ├─ Domain Core command validators [bounded application authority]
    │    ├─ Identity / Configuration / Ownership epoch
    │    ├─ Components / Maintenance / Mileage / Evidence / History
    │    └─ Health interface [DERIVED, versioned, no billing/AI dependency]
    ├─ Smart Scanner [EXTRACTED candidates, never VERIFIED by extraction]
    ├─ AI client [permission-filtered projection; proposals only]
    ├─ Permission engine [purpose/epoch/expiry; offline freshness limits]
    ├─ Entitlement client [feature availability, never factual truth]
    ├─ Offline map packs [CACHE, licensed bounded regions]
    └─ Sync engine [durable operations / receipts / conflicts]
                     ↕ authenticated, versioned sync/domain APIs
SERVER
  Identity / Ownership / domain validators [AUTHORITATIVE application decisions]
    ├─ Evidence + scoped verifier acts [VERIFIED only when independent criteria met]
    ├─ History / audit [facts + corrections + lawful redaction]
    ├─ Catalog / profile authority and version resolution
    ├─ Health services [DERIVED; pinned authorized manifest]
    ├─ Permission service → Passport projection → QR/public viewer
    ├─ Entitlement service → feature admission
    ├─ AI gateway → minimal authorized data egress
    ├─ Sync receipts + conflict review
    └─ Backup / deletion / copy registry / security operations
EXTERNAL
  billing, map, AI, storage, verifier/manufacturer sources [EXTERNAL, scope-specific trust]
```

No universal MOTORCYCLE_JSON. References join bounded records only after authorization. Health cannot own maintenance; Passport cannot own Health; UI cannot depend on calculator internals; Scanner cannot directly append authoritative history. Server confirmation is required for shared ownership/authority, not for recording a clearly pending local observation.

Owner Intelligence may explain maintenance changes, evidence gaps, costs, timeline, trip preparation and unusual patterns from authorized projections. It cannot diagnose missing evidence into facts or silently issue commands. Website/public viewer consumes a purpose-limited projection; admin gets scoped operational controls, audited input corrections and no result override. Every future button identifies its command/query, permission, pending/failure state and audit consequence.

## C. Data Flow

**PROPOSED common rule:** every stage preserves origin, actor, subject/epoch, observed/recorded times and its own version. Missing/contradictory values remain explicit; failure never promotes authority.

| Stage | Receives → produces | Allowed mutation / forbidden mutation | Offline/network/storage/permission/conflict |
|---|---|---|---|
| Input | Capture/import/owner entry → bounded source artifact | Save permitted local capture, not verified fact | Camera/file/location OS grant plus purpose; missing capture cancels; duplicate capture linked |
| Extract | Artifact → ExtractResult candidates | Candidate store only, not identity/component/Health | Local model if installed; cloud only separate grant; version and quality; failure retains unknown |
| Normalize | Candidates → typed values/units plus originals | Canonical representation, never confidence-to-verification | Offline deterministic version; ambiguous units/characters remain alternatives |
| Verify/classify | Claims + admissible evidence → VerificationState | Separate claim-specific act, not blanket truth | Independent authority often online; conflicts go to reviewer, not AI; preserve denial/expiry |
| Domain core | Authorized command + base revision/epoch → accepted record/event or rejection | Own bounded aggregate only | Local pending transactional write; server acceptance checks current authority; unknown prerequisite blocks |
| Specialized engines | Eligible pinned inputs → Health/maintenance derived output | Derived storage only, no source edits | Local only with approved algorithm/input/permission versions; missing/conflicting support explicit |
| History | Accepted event + supersession → historical record | Append correction; lawful redaction separately recorded | Atomic with authoritative mutation; encrypted local pending journal; no history invented from score |
| Projection | Authorized facts/results → audience DTO | Projection/cache only | Purpose/field allowlist; mixed-as-of labelled; unknown version unavailable |
| Sync/backup/share | Operations/receipts/projections → acknowledged replicas | Reconcile accepted state, not elevate claims | Network required; idempotency/causal conflicts; backup is not sharing grant; failure stays visible |

## D. Domain Ownership Map

All lifecycle/privacy/transfer choices below are **PROPOSED**, not claims of current schema completeness. Each object uses its own schema revision, immutable ID and explicit original epoch where attributable; currentness is a separate revision.

| Object / reason | Authority, provenance and lifecycle | Privacy/deletion/transfer/history | Offline/sync |
|---|---|---|---|
| Identity | Application ID plus separately scoped physical claims; create/correct/retire | Identifiers sensitive by purpose; lawful minimal continuity, no previous owner PII | Cached accepted identity; changes provisional |
| Configuration | Exact catalog assignment, source revision, applicability decision | Supersede not rewrite old manifest; transferable technical scope | Pending proposal, online authority resolution |
| Component/generation | Install/remove/replace with instance/profile/version and source act | Technical lineage transferable only by policy; serial/private evidence separate; correction history | Local claim queued; no auto verified install |
| Ownership/epoch | Authorized transfer decision; fresh epoch per ownership | Private actor bindings; retire epoch, revoke access; preserve lawful audit | Server-confirmed only |
| Mileage | Measurements, trip distance and correction decisions separate | Sensitive route not needed for every technical mileage fact; never silently overwrite past as-of | Pending observations; ordered decisions |
| Maintenance | Claimed/attested service act with immutable causal ID | Technical summary separate from receipt/person; correction event | Durable pending command/receipt |
| Evidence/verification | Artifact and scoped claims/attestations, independently versioned | Private default; deletion changes replay availability, not history meaning | Local capture; upload saga; verification not offline assumption |
| Incident | Report → review → resolution linked to generation | Narrative private; transferable safe fact only | Pending owner report, append correction |
| Usage/environment | Instrumented observations with device/method/units | Location-sensitive; minimization and rights; no unsupported climate inference | Local sensor capture, uncertainty retained |
| Health | Derived result ID with pinned manifest/calculation/as-of | Purpose-limited result retention; no cross-version reinterpretation | Cached result or approved local computation explicitly labelled |
| History | Event identity, causal sequence, correction/redaction | Append-oriented technical facts; private payload erasure possible | Local pending distinct from accepted |
| Documents/photos | Artifact ID, content version, custody/source | Private bytes versus shareable metadata; explicit transfers/deletion | Encrypted vault and resumable upload |
| Provenance | Origin/transform lineage references | Avoid embedding personal payloads into every derivative | Immutable references and explicit unavailable links |
| Permissions | Grant/revoke/expire; accountable grantor | Private/security audit; not inherited merely by transfer | Cached lease cannot prove fresh remote revocation |
| Entitlements | Feature allowance ledger from validated commercial events | Billing records separate lawful retention; never truth deletion | Limited cached feature policy, sync required for renewal |

## E. Authority Map

| Actor/source | May establish | Must not establish |
|---|---|---|
| Owner | A recorded claim/confirmation and authorized command intent | Independent condition, OEM fitment or workshop act |
| Scanner/OCR/ANPR | Extracted candidate and extraction uncertainty | Identity, ownership, installation, authentic document |
| Workshop account/QR | Account/association within its scope | Proof a particular service occurred or condition is safe |
| Manufacturer/catalog source | Only authenticated, applicable published claims | Actual installed part or this motorcycle's observed condition |
| Verifier | Approved claim/method/time/subject within legitimate mandate | Global trust merely from role name, signature or reputation |
| Domain core | Valid application state transition | Physical truth absent admissible evidence |
| Health | Deterministic declared derived interpretation | Source authority, safety certification, legal approval |
| AI/admin/billing | Explanation / scoped operation / paid feature permission | Health overwrite, authority promotion, favorable score |

**CURRENT distinction:** `lib/evidenceAuthority.ts:13–46` reports unverified/not_established and separates legacy labels from extraction; intake guards `:63–88` reject authority fields. These are valuable but response-only. `lib/odometerAuthority.ts:10–40` separates application current mileage from verified physical odometer. No independent verifier workflow is established.

## F. Data Classification Matrix

**PROPOSED orthogonal axes**, not a single mutually exclusive enum:

| Axis | Values | Example / rule |
|---|---|---|
| Audience | PUBLIC, SHARED, PRIVATE | Public maintenance summary may still be an owner claim |
| Sensitivity | SENSITIVE, ordinary | Route/plate/receipt/person/contact need minimization regardless of audience |
| Operational role | SYSTEM, DERIVED, source record | Health DERIVED is not independent source evidence |
| Authority | AUTHORITATIVE within named scope, USER_CLAIM, EXTRACTED, VERIFIED within named scope, PROVISIONAL | Private signed attestation may be scoped authoritative; public OCR is still extracted |

| Data | Default audience/sensitivity | Authority/role | Public allowance |
|---|---|---|---|
| Identity/configuration | PRIVATE, identifier-sensitive | Application-authoritative assignment; physical claim separate | Minimal consented identity |
| Plate/VIN/image | PRIVATE/SENSITIVE | EXTRACTED or USER_CLAIM until separate verification | Not by default |
| Receipt/document | PRIVATE/SENSITIVE | Source artifact; authenticity unknown | Selected metadata only unless independent byte grant |
| Ride/GPS | PRIVATE/SENSITIVE | Sensor/owner observation | No default route disclosure |
| Service/component history | PRIVATE with transferable technical subset | USER_CLAIM or scoped VERIFIED | Provenance-preserving summary |
| Health | PRIVATE/DERIVED | Declared model interpretation | Approved result/version/as-of/limitations |
| Grant/audit/key reference | SYSTEM/SENSITIVE | Security decision record | Never public payload |
| Billing allowance | PRIVATE/SYSTEM | Feature authorization only | No effect on factual result |

## G. Permission Model

**PROPOSED UX:** Private / Shared / Limited / Off presets. “Off” disables future purpose use; it cannot recall a screenshot or prove provider deletion. No dozens of unexplained toggles.

`PermissionGrant@draft-1 = {grantId, subject, resourceSelector, action, scope, purpose, actor, grantorAuthorityRef, ownershipEpoch, policyVersion, revision, issuedAt, expiresAt, revokedAt, auditEventRef}`.

`PermissionAuditEvent@draft-1 = {eventId, actorRef, grantRef, previousRevision, newRevision, changedScopes, time, reasonRef, outcome}`.

Authorize independently: user → bike → epoch → resource/action → purpose → grant freshness → feature entitlement if relevant. Deny absent/ambiguous required grants. Grant IDs are not personal evidence payloads. Recheck on egress/commit; a stale offline grant can authorize only the separately approved bounded local use, not current server access.

Permission Preview enumerates actual selected context: “AI can see these service summaries and this Health version; cannot see receipts, location, prior-owner private records.” Show scope, expiry, provider/local destination and revoke action. Audit history shows who/what/when/old/new/reason without exposing content. Current Passport booleans are sharing consent, not this global engine (`routes/passport.ts:16–120`).

## H. AI Access Model

| Subsystem | PROPOSED reads/output | Prohibited |
|---|---|---|
| Extract | Consented artifact → candidate fields | Authentication/authoritative command |
| Assistant | Minimal authorized DTO → answer, cited limitations, proposal | Write tools or hidden updates to core |
| Analyzer | Purpose-authorized comparable histories → patterns/gaps/report | Merge incomparable versions, causal diagnosis without support |
| Smart Scanner | Capture/extract/review → separately authorized domain command | Conversational prompt as command authority |

CURRENT: chat context includes saved configuration, schedules, transfer-safe maintenance views, rides, part/document metadata, history, current-epoch Health and share settings (`routes/ai.ts:119–263`). Provider JSON has no callable write dispatcher (`lib/openAiProvider.ts:17–30`). Chat writes conversations/audit/credit ledger, so “read-only” means domain authority, not no database writes.

Receipt image extraction is cloud processing; proposal confirmation locks/checks and writes maintenance (`routes/aiReceipt.ts:30–48,189–222`). Mobile commits the proposal ID (`artifacts/rahal/app/(tabs)/ai.tsx:621–644`); user confirmation is not independent authentication. Vision/voice send media to providers (`routes/aiMedia.ts:277–550`). OS camera/photo/location permission is not cloud-purpose consent. Grounding prompts warn OCR is not proof (`lib/aiGrounding.ts:107–110`), but prompt controls are not an authority boundary or hallucination guarantee.

RECOMMENDATION: no private cloud disclosure by default; grant-filter at provider egress, prompt-injection resistant data/control separation, returned citations checked against allowed context, no raw provider output in facts. Local OCR/QR and bounded deterministic explanation are candidates; advanced cloud analysis requires distinct permission. No local LLM/ANPR deployment established. Device latency, memory, battery, supported scripts, model download/license and provider retention remain OPEN.

## I. Smart Scanner / ANPR Architecture

**PROPOSED:** camera → quality check → object/document detection → OCR/ANPR/QR/barcode → candidate extraction → reversible normalization → conflict detection → evidence classification → field review → ordinary domain command validation.

`ExtractResult@draft-1 = {candidateId, type, valueCandidates, originalValueRef, confidenceMeaning, qualityFlags, sourceRef, capturedAt, extractor, extractorVersion, localeHint, evidenceReference, privacyClass}`. Confidence is an extractor diagnostic, not verification. Unknown field remains unknown; no fabricated issuer/date/mileage.

RECOMMENDATION: include ANPR as an optional Smart Scanner capability, not identity infrastructure. Review plate region/script, spacing, ambiguous O/0/I/1, glare/blur/crop, multi-plate images, false positives/negatives and unsupported layouts. Preserve alternatives; require confirmation and separate domain authority. Do not infer ownership, manufacturer, VIN or Health from a plate match.

Prefer on-device extraction where supported; raw images need not leave device by architecture, but this is not current receipt behavior. Default sync only confirmed permitted fields and minimum provenance; retaining raw evidence needs separate purpose/retention decision, and not retaining it limits later verification. Do not promise Arabic/regional support from a library's generic OCR claim (AC). QR parsing treats URLs as untrusted, validates issuer origin/type, never auto-opens arbitrary destinations or accepts embedded ownership assertions. No ANPR or comprehensive local scanner implementation found in inspected paths.

## J. Offline Architecture

| Function | CURRENT offline scope | PROPOSED promise / boundary |
|---|---|---|
| Identity/auth | Existing local partition; login/refresh requires network | Last verified identity, explicit lease expiry, no offline fresh ownership |
| Garage | Cached selection/display; add/profile/photo/delete substantially server-first | Pending eligible changes in local DB; catalog/ownership authority not invented |
| Health | Cached stale-labelled result only | Local calculation only after approved portable engine/manifest/rights; otherwise cached-only |
| Maintenance/history | Cached subset and dedicated pending queues | Clearly pending events, never claimed acknowledged/verified |
| Evidence | Local URI/staged uploads | Encrypted capture with quota/integrity and resumable attachment saga |
| Ride/GPS/mileage | Durable local recording/recovery/pending mileage | OS permission/power limits explicit; official mileage waits acceptance |
| Maps | Route coordinates available; remote tiles/styles | Downloaded, licensed bounded offline packs; no promise live traffic/weather/routing |
| Passport/QR | Cached projection; remote verification online | Decode offline, stale-labelled cache; authenticity and currentness distinct |
| OCR/ANPR/local AI | Not established | Model availability and device/language validation before promise |
| Sync/backup/share/transfer/billing/cloud AI | Network-dependent | Remain network-dependent, visible retry/unavailable states |

Evidence: `artifacts/rahal/context/GarageContext.tsx:540–659,721–932`; `artifacts/rahal/context/HealthContext.tsx:66–225`; `artifacts/rahal/lib/activeRide.ts:77–218,921–955,1858`; `artifacts/rahal/lib/rideLocationTask.ts:1–100`; `artifacts/rahal/components/map/RahalMapView.web.tsx:185–197,254–255`.

PROPOSED encrypted transactional account DB and attachment vault; random data key wrapped in OS keystore, device-unlock policy, key rotation/recovery/backup exclusion explicitly reviewed. Separate local accepted replicas, pending commands and presentation cache. Transactionally commit operation+projection, then ack+canonical merge+cursor. Logout locks access; explicit erase warns about unsynced work. Device replacement cannot recover unbacked pending data. Current AsyncStorage scoping/Clerk token cache does not establish these protections.

## K. Sync Architecture

CURRENT generic sync has hashed receipts, owner locks, account-clear epochs, revisions/tombstones and ordered pull (`routes/sync.ts:69–121,181–246,343–366,541–576`). Generic mobile outbox coalesces same-entity commands, rotates identity for changed payload, preserves exact retries and blocks permanent errors (`lib/history-sync/src/index.ts`, `appendHistoryOperation` through `drainHistoryOutboxNow`). Modern ride FIFO/journal is a different protocol. Do not call command coalescing an append-only history or process-local locks distributed synchronization.

**PROPOSED conceptual contracts, not generated schemas:**

- `SyncOperation@draft-1`: immutable eventId/operationId, actorRef, deviceId, motorcycleId, ownershipEpoch, accountClearEpoch, operationType, schemaVersion, clientVersion, localSequence, causalPredecessors, baseRevision, createdAt, observedAt, payloadRef, contentIntegrity, authorizationContextRef. Hash proves payload identity, not truthful content.
- `SyncReceipt@draft-1`: operationId+hash, accepted/rejected/conflict decision, serverRevision, canonicalEventRefs, serverTime, retryability, reasonCode, acknowledgementId. Changed payload cannot reuse ID.
- States: LOCAL_ONLY → QUEUED → UPLOADING → ACKNOWLEDGED; failures → QUEUED (retry), CONFLICT, REQUIRES_REVIEW or REJECTED. Crash during upload is indeterminate until receipt lookup, not assumed failure/success.

Current `clearEpoch` is account clearing, not motorcycle ownership epoch. Future operations must carry both; stale operations must fail even after transfer away and back to the same account. Upload bytes/claim/record attachment use a durable saga; interrupted downloads use checksums and atomic promotion. Queue order is causal per aggregate, not device-wall-clock order. Multi-device and rollback behavior require released-device validation.

## L. Conflict Resolution Model

| Conflict | PROPOSED automatic treatment | Review/visibility |
|---|---|---|
| Same ID/hash retry | Replay exact receipt | No duplicate event |
| Same ID/different payload | Reject | Integrity conflict |
| Disjoint ordinary profile fields | Merge only approved independent fields against base revision | Show merged revisions |
| Same field/different values/devices | Preserve candidates | Human domain resolution, not latest timestamp |
| Old epoch/transferred bike | Reject/quarantine | Reauthorization cannot rewrite original epoch |
| Deleted object/stale device | Tombstone dominates resurrection attempt | Explicit new operation if lawful restore |
| Configuration change | Re-evaluate applicability, invalidate derived cache | Never reinterpret historical result |
| Conflicting evidence | Preserve provenance/correlation | Qualified claim-specific adjudication |
| Mileage conflict | Preserve measurements and correction proposal | No max-value or timestamp shortcut |
| Duplicate service/component event | Causal identity/generation comparison | No repeated evidence boost |
| Health version/context | Keep incomparable labelled outputs | No averaging/implicit fallback |
| Clock skew | Record observed/server time separately | Order by causal/revision evidence |

AI may explain conflict but cannot resolve authority. All resolutions create explicit decision events with accepted/rejected references.

## M. Health Boundary

PROPOSED Health consumes authorized, versioned canonical inputs; produces derived result/ledger, never writes identity, ownership, maintenance, evidence, Passport, AI or billing.

`HealthResult@draft-1 = {resultId, motorcycleRef, ownershipEpoch, calculationVersion, inputIdentity, manifestRef, configurationRef/version, evidenceContextRef, asOf, calculatedAt, categoryResults, resultAvailability, coverage, confidence, uncertainty, limitations, replayState, projectionSemanticsVersion}`. Field concepts are not final numeric semantics; no new public wire is approved.

Keep observed condition, predicted wear, compliance, evidence quality, coverage and uncertainty distinct. Missing is not healthy; unknown fitment is not not-applicable; paid detail is not better truth. Critical safety evidence cannot be averaged away by unrelated positive domains. Engineering deterministic tests cannot certify either safety or scientific validity.

## N. Health V2 Scientific Decision Register

All rows **OPEN / REQUIRES SCIENTIFIC VALIDATION**, unless an explicit non-scoring exclusion is approved.

| Question | Required evidence / decision owner |
|---|---|
| Observed condition | Claim-specific inspection methods, independent mechanical labels, timing and scope |
| Predicted wear | Profile families, OEM/aftermarket/supersession cohorts, replacement censoring and uncertainty |
| Compliance versus condition | Service completion does not imply restored physical condition; reviewed causal relationship |
| Quality/coverage/confidence | Independent definitions and calibration, no label-derived authority |
| Sparse/contradictory evidence | Missing/conflict/unsupported/not-applicable eligibility and public output rules |
| Safety dominance | Reviewed critical-condition handling, not invented numeric cap |
| Fitment/configuration | Exact year/engine/market/variant/language/source applicability, unknown cases |
| Causal double counting | Shared event/source/generation dependency graph and independent corroboration |
| Temporal/mileage validity | Measurement uncertainty, exact as-of corrections, duplicate trip treatment |
| Usage/environment | Instrument quality, rights, causal evidence; omit unsupported factor explicitly |
| Aggregation/model choice | Prespecified alternatives, independent held-out evaluation, leakage controls and sensitivity |
| Field generalization | Age/region/custom/vintage/low-data cohorts, failure bounds and external review |

Future test plan: deterministic reordered input runs; 100+ synthetic motorcycles over multiple years with replacements, OEM/aftermarket, unknown fitment, duplicate/conflicting/missing evidence, language/market/year/engine differences, correction/ride mileage, profile revisions, transfer/reacquisition, deletion, cache invalidation, tier changes and AI isolation. Measure invariants and causal bookkeeping, not claim physical validation from simulation. Separate real independent labelled field study, prespecified acceptance criteria and statistical uncertainty. No winning model, weights or thresholds selected.

## O. Health Manifest Contract

`HealthInputManifest@draft-1` conceptually binds exact motorcycle, original epoch, configuration/version, installed instance/generation, source facts and evidence versions, verification scope/decision, mileage/as-of decisions, transformations, rule/profile/catalog versions, calculation/model/parameter identity, dedup/eligibility policy, permissions/purpose, privacy classification, redaction/replay state and dependency ledger.

`EvidenceReference@draft-1 = {evidenceId, contentVersion, sourceKind, claimRefs, custodyRef, originalSubjectRef, originalEpoch, generationRef, privacyClass, availability, lawfulResolverRef}`.

`VerificationState@draft-1 = {claimId, state, verifierAuthorityRef, methodVersion, scope, observedAt, verifiedAt, expiresAt, revocationRef, decisionEvidenceRefs}`. Unknown authority stays unknown; extracted and owner-confirmed are separate non-verification dimensions.

D09 already models rich identity and digest constraints (`lib/healthManifestClosure.ts:98–173`); a digest/opaque ID is not sufficient computational content, access permission, lawful retention or authenticated physical truth. Require an approved exact resolver and replay sufficiency check. No production persistence, backfill or reinterpretation of V9. Absent historical context is not a stored UNKNOWN tuple and must not be populated from today's bike.

## P. History/Event Model

RECOMMENDATION: selective append-oriented domain history, not wholesale event sourcing.

| Class | Examples | Rule |
|---|---|---|
| Historical facts | Service claim, installation transition, measurement, permission act | Append correction/supersession; never overwrite semantic past |
| Mutable current | Selected profile, contact/share settings, current ownership pointer | Revisioned update with relevant audit |
| Derived | Health, due status, analytical summary | Recompute only under declared versions; retain original interpretation |
| Cache | Mobile Health, map tile, downloaded view | Evictable, never evidence authority |
| Projection | Passport/Sale/history feed | Authorized selection, not independent source |

`MotorcycleDomainRecord@draft-1 = {recordId, domainType, schemaVersion, motorcycleRef, originalEpoch, revision, provenanceRefs, typedPayloadRef, lifecycleState}` is a small envelope pointing to bounded payloads, not an all-domain JSON.

`HistoryEvent@draft-1 = {eventId, domain, subjectRef, originalEpoch, schemaVersion, eventType, causalRefs, generationRef, observedAt, recordedAt, actorRef, provenanceRefs, correctionOf, redactionState, payloadRef}`.

CURRENT transfer deliberately redacts component transition attribution/snapshots (`routes/ownership.ts:485–500`). Therefore immutable meaning and lawful payload erasure must be reconciled; “immutable forever” is not a truthful current guarantee. Health/Passport/AI are consumers, never substitutes for source history.

## Q. Passport Contract

`PassportProjection@draft-1 = {projectionId, projectionVersion, purpose, motorcyclePublicRef, epochBinding, grantRevision, generatedAt, sectionAsOf, identitySummary, componentSummary, maintenanceSummary, evidenceSummary, historySummary, healthProjection, verificationLimitations, expiresAt}`.

Allowlisted sections only; byte access is a separate grant from metadata. Health projection carries calculation/semantic version, original as-of, availability and approved coverage/confidence/limitations, not engine internals or manifests. No generic “verified” label inferred from document visibility.

CURRENT Passport composes live facts plus newest persisted current-epoch Health without recalculation (`routes/passport.ts:202–267`; `routes/healthIntelligence.ts:231–254`). It is not a single-time signed snapshot. Explicit consent/revocation/expiry exist, but future version negotiation, mixed-as-of labels, public-reader semantics and real copy behavior remain OPEN. Sale shares these boundaries and separate contact consent/lifecycle; SOLD removes contact (`routes/saleListing.ts:167–172`).

## R. QR Contract

`QRVerificationReference@draft-1 = {referenceVersion, issuerOrigin, opaqueLocator, projectionType, optionalIntegrityRef}`. Avoid full history, personal data or authoritative ownership in QR.

Offline decode proves only successful parsing. A cached authorized projection must show its as-of and last online check. A future signature could establish issuer-controlled integrity within its trust policy, not current ownership, fresh revocation status or physical truth. Online resolution rechecks epoch/grant/expiry; copied screenshots remain copies. Issuer allowlist/key rotation/revocation/expiry/privacy policy require review.

CURRENT URL helper accepts syntactically valid arbitrary HTTPS host (`artifacts/rahal/lib/passportShare.ts:19–31`); signing module is contract-only (`lib/passportDocumentSigning.ts:4–10,96–103`). Do not advertise deployed signed offline verification.

## S. Ownership Transfer Contract

`OwnershipEpoch@draft-1 = {epochId, motorcycleRef, ownerBindingRef, startedAt, endedAt, predecessorEpoch, transferDecisionRef, policyVersion}`.

PROPOSED transfer transaction retires epoch, revokes public grants/AI contexts, fences old sync operations, publishes tombstones and creates new epoch. Transferable mechanical facts and private content must be classified **per resource**, not just per bike.

| Resource | Proposed transfer treatment |
|---|---|
| Technical component/service facts | Preserve permitted source meaning; no new verification |
| Receipts/photos/documents/serials | Private by default; explicitly scoped lawful transfer only |
| Routes/location/personal notes | Do not follow motorcycle automatically |
| Health/manifests | Old interpretation retained only where lawful; new owner gets permitted projection, not old private inputs |
| AI conversations/provider copies | Not transferred; revoke future use, track deletion limitations |
| Offline queues/caches | Quarantine stale epoch, revalidate even same-account reacquisition |
| Deleted/redacted evidence | Remains unavailable; do not resurrect through backup or transfer |

CURRENT component-specific redaction is substantial, but generic legacy resource GET and storage byte authorization follow current bike owner (`routes/garage.ts:849–853`; `routes/storage.ts:83–105`) while transfer retains many underlying rows (`routes/ownership.ts:466–529`). This is a code-demonstrated access-policy gap, not a claim that production data was accessed. Privacy/legal reviewers must decide permissible technical continuity and source-owner rights before future V2 uses such inputs.

## T. Maintenance Integration Contract

PROPOSED scanner/owner/workshop proposal → domain validation → immutable service claim/attestation distinction → history → eligible Health input → Owner Intelligence → permitted Passport projection.

Validate exact bike, epoch, generation, operation identity, base revision, service time/mileage/units, applicable rule/version, evidence scope and actor authority. Same receipt/event cannot become multiple independent proofs. Correction references original act; component replacement starts a new generation without erasing old history.

CURRENT command deduplication and mileage checks exist (`lib/maintenanceCommand.ts:32–88`); HMAC invoice fingerprint deduplicates claims, not authenticates issuer. `VERIFIED_OCR` still yields DOCUMENT_VERIFIED provenance but owner_recorded verification (`:122–128`). Future input eligibility must use adjudicated scoped claims, not inherited strings. Health and AI must not directly mutate Maintenance. No redesign implemented.

## U. Billing/Entitlement Contract

`Entitlement@draft-1 = {subject, featureKey, allowance, period, state, validFrom, validUntil, policyVersion, sourceTransactionRef}`. Feature keys may include scanner_usage, evidence_storage, cloud_storage, ai_analysis, advanced_reports, passport_features, history_capacity and export_capacity. Plan mapping is separate and not selected here.

Subscription → entitlement → feature authorization → allow/deny operation. Never subscription → score, evidence verification or history modification.

CURRENT Free/Plus allowances/capacity and credit renewals exist (`lib/garageAccess.ts:46–132`; `lib/aiCredits.ts:7–11,131–235`). Pro policy not established. Garage downgrade retains rows but may lock access; Health and public Passport availability can be garage-gated. Therefore same factual formula does not mean identical access. Billing/garage PAST_DUE policy differs (`routes/billing.ts:57–59`; `lib/garageAccess.ts:3,51`); admin capacity query also differs (`routes/admin.ts:347–377`).

PROPOSED downgrade/expiry: stop new paid operations/capacity growth, preserve facts, provide reviewed read/export path and clear over-quota status; no automatic history deletion. Upgrade unlocks capability, never recalculates favorable truth. Offline allowance uses explicit bounded policy, not client-declared plan; unknown renewal means no unapproved paid consumption. Legal retention, storage grace, export capacity and grandfathering remain OPEN; no durations invented.

## V. Versioning Contract

Separate calculation, model/parameters, domain schema, API, projection/semantics, catalog/configuration/profile, client, cache and ownership epoch. **PROPOSED `10.0.0` remains only the existing candidate identifier**, not activated; 9.0.0 remains frozen.

Future API admission: explicit supported tuple → exact projection; missing tuple → only separately approved legacy V9 behavior, never automatic V2; unsupported/incompatible → explicit unavailable/error. Mixed deployments/rollback cannot relabel cached V2 as V9. Old clients must not parse unknown categories under familiar field names.

CURRENT OpenAPI constrains HealthSnapshot calculationVersion to 9.0.0 (`lib/api-spec/openapi.yaml:4602–4613`); persisted Passport/history/AI selection remains versionless. D10 synthetic OpenAPI/TS/Zod/mobile shapes are not generated production wire or shipped binaries. Require reader-by-reader server/generated-schema/Zod/client/cache/Passport/Sale/AI/admin/website compatibility matrix, actual binary lag and rollback testing before any V2 record exists.

## W. Cache Contract

| CURRENT cache-like mechanism | Scope / limitation |
|---|---|
| Server in-flight coalescing | Owner/bike/request dimensions, process-local, `routes/healthIntelligence.ts:209–222` |
| Persisted snapshot reuse | Fingerprint/epoch/calculation; immutable result, not arbitrary fresh-input cache, `:167–208` |
| Health AsyncStorage | Account/bike, cleanup generation and stale behavior; not full version/config/epoch identity, `artifacts/rahal/context/HealthContext.tsx:66–225` |
| Passport AsyncStorage | Account-scoped/token stripping/generation, `artifacts/rahal/context/PassportContext.tsx:38–63,88–113,187–213` |
| AI history/context | Selected persisted Health and stored messages can outlive source freshness, `routes/ai.ts:212–226,960–1010` |
| Public/browser copies | no-store responses reduce caching, not screenshot/clipboard recall |

`@rahal/health-phase9/v2` denotes cache revision, not production Health V2. Earlier missing-Health-cleanup finding was superseded; cleanup lifecycle exists (`artifacts/rahal/lib/healthCacheLifecycle.ts:1–38`; `docs/health-v2-d09-manifest-privacy-replay-closure.md:39–47`).

PROPOSED key: account/subject + motorcycle + epoch + calculation + config/profile identity + projection/semantics + fingerprint + as-of/freshness + grant revision. Invalidate on accepted source change, replacement, correction, config/profile revision, transfer, grant revocation, deletion, account change and incompatible release. Late responses compare generation/epoch before storage. Stale display is labelled, not authoritative/replayable. Expiry cannot be silently extended by offline reads.

## X. Security Boundary

This is architectural source inspection, **not a penetration test, dependency scan, certification or deployed security verification**.

| Boundary | CURRENT / risk | PROPOSED acceptance evidence |
|---|---|---|
| Mobile/local DB | Scoped AsyncStorage, no established data encryption | Keystore/key lifecycle, device lock, backup/screenshot/clipboard policy and real device tests |
| Auth/API | Clerk-backed identity and server checks (`lib/authenticatedUser.ts:11–24`) | Actual tenant/session/MFA/revocation settings independently reviewed; no secrets inspected |
| Sync | Receipt/revision/owner checks, incomplete epoch envelope | Multi-device replay/transfer/reacquisition/crash adversarial tests |
| Server/DB | Domain transactions, separate source/projection roles | Least-privilege service/DB credentials, fences, recovery exercise |
| Storage | Owner authorization then stream, metadata-bound upload | Content validation, byte limits, malware policy, release-time race tests |
| Backup/provider | Cleanup queue ≠ global erase | Copy inventory, lawful retention, acknowledgements, restore tombstone reapplication |
| Admin | DB active ADMIN role, coarse privileges | Per-operation scopes, step-up, separation of duties, audited break-glass |
| AI | Grounding/credit/rate checks | Egress grant enforcement, injection isolation, minimal data/provider contract |
| Passport/QR | Bearer, epoch/expiry checks | Enumeration/rate/revocation tests, origin validation, bearer-safe logging |
| Billing | Verified/idempotent provider transaction path | Signature/order/replay/reconciliation and entitlement-policy consistency |

No direct admin Health editor found (`routes/admin.ts:529–553` is infrastructure health); catalog edits can affect future inputs and need separate authority. Storage streaming after authorization and public projection composition before final access lock warrant race testing, not an unproven exploit claim.

PROPOSED observability separates business, security, audit, sync, calculation, error and performance events. Record operation IDs/version/outcome/latency, not raw receipts/routes/prompts/tokens. Restrict audit payload access and retention. CURRENT query/long-token sanitization exists (`artifacts/api-server/src/app.ts:115–137`), but short Passport bearer paths are not equivalently redacted. Monitor denied access, epoch conflicts, terminal cleanup, queue age, replay refusal and incompatible readers; alerts need actual accountable operators, not just logs.

## Y. Retention Questions

No legal period selected. Each row requires named accountable policy owner, lawful purpose, access scope, duration/trigger, deletion exception, copy inventory and independently reviewable evidence.

| Population | OPEN questions |
|---|---|
| Identity/technical history | What minimal continuity is lawful after transfer/account deletion? Can personal attribution be removed while technical meaning remains? |
| Evidence/raw extraction | Must bytes survive claim verification/replay? What if consent is withdrawn? Who may inspect after transfer? |
| Health/manifests | Which inputs may be retained? When only result may remain, what limitation is shown? |
| Private routes/photos/notes | Can any subset transfer? What is deletion scope across caches/uploads/AI? |
| Security/audit | Which fields are necessary, who accesses, how long, what holds apply? |
| Billing | Financial record obligations versus account erasure; separate access |
| Backups/replicas/restores | Expiry, restoration quarantine, deletion tombstones before re-serving |
| Providers | Processor/subprocessor retention, training use, copy deletion acknowledgement and failure |
| Devices/export/screenshot | Reachable managed copies versus irreversible recipient copies; no impossible global-erasure promise |

CURRENT deletion gathers/queues attachment cleanup and removes domain rows (`routes/account.ts:466–594`). Worker leases/retries and can become TERMINAL after five attempts (`lib/privateObjectCleanup.ts:6–9,78–190`). DB deletion acknowledgement does not mean provider byte deletion. No backup/restore evidence established. Mobile account deletion clears local state before remote success (`artifacts/rahal/app/account.tsx:291–306`), risking unrecoverable pending non-ride data. PROPOSED deletion receipt separately reports revoked, canonical purge, provider pending/failed, backup pending and device UNKNOWN.

## Z. Replay Model

`ReplayState@draft-1 = {state, reasonCodes, requiredInputAvailability, compatibleVersionIdentity, permissionDecisionRef, redactionScope, assessedAt}`. This is a conceptual contract only; the values below do not activate a production enum.

| PROPOSED state | Required meaning |
|---|---|
| REPLAYABLE | Exact approved algorithm/config/profile/manifest/schema/required inputs available, scoped permission and lawful retention valid, epoch/provenance checks and sufficiency established |
| REDACTED | Some historical material lawfully withheld/erased; state precisely what remains; no assertion of full replay |
| STORED_RESULT_ONLY | Original result can be shown lawfully with original version/limitations, but no exact replay |
| UNAVAILABLE | Result/input access absent, incompatible, revoked or unlawful |

A redacted representation cannot carry unqualified REPLAYABLE. Keep replay feasibility, result visibility and evidential authority separate. Replaying a calculation does not authenticate its input claims. V9 has no complete pinned context; preserve original score interpretation and never fill absent fields from today's configuration or owner. Replacement/profile revision/deletion changes future inputs or replay availability, never retroactive meaning. D09/D10 simulated replay predicates and concurrency are not real source reconstruction, provider erasure or distributed release proof.

## AA. Failure Matrix

All responses below are **PROPOSED acceptance behavior**, not a statement that each exists today.

| Failure | Data safety / expected behavior | User display | Recovery | Audit |
|---|---|---|---|---|
| No internet | Keep permitted local state/pending journal | Offline, last verified/as-of | Retry when online | Queue transition |
| Slow internet | Bounded timeout, no duplicate mutation | Pending, not failed-success | Receipt lookup/backoff | Timeout/receipt |
| Server unavailable | No false ack | Pending/unavailable | Bounded retry | Availability |
| Database unavailable | No partial accepted domain write | Unavailable | Transaction rollback/retry | Failure ID |
| Partial sync | Atomic local merge/cursor | Remaining count | Resume exact receipt/cursor | Batch outcomes |
| Duplicate sync | Same receipt, one event | No duplicate row | Idempotent replay | Dedup |
| Conflicting edits | Preserve both intents | Requires review | Domain decision | Conflict/resolution |
| Stale client | Deny unknown contract | Update needed | Supported reader path | Version denial |
| Stale device | Epoch/grant recheck | Locked pending data | Reauthorize, no automatic promotion | Stale-context denial |
| Deleted evidence | No resurrection | Replay limited/unavailable | Lawful replacement evidence only | Deletion lineage |
| Transferred bike | Fence retired epoch | Access changed | New permitted projection | Transfer/rejections |
| Missing configuration | No assumed default fitment | Configuration unresolved | Approved assignment | Eligibility denial |
| Missing component | No legacy-part promotion | Unknown installed state | Supported install evidence | Claim decision |
| Conflicting mileage | No timestamp/max shortcut | Measurement conflict | Adjudicated correction | Original+decision |
| Corrupt local state | Quarantine, no destructive overwrite | Recovery needed | Validated backup/server subset | Redacted corruption |
| Corrupt remote state | Stop affected derived output | Unavailable | Restore/verify under incident plan | Incident/integrity |
| Incompatible Health version | No implicit V9 interpretation | Unsupported result | Exact reader or unavailable | Version refusal |
| Missing replay input | Keep lawful stored result only | Not replayable | Resolver if lawful, otherwise remain | Availability reason |
| Revoked permission | Stop future egress | Access removed | New legitimate grant only | Revocation/copy status |
| Expired permission | Fail closed for restricted operation | Renew permission | Fresh scoped decision | Expiry denial |
| Subscription downgrade | Retain factual records | Paid action locked/over-quota | Reviewed export/read continuity | Entitlement change |
| Subscription expiry | No truth mutation | Allowance unavailable | Provider reconciliation | Policy decision |
| Device replacement | Do not invent unbacked pending data | Explain recoverable subset | Encrypted backup/server restore | Restore validation |
| Logout/login | Partition/lock old data, fence late responses | Correct account only | Rehydrate matching scope | Scope transition |
| Account deletion | Lock/revoke, durable deletion status | Pending versus complete | Retry/escalate copy cleanup | Deletion receipt |
| Interrupted upload/download | No half-file promotion | Pending attachment | Checksum/resume/claim lookup | Saga state |
| App crash/OS kill | Recover committed journal only | Pending/recovered, disclose loss | Intent/receipt repair | Recovery |
| Clock rollback | No lease extension from wall clock | Authority freshness unknown | Server time validation | Clock anomaly |

## AB. Anti-pattern Audit

Severity reflects impact and future gate dependency, not a claim of exploitation. **No CRITICAL exploit demonstrated in this read-only study.** HIGH findings may block V2 even when not runtime-reproduced. No findings fixed here.

| ID / severity | Source-observed finding and impact | Safest future direction / V2 block / classification |
|---|---|---|
| F01 HIGH | Prior-owner retained legacy resources reachable by current-bike owner: `routes/garage.ts:852`, `routes/storage.ts:83–85`, transfer `routes/ownership.ts:466–529`; sync redaction is not canonical access restriction | Resource/epoch/purpose transfer policy and all-reader tests; YES; REQUIRES PRIVACY/SECURITY/LEGAL REVIEW |
| F02 HIGH | Public nonprivate documents labelled DOCUMENT_VERIFIED without attestation: `routes/saleListing.ts:164–165` | Public claim-safe projection and independent authority contract; YES; DESIGN ONLY + EXTERNAL REVIEW |
| F03 HIGH | Raw OCR/owner-confirmation legacy provenance ambiguous: `lib/maintenanceCommand.ts:122–128`; V9 reads verification, not that provenance | Legacy firewall, no retroactive V9 score change; YES; REQUIRES EXTERNAL REVIEW |
| F04 HIGH | Newest-row readers omit version selector/AI version: Health `:231–254,302–339`, AI `:212–226` | Exact version admission before any V2 persistence; YES conditional on coexistence; DESIGN ONLY |
| F05 HIGH | Snapshot fingerprint/generic refs not complete replay inputs: Health `:143–208`; transfer redacts component snapshots `ownership.ts:485–500` | Lawful pinned manifest + honest replay states; YES; PRIVACY/LEGAL + SCIENTIFIC sufficiency |
| F06 HIGH | Generic sync lacks ownership-epoch/device causal envelope despite clearEpoch and revision checks | Reject old epoch including reacquisition; YES for offline V2; DESIGN ONLY + REAL DEVICE VALIDATION |
| F07 HIGH | Sensitive AsyncStorage/journals not established encrypted; account cleanup intentionally retains pending rides (`artifacts/rahal/lib/accountStorage.ts:65–115,385–393`) | Encrypted vault, lock/erase distinction and key policy; YES for privacy promise; SECURITY REVIEW |
| F08 HIGH | Local purge before remote account delete success (`artifacts/rahal/app/account.tsx:291–306`) | Durable staged deletion and explicit unsynced handling; YES for safe lifecycle; DESIGN ONLY |
| F09 HIGH | Broad AI context/raw media egress lacks established global purpose grants (`routes/ai.ts:154–263`; `routes/aiReceipt.ts:30–48`) | Minimum authorized DTO/provider grant/copy contract; YES; PRIVACY/LEGAL REVIEW |
| F10 HIGH | Provider/backup/device erase unverified, terminal cleanup possible | Actual copy inventory and restore/revocation exercises; YES; UNKNOWN / EXTERNAL REVIEW |
| F11 HIGH | Application mileage and completion proxies are not measured condition (`ride.ts:448`; Health `:113–120`) | D02/D03/D07 scientific/authority closure; YES; SCIENTIFIC/FIELD VALIDATION |
| F12 MEDIUM | Load then persist may mix source revisions/epoch; streaming/public release races need testing | Define linearization/fencing; YES for exact replay/revocation; SECURITY REVIEW, potential race not proven exploit |
| F13 MEDIUM | Short Passport bearer path not redacted like long credentials (`app.ts:115–137`); copied URLs persist | Redact all capability forms; classify copies; YES for global disclosure guarantee; SECURITY REVIEW |
| F14 MEDIUM | Billing grace/admin capacity disagree; access locks may obscure retained truth | Single entitlement policy, downgrade read/export decision; YES for cross-product contract; DESIGN ONLY |
| F15 MEDIUM | Basic garage/Health largely server-first; map cache not offline pack | Exact offline promise, transactional local state; YES for advertised offline V2; DESIGN ONLY |
| F16 MEDIUM | Coarse ADMIN, best-effort denied audit; no score editor found (`admin.ts:35–87`) | Least privilege/step-up/separation; YES for strong operational assurance; SECURITY REVIEW |
| F17 MEDIUM | Version/config/epoch absent from full mobile cache identity; legacy reader fallback risks | Versioned cache admission/migration and real rollback tests; YES; DESIGN ONLY |
| F18 MEDIUM | Process-local coalescing/throttle; GET writes (`healthIntelligence.ts:209–301`) | Document side effects and multi-instance capacity tests; not scientific blocker; DESIGN ONLY |
| F19 MEDIUM | QR host syntax is not issuer trust; signing interface not deployed | Origin/trust policy, honest offline labels; YES for verification claim; EXTERNAL REVIEW |
| F20 LOW | Historical docs use “missing” for now-existing safeguards; gate namespaces collide | Evidence-scoped current register with explicit supersession; no runtime block; SAFE TO IMPLEMENT NOW as documentation only |

Search disposition for remaining brief risks: no direct subscription input to pure Health or direct admin score edit found; conversational provider has no write dispatcher, but receipt-confirmed writes exist. No production V2 routing/migration introduced or found in inspected activation paths. No ANPR authority path found; lack of ANPR is not proof of future safety. Public Passport remains projection, not source; history is composition, not Health. Receipt images do leave device; necessity/consent unresolved. Log body/query redaction exists, but analytics/provider/backup copy populations were not exhaustively verified: UNKNOWN, not “no leakage.” Duplicate/idempotency protections exist, while multi-device races/causal ordering remain bounded. Destructive V2 migration was neither proposed as executable SQL nor performed.

## AC. Market/Standards Research

**EXTERNAL RESEARCH:** official pages retrieved during this study; not evidence RAHAL implements or complies with them. No competitor claims or manufacturer facts inferred.

| Primary source | Observed principle | RECOMMENDATION / limitation |
|---|---|---|
| [Android offline-first](https://developer.android.com/topic/architecture/data-layer/offline-first) | Local read source, queued writes, explicit sync/conflict handling | Use coherent local state; its “source of truth” is UI data architecture, not physical/ownership authority. Do not blindly adopt last-write-wins |
| [OWASP MASVS storage](https://mas.owasp.org/MASVS/05-MASVS-STORAGE/) | Protect intentional sensitive storage and unintentional backup/log leaks | Test vault, backups, logs and device recovery separately; scoped keys are insufficient |
| [OWASP API object authorization](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) | Validate requested action on requested object | Bike ownership alone must not imply prior-owner private-resource permission |
| [W3C VC Data Model 2.0](https://www.w3.org/TR/vc-data-model-2.0/) | Verifier trusts issuers for particular claims; verification is not truth by itself | Use scoped trust/claims distinction; not a recommendation to adopt VC stack or call QR authoritative |
| [ML Kit Text Recognition v2](https://developers.google.com/ml-kit/vision/text-recognition/v2) | Documented Chinese/Devanagari/Japanese/Korean/Latin script support | No assumed Arabic/regional ANPR coverage; benchmark target languages/devices separately |
| [ML Kit barcode scanning](https://developers.google.com/ml-kit/vision/barcode-scanning) | On-device barcode/QR decoding can work offline | Decode is not authentication, fresh revocation or ownership verification; model provisioning still needs product validation |
| [MapLibre offline packs](https://maplibre.org/maplibre-native/ios/latest/documentation/maplibre-native-for-ios/offlinepackexample) | Explicit region download, progress/error/size considerations | Bounded licensed packs, not incidental cache; verify actual RN/platform support/provider terms |
| [Stripe entitlements](https://docs.stripe.com/billing/entitlements) | Feature mapping and active-entitlement changes | Pattern only; no provider migration or Stripe integration recommendation. Separate paid access from facts |
| [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework) | Govern/map/measure/manage risks through lifecycle | Independent evidence and operational review, not synthetic-pass scientific approval |

No local/cloud OCR or ANPR performance claims, legal retention periods, manufacturer verification, scientific calibration or provider compliance established by this research.

## AD. Master Decision Register

Authority columns identify **required accountable remits**, not appointed/eligible people. Every production row is OPEN; CLOSED sub-scope evidence appears in A and does not close these rows. Implementation phase is a dependency label, not authorization.

| ID | AREA | QUESTION | CURRENT STATE | PROPOSED DIRECTION | AUTHORITY | DEPENDENCIES | RISK | OPEN/CLOSED | EVIDENCE REQUIRED | REVIEW REQUIRED | IMPLEMENTATION PHASE |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MR01 | D01 | Exact fitment/domain authority? | Saved configuration, no physical proof | Scoped source/ontology | Catalog/mechanical | D03 | Wrong applicability | OPEN | Authentic exact sources | Independent domain | Authority |
| MR02 | D02 | Calibrated profile? | Structure only | Versioned engineering families | Mechanical/statistical | D01/03/06/07 | False wear | OPEN | Held-out labels | Scientific | Research |
| MR03 | D03 | Who may verify which act? | Honest metadata, no independent workflow | Claim/method trust root | Legitimate independent governance | External mandate | False authority | OPEN | Authentic issuer/act/separation | External/security/legal | Authority |
| MR04 | D04 | Causal incident allocation? | Generic warnings/internal contract | Typed generation/causal links | Mechanical | D01/03 | Double count | OPEN | Annotated acts | Domain/scientific | Research |
| MR05 | D05 | Sparse/public eligibility? | Internal design | Distinct unknown/conflict/N/A | Scientific/product | D03/04/09 | False health | OPEN | Sparse cohorts | Scientific/privacy | Research |
| MR06 | D06 | Usage/environment support? | Internal contract | Validate or explicitly omit | Instrument/domain | Consent/devices | Spurious effect | OPEN | Instrument/causal evidence | Scientific/privacy | Research |
| MR07 | D07 | Mileage/as-of authority? | App mileage + distinctions | Measurement/correction ledger | Domain/security | Rides/ownership | Wrong wear/replay | OPEN | Duplicate/correction cases | Domain | Authority |
| MR08 | D08 | Model/parameters? | Engineering framework only | Prespecified candidate study | Statistical/mechanical | D01–07 | Unvalidated score | OPEN | Held-out field evidence | Scientific | Research |
| MR09 | D09/manifest | Lawful sufficient replay? | Internal simulator | Pinned minimal lawful resolver | Privacy/legal/data | D01–08 | Erasure/replay conflict | OPEN | Copy map/sufficiency | External | Rights |
| MR10 | D10/versioning | Compatible readers? | Internal synthetic contract | Exact admission/reader matrix | API/release | D09 | Silent reinterpretation | OPEN | Real binaries/rollback | Release/security | Compatibility |
| MR11 | D11 | Final acceptance? | NOT_READY | Separate bounded/whole gates | Independent accountable reviewers | All mandatory gates | False closure | OPEN | Signed scoped decisions/field results | External/scientific | Final acceptance |
| MR12 | Permissions | Who sees what/why? | Route checks/share flags | Purpose/epoch grants | Privacy/product/security | Ownership | Over-disclosure | OPEN | Actor/resource matrix | Privacy/legal | Rights |
| MR13 | AI | Egress/write boundaries? | Chat reads, confirmed OCR writes | Minimal DTOs/proposals | AI/security/privacy | MR12/03 | Hidden promotion | OPEN | Provider/copy/command tests | Privacy/security | Projection |
| MR14 | Scanner | Candidate/domain separation? | Receipt extraction | Independent subsystem | Product/domain | MR03/12 | OCR as fact | OPEN | Field-review contract | Domain/privacy | Capture |
| MR15 | ANPR | Regions/local capability? | Not established | Optional candidates only | Product/privacy | MR14 | False identity | OPEN | Device/script datasets | Field/privacy | Capture |
| MR16 | Offline | Exact local promises? | JSON caches/journals | Encrypted transactional state | Mobile/security | MR12/10 | Data loss/disclosure | OPEN | Device/kill/recovery tests | Security | Local foundation |
| MR17 | Sync | Epoch/causal envelope? | Receipts/revisions/clearEpoch | Dual epochs/causal receipts | Domain/mobile/API | MR16/19 | Stale resurrection | OPEN | Two-device/reacquisition | Security/domain | Local foundation |
| MR18 | Conflict | Automatic versus review? | Revision blocking/coalescing | Field-specific decisions | Domain | MR17 | Lost facts | OPEN | Counterexample matrix | Domain | Local foundation |
| MR19 | Ownership | Private versus transferable? | Component redaction; generic gaps | Per-resource transfer rules | Privacy/legal/domain | MR12 | Cross-owner exposure | OPEN | All-reader/resource cases | Privacy/security/legal | Rights |
| MR20 | Passport | Stable public projection? | Allowlisted mixed-as-of view | Explicit version/scope | Product/privacy/API | MR09/10/19 | Misleading public truth | OPEN | Reader/revocation tests | External/privacy | Projection |
| MR21 | QR | Integrity/freshness semantics? | Bearer locator | Distinct offline/online status | Security/product | MR20 | False ownership | OPEN | Origin/key/expiry tests | Security | Projection |
| MR22 | Maintenance | Service claim authority? | Validated owner commands | Separate attestation/claim | Domain | MR03/07 | False condition | OPEN | Event/generation/receipt corpus | Domain | Authority |
| MR23 | Billing | Limits/downgrade/grace? | Free/Plus, split policies | Feature-only entitlement | Product/billing/legal | MR12 | Truth access confusion | OPEN | Tier/expiry matrix | Product/legal | Feature admission |
| MR24 | Security/admin | Least privilege/recovery? | Coarse roles, checks | Scoped controls/fences | Security/operations | MR12/19 | Blast radius | OPEN | Threat scenarios/real config | Independent security | Rights |
| MR25 | Retention/deletion | All copies and lawful periods? | Queue plus unknown copies | Staged receipt/copy registry | Legal/privacy/operations | MR09/19/24 | False erasure | OPEN | Provider/backup/restore evidence | External/legal | Rights |
| MR26 | Replay | Honest availability? | Stored V9/internal simulator | Four-state model in Z | Data/legal | MR09/25 | Fabricated reconstruction | OPEN | Exact input replay/denial | Data/privacy | Compatibility |
| MR27 | Cache/old clients | Invalidation/rollback? | Scoped legacy caches | Tuple-aware cache admission | Mobile/release | MR10/17 | Cross-version/epoch display | OPEN | Actual installed binaries | Release/security | Compatibility |
| MR28 | Website/admin/observability | Accurate claims and controls? | Public HTML/control center | Read projections, scoped ops | Product/security/operations | MR20/24 | False marketing/log leaks | OPEN | Role/route/log review | Product/security | Projection |

## AE. Implementation Dependency Graph

```text
Master contract review (NEXT SINGLE GATE; documentary only)
  → legitimate authority / resource-epoch privacy / permission / retention decisions
      → canonical claims + history + mileage + component/configuration contracts
          → local-state / sync / conflict / deletion contracts
          → manifest sufficiency + exact version/read/cache/rollback contracts
              → separately authorized implementation and real device/provider evidence
  → independently authorized scientific evidence acquisition (D01–D08)
      → held-out field validation + model decisions
Both paths + D09/D10 external closure
  → D11 independent acceptance
      → separately approved production integration/release (not authorized here)
```

External governance/issuer eligibility cannot be self-created by this graph. Product approval is necessary for scope but cannot replace legal, scientific, security or independent-verifier authority. Privacy fixes need not wait for selecting a scoring model, but execution still requires a separate bounded authorization.

## AF. Future Phase Sequence and Final Gate

This is a **conditional dependency sequence**, not permission to start multiple phases:

1. Review this master study and disposition the cross-domain contradictions, particularly transfer/private-resource access, public evidence labels, offline promises and grant semantics.
2. Only after that review, authorize one bounded contract/verification package with owner, exclusions, data rights and acceptance evidence. Do not start all findings.
3. Later, under separate approvals, implement/test selected foundations and gather actual device/provider evidence.
4. Independently close scientific/authority gates through lawful external and field evidence; no chosen formula now.
5. Only after D09/D10 compatibility/privacy and D11 independent acceptance, consider separately authorized rollout.

Beta should feel coherent and trustworthy within explicit supported scope: no dead-end buttons, false offline promises, fake verification/AI, unexplained contradictions or subscription manipulation of truth. Future features can remain disabled behind reviewed contracts.

### Verification and integrity

Study began with a clean working tree and captured SHA256 of all 1,455 tracked files. No application, tests, schema, migrations, snapshots, generated contracts, component algorithms, billing, Passport, AI or V9 production behavior is intentionally changed. No production database/provider/device inspection or writes performed. No tests/build/restart were needed for documentation-only output; prior test results are not represented as current runs.

Final documentary checks confirmed all 1,455 pre-existing tracked files byte-identical, exactly 32 A–AF sections, balanced Markdown tables/fences and clean whitespace. Only this new report was added. The running development API health screenshot returned `{"status":"ok"}`; that check is not product-flow, deployed-system or scientific validation.

Frozen V9 hashes checked against the existing contract:

| File | SHA256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Source/import inspection found no production activation of D09/D10 internal simulators; existing public Health schema still constrains 9.0.0. No production V2 result/selector/API/migration was introduced. Absolute claims about live database contents, deployed binaries or provider copies remain UNKNOWN; no production query was authorized or performed.

### HEALTH V2 MASTER READINESS STATUS

1. **CLOSED:** this bounded current-source inventory and documentary proposal; existing bounded engineering safeguards/tests retain their original scope. Not scientific or operational approval.
2. **OPEN:** whole D01–D11 gates; permissions, transfer policy, scientific eligibility, manifest sufficiency, compatibility and product contracts.
3. **BLOCKED:** production V2 calculation/persistence/API/public wire/rollout and any historical reinterpretation.
4. **UNKNOWN:** deployed provider/device/backup copies, actual Clerk/security configuration, all-copy erasure, shipped-binary rollback and regional scanner performance.
5. **REQUIRES EXTERNAL REVIEW:** privacy/legal retention, legitimate verifier/trust-root authority, security/operational guarantees and released-client evidence.
6. **REQUIRES SCIENTIFIC VALIDATION:** profiles, causal inputs, evidence calibration, sparse eligibility, mileage effects, aggregation, uncertainty and field generalization.
7. **SAFE NEXT IMPLEMENTATION:** documentary disposition and review checklist only; no runtime implementation authorized by this study.
8. **DO NOT IMPLEMENT YET:** V2 formula/model/parameters, production manifest/result/schema/API, cache migration, public version negotiation, new AI permissions, billing/Passport/maintenance/transfer behavior changes.

**CRITICAL BLOCKERS:** unresolved physical/verification authority and scientific evidence; cross-owner privacy policy/access gaps; incomplete lawful replay/copy handling; unproven epoch-safe offline synchronization; actual reader/version/rollback compatibility. “Critical blocker” is gate importance, not an invented CRITICAL exploit severity.

**NON-BLOCKING OBSERVATIONS:** useful current guards should be retained; existing internal D08/D09/D10 work is valuable but bounded; documentary supersession and namespace cleanup are safe. No rewrite to universal event sourcing is justified.

**ARCHITECTURAL DECISIONS RECOMMENDED:** bounded domain records; separate claim/verification; resource+epoch+purpose authorization; encrypted local pending state; causal idempotent sync; explicit uncertainty; lawful replay states; versioned public projections; entitlement isolation; AI outside calculations.

**DECISIONS REQUIRING MY APPROVAL:** the next review scope and accountable reviewers; precise offline Beta promises; which technical facts may transfer; public evidence labels; downgrade read/export behavior; local-versus-cloud scanner/AI defaults. Approval cannot itself supply missing legal, scientific or independent authority.

**NEXT SINGLE GATE: Review and disposition this Master Architecture and Cross-Domain Contract study before authorizing any implementation.**