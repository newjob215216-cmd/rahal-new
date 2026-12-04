# RAHAL partner ecosystem and collaboration foundation

**DESIGN ONLY — STOP FOR REVIEW. No implementation authorization.**

Mission: make cooperation possible for a major manufacturer, small workshop, local organizer, sponsor, insurer and external developer through scoped, versioned, revocable contracts—not one-off access to the motorcycle core. The motorcycle remains central; the user retains control within the authorized ownership model. A business relationship never buys truth, Health, ownership, verification or private data.

This document follows the actual supplied brief, including its mission, sections 0–37 and final field names. Accepted inputs are the [product foundation](rahal-product-foundation-and-future-architecture.md) and [product experience foundation](rahal-product-experience-and-differentiation.md), consumed as design rather than shipped functionality. Neither is reopened or rewritten.

## 0. Preservation and evidence method

Preserve **A01 + TR01, OC01, PC01, PC02, PC03, FINAL-01 ACCEPTED_AT_DESIGN_LEVEL; C33 acceptance PENDING; F1 OPEN; global U17 PARTIAL; 47 existing Health oracles unchanged; AUTHZ: NO**. Controlling documentary evidence: [A01 closure, §§1–2](health-v2-d03-f1-a01-final-closure-reconciliation.md#L3) and [C33 reconciliation, §1](health-v2-d03-c33-broader-u17-reconciliation.md#L3). No new Health definitions, formulas, parameters, branches, oracles, evidence approvals or authority appointments. Existing project tasks remain untouched.

Read-only source baseline: `dd41ad14b4e242d4160b21389d5b9556760632d2`. Local links and line anchors refer to this snapshot. A tracked-file SHA-256 manifest was captured before writing. This is direct documentary exploration, not independent review or runtime validation; no read-only delegation tool was available in this execution interface. No application, workflow, tests, integration connections/calls, credentials, dependency installs, task callbacks or security scans were needed. This is not an implementation security certification.

Status vocabulary: **IMPLEMENTED** = observed source exists, not deployed or validated; **DOCUMENTED** = prior design/contract; **PROPOSED** = this design; **MISSING** = not found in the bounded inspected schema/router surfaces, not an exhaustive proof of absence; **DISCUSSION_REQUIRED** = accountable product/policy decision; **EXTERNAL_DEPENDENCY** = legitimate legal, issuer, qualification, licensing or provider authority outside this document; **NOT_REQUIRED_NOW** = no immediate implementation.

## 1. Current repository audit

| Area | Status and source evidence | Actual boundary / future gap |
|---|---|---|
| Account/authentication | IMPLEMENTED: [Clerk-derived identity, lines 1–25](../artifacts/api-server/src/lib/authenticatedUser.ts#L1) | Development/test seams exist; production identity is not organization authority or physical ownership proof. No Clerk configuration queried. |
| Platform admin | IMPLEMENTED: [active database ADMIN check, lines 35–87](../artifacts/api-server/src/routes/admin.ts#L35) | Client metadata does not confer admin power; failure is closed. Admin is not automatically a qualified mechanical verifier. |
| Organizations/staff | IMPLEMENTED narrow workshop relation: [schema lines 707–758](../lib/db/src/schema/rahal.ts#L707); [workshop operator/admin checks, lines 49–54](../artifacts/api-server/src/routes/workshops.ts#L49) | WORKSHOP_ADMIN/WORKSHOP_OWNER plus operator allowlist are not a general organization/member/capability platform. General partner tenancy and lifecycle MISSING in inspected schema/router composition. |
| Workshop discovery/QR | IMPLEMENTED: [safe profile/public lookup/active QR, lines 34–95](../artifacts/api-server/src/routes/workshops.ts#L34) | Public business profile, verification enum and WORKSHOP_ASSOCIATED provenance exist; association/QR possession does not authenticate performed work. |
| Manufacturer/catalog | IMPLEMENTED: [exact configuration, lines 20–42](../lib/db/src/schema/rahal.ts#L20); [source/fact structures, lines 392–504](../lib/db/src/schema/rahal.ts#L392) | Catalog/reference provenance is not installation evidence. Manufacturer and fitment qualification remain EXTERNAL_DEPENDENCY. |
| Motorcycle identity/ownership | IMPLEMENTED: [public-safe ID and configuration, lines 157–195](../lib/db/src/schema/rahal.ts#L157); [ownership ledger, lines 198–235](../lib/db/src/schema/rahal.ts#L198) | Public-safe ID is not authorization. No partner ownership implied. |
| Components | IMPLEMENTED: [owner lock, staged create, profile snapshot and evidence association, lines 420–465](../artifacts/api-server/src/routes/components.ts#L420) | Staged record is not physically installed proof; lifecycle generation cannot be replaced with partner status. |
| Maintenance | IMPLEMENTED: [loader, lines 44–89](../artifacts/api-server/src/routes/maintenance.ts#L44); [evidence guard, lines 4–85](../artifacts/api-server/src/lib/maintenanceCommand.ts#L4) | Loader uses stored make/model/year/engine plus request variant/market/language, not saved configuration ID. This known gap is not fixed or authorized here. |
| Evidence/verification | IMPLEMENTED: [maintenance tiers and workshop provenance, lines 761–798](../lib/db/src/schema/rahal.ts#L761); [OCR commit, lines 157–210](../artifacts/api-server/src/routes/aiReceipt.ts#L157) | Legacy VERIFIED_OCR, fingerprint and owner confirmation are not qualified issuer authenticity. Future verifier policy DOCUMENTED in [D03 policy](health-v2-d03-verification-policy-specification.md), not approved by this document. |
| Health | IMPLEMENTED V9: [engine version, lines 1–16](../artifacts/api-server/src/lib/healthEngine.ts#L1); [maintenance/history adapter, lines 90–171](../artifacts/api-server/src/routes/healthIntelligence.ts#L90) | Not Health V2. Future partner assertions cannot directly write Health. No interpretation or changes to accepted Health work. |
| Passport/consent | IMPLEMENTED selected sharing/update/revoke: [lines 398–445](../artifacts/api-server/src/routes/passport.ts#L398) | Current owner/epoch checks and selected settings exist. General audience-and-purpose-bound partner consent is PROPOSED, not inferred from existing bearer/public shares. |
| Transfer/privacy | IMPLEMENTED: [redaction, epoch migration and credential revocation, lines 485–552](../artifacts/api-server/src/routes/ownership.ts#L485); DOCUMENTED [transfer privacy](ownership-transfer-privacy.md) | Prior-owner private material is not automatically transferable; replay can be reduced by redaction. |
| Billing/subscriptions | IMPLEMENTED: [provider verification/restore/notifications, lines 292–360](../artifacts/api-server/src/routes/billing.ts#L292); [subscription/entitlement structures, lines 1416–1475](../lib/db/src/schema/rahal.ts#L1416) | Consumer commercial infrastructure is not partner contracting, sponsor settlement or proof production providers are configured. |
| AI | IMPLEMENTED: [grounding instructions, lines 96–110](../artifacts/api-server/src/lib/aiGrounding.ts#L96) | Evidence references and general-guidance fallback exist. Prompt instructions are not a hard authority gate; AI never appoints verifiers. |
| Map/vendors | IMPLEMENTED: [provider contract/capabilities and source vocabulary](../artifacts/api-server/src/lib/mapProviders.ts#L1); [map router](../artifacts/api-server/src/routes/map.ts#L22) | Source vocabulary names Nominatim, Photon, Overpass and phase12_workshop; this is not proof any vendor is currently configured/reachable. Provider-neutral places/routes are integration seams, not a Partner Platform. Licensing, coverage and availability are EXTERNAL_DEPENDENCY; no vendor connection checked. |
| Events/community | IMPLEMENTED motorcycle history events: [schema lines 931–972](../lib/db/src/schema/rahal.ts#L931). Social/event ecosystem DOCUMENTED in accepted foundations | No organizer/social event platform established by [current router composition](../artifacts/api-server/src/routes/index.ts#L1). Future CREATE_EVENT differs from a motorcycle history submission. |
| Notifications | IMPLEMENTED operational ride notification: [lines 13–45](../artifacts/rahal/lib/rideLocationTask.ts#L13) | Not evidence of partner campaign or general engagement messaging. |
| Audit/logging | IMPLEMENTED: [audit schema, lines 1527–1573](../lib/db/src/schema/rahal.ts#L1527), [audit helper, lines 59–68](../artifacts/api-server/src/lib/syncPrimitives.ts#L59) | Generic before/after fields exist; no claim all logs are already minimized. Future audit contract below is stricter. |
| Localization | IMPLEMENTED: [English/Arabic/Saudi Arabic/Turkish, lines 9–24](../artifacts/rahal/localization/index.ts#L9) | Declared languages do not establish complete regional compliance, currency or provider support. |
| Deletion | IMPLEMENTED account cleanup: [lines 564–590](../artifacts/api-server/src/routes/account.ts#L564) | Row deletion does not certify remote partner copies, backups, local caches or object cleanup complete. Partner propagation PROPOSED. |
| API/OpenAPI | IMPLEMENTED [OpenAPI 3.1 contract, version 0.1.0](../lib/api-spec/openapi.yaml#L1), [domain routers](../artifacts/api-server/src/routes/index.ts#L1) | Internal application API is not a stable external partner API. External boundary/version policy MISSING in inspected surfaces; NOT_REQUIRED_NOW. |
| Sync | IMPLEMENTED [server receipts/revisions/owner scope](../artifacts/api-server/src/routes/sync.ts#L15); DOCUMENTED [foundation §9](rahal-product-foundation-and-future-architecture.md#L212) | Partial sync is not universal offline authority or webhook delivery. No cached permission may become current authorization. |
| Signing | DOCUMENTED [contract-only signing boundary](../artifacts/api-server/src/lib/passportDocumentSigning.ts#L4) | No working signed Passport or offline revocation assurance inferred. |
| Partner governance/sponsors | PROPOSED §§2–34; MISSING general contracts/program/campaign layer in bounded inspected schema/router surfaces | DISCUSSION_REQUIRED policy and operations; EXTERNAL_DEPENDENCY legal/qualification; all implementation NOT_REQUIRED_NOW. |

Repository conclusions are bounded: concrete workshop, map, billing, AI and disclosure integrations already exist; none demonstrates the general future platform. Prior foundation and experience recommendations stay documentary.

## 2. Ecosystem and conceptual entity taxonomy

```text
RAHAL CORE → Organization → Partner relationship → Members / actors
    → selected Capabilities → Purpose-bound access → Consent
    → Data contracts → Events / assertions / disclosures
    → Attribution (separate commercial lane) → Audit → Revocation
    → Reporting / billing (commercial lane, no return arrow into truth)
```

Arrows are conceptual dependencies, not mandatory sequential processing or database foreign keys. Every consequential operation is authorized before execution and audited; revocation cuts future access throughout the chain.

| Concept | Kind / meaning | Separation rule |
|---|---|---|
| Account | Identity container for authentication and recovery | Not a legal business or bike ownership finding |
| User | Human principal linked to an account | May own no motorcycles; never shared company login |
| Organization | Durable conceptual external entity | Multiple roles; identity persists when partnership ends |
| Organization Member | Time-bounded actor↔organization relationship | Staff role never mechanically qualifies a claim |
| Partner | RAHAL↔organization relationship | Scope/status/region/program, not a replacement organization identity |
| Partner Program | Conceptual cooperative arrangement grouping eligible relationships | Program membership does not inherit all capabilities |
| Partner Capability | Policy-defined action permission | Scope and qualification checked separately |
| Partner Credential | Revocable authentication artifact | Secret/key/session not authority or business identity |
| Partner Integration | Versioned technical client/application identity | Has accountable operators, region and approved contract |
| Partner Connection | Particular installation/binding of integration to organization/grants | Can be disconnected independently of organization |
| Partner Contract | Governed agreement and version | Commercial terms/data duties, not owner consent or issuer authority |
| Consent Grant | Revocable person's decision for purpose/audience/data | Does not authorize someone else's private history |
| Data Sharing Grant | Enforceable relationship implementing lawful permitted disclosure | References consent when applicable plus scope/time/epoch; not all consent creates access |
| Sponsorship | Funding relationship with declared program and limits | No influence on truth |
| Campaign | Bounded commercial initiative with lifecycle and placement rules | Ends independently of factual history |
| Offer | Published proposition and terms | Not a recommendation or compatibility decision |
| Benefit | Entitlement to permitted value | Commercial entitlement, not mechanical eligibility |
| Attribution | Minimal purpose-bound linkage/measurement record | Separate from service chronology and Health |
| Settlement/Billing | Commercial obligation/ledger concept | Does not own a motorcycle or credential |
| Audit Record | Minimized accountability record | Not a duplicate evidence store |
| Verification Role | Scoped process permission requiring qualification | May request/review a specified question only |
| Authority Role | Policy/evidence-backed legitimate authority relation | Cannot be appointed merely by organization admin or payment |

These are conceptual entities, relationships and policies—not a prescription for 22 tables.

## 3. Organization model

Organization means the external business/institution/community identity, not its logo, employee or active contract. Identity has a stable public-safe identifier and private operational identifier; legal name/registration and beneficial-control evidence remain restricted; chosen public profile has source, publisher and dispute status. Separate legal entity, brand, branch and operating region so a franchise label does not inherit another branch's qualifications.

Roles are a set, not one hardcoded type: Manufacturer, Workshop, Dealer, Inspection Service, Insurer, Finance Provider, Tire Brand, Component Brand, Aftermarket Company, Club, Event Organizer, Media Partner, Technology Provider, Sponsor, Regional Partner and Fleet Operator can overlap. Oil/fluid, battery, logistics, mapping, roadside and professional bodies fit scoped roles without forced mechanical authority.

Keep organization identity/status, public profile, private business/legal information, region, staff, roles, capability assignments, verification dimensions, partner relationships/status, contract scope and audit boundary separate. Each branch has explicit parent/control history and capability scope. Ownership/control change requires review; company rename is not a license to merge histories or inherit another company's grants. Public business profile ≠ verified authority.

## 4. Partner versus organization

**Organization: who the external entity is. Partner relationship: what relationship RAHAL has with it. Capability: what it may do. Member: which human/service actor acts. Authority: what it is legitimately qualified to establish.**

A company may exist without partnership, hold one capability, lose that capability without deletion, or operate several integrations with different grants. An employee leaving loses membership/access; neither the employee nor the company gains perpetual evidentiary authority from that former relationship. Organization owner is not motorcycle owner. Generic API access, subscription, commercial access and popularity confer no private Garage or ownership permission.

## 5. Partner types and capability matrix

All entries are **PROPOSED, FUTURE-ONLY** as partner capabilities. Existing similarly named user routes are not grants. C = explicit owner consent for private motorcycle data; Q = scoped identity/qualification checks; K = contractual approval before production partner operation; R = regional/legal review before launch. “Conditional” means the stated purpose/data triggers the gate, not an exemption by self-declaration. §6 covers every mission partner type.

| Exact capability | Decision / allowed use | C | Q | K | R |
|---|---|---|---|---|---|
| READ_PUBLIC_PROFILE | Allow curated published fields only | Publication consent, not private read consent | Publisher authenticity where claimed | Yes | Publication/licensing |
| READ_PASSPORT | Allow selected live projection | Yes | Recipient identity | Yes | Privacy/use |
| READ_SELECTED_HISTORY | Allow named events, no Garage enumeration | Yes | Recipient identity | Yes | Privacy/retention |
| READ_SELECTED_COMPONENTS | Allow selected generation/context | Yes | Recipient identity | Yes | Privacy/licensing |
| READ_SELECTED_MAINTENANCE | Allow selected service claims | Yes | Recipient identity | Yes | Privacy/retention |
| READ_SELECTED_EVIDENCE | Exceptional redacted named assets | Yes, asset-specific | Enhanced recipient qualification | Yes | High-sensitivity review |
| SUBMIT_EVENT | Attributed motorcycle claim, not organizer event | Yes for bike association | Actor/branch identity | Yes | Evidence policy |
| SUBMIT_DOCUMENT | Quarantined untrusted bytes tied to permitted claim | Yes | Actor identity; issuer separate | Yes | Content/retention |
| SUBMIT_SERVICE_RECORD | Scoped work assertion/correction | Yes | Service qualification for qualified wording | Yes | Professional rules |
| SUBMIT_COMPONENT_RECORD | Installation/removal assertion by generation | Yes | Task qualification where claimed | Yes | Fitment/engineering |
| REQUEST_VERIFICATION | Request only; cannot self-approve authority | Yes for private sources | Legitimate requester and independent reviewer | Yes | Issuer/process rules |
| MANAGE_ORGANIZATION_PROFILE | Own permitted public fields, not badges | No bike grant | Organizational control | Yes | Business disclosures |
| CREATE_EVENT | Organizer coordination event, not service evidence | Separate participant/publication consent | Organizer scope | Yes | Venue/safety/privacy |
| MANAGE_EVENT | Own event details/cancel, not attendee private data | Participant fields conditional | Delegated organizer scope | Yes | Venue/consumer rules |
| PUBLISH_OFFER | Labeled proposition with terms | Optional opt-in targeting only | Business/control and claims | Yes | Advertising/consumer |
| RUN_SPONSORSHIP | Approved program and labeled placement | Personal participation/measurement conditional | Sponsor/control | Yes | Advertising/privacy |
| ACCESS_ANALYTICS | Aggregate own authorized operations | Identifiable analysis requires separate consent | Analyst scope | Yes | Reidentification/privacy |
| RECEIVE_ATTRIBUTION | Minimal consent-aware attribution | Yes when personal linkage | Campaign scope | Yes | Marketing/privacy |
| USE_WEBHOOKS | Subscribe only approved event contracts | Underlying private event grant | Endpoint/integration approval | Yes | Processing region |
| USE_API | Transport permission only, no implied resource access | Underlying action grant | Technical approval | Yes | Processing region |
| MANAGE_PARTNER_MEMBERS | Narrow staff assignment, bounded by delegator | No motorcycle access inheritance | Organizational control; sensitive changes review | Yes | Employment/security |

Never create capabilities to WRITE_HEALTH, BUY_VERIFICATION, ASSUME_OWNERSHIP, READ_ALL_GARAGES, OVERRIDE_UNCERTAINTY, BYPASS_CONSENT, EXPORT_ALL_PRIVATE_DATA or self-grant issuer authority. Future qualified catalog reference submission may be designed separately with licensed sources and independent applicability review; none of the 21 examples implicitly authorizes it. Unknown capability defaults to deny.

## 6. Formal partner authority boundaries

Seven authority columns follow the type column. “None by role” prohibits inferred verification; specific future qualification requires independent approval. **N** in “never change” means Health, ownership, historical truth, compatibility, uncertainty and other actors' authority cannot be changed by partner/commercial status; legitimate corrections go through core procedures. **S** means selected, purpose-bound, current grants only; no Garage access. Independent authority is an additional gate, not a substitute for consent.

| Partner type | Can state | Can submit | Can view | Can verify | Can never change | Owner consent required | Independent authority required |
|---|---|---|---|---|---|---|---|
| Motorcycle manufacturer | Attributed reference and applicability | Licensed catalog/source claims | Public reference; S | Own scoped reference if genuinely authorized | N; reference ≠ installed part | Private bike context/disclosure | Source legitimacy, applicability and actual installation evidence |
| Component manufacturer | Product specifications | Versioned part references | Public products; S | Own qualified product reference | N; sale ≠ installation | Bike-linked component data | Fitment and installation qualification |
| Tire brand | Tire product statements | Source/fitment claims | Public catalog; S | Qualified own product facts | N; no tire condition from brand | Private tire record | Exact fitment/inspection |
| Oil/fluid brand | Product properties | Licensed specifications | Public reference; S | Qualified product properties only | N; fluid purchase ≠ service | Selected service context | Specification applicability/performed work |
| Battery brand | Product data | Reference/source claims | Public reference; S | Qualified product facts only | N; no installed battery condition | Selected battery context | Fitment/physical observation |
| Aftermarket company | Attributed product claims | Catalog/installation assertions | Public products; S | Only explicitly qualified scope | N; promotion ≠ OEM authority | Bike-linked submissions/reads | Engineering/fitment/issuer process |
| Workshop | Work reported at an episode | Service, evidence, corrections | S needed for job | Qualified performed-work scope only | N; episode ≠ current condition | Job association and private context | Staff/branch/service issuer qualification |
| Dealership | Intake/sale assistance claims | Intake and transfer request context | S for buyer/intake | Qualified inspection only if separately approved | N; cannot transfer by dealer role | Disclosure and separate owner transfer action | Ownership workflow and inspection authority |
| Inspection service | Observations at a stated time | Scoped method/report/evidence | S for inspection | Qualified observed scope only | N; no perpetual safety finding | Selected inspection context | Inspector/method/regional qualification |
| Insurer | Own review requirements | Review receipt/questions | Explicit S insurance package | Own commercial decision, not mechanics | N; no general Garage | Insurance purpose/package/time | Regulated review, lawful processing; mechanics separate |
| Financing provider | Own finance terms | Selected review requests | S financing package | Own finance process, not condition/title | N | Finance-specific selected disclosure | Finance/legal authority and lawful basis |
| Riding club | Affiliation/activity claims | Public events/opted-in content | Public; consented member fields | Own membership only | N | Membership/private publication | Event permissions; mechanics separately |
| Event organizer | Event logistics | Event creation/cancellation | Public venues; permitted attendees | Own event details only | N; attendance ≠ service evidence | Attendance/participant fields | Venue/local operational approval |
| Motorcycle community | Attributed experience | Moderated public contributions | Public; chosen audience | None by role | N; votes ≠ verification | Selected publication/membership | Any mechanical claim needs separate authority |
| Route/event/location partner | Licensed place/route claims | Public venue/route/event metadata | Licensed public data; S if needed | Source accuracy only in qualified scope | N; popularity ≠ safety | Private trace/location requires separate grant | Licensing/access/current road rules |
| Technology provider | Integration functionality | Contracted technical messages | Minimum S processor scope | Technical conformance, not truth | N | Any processed personal/bike data | Security/privacy/vendor review |
| Mapping provider | Licensed geographic reference | Places/routes/source updates | Minimum chosen query context | Map-source scope only | N; no road safety guarantee | Personal location/query linkage | License and regional rules |
| Logistics provider | Shipment/custody claims | Delivery/custody episode | Selected delivery data | Qualified custody only | N; delivery ≠ installation | Delivery contact/context | Custody/legal process |
| Roadside assistance | Assistance work claim | Dated episode/evidence | Temporary selected assistance context | Qualified performed-work scope | N; assistance ≠ healthy motorcycle | Context/location grant for assistance | Service qualification/local permissions |
| Media partner | Editorial attributed content | Licensed public content | Public/explicit publication package | None by media role | N; publicity ≠ truth | Identifiable rider/bike publication | Rights/licensing; factual authority separate |
| Official sponsor | Funding and labeled promotion | Program/campaign/placement | Aggregate reporting; separately consented fields | Funding transaction only | N; cannot buy badges or priorities | Personal participation/attribution | Claims/advertising review, never bought verification |
| Regional partner | Regional operations claims | Local source/service proposals | Region-scoped public/S | Only separately qualified scope | N; territory ≠ authority | Private regional processing | Regional legal/licensing/qualification |
| Corporate fleet | Authorized management claims | Delegated fleet episodes | Only expressly authorized bikes/fields | No mechanical authority by fleet role | N; employment ≠ ownership | Authorized ownership/delegation and personal privacy | Ownership/delegation law; service authority separate |
| Professional motorcycle organization | Standards/credential claims | Source and qualification assertions | Public; S | Only its legitimate recognized remit | N; title ≠ universal authority | Private candidate/bike information | Recognized issuing remit and independent qualification |
| Future unknown organization | Declared proposed use only | Application/synthetic sandbox data | Public program information | None by default | N and all private operations denied | New reviewed grants before private use | New type/use-case review, contract and qualifications |

All assertions retain source, effective time, recorded time, scope and qualification state. Submission is not acceptance. A manufacturer's genuine reference still needs separate installation evidence; a workshop's genuine past episode still needs separate current observation; an insurer receives a package, not a private Garage; sponsorship never suppresses gaps or changes truth.

## 7. Partner lifecycle

The brief's 13 statuses are a vocabulary, not a requirement to pass through SUSPENDED→RESTRICTED→REVOKED in order. Any risk can move ACTIVE directly to SUSPENDED or REVOKED. Approval is capability/region/branch-specific. No status alone grants access.

| Status | Meaning / allowed access | Immediate stops; retained data and user presentation | Reactivation / progression |
|---|---|---|---|
| PROSPECT | Public program information | No private/production access; minimal contact retained by policy; no active badge | Application with accountable contact |
| APPLICATION | Applicant edits own application | No production; application/audit retained minimally; “applicant” internally | Review completeness |
| REVIEW | RAHAL evaluates proposed scope | No private access; reviewer-only application; no endorsement | Due diligence or reject/archive |
| DUE DILIGENCE | Identity/control/legal/security checks | No production; restricted legal evidence; “under review” | Resolve independent gates |
| SANDBOX | Synthetic isolated keys/data | All production access denied; test data resettable; “sandbox only” | Technical testing, no live credentials |
| VERIFICATION | Scoped qualification evaluation | No general production; preserve decision versions; no universal badge | Qualified decision per dimension |
| CONTRACT | Agreement negotiation/execution | Payment/signature does not activate data access; lawful contract record retained | Active agreement plus other gates |
| APPROVED | Approved capability set, not yet launched | No unattended production disclosure before activation/grants; “approved, not active” | Explicit deployment/activation gate |
| ACTIVE | Current approved integration/capabilities and live grants | Anything outside scope denied; factual/audit retention remains bounded; visible specific scope | Renewal and monitoring |
| SUSPENDED | Temporary safety/administrative hold | Stop production reads/writes, keys/sessions, queued deliveries immediately; history remains qualified; “access suspended” | Incident resolution, new keys/review, explicit new activation |
| RESTRICTED | Named capabilities/branches removed or reduced | Stop removed scopes immediately; only separately approved remainder may work; show limitations | Re-review each removed scope; no automatic restoration |
| REVOKED | Relationship/capability terminated | All relevant access stops; revoke grants/connections/credentials; “no current partner access”; lawful history not erased wholesale | New application/reapproval, never resurrect old grants |
| ARCHIVED | Closed inactive relationship | No operational access; policy-minimized records only; historic label | New relationship review, not unarchive-to-active shortcut |

Common propagation: authoritative status/grant change invalidates authorization at request and commit, stops scheduled jobs/webhooks/download authorizations, invalidates controlled caches and notifies accountable recipients via minimal revocation signals. If propagation state is unknown, deny affected operations; do not wait for recipient acknowledgment to block local access. Record revocation scope/time/reason/result and recipient cleanup progress. Public history distinguishes “submitted while qualified on date” from “credential/qualification valid now.”

Organization ownership/control changes suspend affected grants pending due diligence and contract/consent review; stable identity can remain if legally continuous, but new controllers do not inherit private grants silently. Staff leaving/changing role revokes dependent sessions and delegated capabilities; branch closure removes branch-scoped authority and routes users to another independently authorized branch only after fresh consent. Lawful factual chronology and minimal audits remain under retention/deletion policy, not permanent raw evidence retention.

## 8. Members, actors and staff

Effective authority is **ORGANIZATION ROLE + PARTNER CAPABILITY + PURPOSE + SCOPE + AUDIT**, intersected with active membership, qualification, current contract/relationship, region and live grant. Role is not a mechanical credential; service actors have distinct attributable identities and accountable owners, never shared human logins.

| Role | Candidate capability | Purpose | Scope | Required audit |
|---|---|---|---|---|
| Owner | MANAGE_PARTNER_MEMBERS | Business control | Own legal entity; cannot self-grant issuer authority | Control changes, delegates, approvals |
| Administrator | MANAGE_ORGANIZATION_PROFILE / bounded members | Operations | Assigned branches and role ceiling | Profile/member changes and denied elevation |
| Technician | SUBMIT_SERVICE_RECORD / SUBMIT_COMPONENT_RECORD | Performed job | Assigned bike/job/generation/qualified task | Actor, work claim, evidence and corrections |
| Service advisor | READ_SELECTED_MAINTENANCE / READ_PASSPORT | Intake coordination | Selected customer job; no qualification inheritance | Reads, disclosures and grant reference |
| Inspector | REQUEST_VERIFICATION / SUBMIT_DOCUMENT | Scoped inspection | Qualified method/branch/resource/time | Report, method, qualification and decision reference |
| Event organizer | CREATE_EVENT / MANAGE_EVENT | Coordination | Assigned events; minimum participant data | Publish/update/cancel and roster reads |
| Marketing manager | PUBLISH_OFFER / RUN_SPONSORSHIP | Declared promotion | Approved campaigns; no private service history | Placement/targeting/label/version changes |
| Analyst | ACCESS_ANALYTICS | Authorized measurement | Own approved aggregate dataset | Query/release, suppression and purpose |
| Integration engineer | USE_API / USE_WEBHOOKS | Technical operation | Approved clients/environments; no default content access | Key/endpoint/scope changes and technical result |

Employee leaves: invalidate membership/session/token/delegations and queued jobs, preserve attribution pseudonym where lawful. Role change: recompute permissions, stop removed scope immediately, require review for additions. Partner suspension: deny all dependent staff operations. Compromised staff credential: isolate actor/key and implicated jobs, investigate blast radius, no automatic organization-wide factual invalidation. Ownership change: freeze privileged changes/review control. Branch closure: revoke branch scope, show closed branch on historical episodes, no automatic transfer of qualification to neighboring branches.

## 9. Seven verification dimensions

| Dimension | Establishes | Does not establish |
|---|---|---|
| ORGANIZATION VERIFIED | Identity/control checked for specified entity and date | Truth of all claims |
| PARTNER ACTIVE | Relationship currently operational within scope | Qualified mechanics or private consent |
| STAFF VERIFIED | Actor identity/affiliation checked | Skill/issuer authorization |
| SERVICE QUALIFIED | Defined service/process competence, branch/region/time | Every submitted service happened |
| ISSUER AUTHORIZED | Legitimate issuance remit for defined evidence | Unlimited mechanical truth |
| CONTRACT ACTIVE | Current applicable agreement | User consent or qualification |
| TECHNICAL INTEGRATION APPROVED | Client/version conformance and security gate | Truth of payloads |

Display independent scope, issuer, as-of, expiry and revocation state; never collapse these into “Verified Partner = true.” Qualification at event time, current qualification and credential validity are three separate facts. A leaked key does not alone prove every historic event false; investigation may narrow affected claims and suspend eligibility pending legitimate review.

## 10. Future Partner API architecture: 23 principles

No endpoint is implemented or prescribed now. The layer is a stable external boundary over authorized domain commands/projections, not database serialization.

| # | Principle | Required future contract |
|---|---|---|
| 1 | Authentication | Separately approved partner client and actor authentication; short-lived audience-bound credentials where appropriate; no client-supplied role trust |
| 2 | Scoped authorization | Live intersection of actor/member/capability/qualification/region/relationship/grant at read and commit; fail closed |
| 3 | API versioning | Explicit stable external version, independent of database version |
| 4 | Idempotency | Organization+actor+operation scope, request digest and durable receipt; changed payload with same key conflicts; reauthorize replay disclosure |
| 5 | Request IDs | Correlation ID on response/errors, separate from idempotency/event identity |
| 6 | Organization IDs | Public-safe organization identifiers; cannot select another tenant by parameter |
| 7 | Actor IDs | Pairwise/scoped external pseudonyms where possible; legal identity restricted, service actors distinguishable |
| 8 | Motorcycle IDs | Stable public-safe identity or recipient pseudonym; no raw internal key, VIN or enumeratable owner list |
| 9 | Resource scoping | Explicit bike/epoch/branch/job/generation/field scope; no wildcard private Garage |
| 10 | Consent references | Required grant/version references for consented resources, checked currently |
| 11 | Purpose | Declared allowed purpose checked against contract and grant; not arbitrary free text bypass |
| 12 | Expiration | Credential, qualification, contract and grant expiry independently enforced |
| 13 | Rate limiting | Per actor/client/org/resource/cost budgets, bounded pagination/uploads and Retry-After |
| 14 | Audit | Consequential reads/writes/denials reference §17 contract, no raw private payload logging |
| 15 | Errors | Stable code/request ID/retryability; 401 invalid credential, 403 forbidden, non-enumerating 404, 409 conflict, 422 invalid scope/data, 429 quota, 503 unavailable |
| 16 | Retries | Bounded exponential backoff/jitter; same intent/key; no blind retries for denied/conflict/expired grants |
| 17 | Webhooks | Notifications to approved endpoints, never new permissions; pull only with live authorization |
| 18 | Event versioning | Envelope and payload versions explicit and independently evolvable |
| 19 | Backward compatibility | Additive safe fields only; unknown fields/types handled without privilege widening |
| 20 | Deprecation | Published windows, migration examples, version usage reporting and explicit retirement errors; security revocation overrides grace |
| 21 | Regional differences | Capability discovery/configuration describes permitted region, not country forks |
| 22 | No raw database exposure | Allowlisted external DTOs; internal schema, object paths and authority ledgers remain private |
| 23 | Stable versioned contracts | Defined semantic guarantees, classification, correction/deletion/revocation and conformance review independent of internal migrations |

Credential rotation and revocation must invalidate authority even before a short token expires. Token claims are hints bounded by current server state, not a cached permission grant. OAuth is a possible later separately reviewed mechanism, not authorized here. An unavailable authorization/grant service returns explicit unavailable/denied, never cached permission success.

## 11. Webhook/event architecture

| Event | Minimum meaning / disclosure rule |
|---|---|
| PASSPORT_SHARE_CREATED | Selected grant exists; no Passport body in notification |
| PASSPORT_SHARE_REVOKED | Referenced grant no longer usable; purge controlled projection |
| SERVICE_EVENT_SUBMITTED | Attributed submission, not qualified acceptance or current condition |
| SERVICE_EVENT_CORRECTED | Supersession/reference to corrected revision; no silent overwrite |
| COMPONENT_EVENT_SUBMITTED | Scoped installation-generation claim, not fitment approval |
| OWNERSHIP_TRANSFER_COMPLETED | Authority epoch changed; minimal affected-reference notification, no old/new owner identity leak |
| PARTNER_SUSPENDED | Stop affected dependent access and jobs |
| PARTNER_REVOKED | Relationship/scope ended; cleanup obligations remain |
| EVENT_CREATED | Organizer event published within approved scope, not mechanical event |
| EVENT_CANCELLED | Coordination cancellation; stop queued promotion/reminders |
| CONSENT_GRANTED | Specific grant recorded; subscriber still must check current authorization |
| CONSENT_REVOKED | Stop future authorized disclosure/processing; propagate deletion duties separately |

Envelope concept: unique event identity, envelope/payload version, occurred-at and recorded-at UTC timestamps, source domain, actor pseudonym, organization reference, resource/epoch scope, payload classification, correlation/causation and resource revision. Actor/source claims are authenticated, not trusted merely because supplied.

Delivery is bounded at-least-once with jitter/backoff, Retry-After and dead-letter operational review after approved limits; no exactly-once promise. Deduplicate event ID/version, not delivery attempt ID. No global ordering; consumers use resource revision, tolerate duplicates/out-of-order corrections and fetch permitted latest state. Signed timestamp/body/delivery identity, rotating endpoint secrets and replay windows protect transport; HTTPS, destination validation and SSRF controls protect delivery. Replay requires authenticated request, retained lawful event availability and **current** subscription/grant checks. Historical event delivery never revives old consent.

On revocation: stop pending private deliveries, send minimal revocation signal if lawful, invalidate controlled caches, preserve cleanup acknowledgments and deny subsequent fetch. Never cache “allowed” from webhook payload. Disconnected recipients must discover current status before any further processing; copied data cannot be cryptographically recalled.

## 12. RAHAL Partner Sandbox

Future isolated nonproduction environment with synthetic motorcycles, organizations, Passport sections/grants, service events, components/generations, staff and qualification states, history, private/high-sensitivity examples and authority-restricted simulated decisions. All seven data classes in §14 use fake content only. No real rider identifiers, invoices, routes, production data copies or production credentials.

Separate keys, audiences, storage, network destinations, quotas and telemetry; production rejects sandbox identifiers/keys and vice versa. Reset clears synthetic datasets and invalidates sandbox keys/grants/events or explicitly versions retained tutorial fixtures. Provide consent grant/expiry/revoke, ownership transfer, staff departure, key compromise, correction/delete and webhook simulations. Support API/version negotiation, validation/authorization/conflict errors, rate limits, outages, delayed/out-of-order/duplicate delivery, retry exhaustion and revocation during retry. Reset and quotas must not affect production.

Sandbox conformance is not production qualification or authority approval. Exact limits and hosting/security policy require later review; no fabricated guaranteed thresholds.

## 13. Developer experience

Future portal: program requirements, capability selection, versioned documentation, API explorer against sandbox only, schema/semantic/version docs, scoped sandbox keys, safe synthetic request/response examples, webhooks signing/retries/replay guide, consent and transfer/revocation examples, error catalog, changelog and deprecation guide. Include classification/retention obligations and “submission ≠ verification” prominently.

Certification covers scope isolation, revocation during retry, correction handling, deletion acknowledgment, secret handling, operational contacts and region-specific approvals. Support channels separate developer questions, privacy incidents and qualification disputes. Publish escalation routes and operational responsibilities before launch. SDKs only if stable repeated demand justifies maintenance and language support; start with accurate contracts/examples, not speculative multi-language SDKs. No portal/dashboard/SDK built now.

## 14. Data contracts

Every future contract must specify **fields, reason, purpose, audience, scope, duration, provenance, retention, deletion, revocation and version** (11 mandatory headings); omitted policy fields block approval. Reason explains necessity; purpose limits permitted use; duration limits access; retention separately limits kept data.

| Data class | Permitted example / default rule | Class-specific obligations in the 11-field contract |
|---|---|---|
| PUBLIC | Licensed intentionally public organizational facts | Fields/license/source/version explicit; public does not authorize scraping, resale or indefinite retention |
| PUBLIC-CURATED | Deliberately published redacted motorcycle/event projection | Publisher authority, permitted audience, corrections/unpublish and metadata redaction |
| OWNER-AUTHORIZED | Selected Passport/history for recipient | Bike/epoch/assets, purpose, audience, expiry and current consent; no prior-owner private inheritance |
| PARTNER-SCOPED | Own operational integration/contract metrics | Organization/branch/client scope, employee access and processing obligations |
| PRIVATE | Garage, private invoices and personal account fields | Deny partner access by default; exceptional minimum selected disclosure separately approved |
| HIGH-SENSITIVITY | Precise location, identity documents, sensitive financial material | Enhanced necessity/legal/security review; no raw webhook/log payload, short approved handling scope |
| AUTHORITY-RESTRICTED | Issuer decisions, qualification evidence, authority operations | Legitimate independent reviewer/process authorization; owner consent alone insufficient |

No bulk “give partner motorcycle data” interface. Data contract applies to reads, submissions, derived analytics, exports, webhook notifications and onward processors. Contract versions preserve source meaning and known gaps; changes expanding purpose/audience require fresh approval/consent, not silent migration.

## 15. Consent architecture

Future grant: **OWNER → named PARTNER X / permitted actors → READ SELECTED PASSPORT SECTIONS → insurance review → specified expiry → specified bike/current ownership epoch**. Preview exact fields/attachments and redactions before confirmation. Explain purpose, audience, onward processing, expiry, retention duties, revoke action and downloaded-copy limits in readable localized language.

Consent must be specific, purpose-bound, audience-bound, time-bound where appropriate, revocable, auditable and understandable. Friendship, subscription, payment, social follow and partner status confer **zero implicit disclosure permission**. Denying optional consent must not falsify or destroy the motorcycle record. A current owner cannot authorize another person's private records; legal disclosures outside consent need separate legitimate basis and restricted process, never a broad partner exception.

On revoke, invalidate live grants/links/sessions as appropriate, queued jobs and controlled caches; recipient sees unavailable/revoked without leaking hidden sections. Track contractual cleanup/deletion status separately. RAHAL cannot promise to erase screenshots/downloads or recall already seen facts. Explain limits before sharing, enforce controllable access promptly and escalate noncompliant recipients.

## 16. Security threat model

All controls below are future acceptance requirements, not claims of deployed protection.

| Threat | Prevention | Detection | Response |
|---|---|---|---|
| Compromised partner | Tenant isolation, purpose/field limits, independent qualification | Unusual resource/purpose access | Suspend scoped relationship, halt jobs, investigate affected grants |
| Compromised employee | Individual identity, strong authentication, least privilege | New device/role/read anomalies | Revoke actor sessions/delegations; preserve minimal incident audit |
| Leaked API key | Short-lived scoped credentials, secure storage/rotation | Unexpected origins/volume/key use | Revoke/rotate key, reapprove client if needed |
| Leaked webhook secret | Separate endpoint secrets, rotation/signature timestamps | Invalid signature/replay spikes | Rotate secret and suspend endpoint/replay pending review |
| Overbroad scope | Default deny, grant intersection, no self-elevation | Scope review/denial anomalies | Remove scope; assess disclosures and notify as required |
| Enumeration | Opaque/pairwise IDs, non-enumerating errors, resource checks | Sequential/cross-tenant probes | Throttle/block actor; investigate exposure |
| Data scraping | Bounded pagination/export, purpose budgets, no bulk Garage | Cross-resource/rate patterns | Restrict exports/client; minimize downstream retention |
| Replay | Idempotency, event IDs, time-bound signatures, current grant checks | Duplicate intent/signature/old epoch | Reject replay, quarantine changed-payload collisions |
| Impersonation | Verify organization/control and actor binding | Disputed names/affiliation mismatch | Freeze publication/privileged acts, verify rightful control |
| Malicious integration | Conformance review, payload validation, safe uploads, endpoint/SSRF restrictions | Injection/malware/egress anomalies | Isolate client/quarantine bytes, stop ingestion, notify incident team |
| Insider abuse | Separation of duties, purpose limits, reviewed privileged access | Audit unusual queries/privilege changes | Remove access, preserve minimal investigation evidence |
| Organization takeover | Strong recovery/control-change review, privileged change approval | Sudden admin/contract/endpoint replacement | Freeze changes, revoke control sessions, reverify legal continuity |
| Revoked partner still accessing | Live deny state at request/commit and delivery | Post-revoke attempts/propagation lag | Deny immediately; stop stale jobs, escalate recipient cleanup |
| Stale tokens | Short expiry plus current grant/epoch/status checks | Token versus current-state mismatch | Reject, require fresh authorized grant; no refresh restoring old scope |
| Excessive API calls | Cost quotas, backpressure, bounded work and concurrency | Queue/rate/cost saturation | 429/Retry-After, circuit break client; preserve core availability |

Least privilege, rotation, revocation, audit and blast-radius limits are mandatory. No “unhackable” claim. If authorization, qualification, consent or audit integrity required for a consequential operation is unavailable, deny/defer with actionable error; do not degrade into broader permission. Public licensed reference may remain available separately; private degraded history can only be shown where currently authorized and marked historical/as-of, never using yesterday's grant.

Incident policy must distinguish credential compromise from invalidated qualification and from disputed historical facts. Suspend eligibility where genuinely affected, keep uncertainty visible and route factual correction to legitimate review. Retention is minimized and legal-policy-bound, including incident evidence; do not hoard private payloads “for security.”

## 17. Audit contract

| Required conceptual field | Meaning |
|---|---|
| WHO | Human/service actor reference, accountable operator if delegated |
| WHAT | Consequential action plus event/request correlation |
| WHEN | Recorded time and effective time when relevant |
| WHY | Approved purpose/reason code |
| FOR WHICH ORGANIZATION | Legal entity/branch/client context |
| FOR WHICH MOTORCYCLE / RESOURCE | Scoped public-safe or restricted internal reference appropriate to audit access |
| UNDER WHICH GRANT | Grant ID/revision or explicit no-private-grant applicability |
| UNDER WHICH CAPABILITY | Evaluated capability/scope and qualification references |
| WHICH VERSION | Contract/policy/decision/resource revisions needed to interpret action |
| WHAT RESULT | Allowed/denied/deferred/failed and safe reason, receipt/correction reference |

Audit consequential reads, submissions, corrections, disclosures, role/key changes, revocation and cleanup attempts/results. Append correction linkage rather than secretly rewrite decisions, subject to lawful redaction/deletion. Protect audit readers separately; bounded tamper-evidence and retention policy require later approval. Record references/digests only when safe: no raw documents, tokens, exact traces, private motorcycle payloads or secret URLs in routine logs. Existing generic before/after audit storage does not establish compliance with this proposed policy.

## 18. Sponsorship as a first-class concept

```text
Sponsor → Sponsorship Program → Campaign / Event / Community / Benefit
        → commercial Eligibility → labeled Placement
        → minimal Attribution → Reporting → Billing
        ──X──> Health / mechanical eligibility / verification / ownership / truth
```

Define sponsor identity, accountable program owner, campaign purpose/dates/region, eligible commercial audience, placement inventory/disclosure rules, consent-aware attribution, aggregate reporting, settlement obligations, cancellation and dispute handling. Sponsors are program collaborators, not simply ad accounts.

| Sponsorship form | Permitted value / required boundary |
|---|---|
| Sponsored ride | Fund logistics; no speed contests or private trace access |
| Sponsored event | Fund venue/resources; clear label, attendee privacy |
| Sponsored education | Support source-linked learning; sponsor cannot edit mechanical facts |
| Community sponsorship | Support moderation/resources; no bought credibility |
| Rider benefit | Optional perk with clear commercial eligibility and opt-out |
| Workshop program | Fund documentation/convenience; service qualification separate |
| Manufacturer activation | Labeled launch/reference education; reference ≠ installed part |
| Product trial | Voluntary terms and qualified compatibility gate; no forced favorable report |
| Regional event | Region-scoped permitted operation, not authority by territory |
| Launch partnership | Bounded co-marketing with explicit end/revocation terms |

Commercial eligibility may select lawful region/date/program participants. It must never redefine **mechanical eligibility**, compatibility or eligible core recommendations, hide uncertainty, purchase verification or change ownership/truth status. No covert targeting from private maintenance or Health. Visible sponsorship labels accompany placements and shared derivatives; no dark advertising.

## 19. Commercial separation from truth

**COMMERCIAL RELATIONSHIPS LIVE BESIDE TRUTH, NEVER INSIDE IT.**

Separate commercial entitlements/placements/billing from factual commands, authority decisions and deterministic mechanical outputs. Paid ranking cannot outrank authoritative sources in factual explanations. A sponsor cannot increase Health, obtain verification, alter compatibility, suppress uncertainty or rewrite history. A partner cannot purchase trust badges, ownership authority or mechanical authority. Payment changes commercial entitlement only; commercial cancellation must not delete lawful factual history or hide known uncertainty.

## 20. Offers and benefits

| Offer case | Allowed proposition / gate |
|---|---|
| Partner discount | Transparent price terms, not a mechanical recommendation |
| Service package | Named work/options; qualified service scope independent of discount |
| Event ticket | Entry terms/refund/cancellation, not permission to disclose attendees |
| Rider benefit | Optional perk; no coerced private-data consent |
| Warranty extension | Issuer terms/legal review; no invented coverage or condition finding |
| Maintenance campaign | Outreach only to opted-in audience; actual applicability independently established |
| Roadside assistance | Service coverage and limits; no implied emergency/safety guarantee |
| Accessory offer | Product terms plus independent exact compatibility status |

**Offer ≠ recommendation. Sponsored ≠ best. Discount ≠ mechanically suitable. Partner promotion ≠ OEM authority.** Unknown compatibility stays unknown even if the offer is useful or popular. Offer/campaign withdrawal stops promotion, not historical service truth.

## 21. Attribution without surveillance

| Question | Minimal future record | Limit |
|---|---|---|
| Which partner referred user? | Optional referral code and bounded conversion outcome | No cross-app identity tracking; personal linkage needs consent |
| Which campaign led to opt-in? | Campaign/version and consented outcome | Do not infer consent merely from click |
| Which event led to saved Passport? | Consented aggregate event-to-save outcome | Do not expose saved Passport content, recipients or Garage |
| Which program produced service interaction? | Minimal program conversion count/reference where permitted | No invoice/Health/technical work details in marketing history |

Purpose-bound, minimal, consent-aware, aggregatable and retained separately from mechanical history. Prefer aggregate counts with suppression for sparse groups; no device fingerprinting, trace joining or sensitive behavior mining. Expired/revoked consent stops new personal linkage and triggers contracted deletion/aggregation review; factual service chronology is corrected only by its own rules.

## 22. Billing/commercial model

Future possible models: **SaaS partner plans; API usage; enterprise accounts; sponsor programs; event packages; professional tools; integration fees; managed services; reporting; organization subscriptions**. Each needs clear meter/entitlement, payer/legal entity, currency/tax context, correction/refund/dispute policy and cancellation/export rights. No prices or revenue projections defined.

Idempotent provider-qualified commercial events and reconciliation are separate from authorization. Paid plan capacity may bound commercial usage, but never purchase recipient consent, qualification, mechanical truth or permanent access. Nonpayment may stop a paid integration safely without destroying user history or creating false partner fraud/qualification labels. Partner billing is future design, not inferred from consumer subscriptions.

## 23. Analytics

| Use case | Minimum permitted output |
|---|---|
| Authorized integration usage | Own client/capability aggregate success counts |
| API volume | Own request/cost/quota aggregates, no raw content |
| Event submissions | Own submitted/accepted/rejected totals with safe error classes |
| Consented Passport shares | Granted/revoked/expired counts; content and identities excluded by default |
| Program participation | Consented coarse aggregates with sparse suppression |
| Sponsor campaign interaction | Minimal consent-aware aggregate conversions, not motorcycle behavior |
| Operational errors | Safe code/version/latency/queue metrics, no credentials/private payload |

No private motorcycle behavior by default. Identifiable or sensitive analysis requires separate necessity, purpose, explicit authorization and regional review; “analytics” is not a bypass. Protect against differencing/reidentification across repeated reports and small branches; suppress unsafe outputs, not merely remove names. Retention and export remain contractual and bounded.

## 24. Regional architecture

Eleven dimensions (the brief's ten configuration examples plus explicit processing/legal jurisdiction) remain configuration/adapters, not hardcoded country branches.

| Dimension | Configuration/adaptation boundary |
|---|---|
| Country | Legal entity and launch availability, not mechanic truth inferred from country |
| Market | Exact catalog/service applicability distinct from language |
| Language | Localized messages/RTL; source language preserved |
| Currency | Amount/currency/effective context for commerce only |
| Local rules | Approved legal/policy version; no invented compliance |
| Local services | Explicit supported service and qualified branch scope |
| Local catalog | Licensed versioned reference with exact applicability |
| Regional availability | Capability flags and honest unavailable states |
| Regional data retention | Approved retention/deletion/hold obligations |
| Provider differences | Typed interfaces/adapters, licensing, coverage/outage semantics |
| Processing/legal jurisdiction | Residency/onward transfer/controller-processor obligations |

Legal interpretation, licensing, professional qualification, cross-border processing and provider permission are **EXTERNAL_DEPENDENCY**. Launch order, default expiry, supported languages and operational policies are **DISCUSSION_REQUIRED**. Adapters cannot weaken core consent or truth separation to satisfy a commercial request; conflict blocks launch, not an undocumented regional exception.

## 25. Partner–Motorcycle relationships

| Eight relation types | Permitted relationship, not ownership |
|---|---|
| Manufacturer | Supplies qualified reference knowledge applicable to exact context |
| Workshop | Records dated service episode, scoped work/evidence |
| Dealer | Assists intake/disclosure/authorized transfer workflow |
| Inspector | Produces time/method/scope-bound observation report |
| Insurer | Receives selected permitted evidence package |
| Sponsor | Funds experience/benefit without factual influence |
| Partner | Holds explicit revocable capability/grant connection |
| Community Organizer | Supplies social/event context with separate participant consent |

Motorcycle identity and authorized ownership remain core-owned; partner relationship never becomes owner. Any organization that genuinely owns a fleet must establish that through the authorized ownership model separately, not through partner enrollment. Bike transfer ends retired-epoch grants; partner history remains qualified and privacy-filtered.

## 26. Partner–Passport bridge

| Flow | Grant and boundary |
|---|---|
| Owner → selected Passport → dealer review → transfer workflow begins | Named dealer/audience, intake purpose, selected sections, expiry, revoke and audit. Review does not execute transfer; separate current-owner authority required. |
| Owner → selected maintenance history → insurer review → consent expires | Insurance-only purpose, named recipient/actors, selected evidence, expiry and logged access; no ongoing monitoring or Garage access. |
| Owner → selected component record → workshop context | Specific job/branch, generation and selected evidence, time limit, revoke and audit; no inferred installation or current condition verification. |

Preview recipient view; exclude raw private assets, prior-owner identity and undisclosed sections. Public-safe ID is not enough to fetch privately. Purpose/audience/expiry/revocation/audit apply to each flow, not merely to the share creation UI. “Not disclosed” does not mean absent. No implicit Garage access, even after payment, QR scan or repeated service.

## 27. Partner–Community–Map–Events

Nine explicit edges preserve all examples in the brief (including map discovery as a separate edge):

1. Partner → sponsors event: commercial funding and visible label.
2. Partner → publishes public place: source/license/control review.
3. Workshop → appears on map: public business projection, not competence guarantee.
4. Club → creates event: organizer permission, no Garage inheritance.
5. Manufacturer → creates official event: authenticate affiliation, not every technical assertion.
6. Sponsor → funds community program: no moderation or truth purchased.
7. Event → has venue: permitted public venue, attendee locations private.
8. Venue → appears on map: licensed public place, freshness/source.
9. Map discovery → may lead to event: current cancellation/availability, no inferred attendance.

Four absolute boundaries: **social data does not change Health; map popularity does not establish safety; sponsor prominence does not establish quality; community reviews do not authenticate service evidence**. Membership/attendance/location need their own grants, not inferred from public discovery.

## 28. Failure, revocation and recovery

| Scenario | Fail-closed action / actionable user-partner outcome | History, recovery and audit |
|---|---|---|
| Partner offline | Stop delivery after bounded retries; show pending/unavailable, not successful submission | Queue only permitted minimized work; reauthorize on reconnect, inspect dead letters |
| Partner API fails | Circuit breaker/backpressure; safe error/request ID/Retry-After | Same idempotent intent; no fallback invented event |
| Partner suspended | Block affected reads/writes/jobs immediately | Historical labels remain qualified; incident review before fresh activation |
| Partner credential leaks | Revoke key/session, isolate client, stop delivery | Determine affected interval; rotate/review, do not declare all old facts false |
| Employee leaves | Remove membership/delegations and queued actor authority | Attribution remains lawful/minimized; new worker requires explicit scope |
| Sponsor campaign ends | Stop placement/targeting/attribution jobs | Retain only lawful commercial/audit records; work history unaffected |
| Organization changes owner | Freeze sensitive grants/admin changes pending control review | Preserve identity continuity if lawful; contract/consent not silently inherited |
| Partner disputes event | Mark disputed claim, restrict affected use pending qualified review | Preserve lawful competing assertions/reason; partner cannot silently erase owner record |
| Service event corrected | Supersede with explicit reason/revision, notify authorized consumers | Invalidate stale projections/eligibility through core policy; effective versus recorded time retained |
| Legal deletion required | Restrict processing, verify lawful scope/hold, delete controlled data/derivatives | Track partner cleanup/backup expiry; minimized tombstone only if lawful; replay may be unavailable |
| User revokes consent | Deny live reads/jobs/downloads immediately, minimal revocation notice | Track cleanup duty, explain downloaded-copy limitation; new grant needed for later access |
| Motorcycle ownership changes | Recheck epoch, deny old queued commands/grants, redact previous personal material | Stable bike identity continues; new owner does not inherit old private consent |
| Partner relationship ends | Revoke dependent connection/capabilities/keys/webhooks | Lawful history remains exportable; new partnership requires fresh gates |

Revocation propagates across staff, clients, endpoint subscriptions, jobs, caches, grants and assets—not merely one token. Revocation/unavailable policy state beats stale allow caches, even if integration worked yesterday. Backpressure protects core availability; queues have approved bounds, expiry and operator escalation, not unbounded silent retries.

Record separately: (a) event was submitted at time T, (b) qualification/credential asserted valid at T with provenance, (c) current qualification/credential status, (d) current event dispute/correction/eligibility. Suspending a partner does not automatically negate historical facts; discovering a fraudulent interval may require qualified correction of those specific claims. Lawful deletion may remove supporting bytes and prevent replay; do not fabricate proof from a retained label.

## 29. Portability and anti-lock-in

Versioned portable projections should export permitted motorcycle identity, chronology, sources/qualifiers, corrections, installation intervals and applicable disclosure context without exposing internal schema or previous owners' private material. Include contract version, as-of, omissions and deleted/unavailable source indicators; a transferable file does not transfer access rights, ownership or current verification.

User exit must not depend on keeping a partner subscription. Partner exit must not confiscate its lawful business identity; export its permitted operational/configuration records without other tenants' data. No permanent access grants, deliberate proprietary schema dependency or captive histories.

Retention, correction, transfer redaction and deletion can conflict with reproduction of past decisions. Retain only lawfully justified minimal chronology/audit; delete raw personal data when required, expire backups under approved policy and prevent restore from resurrecting erased grants. Explain unavailable/replay-impossible results rather than preserve secret copies. Legal holds need scope/reason/review and restricted access; “history forever” is not promised.

## 30. Future ecosystem map and directions

```text
RAHAL CORE
├── Motorcycle Identity
├── History
├── Components
├── Evidence
├── Health
├── Passport
├── Rider
├── Community
├── Map
├── Events
└── Partner Platform

External actor ── authenticated attributed assertion ──> scoped intake
Scoped intake ── independently authorized qualification ──> eligible core fact
Current owner/grant + core authorization ── selected projection ──> recipient
Core revocation ── deny future use / cleanup obligations ──> connections
Commercial payment ──> commercial entitlement ONLY ──X──> core truth
```

The 11-domain map is conceptual, not 11 services. Health receives no direct external partner write; any future eligible core use remains under existing independent Health governance.

| External type | Inbound trust/data direction | Outbound data/permission direction |
|---|---|---|
| Manufacturers | Attributed licensed reference → source qualification | Public references or explicitly selected context; no automatic installation authority |
| Workshops | Job assertions/evidence → scoped review | Owner-authorized job Passport, not Garage |
| Dealers | Intake requests → authorized workflow | Selected intake disclosure; transfer authority stays core/owner |
| Insurers | Specific package request → consent decision | Purpose-bound evidence package only |
| Inspectors | Qualified method/report → scoped evidence process | Consented inspection context only |
| Component Brands | Product sources → exact applicability review | Public reference/selected component context, no private fleet feed |
| Sponsors | Funding/program terms → commercial lane | Aggregate consent-aware reporting, not mechanical history |
| Clubs | Events/membership claims → moderation/organizer scope | Public venue and chosen member grants, not bike ownership |
| Event Organizers | Event/venue/cancel → approved coordination | Minimum authorized attendee data |
| Technology Providers | Authenticated technical messages → contract validation | Minimum processor/client projection, no independent authority |
| Route/Map Providers | Licensed places/routes → source/freshness boundary | Minimum consented query context, not raw tracking history |
| Roadside Assistance | Dated assistance claim → evidence process | Temporary selected job/location context |
| Future unknown partners | Application/synthetic use case only → review | Deny private access by default until explicit new contract/grants |

Trust direction is never reciprocal by default: RAHAL receiving a source does not authorize source provider to read users. Outbound permission originates in legitimate core/owner grants; endpoint possession or inbound popularity creates none.

## 31. Fourteen-step partner journey

| Step | Future experience | Lifecycle/gate reconciliation |
|---|---|---|
| 1 Discover program | Understand use cases and boundaries | PROSPECT; public only |
| 2 Apply | Identify accountable entity/contact | APPLICATION |
| 3 Organization verification | Submit legitimate control evidence | REVIEW / DUE DILIGENCE; not service qualification |
| 4 Define use case | State purpose/data/region/branch | REVIEW; reject excessive data/authority requests |
| 5 Select capabilities | Request smallest needed set | Scope review, no “all trusted partners” tier |
| 6 Accept contract/policy | Agree sandbox terms and proposed production duties | CONTRACT can overlap diligence; signature alone grants nothing |
| 7 Enter sandbox | Receive isolated fake-data keys | SANDBOX |
| 8 Build integration | Use stable contracts/examples | SANDBOX; no production credentials |
| 9 Test | Simulate auth/revoke/retry/correct/delete/errors | Synthetic conformance, not real authority certification |
| 10 Certification/review | Technical, security, qualification and regional review | VERIFICATION; seven dimensions separately assessed |
| 11 Production approval | Approve exact capabilities/client/region | APPROVED only with due diligence, qualification, active contract and operations ready |
| 12 Launch | Explicit activation, live specific consent grants | ACTIVE; no activation by payment alone |
| 13 Monitor | Observe safe metrics, incidents, expiry and scope | ACTIVE/RESTRICTED/SUSPENDED as warranted |
| 14 Renew/restrict/revoke | Reassess control, contracts, credentials and need | Renew narrowly or REVOKED/ARCHIVED; no stale inherited grants |

Lifecycle vocabulary and journey order are compatible because reviews/contracts can iterate; sandbox terms at step 6 are not production authorization. Small partners should need fewer capabilities and simpler explanations, not weaker privacy/qualification. Production requires independently legitimate service/issuer authority where relevant, not just technical success or subscription.

## 32. What the foundation must respect now

Two axes prevent contradictory tags: **design obligation** is MUST EXIST IN FOUNDATION (invariant to respect in future work) or DESIGN ONLY (future mechanism to define); **implementation timing** is IMPLEMENT LATER or NOT NEEDED for this deliverable. **IMPLEMENT NOW = none.** Existing primitives need not be rebuilt. “MUST EXIST” never authorizes a migration today.

| # | Principle | Design obligation | Implementation timing / bounded interpretation |
|---|---|---|---|
| 1 | Stable public-safe resource IDs | MUST EXIST IN FOUNDATION | IMPLEMENT LATER only for missing external identities; preserve existing bike IDs |
| 2 | Versioned external contracts | MUST EXIST IN FOUNDATION | IMPLEMENT LATER with first approved integration |
| 3 | Capability-based authorization | MUST EXIST IN FOUNDATION | IMPLEMENT LATER; deny unapproved scopes today by not exposing platform |
| 4 | Explicit consent references | MUST EXIST IN FOUNDATION | IMPLEMENT LATER in approved private disclosure contract |
| 5 | Organization identity separation | MUST EXIST IN FOUNDATION | IMPLEMENT LATER; do not equate workshop row with general platform |
| 6 | Partner identity separation | MUST EXIST IN FOUNDATION | IMPLEMENT LATER as relationship, not duplicate business ownership |
| 7 | Actor identity separation | MUST EXIST IN FOUNDATION | IMPLEMENT LATER extensions only; preserve individual authentication |
| 8 | Purpose-bound grants | MUST EXIST IN FOUNDATION | IMPLEMENT LATER after consent/policy approval |
| 9 | Audit/event IDs | MUST EXIST IN FOUNDATION | IMPLEMENT LATER extensions; reuse sound current IDs where suitable |
| 10 | Idempotency | MUST EXIST IN FOUNDATION | IMPLEMENT LATER partner semantics; existing receipts not rebuilt |
| 11 | Webhook-ready event model | DESIGN ONLY | IMPLEMENT LATER with actual bounded delivery need, no bus now |
| 12 | Provider adapters | MUST EXIST IN FOUNDATION | IMPLEMENT LATER only missing adapters; existing interfaces acknowledged |
| 13 | Regional adapters | MUST EXIST IN FOUNDATION | IMPLEMENT LATER against real approved region needs |
| 14 | Contract versioning | MUST EXIST IN FOUNDATION | IMPLEMENT LATER for agreement/data-use versions, distinct from wire API |
| 15 | Revocation | MUST EXIST IN FOUNDATION | IMPLEMENT LATER partner propagation after explicit approval |
| 16 | Deletion propagation | MUST EXIST IN FOUNDATION | IMPLEMENT LATER with legal/recipient duties and completion semantics |
| 17 | Data classification | MUST EXIST IN FOUNDATION | IMPLEMENT LATER enforcement after contract review; classes documented now |
| 18 | No direct external database-table access | MUST EXIST IN FOUNDATION | NOT NEEDED as new implementation now; preserve prohibition |
| 19 | No commercial logic inside Health | MUST EXIST IN FOUNDATION | NOT NEEDED as new implementation now; no Health edits |
| 20 | No deep partner-specific motorcycle core logic | MUST EXIST IN FOUNDATION | NOT NEEDED now; enforce boundary in future proposals |
| 21 | Future feature/capability flags | DESIGN ONLY | IMPLEMENT LATER when launching actual capability; flags cannot grant authority |
| 22 | Clear provider interfaces | MUST EXIST IN FOUNDATION | IMPLEMENT LATER only necessary contracts, not generic abstraction |
| 23 | Explicit API boundaries | MUST EXIST IN FOUNDATION | IMPLEMENT LATER external layer; current routers are not partner API |

All 23 are documentary decisions here. No tables, APIs, services, branches or runtime changes are required now; implement only after a separate bounded request, accepted contracts and relevant external gates. Design-only mechanisms do not dilute mandatory privacy/truth constraints.

## 33. Future-proofing without overengineering

Reject all nine: **premature microservices; dozens of empty tables; speculative APIs; generic event bus for everything; plugin architecture everywhere; complex enterprise IAM before need; overabstracted repositories; unused partner schemas; future-only dependencies**.

Prefer simple modular core, explicit domain command/projection boundaries, versioned DTOs when needed and narrow existing provider seams. Do not build 25 partner-specific branches or a universal integration engine to represent the authority matrix. Capability labels are policy vocabulary, not automatically new database columns. Begin later with one legitimate purpose, one minimal recipient contract and reversible consent/revocation; expand only after demonstrated need and approval. **Prepare the architecture, not the entire future.**

## 34. Twenty-five Partner Ecosystem Laws

1. Commercial money never buys mechanical authority.
2. Partner access is always purpose-, audience-, resource- and time-scoped.
3. Organization identity, individual actor identity and technical client identity never collapse.
4. Partner capability is not ownership.
5. Sponsorship is visibly labeled and cannot alter truth or mechanical eligibility.
6. Partner payloads never write directly to Health.
7. Organization verification never verifies every statement.
8. Consent is specific, understandable, revocable and auditable.
9. Partner APIs expose versioned contracts, never raw database tables.
10. Revocation stops future access across tokens, staff, jobs, subscriptions and controlled caches.
11. An integration's schema evolution must not silently expand its permissions.
12. Users can inspect what a partner can receive and why.
13. Users can leave without partner captivity of lawful motorcycle history.
14. Analytics minimizes personal data rather than maximizing extraction.
15. Unavailable authority fails closed; yesterday's success grants nothing today.
16. Qualification is specific to purpose, task, branch, region and time.
17. Reputation, popularity, title and QR possession are not mechanical verification.
18. Offers and discounts never establish fitment or recommendation priority.
19. Manufacturer reference knowledge never proves a particular part is installed.
20. A workshop episode never by itself establishes current condition.
21. Event-time qualification, present credential status and factual correction are separate.
22. Transfer changes permission epochs without conferring prior-owner private consent.
23. Historical continuity respects correction, lawful deletion and honest replay limits.
24. Unknown partners receive no private access until explicit review and grants.
25. The motorcycle remains more fundamental than any partner, contract, campaign or platform monetization.

## 35. Deliverable and unresolved gates

Only this document is created. No code/schema/migrations/API/services/UI, new branches, dependencies, secrets, integration calls, runtime/tests/workflows or task changes. Existing source capabilities are described, not certified. No independent review, deployment readiness or authority approval is claimed.

Unresolved **DISCUSSION_REQUIRED**: capability approval owners; membership delegation ceilings and control-change policy; grant/credential lifetimes; request/delivery quotas and replay windows; portal support/incident staffing; release/deprecation rules; retention, correction/deletion/export and legal-hold procedures; commercial terms and consent wording; first minimal partner use case. Numeric thresholds are intentionally not invented.

Unresolved **EXTERNAL_DEPENDENCY**: legitimate manufacturer/issuer authorization; staff/service/inspection qualifications and recognized regional remit; privacy/legal processing and retention requirements; source/media/map licenses; contractual recipient deletion/processor obligations and independent accountable policy approvals. This document supplies none of those authorities and does not close any Health gate.

Coverage register: mission and preservation §§0–1; 22-entity taxonomy §§2–4; all 21 example capabilities §5; 25 mission partner types with seven authority dimensions §6; 13 lifecycle statuses §7; nine staff roles §8; seven verification dimensions §9; 23 API principles §10; 12 webhook events §11; sandbox/DX §§12–13; seven classes/11 contract fields §14; consent/security/audit §§15–17; 10 sponsorship forms §18; offers/attribution/billing/analytics §§20–23; 11 regional dimensions §24; eight bike relations §25; three Passport flows §26; all nine cross-domain edges/four prohibitions §27; 13 failures §28; portability/map/14-step journey §§29–31; 23 two-axis foundation decisions §32; nine rejected overengineering patterns §33; 25 laws §34.

## 36. Review boundary

Cheap document-only checks cover local links, contiguous exact 41-field final block, required capability/event/status populations, section presence and unchanged tracked-file hashes. These checks establish document structure and change scope, not runtime correctness or independently reviewed semantic completeness. No runtime validation is performed.

Executed structural checks found 38 numbered sections (0–37), all 21 exact capability names, 41 final fields matching the attachment's exact names/order and no broken local link targets. Tracked-file SHA-256 verification reported no changes; working-tree status showed only this new document. The final field block is contiguous and has no following content. No application/test command was run.

## 37. Final principle

**RAHAL should become easy to cooperate with without becoming easy to compromise.** Manufacturers can supply qualified reference; workshops can document work; organizers can coordinate; sponsors can fund experiences; insurers can receive permitted packages; developers can use stable interfaces. None can buy truth, Health, ownership, verification or private motorcycle data. Design first. **Stop for review.**

PARTNER_ECOSYSTEM_STATUS: DESIGN_ONLY; PROPOSED_FOR_REVIEW.
ORGANIZATION_MODEL_STATUS: MULTI_ROLE_IDENTITY_SEPARATED; NOT_IMPLEMENTED_AS_GENERAL_PLATFORM.
PARTNER_MODEL_STATUS: SCOPED_RELATIONSHIP_NOT_ORGANIZATION_OR_OWNER.
PARTNER_AUTHORITY_STATUS: TWENTY_FIVE_TYPES_SEVEN_DIMENSIONS; QUALIFICATION_EXTERNAL_DEPENDENCY.
PARTNER_CAPABILITY_STATUS: TWENTY_ONE_EXAMPLES_CLASSIFIED; DEFAULT_DENY; FUTURE_ONLY.
PARTNER_LIFECYCLE_STATUS: THIRTEEN_STATUSES_DOCUMENTED; LIVE_REVOCATION_REQUIRED.
PARTNER_MEMBER_STATUS: NINE_ROLES_SCOPED; MEMBERSHIP_NOT_MECHANICAL_AUTHORITY.
PARTNER_VERIFICATION_STATUS: SEVEN_INDEPENDENT_DIMENSIONS; NO_UNIVERSAL_BADGE.
PARTNER_API_STATUS: TWENTY_THREE_PRINCIPLES; STABLE_VERSIONED_CONTRACTS_ONLY; NOT_IMPLEMENTED.
WEBHOOK_EVENT_STATUS: TWELVE_EVENTS_DESIGNED; NEVER_CURRENT_AUTHORIZATION.
PARTNER_SANDBOX_STATUS: SYNTHETIC_ISOLATED_FUTURE_ONLY.
PARTNER_DEVELOPER_EXPERIENCE_STATUS: PORTAL_DOCS_CERTIFICATION_PROPOSED; SDK_CONDITIONAL.
PARTNER_DATA_CONTRACT_STATUS: SEVEN_CLASSES_ELEVEN_REQUIRED_FIELDS.
CONSENT_ARCHITECTURE_STATUS: EXPLICIT_PURPOSE_AUDIENCE_SCOPE_TIME_REVOCATION_AUDIT; POLICY_REVIEW_REQUIRED.
PARTNER_SECURITY_STATUS: FIFTEEN_THREATS_DOCUMENTED; NOT_RUNTIME_VALIDATED.
PARTNER_AUDIT_STATUS: TEN_FIELDS_MINIMIZED; NO_RAW_PRIVATE_PAYLOAD_LOGGING.
SPONSORSHIP_STATUS: FIRST_CLASS_PROGRAM_MODEL_TEN_FORMS; DESIGN_ONLY.
COMMERCIAL_TRUTH_SEPARATION_STATUS: COMMERCIAL_RELATIONSHIPS_BESIDE_TRUTH_NEVER_INSIDE.
PARTNER_OFFERS_STATUS: EIGHT_CASES; PROMOTION_NOT_COMPATIBILITY_OR_RECOMMENDATION.
PARTNER_ATTRIBUTION_STATUS: FOUR_CASES_MINIMAL_CONSENT_AWARE_SEPARATE_FROM_HISTORY.
PARTNER_BILLING_STATUS: TEN_MODELS_NO_PRICES; PAYMENT_NOT_AUTHORITY.
PARTNER_ANALYTICS_STATUS: SEVEN_CASES_MINIMIZED; PRIVATE_BEHAVIOR_DENIED_BY_DEFAULT.
REGIONAL_PARTNER_STATUS: ELEVEN_DIMENSIONS_CONFIG_ADAPTERS; LEGAL_EXTERNAL_DEPENDENCY.
PARTNER_PASSPORT_STATUS: THREE_SELECTED_GRANT_FLOWS; NO_IMPLICIT_GARAGE_ACCESS.
PARTNER_SOCIAL_MAP_EVENT_STATUS: NINE_RELATIONSHIPS_FOUR_AUTHORITY_PROHIBITIONS; FUTURE_ONLY.
PARTNER_REVOCATION_STATUS: THIRTEEN_FAILURE_CASES_FAIL_CLOSED; HISTORY_CREDENTIALS_QUALIFICATION_SEPARATE.
PARTNER_PORTABILITY_STATUS: VERSIONED_LAWFUL_EXPORT; CORRECTION_DELETION_REPLAY_LIMITS_EXPLICIT.
FOUNDATION_REQUIREMENTS_STATUS: TWENTY_THREE_TWO_AXIS_DECISIONS; NONE_IMPLEMENT_NOW.
FUTURE_PROOFING_STATUS: NINE_OVERENGINEERING_PATTERNS_REJECTED.
PARTNER_LAWS_STATUS: TWENTY_FIVE_LAWS_DOCUMENTED_FOR_REVIEW.
CURRENT_IMPLEMENTATION_RECOMMENDATION: NOT_REQUIRED_NOW; DESIGN_ONLY; STOP_FOR_REVIEW.
DO_NOW: REVIEW_THIS_DOCUMENT_AND_UNRESOLVED_POLICY_AUTHORITY_GATES.
DO_LATER: SEPARATELY_AUTHORIZE_MINIMAL_PURPOSE_BOUND_INTEGRATION_AFTER_REQUIRED_APPROVALS.
DO_NOT_DO_YET: CODE_SCHEMA_MIGRATIONS_APIS_SERVICES_UI_RUNTIME_TESTS_WORKFLOWS_DEPENDENCIES_INTEGRATIONS_OR_HEALTH_V2.
NEW_DATABASE_TABLES_REQUIRED_NOW: NO.
NEW_APIS_REQUIRED_NOW: NO.
NEW_SERVICES_REQUIRED_NOW: NO.
NEW_BRANCHES_REQUIRED_NOW: NO.
NEW_HEALTH_ORACLES: 0; EXISTING_47_UNCHANGED.
HEALTH_DEFINITIONS_CHANGED: NO.
HEALTH_IMPLEMENTATION_AUTHORIZED: NO; AUTHZ_NO.