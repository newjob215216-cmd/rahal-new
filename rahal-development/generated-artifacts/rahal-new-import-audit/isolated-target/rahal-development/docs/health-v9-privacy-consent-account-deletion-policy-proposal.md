# Health V9 — Privacy, consent and account-deletion policy proposal

Date and official-policy access date: **2026-10-25**.

Status: **PROPOSAL / SOURCE INVENTORY ONLY — NOT IMPLEMENTED, NOT LEGAL CLEARANCE, NOT STORE APPROVAL**.

Authority: `attached_assets/Pasted-MODE-EXISTING-AGENT-TASK-8-PHASE-POLICY-CONTRACT-IMPLEM_1792940212758.txt`.

Evidence labels: **VERIFIED SOURCE** means inspected application or migration text, not deployed behavior. **OFFICIAL POLICY** means the linked official page fetched on the access date. **PROPOSED** means a testable future requirement requiring owner approval and separately authorized implementation. **UNVERIFIED** identifies unavailable runtime, provider, legal or operational evidence. Tests below are specifications, not executed results.

## 1. Executive policy principles

1. Minimize collection, recipients and retention. A user's core-service data is not a general product-development dataset. Public, aggregated, anonymous, verified and official labels are not permission to collect, repurpose or retain.
2. Separate service-essential processing from optional analytics, diagnostics, algorithm improvement and external development use. A documented legal basis is not inferred from a database column, subscription, feature click or acceptance of unrelated terms.
3. Optional sensitive-data uses default to denied. Grants must be affirmative, purpose-specific, versioned and enforceable before collection or transmission. Refusal must not disable unrelated core functionality.
4. Disclose actual recipients, including external AI and weather processing. Operating-system camera, microphone and location permission is distinct from permission for a purpose or onward disclosure.
5. Account deletion must be discoverable, self-service and truthful. Deactivation, local cache clearing, one database transaction, or an HTTP 204 is not necessarily completion across identity, storage and processors.
6. Preserve permanent motorcycle identity and approved canonical/shared factual history without treating that business requirement as a blanket exemption for personal information or user-generated content. An immutable record containing PII creates a design/legal conflict, not automatic retention permission.
7. Keep three authorities separate: privacy eligibility of an exact evidence set; authority for a specific purge operation; permission for the exact source-association transition. Consent does not bypass any of them.
8. Preserve frozen Health 9.0.0, Option B identity, historical interpretation, H0–H20 predecessors and selected H2 policy. F1 remains non-authorizing; B1 remains PARTIAL; B2 remains separately unauthorized; Health V9/H4 remain OPEN; Main application remains unauthorized.
9. Do not promise a deletion deadline, backup horizon, processor training exclusion, anonymity or legal exception without evidence. Owner-approved schedules and launch-jurisdiction legal review are release prerequisites.

This document is a policy/design specification, not the consumer-facing privacy notice or a new lawful basis. No runtime policy takes effect through its creation.

## 2. Apple and Google requirement mapping

### 2.1 Official sources

All sources below were fetched from official domains on **2026-10-25**. Recheck the live rules before submission; this is an access-date record, not a claim that policy will remain unchanged.

- **A1:** Apple App Review Guidelines, especially 5.1.1(i)–(v), 5.1.2(i)–(iii), 5.1.5 and 5.2: <https://developer.apple.com/app-store/review/guidelines/>. The privacy sections were inspected in the fetched continuation starting at character 50,000, not inferred from search snippets.
- **A2:** Apple, Offering account deletion in your app, account-deletion guidance and FAQs: <https://developer.apple.com/support/offering-account-deletion-in-your-app/>.
- **G1:** Google Play User Data, full-policy sections Personal and Sensitive User Data, Prominent Disclosure & Consent Requirement, Privacy Policy and Account Deletion Requirement: <https://support.google.com/googleplay/android-developer/answer/10144311?hl=en>.
- **G2:** Google Play, Understanding app account deletion requirements, including website, service-provider deletion, retention and timing FAQs: <https://support.google.com/googleplay/android-developer/answer/13327111?hl=en>.

### 2.2 Individual requirements and compatible RAHAL baseline

| Topic | Apple requirement | Google requirement | Proposed RAHAL acceptance rule |
|---|---|---|---|
| Privacy notice | A1 5.1.1(i): accessible in-app and App Store Connect policy link; collection, all uses, third-party protection, retention/deletion and withdrawal explained. | G1 Privacy Policy: in-app policy and Play Console link; app/developer identity, contact, data, parties, security and retention/deletion; active public non-geofenced, non-PDF, non-editable policy URL. Data safety disclosure is additional. | Publish an accurate accessible web policy and in-app entry, identify controller/contact and actual recipients; reconcile both stores' declarations with the inventory. No production URL is established here. |
| Permission/minimization | A1 5.1.1(ii)–(iv): consent for user/usage data, withdrawal, relevant access only, alternatives where possible; applicable lawful exceptions must actually satisfy law. | G1: expected functionality/policy-conforming limited use, security and runtime permissions. Unexpected sensitive access/use/sharing requires prominent disclosure and affirmative consent. Alternative legal bases do not remove applicable disclosure duties. | Document a lawful basis per purpose and satisfy applicable store permission/disclosure rules. Do not label all core processing “consent” or claim contract automatically overrides a store rule. |
| Prominence/affirmative choice | A1 requires clear purpose strings, permission and understandable withdrawal. | G1 specifically requires normal-use in-app disclosure before consent/permission, not hidden in settings/terms; navigation away and auto-dismiss are not consent. | Show just-in-time data/purpose/recipient disclosure before the affected action; dismiss/back/timeout leaves denied. Settings are for review/withdrawal, not the sole unexpected-use disclosure. |
| AI and repurposing | A1 5.1.2(i): explicitly disclose third-party AI sharing and obtain explicit permission; 5.1.2(ii): no repurposing without further consent unless explicitly permitted by law. | G1 applies User Data duties to third-party AI and SDKs; developer remains responsible. | Separate permission for user-requested external AI inference from any improvement/development use. No model-development permission inferred from using chat/scanner. Processor terms, legal basis and Apple-specific permitted-use restrictions require review. |
| Account deletion paths | A1 5.1.1(v), A2: initiate within app; easy to find; entire account/personal data, not only deactivation. If finishing on web, link directly to completion page. | G1/G2: readily discoverable in-app initiation **and** external web request resource, linked in Play Console, usable without reinstalling app. | Account → Privacy & account controls → Delete account, plus a directly accessible named RAHAL web request form. These are proposed paths, not present endpoints. |
| Support and confirmation | A2 permits reasonable identity/intent verification, but unnecessary friction fails review. Non-highly-regulated apps should not require calls, email or support chat. | G2 permits several web mechanisms, including a form or customer-service email; path must be functional, relevant, discoverable and identify app/developer. | Use self-service form and in-app flow; no mandatory support contact. This is stricter than Google's permitted email option, not a claim Google forbids it. No highly regulated exemption is assumed. |
| Timing/completion | A2 allows reasonable noninstant processing with time information and completion confirmation. | G2: reasonably quick completion and clear expectations; local law can impose specific limits. | Publish an evidenced timeline and truthful component status; no invented duration. A queued request is not “deleted.” |
| Retention/shared content | A2 says associated personal data includes shared UGC; legal retention must be disclosed. | G1/G2 require associated data deletion; legitimate security/fraud/regulatory retention must be clearly disclosed. | No automatic shared-history or business-value exception. Identify personal content, lawful narrow exceptions and an approved separation/remediation design before claiming deletion compatibility. |
| Processors/credentials | A2 specifically calls for Sign in with Apple token revocation when used. | G2 says delete own copies and request service-provider deletion. | Verify Clerk deletion/session revocation, Apple authorization revocation as applicable, processor requests and receipts. Do not equate sign-out with deletion. |
| Subscription | A2: explain continuing Apple billing and cancellation; immediate account deletion must remain available even if scheduling to expiry is offered. | G2: clearly explain applicable additional subscription steps and available flow. | Show actual Apple/Google management guidance; do not force subscription expiry or support contact before requesting deletion. Local entitlement deletion is not store cancellation. |
| Location and tracking | A1 5.1.5: relevant location use, notice and consent; ATT rules apply if tracking occurs. | G1 treats location as sensitive, including unexpected/background uses; permissions and applicable disclosure required. | Separate foreground ride/map, background ride and weather purposes. No tracking/advertising SDK or ATT implementation is established by this audit; do not invent one or infer exemption from anonymization. |

RAHAL motorcycle Health is a vehicle metric. The name alone does not establish human medical/HealthKit/Health Connect processing. User-entered text, media and precise location can nevertheless contain sensitive personal information.

## 3. Verified application data inventory

### 3.1 Source index and evidence limits

Paths/ranges below were inspected directly or through targeted source searches. They are source evidence, not proof of configuration, successful execution, exhaustive transitive-SDK behavior or deployed retention:

| Ref | Exact path and inspected anchors |
|---|---|
| S01 | `artifacts/api-server/src/routes/account.ts:43–105,466–601`: verified Clerk email/bootstrap and account deletion. |
| S02 | `artifacts/rahal/app/account.tsx:282–309`: confirmation; local cleanup → API deletion → Clerk `user.delete()`. |
| S03 | `artifacts/api-server/src/lib/authenticatedUser.ts:1–24`; `artifacts/rahal/app/auth.tsx:253–285`; `artifacts/rahal/hooks/useGoogleAuthentication.android.ts:1–15`: Clerk identity and Apple/Google authentication paths. |
| S04 | `artifacts/rahal/app/_layout.tsx:18,230`; `artifacts/rahal/lib/accountStorage.ts:316–400`: Clerk token cache and account-scoped storage cleanup machinery. |
| S05 | `lib/db/src/schema/rahal.ts:46–61,203–244,507–651,819–878,929–1100,1377–1431,1434–1591,1655–1748`: user, ownership, AI, ride, evidence, storage-job, billing, audit and sharing declarations. |
| S06 | `artifacts/api-server/src/routes/garage.ts:789–885`; `artifacts/api-server/src/lib/motorcycleIdentity.ts`; `artifacts/api-server/src/routes/ownership.ts`: permanent identity/access/transfer implementation inventory. No complete transfer qualification is inferred. |
| S07 | `artifacts/api-server/src/routes/maintenance.ts:347–417`; `artifacts/api-server/src/routes/healthIntelligence.ts:344–364`: maintenance command/evidence handling and guarded Health history. |
| S08 | `artifacts/rahal/context/LocationContext.tsx:11–18`; `artifacts/rahal/lib/rideLocationTask.ts:13–69`: foreground watches and registered native background ride-journal task. Activation/permissions on an installed build were not exercised. |
| S09 | `artifacts/api-server/src/routes/ai.ts:424,679–749,827–846,883–909,994–1045`; `artifacts/api-server/src/lib/aiGrounding.ts:113–120`: conversations, grounding audit, weather/context and provider invocation. |
| S10 | `artifacts/api-server/src/lib/openAiProvider.ts:13–30`: OpenAI integration wrapper and grounded JSON prompt payload. |
| S11 | `artifacts/api-server/src/routes/aiReceipt.ts:36–65`; `artifacts/api-server/src/lib/receiptOcr.ts:11–29`: receipt image sent to OpenAI when configured, extraction and validation. |
| S12 | `artifacts/api-server/src/routes/aiMedia.ts:279–397,443–528`; `artifacts/rahal/hooks/useVoiceTranscription.ts:190`: vision, media/transcription and microphone permission. |
| S13 | `artifacts/api-server/src/lib/openMeteo.ts:63–70,97–115`: coordinate forecast and location resolution transport; `routes/ai.ts:827–832`: weather fetch path. |
| S14 | `artifacts/api-server/src/lib/objectStorage.ts:24–64`; `lib/storage/types.ts:3–19` under the same API prefix: Replit/R2 adapter selection and object identity/read/seal abstraction. |
| S15 | `artifacts/api-server/src/lib/privateObjectCleanup.ts:118–165`; `artifacts/api-server/src/index.ts:32–65`: reference checks, external deletion and startup/periodic cleanup. |
| S16 | `artifacts/api-server/src/routes/billing.ts:288–314`; `artifacts/api-server/src/lib/billingProviders.ts:53–62,95–149`; `artifacts/rahal/lib/storeBilling.web.ts:1–6`: store purchase sync/restore, provider mappings/verification and web exclusion. |
| S17 | `artifacts/api-server/src/routes/passport.ts:74–110`; `artifacts/api-server/src/routes/saleListing.ts:133–172,208,274,324`: explicit share settings, contact consent and public projection. |
| S18 | `artifacts/api-server/src/lib/privateHistory.ts:267–282`; `routes/account.ts:552–591`: ordered deletion callbacks and their scope. |
| S19 | `artifacts/api-server/src/lib/sourceEvidenceManifest.ts:3–19,75–119,339–384`; `lib/db/migrations/0029_canonical_fact_evidence.sql:32–87`: F1 boundaries and source immutability. |
| S20 | `artifacts/rahal/context/HealthContext.tsx:124–173,282–325`; `artifacts/rahal/lib/healthPhase9.ts:18–50`: server-result cache, denial and stale hydration. |

Runtime provider readiness, store-console declarations, processor agreements, actual regions, backup systems, legal holds, external deletion APIs and production credentials were not inspected. No secret values were read. An implemented provider branch is not proof it is enabled in production.

### 3.2 Classification, purposes, recipients and enforcement evidence

“Core candidate” below means necessary for a specified requested feature, subject to the documented legal/store basis and minimization. It is not permission for secondary use. PostgreSQL refers to `@workspace/db`; actual deployed host/region/backup configuration is unverified.

| Data/category | Identification and sensitivity | Origin/storage; necessity and purposes | Recipients/processors | Basis, retention and offline contract | Required enforcement evidence |
|---|---|---|---|---|---|
| Account/profile | Person/account; email, identity/profile and locale can identify. | Clerk account and bootstrap; PostgreSQL user/profile records. Core candidate: sign-in, account display, ownership access. S01/S03/S05. | RAHAL and Clerk; Apple/Google sign-in paths where selected. | Document essential basis and identity-provider notice. Delete account/profile and provider account subject to approved narrow exceptions. Account-scoped cache only; not governed wholesale by H2. | Verified-claim bootstrap, other-account isolation, deletion/revocation/provider receipts and no unintended profile repurposing. |
| Credentials/session identifiers | Person/account; highly sensitive credentials and bearer material. | Clerk token-cache integration and authenticated API identity. S03/S04. | Clerk/authentication providers and RAHAL API. | Authentication only; no analytics/training payloads. Secure platform-appropriate storage; revoke and erase on deletion. | Native/web token behavior, all-session revocation, stolen/stale token rejection, bootstrap-after-deletion prevention. |
| Motorcycle permanent ID/configuration | Identifies motorcycle; linked owner/registration context can identify a person. | Garage/catalog and permanent-ID reservations. S05/S06. Core: stable motorcycle identity/configuration. | Authorized RAHAL consumers; separately approved public passport/listing projections. | Retain truly canonical identity under approved policy; do not treat linked owner PII as anonymous. Local utility uses domain policy, not a new Health permission. | Stable ID across transfer, no reuse, PII separation, public/private projection and account-deletion tests. |
| Ownership/transfer | Account-to-motorcycle relationship; sensitive identity/history and transfer credentials. | Ownership rows, transfer credentials and ownership routes. S05/S06. Core: ownership/access/transfer. | Authorized parties and narrowly approved history projections. | Exact retention and unlinking basis unresolved. Credential expiry/revocation and separation from retained identity required. | Transfer/deletion races, past-owner isolation, credential revocation and no account history retention by mere business assertion. |
| Maintenance/component/mileage/evidence history | Vehicle facts plus possible person, workshop, financial and free-text PII. | User/workshop events, receipts, components and evidence links. S05/S07. Core: records, compliance and Health inputs. | Authorized RAHAL owners/workshops; explicit shared projections only. | Separate canonical factual history from personal attachments/annotations. Retention conflict must be resolved without mutating frozen history under this scope. H2 does not authorize all evidence bytes offline. | Authority/provenance, consent scope, immutable-history preservation, private evidence deletion and shared-history redaction/separation feasibility review. |
| Rides/precise location | Account/motorcycle; route/time can reveal home, work, habits and other sensitive facts. | Foreground watch, native task/journal, ride/session tables, local persistence. S05/S08. Core only for chosen map/ride features. | RAHAL storage/API; weather is a separate transmission below. | Just-in-time location permission/disclosure; background scope separately explained. Delete personal route/location; no automatic canonical retention. H2 grants no blanket location cache authority. | Before-permission disclosure, refusal alternatives, start/stop scope, signed-out/background behavior and deletion of server/device route copies. |
| Weather/location resolution | Coordinates or place text may identify a person. | Validated AI location context; Open-Meteo forecast/geocoding transport. S13. Optional requested weather/route utility. | Open-Meteo endpoints; RAHAL and resulting AI prompt as applicable. | Disclose processor and minimize precision. Request permission for location/forwarding; no reuse for development. Remote retention is unverified. | Denied location/processor permission produces no coordinate request; manual place alternative; request payload inspection. |
| Photos/documents/receipts/assets | Person/motorcycle; may include faces, addresses, plates, signatures, invoices or embedded metadata. | User camera/library/upload and storage paths in asset/document/history records. S01/S05/S11/S14. Optional capture/upload; attached record function thereafter. | RAHAL/object storage; external AI only under its separate feature permission. | Selective access/pickers preferred. Delete private objects/references; review retained-source overlap. No claim metadata is stripped or every upload is public. | Object ownership/ACL/generation, minimum permissions, no denied onward sharing, EXIF/content handling and reference-safe cleanup. |
| Scanner/OCR results | Invoice issuer/number/date/amount/work/mileage may identify customer/workshop. | Receipt image inference and parsed fields; user-confirmed maintenance path. S07/S11. Optional extraction. | OpenAI when configured; RAHAL. | Explicit external-AI disclosure/permission before image transmission. Manual entry alternative; review before factual acceptance. No training grant. | No request before grant; minimal image/prompt; confirmation cannot fabricate verification or Health authority; delete receipt/derived personal copies as applicable. |
| AI chat/grounding | Account and possibly motorcycle; free text/context/history can contain sensitive information. | Conversation/message/grounding-audit tables, bounded prompt payload. S05/S09/S10. Optional user-requested advice. | OpenAI integration; weather processor only when invoked. | Feature permission and documented basis; no product-training use inferred. Delete owned conversation and derived personal traces; verify audit/credit FK outcomes separately. | Prompt allowlist, ownership checks, explicit AI permission, no unapproved sensitive context, processor retention/deletion terms. |
| AI vision/audio/transcription | Images/voice may identify people; recording can capture bystanders or sensitive speech. | Media request records, image bytes or multipart/base64 audio; microphone permission. S05/S12. Optional features. | OpenAI when configured; RAHAL/object storage where used. | Separate microphone/camera and external-processing disclosures. Recording is not permission for model development. Media lifetime/provider copies unverified. | No capture/transmission on refusal, task cancellation, media object/inline buffer lifecycle, transcript deletion and provider receipts. |
| Public passport/listings/contact | Motorcycle plus seller name/contact/documents/photos can identify people. | Persisted share settings, credentials, selected sections and explicit contact consent. S05/S17. Optional public presentation/sale. | Link holders/public projection consumers. | Existing sharing decisions are purpose-limited, not AI/analytics permission. Revocation must stop future service disclosure; cannot promise erasure of independent downloads. | Complete explicit settings, contact default/consent validation, revoke/expiry/transfer/deletion projections and cache controls. |
| Billing/subscription/AI credits | Account; financial/transaction/purchase-token data is sensitive. | Store purchase/entitlement/event/subscription tables and AI credit accounts/operations/ledger. S05/S16. Core to selected paid feature, not consent purchase. | Apple/Google store verification paths and RAHAL. No card processor is asserted here. | Document transaction/anti-fraud/legal retention separately. Server row deletion is not subscription cancellation. Offline entitlement cache cannot establish Health truth. | Verified purchase ownership, cancellation guidance, credit/ledger deletion-or-retention mapping, replay safety, store/provider copies. |
| Sync/outboxes/device caches | Account; can duplicate every sensitive domain payload. | Account-scoped storage and sync tables/receipts. S01/S04/S20. Core: offline reconciliation. | Device and RAHAL API; downstream recipients remain purpose-gated. | Purpose metadata and consent must be rechecked before replay. H2 applies only its approved Health semantics, not unrestricted domain retention. | Account A→B→A, cold restart, pending/transferred data, denial/withdrawal before replay and no protected UNKNOWN retry. |
| Operational logs/audits/cleanup metadata | Account/vehicle IDs, object paths and errors can be personal or linkable. | Server logs; audit/admin audit, grounding and ride-attempt audit; cleanup jobs. S01/S05/S09/S15. Essential security/operation only when justified. | RAHAL operators and actual hosting/log services, whose terms/retention are unverified. | Minimal redacted operational basis; restricted readers and approved retention. Optional rich diagnostics require a separate decision. Account failure logging at S01:600 includes error/userId; no universal payload-redaction guarantee is established. | Log sampling/redaction tests, no raw prompts/audio/coordinates/tokens, reader controls, bounded retention and narrowly justified deletion receipts. |
| Manufacturer/source/profile/schedule closure | Vehicle/reference data may contain owner/workshop PII or restricted intellectual property. | Source/version/chunk/fact/conflict/profile/schedule records and external objects. S19; Privacy Evidence Contract. | Operator/retrieval/shared context consumers—not automatically anonymous public access. | Rights/privacy review over exact complete closure; verification/URL/digest is insufficient. No new offline retention or detachment authority. | Authoritative closure, rights proof, audience, invalidation, both trigger bindings and retained-object protection. |
| Optional analytics/development datasets | No deployed purpose-specific dataset/consent mechanism established. Existing domain records and logs could be misused if repurposed. | No Sentry/PostHog/Mixpanel/Amplitude/Crashlytics analytics integration identified in inspected package/source searches; transitive/runtime exhaustiveness unverified. | No additional analytics vendor or model-development recipient established. | Prohibit secondary use by default; do not create irrelevant toggles implying a current pipeline. A future proposal must identify exact data, recipients, purpose and retention. | Separate inventory, legal/store review, affirmative consent if required, zero-collection/transmission evidence before activation. |
| Backups/replicas/exports/processor copies | Can contain all categories above. | Existence, providers, locations, schedules and restore procedures not verified in allowed evidence. | Must be inventoried operationally, not guessed. | Do not promise immediate backup erasure. Establish restricted backup expiry, restore-time deletion suppression and processor deletion/exception policy. | Actual inventory/contracts, tested restoration suppression and evidenced retention horizon before any completion promise. |

## 4. Purpose-by-purpose consent matrix

The identifiers below are proposed semantic names, not schema/enum changes. “Denied” concerns the optional purpose; legal duties to erase data or narrow documented retention exceptions are separate.

| Purpose | Current source behavior | Proposed permission and refusal boundary |
|---|---|---|
| A1 Account/authentication and owned garage | Implemented identity/bootstrap/access. | Explain necessary fields and documented basis; use no unnecessary optional data. Refusing optional analytics/improvement must not block account access. |
| A2 Chosen ride/map/background location | Foreground watch and background task capability exist; complete current disclosure/activation enforcement not established. | Disclose exact scope before permissions. Foreground approval does not grant background or weather sharing. If declined, permit non-location garage/manual utility where feasible. |
| A3 User-requested external AI chat | Provider/prompt path implemented. No general versioned AI-sharing permission gate established in inspected path. | Explicit data/recipient/purpose permission before provider dispatch; ordinary chat click/subscription is not assumed sufficient. Provide non-AI records/manual alternatives. |
| A4 OCR, image vision and voice transcription | Implemented conditional provider paths. | Distinguish media type and feature scope; microphone/camera grant is not onward-sharing permission. No hidden background capture or consent inferred from dismissal. |
| A5 Weather/geocoding | Implemented Open-Meteo path. | Explain coordinate/place transmission and downstream context use. No location transmission after refusal; offer manual coarse place where feasible and disclose that processor too. |
| A6 Public passport/listing/contact | Explicit persisted sharing settings/contact consent exist. | Preserve their narrow scopes and revocation. Never reuse a contact/share grant for AI, improvement or analytics. No default widening on transfer. |
| A7 Paid service/transaction verification | Store purchase/entitlement/credit mechanisms exist. | Explain required transaction verification separately; purchase is not sensitive-data development consent. Explain store cancellation and applicable narrow retention. |
| B Optional product analytics/rich diagnostics | No such vendor pipeline established; minimal operational logs do exist. | No speculative shipping consent category. If introduced, default deny and separate analytics from sensitive rich diagnostics where materially different; gate SDK startup and event dispatch. Essential security logging must have its own minimized basis, not be mislabeled as optional analytics. |
| C Product/algorithm improvement using personal/sensitive data | No approved implementation or dataset identified. | Not permitted by this proposal or core-service collection. Future owner-approved purpose/data/basis and affirmative consent where applicable required; refusal must leave unrelated core functions usable. |
| D External AI/processor sharing for development | Runtime AI inference exists; development sharing/training is not established. | Keep disabled/unapproved. A future development recipient/use requires separate permission and contract/legal review. Consent for inference, C or public sharing cannot imply D. |

No numerical retention schedule is invented. Every activated purpose must publish an approved schedule and recipients before use. A rights-cleared manufacturer review is not an individual's consent to use their receipts, routes or voice for development.

## 5. Consent state machine and enforcement boundaries

### 5.1 Proposed states and record

One decision per account, purpose, applicable data/recipient scope and disclosure version:

`UNSET_DENIED`, `DENIED`, `GRANTED`, `WITHDRAWN`, `RECONSENT_REQUIRED`.

All except a currently applicable `GRANTED` deny optional processing. Opening a disclosure is presentation, not a grant. Proposed record: subject reference, purpose, data/recipient scope, policy/disclosure version and digest, server-recorded decision time, affirmative-action evidence, decision, withdrawal time/reason scope and authorization provenance. Do not log raw sensitive payloads as consent evidence. Exact schema, actor retention and storage require separate approval.

| Initial state | Action/event | Next state | Processing result |
|---|---|---|---|
| No applicable record | First feature/purpose encounter | UNSET_DENIED | Do not collect/transmit for that optional purpose. |
| UNSET_DENIED/DENIED/WITHDRAWN/RECONSENT_REQUIRED | Open, dismiss, timeout, back, navigation away | Unchanged | No implied consent or background dispatch. |
| Any denied state | Affirmative accept after applicable disclosure, authenticated server validation | GRANTED | Only exact scope/version after acknowledged acceptance; no retrospective authority. |
| UNSET_DENIED/GRANTED | Explicit refusal | DENIED | Stop/deny relevant optional processing; preserve unrelated features. |
| GRANTED | Withdraw in accessible settings | WITHDRAWN | Block future collection, dispatch, queue replay and secondary use; begin applicable derived-copy/processor handling. |
| GRANTED | Material data/purpose/recipient expansion or invalidated basis | RECONSENT_REQUIRED | Old grant cannot authorize expanded processing. No automatic version migration. |
| RECONSENT_REQUIRED | New affirmative consent | GRANTED for new scope/version | Retain accountable prior decision history only under approved retention. |
| Any state | Account deletion admission | No new optional authority | Stop optional processing; erase or narrowly retain consent evidence under the deletion policy. Account deletion is not consent withdrawal alone. |

### 5.2 Proposed enforcement contract

- UI disclosure/settings, OS permission, server purpose authorization and privacy-review evidence are independent checks. A client Boolean, price tier or stale cached grant cannot replace them.
- Place server checks before chat generation, OCR/vision/transcription, coordinate forwarding and optional dataset/export/analytics enqueue/dispatch. Recheck at worker dispatch and downstream use, not only job creation.
- Bind work to subject/purpose/version. Stop unstarted work after withdrawal; disposition already-started requests honestly. A prior transmission cannot be recalled by a toggle. Record provider deletion requests and limitations; never claim retrospective erasure without evidence.
- Do not maintain a training/derived copy solely because its source was once collected for a core feature. Delete or lawfully isolate applicable source copies, embeddings/features/evaluation sets and processor copies; irreversible/model-level consequences require explicit legal/technical assessment, not an “anonymous” label.
- While offline, no new server-bound optional authority is inferred. A local withdrawal immediately stops local optional work and must be reconciled before any optional replay. Server can only enforce a withdrawal after it receives it; do not claim instantaneous cross-device revocation. Remote optional jobs need a separately reviewed revocation/admission protocol.
- Material use expansion requires new applicable permission or another specifically approved lawful basis and store-compatible disclosure; no silent repurposing.
- Settings must expose current per-purpose state and withdrawal. Feature refusal should explain only the affected consequence; no unrelated core-service lockout.
- Implementations must prove no sensitive raw payload in general logs. Existing source does not establish this universally.

## 6. Account deletion flow and data-deletion matrix

### 6.1 Verified current behavior and exact gaps

S02 has an in-app destructive confirmation. It then clears local account state, calls `deleteAccount()`, calls Clerk `user.delete()`, and dismisses navigation. It has no explicit recent-authentication challenge in that handler. Clerk may impose its own requirements; their actual behavior was not tested.

S01 authenticates `DELETE /account` and takes an owner lock. At lines 519–523, **any** ownership-history row for the user blocks deletion, not merely a currently owned motorcycle. Therefore transferring a motorcycle does not itself prove that the account becomes deletable. This can conflict with the UI/error suggestion to transfer/remove first.

If not blocked, the API collects object paths and queues cleanup, reserves permanent IDs, severs selected workshop references and invokes direct deletion callbacks for account/bike records. It attempts manufacturer-source DELETE at line 567 and owned motorcycle DELETE at line 590. This is not an implemented account-PII separation policy and must not become a bypass around B1 or evidence guards.

The API sends 204 after its transaction, **before demonstrated external cleanup and before the separate client-side Clerk deletion**. Failure between these steps can leave application/provider state inconsistent. No end-to-end completion tracker, protected account-deletion authority, external deletion-request resource or complete provider/backup erasure receipt was established. The schema's cleanup job status is object-job progress, not an all-systems account-deletion status.

### 6.2 Proposed discoverable, low-friction flow

1. **Entry:** Account → Privacy & account controls → Delete account. Public RAHAL-named deletion-request web form supports users without the app. Publish its actual verified URL in Play Console; none is fabricated here.
2. **Explain once:** account/session loss, private-data deletion, paid-service cancellation guidance, retained categories/reasons, ownership/shared-history constraints, timeline/status and alternatives. Optional exit reason is skippable and not a precondition.
3. **Verify identity:** recent authentication or proportionate existing-channel challenge. Verify subject server-side; protect against CSRF/replay/account substitution and rate-limit abuse without making deletion inaccessible.
4. **One final confirmation:** clear affirmative deletion action; server validates its bound intent. Do not add repeated retention screens or support-only completion.
5. **Admit and plan:** compute account-scoped data/processor/object closure and applicable legal exceptions, coordinate ownership/transfer safely and record an accountable request. No source deletion/detachment fallback when dependencies fail.
6. **Suspend new optional use:** stop optional processing, revoke public credentials and establish an approved session/processing freeze. Give the requester a narrowly scoped secure status mechanism if ordinary sessions are revoked. Restriction is an intermediate state, not completed deletion.
7. **Execute separately authorized stages:** erase personal data/device state, revoke identity/session/provider authorizations, complete safe object/processor deletion and apply approved lawful retention. Canonical/history changes require their own approved design; B1/B2 remain excluded here.
8. **Report honest progress:** pending, processing, action-required/blocked, incomplete/unknown, or completed with disclosed retention. Give supported expected timing and accessible status. Do not silently turn an immutable-history conflict into permanent indefinite retention.
9. **Acknowledge completion:** only after required stages have accepted evidence. Identify legitimate retained categories/expiry and any clearly disclosed backup treatment. Do not say “all data deleted” while unsupported stages remain.

Proposed request lifecycle: `REQUESTED → IDENTITY_VERIFIED → CONFIRMED → ADMITTED → PROCESSING → COMPLETED_WITH_DISCLOSED_RETENTION` (or `COMPLETED`); `BLOCKED_ACTION_REQUIRED` and `INCOMPLETE_UNKNOWN` are noncompletion states. Before admission a user may cancel; after irreversible steps start, do not promise cancellation restores erased content.

Repeated client requests must resolve to the same request/status after appropriate authentication, not blindly execute another purge. Interrupted stage recovery requires independently known prior disposition and the specific stage's authorization. This is **not** automatic retry/replacement authority for protected Health/B1 ACTIVE or UNKNOWN attempts.

### 6.3 Proposed deletion/retention matrix

| Category | Required outcome and possible exception | Existing path / authoritative future boundary | Required tests/evidence |
|---|---|---|---|
| Profile/email/username/locale | Delete account PII; any anti-abuse record narrowly justified and disclosed. | S01 user callback, then coordinated identity-provider deletion; current bootstrap/provider split needs redesign. | Other-account isolation; no ghost bootstrap/recreation after partial provider failure; scoped retention. |
| Credentials/sessions/social authorizations | Revoke all applicable sessions/tokens, erase device caches; handle Sign in with Apple revocation where used. | S02 Clerk `user.delete()` is separate from server deletion; token cache S04. Provider-side authoritative orchestration is unimplemented. | Old/new device tokens rejected; Apple revocation receipt; failure cannot report complete. |
| Uploads/photos/documents/receipts | Delete private objects, previews and private references; no raw signed URL retained in logs. | S01:526–538 queues paths; S15 executes object cleanup. | Shared-object overlap/generation checks, inaccessible provider, pending/terminal jobs, derivative copies, completion counts. |
| Rides/location/session journals | Delete personal route/coordinate/time data and device journals unless specifically justified; vehicle mileage facts evaluated separately. | S01:560–564 and S04/S08. Full multi-device/background deletion unverified. | Stopped background tasks, no offline replay resurrection, cross-owner isolation, server/device deletion. |
| AI chats/transcripts/images/derived personal context | Delete owned content and request applicable provider deletion; audit/derived copies must be accounted for. | S01:553–554; S05/S09/S12 show grounding/media/credit categories beyond those callbacks. FK/cascade outcomes must be verified, not inferred from callback omission. | Provider failure, in-flight request, grounded context/audit copies and transcript/media references; no training-use assumption. |
| Optional analytics/improvement/development | Delete or lawfully suppress personal source/derived copies and request processor action if such pipeline is ever approved. | No current pipeline established; future purpose registry/export/worker boundary required. | Withdrawal/deletion exclusion across datasets/exports and downstream use; no undeclared recipient. |
| Sync receipts/outboxes/caches | Erase subject-scoped private state; retain only narrowly justified suppression/receipt data. | S01:579–583; S04. | Cold restart, multiple devices, account A→B→A, pending work and late responses. No cached permission restoration. |
| Consent/review support evidence | Minimize and restrict any retained decision proof under approved legal retention; no automatic perpetual account FK. | Proposed consent/review storage, not implemented; S05 admin audit has different semantics. | Deletion without reviewer/account retention trap; restricted readers; expiry and proof integrity. |
| Logs/security/audits | Delete or narrowly retain for documented security/fraud/legal purpose; remove unnecessary payloads/identifiers. | S01:555 removes general audit; admin/ride/grounding audits and server logs have separate behavior. | Actual table/FK/log-store inventory, redaction, legal-hold scope and expiry. |
| Billing/subscription/purchase/credit records | Delete unnecessary account data; retain only approved accounting/anti-fraud/legal minimum. Explain store copies and ongoing subscription separately. | S01:584–589; S05 credit/ledger categories require explicit dependency verification; S16 store boundary. | Cancellation guidance, local deletion versus store billing, retained transaction fields/term and provider receipts. |
| Public passport/listing/contact | Revoke service-hosted disclosure credentials and delete personal seller/contact/media data according to approved policy. | S17 sharing/listing routes; account/ownership dependency closure needs explicit integration. | Revocation, public cache response, transfer/deletion race, no claim to recall third-party downloads. |
| Ownership/transfer history | Preserve canonical vehicle identity, but delete/separate personal relationship data unless lawful narrow retention is established. | S01:519–523 currently blocks any ownership history; S06 is not a PII-erasure implementation. | Current/past owner requests; after transfer; pending transfer; immutable references and truthful blocked status. |
| Canonical motorcycle ID/reservation | Preserve permanent vehicle identity without automatically retaining former owner identifiers. | S01:539–540 reservations; S06. | Identity never reused; PII unlinking specification; no canonical root destruction disguised as account cleanup. |
| Maintenance/components/Health/shared vehicle history | Preserve approved canonical facts and frozen interpretation; personal text, attachments and actor identifiers need separate lawful treatment. | Current S01 callbacks attempt bike-scoped deletion; approved future separation is missing. | Other-owner history preserved, personal remnants inventoried, no retroactive score/context rewrite, no bypass of immutable guards. |
| Manufacturer evidence and closure | No automatic source DELETE, detachment or eligibility; canonical content must remain protected and private material cannot be reclassified to pass. | S19 guard; current S01 source DELETE is not permission. B1/source authorization/privacy foundation remain prerequisites for any separately approved transition. | Both UPDATE guards, DELETE protection, exact closure/object proof, rollback and no account-path bypass. |
| Workshop attribution/QR evidence | Preserve legitimate shared workshop evidence only with approved personal-attribution treatment. | S01:542–548 deletes admin links and clears credential creator references. | No unrelated workshop loss; privacy of retained issuer/actor fields; FK behavior and disclosure. |
| Cleanup/status/suppression records | Keep minimum request/job evidence needed to prove deletion and prevent resurrection; do not retain raw private paths forever. | S05:1412–1431 existing object-job state; account-level orchestration proposed. | Terminal failures versus completion, restricted readers, expiration and no forgeable “success” receipt. |
| Processor copies/backups/exports | Request deletion, verify exceptions and bounded retention; restored backups must reapply deletion/suppression before service use. | Operational inventory and provider procedures unverified. | Processor acknowledgment, failed callback/restart, actual backup horizon and restore test; never infer deletion from app-row absence. |

## 7. RAHAL motorcycle-identity and shared-history safeguards

The following are **mandatory proposed constraints**, not migrations:

- Account deletion must not delete a permanent motorcycle identity or erase unrelated/shared factual history to make a foreign key disappear.
- Retained factual history is not necessarily nonpersonal. Names, owner associations, receipt images, route trails, free text, contact values and workshop-customer details require explicit classification.
- Apple's A2 shared-UGC deletion guidance and Google's associated-user-data rule remain applicable questions. “Permanent vehicle history” alone is neither a legal exemption nor approval to retain user-submitted personal content.
- Before release, resolve whether personal content can be separated from immutable canonical facts without falsifying history. Any new pseudonymization/erasure capability needs legal review, exact schema/history/version design, separate implementation approval and qualified noninterference tests. Pseudonymization is not presumed anonymization.
- Do not retrofit current profile/configuration or fabricated UNKNOWN values into old Health snapshots. Do not alter frozen numerical history to satisfy privacy workflow.
- The present any-ownership-row account block is a policy/engineering blocker, not a compliant permanent refusal. An approved account-control solution must preserve identity without forcing users into an impossible transfer/remove loop.
- B1 remains PARTIAL: `0029_canonical_fact_evidence.sql:35–54` rejects target→NULL; both UPDATE bindings and independent DELETE protections remain. No account-deletion route, consent, review ledger or PUBLIC-looking source may bypass them.
- Source privacy review must cover authoritative complete source/version/chunk/fact/conflict/profile/schedule/object closure, actual audience and rights; F1 only validates supplied observations. F1 format remains unchanged.
- Review evidence, purge operation and detachment remain distinct. A positive privacy review is not account-deletion authority or a source-transition capability.

Canonical dependencies remain `docs/health-v9-privacy-eligibility-evidence-contract.md:100–183,203–276,289–304`, `docs/health-v9-b1-manufacturer-source-detachment-authorization-contract.md:18–45,107–149`, and `docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:34–54`.

## 8. Offline policy compatibility

Controlling authority: `docs/health-v9-master-architecture-plan/h2-offline-owner-policy/H2-OFFLINE-OWNER-DECISION-RECORD.md`, especially Q11–Q16 at lines 229–350, and `H2-CLOSEOUT.md:11–41`. Earlier “policy incomplete” master-plan statements are historical.

1. Approved last-known Health remains informational with original T/version/provenance. Cache hydration does not recreate current authority or imply new consent.
2. Known denial, observed deletion/transfer and different-epoch state override ordinary stale presentation. A→B→A cannot resurrect old authority.
3. Do not add a local Health calculator, Health-specific retry queue, score promotion, generic last-write-wins authority, numeric Health TTL, permission lease or grace period.
4. Fresh server Health requires independent authorization/admission, exact server T, C0/protected C*, equivalence, finalization and acknowledged terminal outcome. Generic sync/reconnect is not permission and UNKNOWN is not success.
5. Consent changes are not Health scoring inputs and subscriptions cannot change Health truth. A privacy review's validity interval is not a Health authorization lease.
6. Offline optional dispatch remains blocked without applicable server acceptance; local withdrawal stops local optional activity immediately. Account-deletion intent offline is only intent/pending status, never completed erasure.
7. Do not create protected Health/B1 retries through a consent/deletion coordinator. Any later recovery needs stage-specific disposition/authorization; exact reconnect calculation triggers remain separately deferred.
8. H2 is not blanket approval to retain all private documents, routes or media offline. Their purpose-specific storage/lifecycle policy needs approval and verification independently.

## 9. Test matrix and required evidence

**All rows are future tests, NOT EXECUTED.** U = unit; I = API/integration; D = authorized database/privilege/concurrency environment; E = signed-in end-to-end/native/web; O = separately authorized operational/provider evidence. Database and qualification execution are not authorized by this document.

### 9.1 Consent and purpose enforcement

| ID / boundary | Concrete setup and action | Expected result | Evidence required |
|---|---|---|---|
| C01 U/I | New account, no purpose record; invoke optional dispatch. | Denied; no provider call/job/export. | Decision trace and zero-call outbox/transport assertions. |
| C02 U/E | Open disclosure; dismiss, back, timeout, navigate, leave unset. | No grant and no collection for that purpose. | State transition and UI/network capture. |
| C03 I/E | Grant external OCR inference only; invoke analytics, improvement and development export. | Only exact OCR scope allowed; others denied. | Purpose/version records and separate destination call counts. |
| C04 I/E | Deny analytics/improvement; use garage/manual maintenance. | Unrelated core use remains available; no optional event. | UI/API outcomes and network/SDK instrumentation. |
| C05 I | Forge client consent Boolean, recipient or version; bypass UI. | Server rejects; no collection/transmission. | Authenticated negative requests and provider spy/capture. |
| C06 I/E | Select receipt/voice/image without onward AI permission, including valid OS permission. | No OpenAI request; manual/cancel alternative where applicable. | Actual media-route transport assertions and native capture. |
| C07 I/E | Deny location/weather processing; request advice/map utility. | No forbidden coordinate/geocoding transmission; disclosed manual alternative. | Open-Meteo/AI payload capture and permission/UI evidence. |
| C08 I/D | Grant, queue optional job, withdraw, then dispatch. | No future optional job use; atomic reviewed ordering. | Barriers, committed decisions, worker calls and both race directions. |
| C09 I/O | Withdraw during already-started provider request. | No false recall claim; future dispatch blocked; derived/processor action tracked. | Provider receipt/disposition and status record. |
| C10 U/I/E | Material recipient/purpose/disclosure expansion. | RECONSENT_REQUIRED; old grant cannot authorize new scope; explicit reconsent needed. | Version matrix and before/after network assertions. |
| C11 U/I/E | Grant public listing contact, then request AI development use. | Sharing consent does not grant development use. | Persisted share scope and denied destination assertion. |
| C12 I/O | Inject sensitive prompts, coordinates, tokens, invoice text and provider failures. | General logs contain only approved redacted metadata. | Captured log schema/samples, no raw payload and access/retention checks. |
| C13 U/E | Cached grant, offline withdrawal, account A→B→A, reconnect. | No newly authorized status or optional replay from stale grant. | Durable restart/state and transport evidence. |
| C14 D/O | Create approved derived/export copy; withdraw/delete subject. | Approved deletion/suppression propagates; unsupported model-erasure claim withheld. | Dataset membership, processor requests, legal exception and disposition receipts. |

### 9.2 Account deletion

| ID / boundary | Concrete setup and action | Expected result | Evidence required |
|---|---|---|---|
| D01 E/O | Locate deletion in app and web after uninstall; submit request. | Discoverable RAHAL-named self-service paths; no forced support/reinstall. | Signed-in app and public web journey; actual Play URL/form evidence. |
| D02 I/E | Unauthenticated, wrong-account, forged verification/final-confirmation requests. | Reject before effects; valid verified explicit request admitted once. | Authentication/challenge/CSRF/rate-limit traces and zero-effect assertions. |
| D03 I/D | Two accounts with overlapping domain types; delete one. | Only approved subject closure affected; unrelated account unchanged. | Independent before/after DB/object membership and scope oracle. |
| D04 D/E | Current owner, past owner, pending transfer and concurrent transfer. | Preserve canonical ID/history and private isolation; no impossible completion promise. | Both race directions, ownership epochs and approved PII separation expectations. |
| D05 D | Attached manufacturer source, private historical version and cleanup overlap. | B1/DELETE guards remain effective; no fallback detachment; whole intended transaction rolls back. | Exact guard/SQLSTATE where captured, independent state and cleanup comparisons. |
| D06 I/E/O | API deletion succeeds but Clerk deletion/revocation fails. | Incomplete status, not completed; no ghost bootstrap or stale-session access. | API/provider receipts, old-token requests and interruption recovery. |
| D07 E/O | Sign in with Apple/Google, multiple devices/sessions; delete. | Applicable authorizations and sessions revoked; device state erased. | Real provider/native evidence including Apple token-revocation handling. |
| D08 D/O | Private objects, shared retained object, provider failure and terminal cleanup job. | Correct private object deletion; shared evidence protected; pending/terminal not complete. | Generation/reference checks, provider result and job disposition. |
| D09 I/O | AI conversation/media, grounding audit and processor copy. | Approved personal copies deleted or narrowly justified; provider request evidenced. | Table/FK inventory, media/transcript closure and processor acknowledgments. |
| D10 D/O | Billing/credit ledger, public listing/share, workshop attribution and audit FKs. | No unexplained survivors or destructive shared-data cascade; declared retention only. | Installed FK/trigger results and per-category deletion reconciliation. |
| D11 E | Optional skippable exit reason and active subscription. | Skip works; billing warning/management link; immediate deletion request available. | UI steps and store subscription-status/cancellation distinction. |
| D12 I/D/O | Duplicate requests; crash before/after stage commit; UNKNOWN protected operation. | Same truthful status; no duplicate protected effect, automatic UNKNOWN retry or fresh fallback authority. | Explicit barriers, terminal/disposition evidence and independent observer. |
| D13 E/O | Request has incomplete object/provider/backup stage or legal hold. | Correct progress/timeline and narrowly disclosed retention; no false “all deleted.” | Status responses and user-visible acknowledgment matched to receipts. |
| D14 E/O | Offline outbox/device returns after deletion; backup restored. | No resurrection or new authorized processing; deletion suppression reapplied before use. | Multi-device/cold-start/restore execution on approved environment. |
| D15 D/O | Narrow lawful retained record reaches approved expiry or hold ends. | Restricted until due; then approved erasure; no unrelated data retained. | Access tests, schedule/legal basis and actual expiry job receipt. |
| D16 U/D/E | Canonical identity, frozen Health snapshot and unrelated owner history present. | Identity/history semantics preserved under approved design; personal data not falsely called anonymous. | Independent canonical/history comparison and PII-remnant inspection. |

### 9.3 Evidence acceptance

Every future run must name accepted source/schema/policy/disclosure versions, environment/provider/issuer, approved fixture membership, exact scope and expected oracle; retain actual complete runner footer/exit, relevant request/SQL/object/provider receipts, terminal disposition, independent before/after observations and cleanup evidence. Redact sensitive payloads. Helper tests do not qualify native permission/privacy, installed privileges, processor deletion or backup behavior. Focused totals cannot be presented as full suites or H0–H20 closure.

## 10. Unresolved owner decisions and legal review

No item below is selected by this proposal:

1. Launch jurisdictions, controller/legal entity, age audience, minors/age-assurance requirements, cross-border transfers, processor agreements and applicable rights/retention laws. No child-directed, regulated-industry, medical-data or legitimate-interest exemption is assumed.
2. Per-purpose lawful basis, actual recipient/region/subprocessor list, Apple-specific AI sharing/use assessment, disclosure text/languages and any actual optional development purpose. Vendor training/retention settings require contracts and configuration evidence.
3. Precise collection minimization, camera/library selection, background location scope, weather precision and alternatives.
4. Consent proof/version storage, reader access, withdrawal/in-flight semantics, derived-copy treatment, reconsent and offline revocation coordination.
5. Category-specific deletion/retention schedules, narrow security/fraud/accounting/legal exceptions, backup horizon, legal holds and reviewer/consent/audit actor lifecycle. No numerical periods chosen here.
6. Account PII versus permanent motorcycle facts/shared UGC: legally justified retained subset and a history-safe technical separation design. Resolve the any-ownership-history blocker without deleting canonical identity or evading B1.
7. Account-deletion admission, identity challenge, status security, provider sequencing, interruption/disposition protocol and suppression after restore. No protected UNKNOWN retry.
8. Exact public deletion-request and privacy URLs, identity/contact details for store listings, completion timeline and processor response evidence. No published URL obtained or invented.
9. Trusted privacy-review authority/delegation, rights proof, audience/policy validity, complete evidence closure, protected ledger/issuer privileges, writer invalidation, object cleanup and incident handling. Earlier evidence direction is not blanket implementation approval.

Legal review must explicitly address the conflict between permanent shared-history semantics and store/user-data deletion duties. Do not claim the architecture is compliant until this is resolved and enforcement is demonstrated.

## 11. Required implementation and operational authorizations

Current permission is creation of this document only. Future stages require separate exact scope:

| Ordered stage | Required prerequisites and authorization | Smallest permissible output |
|---|---|---|
| Policy acceptance | Owner selects section 10; legal/store assessment; privacy evidence dependencies accepted. | Approved purpose/recipient/basis/retention/deletion and identity-history contracts, not runtime activation. |
| Enforcement contract design | Complete consumer/writer/processor/FK/object inventory, version and revocation semantics, explicit boundary review. | Exact API/storage/UI/worker change map and test oracle; do not introduce undeclared purposes. |
| First bounded implementation slice | Separate named approval after applicable policy decisions. | Purpose-decision validation and fail-closed server dispatch guards for one actual optional external feature, plus focused tests; no improvement dataset, analytics SDK, source review ledger, deletion or history change. UI disclosure/settings and durable decision storage need explicit matching authorization; without them, keep the optional purpose blocked rather than claim end-to-end completion. |
| Consent feature completion | Matching disclosure/UI/storage/server/worker/provider scope approved. | One fully usable feature permission and withdrawal path; refused purpose produces no transmission; unrelated core utility remains. |
| Privacy-evidence foundation | Approved complete closure/rights/audience/delegation/privilege/writer/object design and separately authorized adapter/ledger/issuer work. | Non-authorizing collector first if scoped; no usable approval before all required controls. F1 stays unchanged. |
| Account deletion implementation | Approved PII/history separation, provider/object/backup contract and exact orchestration authority; B1/B2 dependencies remain explicit. | Self-service in-app/web request and truthful staged completion—not an alternate source-purge route. |
| Execution/activation | Separate unit/integration/database/native/provider/cutover authorizations, legitimate isolated environment and cleanup plan. | Recorded scoped evidence; installed production/processor equivalence requires its own operational inspection. No automatic deploy/Main permission. |

The proposed first consent slice is separate from, not a replacement for, the earlier non-authorizing privacy closure-discovery recommendation. Either requires its own prerequisites and authorization; neither changes the H-roadmap or advances account deletion by implication.

`HEALTH-GATE-DEPENDENCY-MAP.md:34–54` retains H4/H5/H6 implementation prerequisites, H7 review, H8/H9 execution/native prerequisites, separate H15/H16 client/device requirements and H17–H20 final dependencies. This policy document is not a new gate numbering system or qualification receipt.

## 12. Existing/proposed/unimplemented distinction and strict accounting

| Classification | Present conclusion |
|---|---|
| VERIFIED SOURCE | Clerk authentication/bootstrap; account confirmation/API/provider deletion sequence; ownership-history block; account/bike deletion callbacks and cleanup scheduling; conditional AI/OCR/vision/transcription/weather transport; location capture/task capability; store billing; explicit passport/listing/contact settings; local cache/cleanup machinery; immutable evidence guards. |
| PROPOSED | Purpose-specific consent states/proof, matching server/worker enforcement, clearer disclosures/settings, staged account-deletion flow/status, external web resource, category-specific retention, legal PII/history separation and comprehensive processor/object/backup completion evidence. |
| NOT ESTABLISHED / NOT IMPLEMENTED AS A COMPLETE CONTRACT | General purpose/version consent enforcement; end-to-end account deletion; safe resolution of all ownership-history cases; external provider/backup erasure; installed privilege/cutover proof; privacy-review ledger/issuer; eligible source detachment; compliant immutable-history PII handling. |
| UNVERIFIED | Deployed provider activation, SDK transitive behavior, runtime permissions, signed-in UI behavior, effective roles/grants, processor contracts/settings, store listing declarations, real URLs, legal bases/jurisdictions and backup systems. |

Only this additive proposal document is authorized to be created. No source, tests, schemas, migrations, triggers, routes, runtime configuration, project memory or earlier evidence is modified. No database connection, test/typecheck/build, qualification, service startup, dependency installation, provider mutation, Git mutation, reconciliation operation, commit/push, Main application or deployment is part of this work. Public official-policy fetches and read-only source inspection are documentary research, not runtime qualification.

Administrative completion remains separate: the normal guard previously reported `reconcile_in_progress`; do not bypass it or interpret task bookkeeping as product closure. This proposal can be reviewed in the existing isolated task without Main application.

**F1 NON-AUTHORIZING · B1 PARTIAL · B2 SEPARATELY UNAUTHORIZED · HEALTH V9/H4 OPEN · H0–H20 UNCHANGED · MAIN APPLICATION UNAUTHORIZED.**
