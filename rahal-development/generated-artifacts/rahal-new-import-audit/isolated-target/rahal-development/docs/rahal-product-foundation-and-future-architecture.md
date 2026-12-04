# RAHAL product foundation and future architecture

**Documentary proposal for review — 2026-09-30. No implementation authorized.**

“Other apps know the rider. RAHAL knows the motorcycle.” This is the organizing constraint, not a verified competitive claim.

Scope: repository audit → product model → future boundaries → conditional implementation plan. The supplied attachment begins with trailing bullets about actual components, maintenance, observations, usage, evidence and modifications, then visible numbered requirements 4–25. Its required-output list supplies the exact thirty sections below. No missing introduction or missing earlier requirements have been reconstructed.

Evidence notation: **IMPLEMENTED** means code exists in the inspected repository, not that it ran successfully or is deployed. **DOCUMENTED** means an existing design/contract, not shipped functionality. **PROPOSED** means this document's future direction. Product/policy choices remain **DISCUSSION_REQUIRED**; external authority, licensing or mechanical evidence remains **EXTERNAL_DEPENDENCY**. An unneeded immediate primitive is **NOT_REQUIRED_NOW**.

Preservation: A01 with TR01, OC01, PC01, PC02, PC03 and FINAL-01 remains accepted at design level only. C33 acceptance remains pending; global U17 remains PARTIAL; F1 remains OPEN. All 47 existing oracle definitions and accepted Health definitions are untouched. No new parameters, wear formulas, oracles, Health branches, authority appointments or evidence acquisitions. **AUTHZ: NO. Runtime validation: NOT_EXECUTED.**

Audit boundary: baseline HEAD `d4678dcbda6fc660dc18bf6e41f88c4cf8467996`; SHA-256 of the ordered tracked-file SHA-256 manifest `34db4132c26d4c74ad0a18ecc8da58577f8e0f77dc3e887dcfe5e18fd8481ef1`. Initial working tree was clean. Source citations below are repository-relative from this document and refer to that baseline. Independent read-only explorers were attempted through the documented delegation interface, but the callback was unavailable (`subagent is not defined`); therefore this is a direct source audit, **not independent parallel review**. Clerk and web-search guidance were loaded. No authentication-management action, secret inspection/request, integration change, workflow, application run, test run or task callback was needed. Public product/behavioral research is separate from Health authority evidence.

## 1. Current architecture inventory

The inventory precedes recommendations. It covers actual writer, reader and authority boundaries rather than inferring capability from filenames or prior design reports.

| ID / area | Observed implementation and source | Boundary / what is not established |
|---|---|---|
| I01 — frontend composition | Expo Router screen/provider tree with Clerk, Garage, History, Maintenance, Health, Passport, Sale, Location and localization: [`app/_layout.tsx:17–31,126–156,207–238`](../artifacts/rahal/app/_layout.tsx#L17). Native and ordinary tabs expose Home, Garage, Ride, Map, AI: [`(tabs)/_layout.tsx:18–40,84–128`](../artifacts/rahal/app/(tabs)/_layout.tsx#L18). | Existing motorcycle-centered routes, not a social graph. Imports and screen registration are not runtime validation. |
| I02 — Home / visual system | Home selects a motorcycle, renders identity/photo/mileage, action shortcuts, Health with stale marker and next maintenance: [`(tabs)/index.tsx:95–218`](../artifacts/rahal/app/(tabs)/index.tsx#L95). Dark tokens use charcoal `#101316`, cards `#1a1e21`, red `#ff624f`, named `NEON_RED`: [`colors.ts:41–70`](../artifacts/rahal/constants/colors.ts#L41). Light tokens also exist at lines 15–40. | “Ready to ride” is a displayed motorcycle status, not a demonstrated mechanical safety assessment. Green success tokens exist; that does not make green/lime the brand. No redesign or screenshot claim. |
| I03 — API / database | Express composes domain routers including components, sync, ownership, Passport, billing, AI, workshops and admin: [`routes/index.ts:1–50`](../artifacts/api-server/src/routes/index.ts#L1). Drizzle/PostgreSQL schema: [`schema/rahal.ts:20–61,157–235,261–305`](../lib/db/src/schema/rahal.ts#L20). Wire contract and shared transport exist: [`openapi.yaml`](../lib/api-spec/openapi.yaml), [`custom-fetch.ts`](../lib/api-client-react/src/custom-fetch.ts). | A modular application with shared database, not independently deployed microservices. Schema presence does not prove migration state in any running environment. |
| I04 — authentication / admin identity | Server derives production identity from Clerk, with explicit test/development seams: [`authenticatedUser.ts:1–25`](../artifacts/api-server/src/lib/authenticatedUser.ts#L1). Admin requires active database `ADMIN` principal, not Clerk public metadata or client role: [`admin.ts:35–87`](../artifacts/api-server/src/routes/admin.ts#L35). | Authenticated account ≠ physical owner proof, issuer qualification or approved Health evidence. No tenant-management status was queried because no auth configuration action was performed. |
| I05 — motorcycle / Garage / ownership | Stable public-safe RAHAL motorcycle ID is distinct from internal ID; exact configuration FK, revision, tombstone and purge deadline exist: [`rahal.ts:157–195`](../lib/db/src/schema/rahal.ts#L157). Current/historical ownership ledger and digest-only, expiring transfer credentials: [`rahal.ts:198–235`](../lib/db/src/schema/rahal.ts#L198). | A nickname/VIN/plate field is not independent proof. Garage is a private ownership/access view, not a public club or transferable rider identity. |
| I06 — transfer privacy | Transfer transaction ends prior ownership, archives sale listing, redacts component transition snapshots/private fields, moves component epoch, revokes credentials: [`ownership.ts:408–552`](../artifacts/api-server/src/routes/ownership.ts#L408). | Transfer is an online authority command. Retaining motorcycle continuity must not imply copying prior owner's private attachments or identity. Redaction can limit later reproducibility; do not claim complete historical replay. |
| I07 — exact catalog / manufacturer knowledge | Configuration identity includes manufacturer/model/year/engine/variant/market/language and treats UNKNOWN as a value: [`rahal.ts:20–42`](../lib/db/src/schema/rahal.ts#L20). Owner-independent exact-profile and source/fact/version/conflict structures: [`rahal.ts:307–348,392–504`](../lib/db/src/schema/rahal.ts#L307). Imported source/spec status differs from manufacturer verified: lines 63–64,135–142. | Shared knowledge does not establish installed components or a motorcycle's condition. Catalog discoverability/import ≠ approved mechanical applicability. No implemented Configuration Family authority should be inferred from exact configurations. |
| I08 — components | Open type vocabulary, immutable numbered profile snapshots, exact configuration assignments, installed-instance state and ownership epoch: [`rahal.ts:1152–1265`](../lib/db/src/schema/rahal.ts#L1152). Create/activate/remove/replace commands and owner locks: [`components.ts:110–141,420–582`](../artifacts/api-server/src/routes/components.ts#L110). Current API classification is OEM/AFTERMARKET/UNKNOWN: [`components.ts:34–48`](../artifacts/api-server/src/routes/components.ts#L34). | This is real lifecycle scaffolding, not a complete custom/tuned/temporary modification ontology or physical inspection. Legacy `parts` at schema lines 898–910 are not automatically current installed instances. |
| I09 — maintenance / mileage | Maintenance loader uses stored make/model/year/engine and request variant/market/language, querying exact matching facts: [`maintenance.ts:44–89`](../artifacts/api-server/src/routes/maintenance.ts#L44). Completion evidence tiers, receipt fingerprint and mileage guards: [`maintenanceCommand.ts:4–85`](../artifacts/api-server/src/lib/maintenanceCommand.ts#L4). Mileage events/corrections and evidence links have distinct schema records: [`rahal.ts:1034–1101`](../lib/db/src/schema/rahal.ts#L1034). | Important gap: this loader does not select saved `configuration_id`; request context is not equivalent to pinned saved configuration authority. Observations/correction proposals must not silently become authoritative odometer state. |
| I10 — current Health | Pure deterministic `HEALTH_CALCULATION_VERSION = "9.0.0"` engine, category/confidence/coverage output: [`healthEngine.ts:1–95`](../artifacts/api-server/src/lib/healthEngine.ts#L1). Adapter derives evidence from maintenance completions/history, uses current mileage and ownership, fingerprints version plus time bucket: [`healthIntelligence.ts:90–171`](../artifacts/api-server/src/routes/healthIntelligence.ts#L90). | Current V9 is not the proposed Health V2 component/wear system. The inspected adapter does not consume installed component lifecycle as V2 truth. A fingerprint is not a complete, permanently replayable semantic manifest. Existing numbers are not parameters endorsed by this document. |
| I11 — Health design authority | [`health-v2-d03-f1-a01-final-closure-reconciliation.md:3–13`](health-v2-d03-f1-a01-final-closure-reconciliation.md#L3) preserves A01 plus six repairs. [`health-v2-d03-c33-broader-u17-reconciliation.md:3–23`](health-v2-d03-c33-broader-u17-reconciliation.md#L3) states pending C33, partial U17, open F1 and 47 immutable oracles. | DOCUMENTED acceptance is bounded, not authority to implement unresolved Health gates. This product document neither reissues nor broadens those decisions. |
| I12 — evidence / private files / scanner | Private upload claims validate expiry, ownership, metadata and object path: [`storage.ts:16–67,75–95`](../artifacts/api-server/src/routes/storage.ts#L16). History/events and explicit evidence records are separate: [`rahal.ts:931–972,1015–1032`](../lib/db/src/schema/rahal.ts#L931). OCR proposals have cancel/commit lifecycle, owner/revision check and `VERIFIED_OCR` insertion: [`aiReceipt.ts:157–210`](../artifacts/api-server/src/routes/aiReceipt.ts#L157). | Scanner extraction/user confirmation/invoice fingerprint is not independent issuer authenticity or physical-work proof. Legacy names such as VERIFIED_OCR must not be upgraded to future D03 authority merely by presentation. |
| I13 — AI | Grounded motorcycle assistant instructions treat user payload as data, constrain context references and validate response shape: [`aiGrounding.ts:96–107,152–162`](../artifacts/api-server/src/lib/aiGrounding.ts#L96). Separate AI/media/receipt routers are registered in I03; conversations, messages, audits and credit operations exist: [`rahal.ts:506–690`](../lib/db/src/schema/rahal.ts#L506). | A prompt is not a hard mechanical safety gate. Explanation/reference validation is not approval of source authenticity, diagnosis, recommendation priority or Health truth. |
| I14 — Passport / QR / sale | Share settings, owner/epoch checks, canonical public share ID, update/revoke routes: [`passport.ts:398–439`](../artifacts/api-server/src/routes/passport.ts#L398). Public sale credentials are checked for current ownership, status and expiry: [`saleListing.ts:341–380`](../artifacts/api-server/src/routes/saleListing.ts#L341). | Existing seller presentation exists despite “not a marketplace” positioning. Do not describe sale pages as absent, nor infer marketplace matching/payment/escrow. A QR carrying a link is not offline proof of current authority. |
| I15 — document signing / workshop QR | Passport signing module explicitly declares a contract-only PAdES/CMS boundary, no key/storage/PDF implementation: [`passportDocumentSigning.ts:4–10,57–100`](../artifacts/api-server/src/lib/passportDocumentSigning.ts#L4). Workshop public profile and active hashed QR lookup/rotation/revoke: [`workshops.ts:54–95,115–154`](../artifacts/api-server/src/routes/workshops.ts#L54). | DOCUMENTED signing interface ≠ implemented signed Passport or offline revocation checking. Workshop directory verification status/QR possession ≠ proof every service event is verified. |
| I16 — offline / sync | Account-scoped AsyncStorage outbox, clear epoch and identity checks: [`historySync.ts:1–48,137–194`](../artifacts/rahal/lib/historySync.ts#L1). Durable blocked operations/corruption errors: [`history-sync/index.ts:235–305`](../lib/history-sync/src/index.ts#L235). Server request-hash receipts, revision requirements, owner-locked cursor pulls and clear-epoch conflicts: [`sync.ts:15–27,57–155`](../artifacts/api-server/src/routes/sync.ts#L15). | Partial offline support, not “everything works offline.” Existing generic mutations must not be presumed suitable for new component/authority commands. No global last-write-wins or offline ownership transfer is established. |
| I17 — Health / Passport caches | Health account/generation identity fence, scoped cache, timestamps and stale/error behavior: [`HealthContext.tsx:33–116,118–151`](../artifacts/rahal/context/HealthContext.tsx#L33). Passport cache persists preview/share metadata and marks offline errors: [`PassportContext.tsx:49–123,210–220`](../artifacts/rahal/context/PassportContext.tsx#L49). | Local identity generation ≠ server ownership epoch ≠ garage clear epoch ≠ component generation. AsyncStorage usage does not demonstrate encryption at rest. Cached data cannot prove an unobserved revocation has not happened. |
| I18 — map / location / rides | Provider-neutral places/routes/capabilities include workshops/dealers/fuel: [`mapProviders.ts:1–65`](../artifacts/api-server/src/lib/mapProviders.ts#L1). Bounded cache/provider errors and search/geocode: [`map.ts:22–89,146–225`](../artifacts/api-server/src/routes/map.ts#L22). Shared foreground watcher has platform-specific accuracy: [`LocationContext.tsx:7–45`](../artifacts/rahal/context/LocationContext.tsx#L7). Background ride task owns its ongoing OS notification: [`rideLocationTask.ts:13–72`](../artifacts/rahal/lib/rideLocationTask.ts#L13). | Maps/ride recording already exist; future hotspots/friends-nearby are not established by them. Provider cache ≠ licensed offline basemap package. Ride service notification ≠ an engagement push notification platform. |
| I19 — deletion / portability / privacy | Saved-ride tombstones filter motorcycle+ride identity: [`savedRidePrivacy.ts:1–19`](../artifacts/rahal/lib/savedRidePrivacy.ts#L1). Account deletion removes scoped evidence, component, sync and billing rows: [`account.ts:564–589`](../artifacts/api-server/src/routes/account.ts#L564). Durable private-object cleanup migration exists: [`0048_private_object_cleanup_jobs.sql`](../lib/db/migrations/0048_private_object_cleanup_jobs.sql). | Database deletion and asynchronous object cleanup are different completion states. This audit does not certify account export completeness, remote Clerk deletion, backup erasure, every client cache purge or all transferred-history semantics. |
| I20 — billing / capacity | Purchase sync/restore and provider-verified notifications: [`billing.ts:292–360`](../artifacts/api-server/src/routes/billing.ts#L292). Garage access classification is distinct from ownership/deletion: [`rahal.ts:180–195`](../lib/db/src/schema/rahal.ts#L180). AI credits have separate account/cost/operation/ledger structures: [`rahal.ts:570–645`](../lib/db/src/schema/rahal.ts#L570). | Adapter presence is not proof production purchases are configured. Paid access/capacity must not become mechanical authority; no claim that all existing basic-truth paths are currently unpaywalled. |
| I21 — security / localization | Production configuration and proxy validation, origin checks, security headers, credential-path log redaction: [`app.ts:22–75,117–127`](../artifacts/api-server/src/app.ts#L22). English, Arabic, Saudi Arabic and Turkish locale declarations/normalization: [`localization/index.ts:9–24`](../artifacts/rahal/localization/index.ts#L9). | Source controls are not a security certification or proof of complete translation/global legal compliance. Home still renders KM in I02; regional unit/currency coverage cannot be assumed. |

Inspection also considered existing design explanations, without treating them as runtime evidence: [component lifecycle](component-lifecycle.md), [ownership-transfer privacy](ownership-transfer-privacy.md), [Health architecture audit](health-v2-architecture-audit.md), [Health V2 specification](health-v2-specification.md), [catalog authority V2.2](health-v2-d01-catalog-authority-specification-v2-2.md), and [verification policy](health-v2-d03-verification-policy-specification.md). No new acceptance finding is issued against those documents.

## 2. Current product model

The implemented center is a persistent motorcycle, privately managed through an account's Garage. Catalog knowledge is reusable by exact configuration, while mileage, history, components, evidence, rides and ownership attach to actual motorcycles. Maintenance and current V9 Health derive views; Passport and sale pages disclose selected views. AI and maps provide assistance, not identity authority. Billing constrains access/capacity and AI consumption but does not own the motorcycle's physical truth.

The product already extends beyond a simple Garage: online transfer credentials, workshop directory/QR, buyer-facing pages, private uploads, receipt proposals, ride recording and offline journals exist. Conversely, separate Rider, Community, Friends, Following, Clubs, Hotspots and public social Profiles are **not established as implemented entities by this audit**. Usernames are account fields, not evidence of a social system.

Four boundaries need preservation: account authentication versus ownership authorization; owner claim versus verified evidence; exact catalog identity versus this installed motorcycle; documentary Health V2 versus implemented V9. Future plans must close actual gaps rather than rename existing tables and call the result a platform.

## 3. Future product model

**PROPOSED:** a modular motorcycle-life system:

1. Identity and ownership establish which motorcycle and which authorized actor.
2. Factory reference and exact configuration describe expected baseline, with bounded family reuse.
3. Installation generations, modifications, observations, usage and maintenance describe actual life.
4. Evidence and verification qualify claims by scope, time and authority.
5. Deterministic Health and eligible actions consume only authorized inputs.
6. Passport and partner disclosure reveal permitted projections, including gaps.
7. Optional social and location experiences help owners care for or ride their motorcycles without becoming authority inputs.

The actor is not the center of the mechanical model. A rider may ride without being owner; an owner may have several bikes; a business may document service without acquiring ownership. Future delegation/co-ownership is DISCUSSION_REQUIRED, not implicit permission inherited from a friendship. Social popularity, subscriptions, receipts uploaded and AI fluency never improve physical Health by themselves.

## 4. Motorcycle-first entity hierarchy

The diagram is conceptual, not a proposed schema migration. Arrows mean stewardship/reference/derivation as labeled, not blanket cascading deletion.

```text
User (authentication principal)
  └─ optional Rider/Profile (presentation identity)
       └─ Garage (private authorized view, not owner of truth)
            └─ Motorcycle (stable identity)
                 ├─ Ownership epochs (server authority)
                 ├─ Exact factory Configuration ── scoped Family membership
                 ├─ Installed Components / generations / modifications
                 ├─ History / Events / Maintenance / Usage / Observations
                 │    └─ Evidence + separately scoped verification decisions
                 └─ authorized derivation → Health → eligible Actions
                                               └─ disclosure → Passport
Optional side branches:
Rider ↔ Friends / Following / Groups / Clubs / Community
Motorcycle-linked Rides ↔ Routes ↔ Locations / Hotspots / Events
Consent + eligible factual events → Notifications (never back into Health)
```

Entity matrix: **C** core concept; **D** derived projection; **O** optional; **U** user-generated; **E** evidence-bearing; **P** private default; **S** selectively public; **T** temporary; **H** historical; **L** location-sensitive. These are product classifications, not existing enums. A row can have several classifications. “Authority” is who may author/decide the fact, not who owns the software.

| Entity | Classes | Lifecycle and authority / disclosure |
|---|---|---|
| User | C,P,H | Clerk principal plus local account; deactivate/delete subject to law; never public email/auth identifiers. |
| Rider | O,U,P,S | Opt-in persona referencing User; can withdraw independently of bike; no ownership authority. |
| Garage | C,D,P | Authorized set of bikes/access; derived from ownership/access; never public roster by default. |
| Motorcycle | C,E,P,S,H | Stable identity through owners; server reserves IDs; owner assertions retain provenance; no public VIN/plate by default. |
| Ownership / transfer | C,E,P,T,H | Server current epoch and historical ledger; short-lived one-use authorization; historic identity disclosure separately controlled. |
| Configuration | C,E,S,H | Exact factory reference with source/version; catalog curator cannot manufacture OEM authority. |
| Configuration Family | O,D,E,S,H | Versioned, explicitly scoped equivalence assertion; qualified approval needed for technical reuse, not merely grouping. |
| Component Type / Profile | C,E,S,H | Vocabulary and immutable technical versions; source-qualified stewardship; no owner condition copied here. |
| Installed Component / generation | C,U,E,P,S,H | Instance+slot+installation interval; owner/service reports distinguish verified observation; removal closes interval, does not erase past. |
| Modification / configuration change | C,U,E,P,S,H | Dated transformation/installation claim and reversals; not a rewrite of factory identity. |
| Maintenance | C,U,E,P,S,H | Per-bike work claim/correction; issuer verification separate; private invoices never public automatically. |
| Observation | C,U,E,P,S,H | Observed-at and recorded-at, actor/method/scope; supersede/correct without pretending old claim never existed. |
| Usage / mileage | C,U,E,P,H,L | Server-authorized mileage versus telemetry/owner observation; precise travel remains private. |
| History / motorcycle Event | C,U,E,P,S,H | Chronology with correction/tombstone semantics; audience-safe projection, not social activity feed authority. |
| Evidence / Document / Photo | C,E,U,P,S,H,L | Private bytes and references; extraction/retention/deletion controlled separately; metadata can reveal location. |
| Verification decision | C,E,P,S,H | Scoped issuer/policy/act/version decision with revocation; not a universal badge. |
| Health | D,P,S,H | Deterministic, versioned, as-of projection; null/unknown is valid; disclosure scoped to authorized source facts. |
| Eligible Action / recommendation | D,P,T,H | Core-issued reason/eligibility/priority constraints; expires on input change; AI only explains. |
| Passport / Public Motorcycle Passport | D,P,S,T,H | Audience-specific disclosure; snapshot historical, access revocable; no blanket evidence publication. |
| QR credential / disclosure grant | O,P,T | Capability/locator with scope, expiry and revocation; possession is not physical verification. |
| Rider Profile | O,U,D,P,S | Explicit bio/handle; moderation and opt-out; never auth data or automatic garage list. |
| Motorcycle Profile | O,U,D,P,S,H | Curated public projection of one motorcycle; transfers invalidate previous owner's publishing grant. |
| Community identity | O,U,P,S | Pseudonymous participation context; separate from legal/issuer identity and mechanical reputation. |
| Community | O,U,S,H | Topic container for motorcycle utility; moderators govern conduct, not Health. |
| Group | O,U,P,S,T | Purpose/membership rules; join/leave/ban; member lists private unless consented. |
| Club | O,U,P,S,H | Optional organizational profile; claimed affiliation is not institutional verification. |
| Following | O,U,P,T | One-way subscription to approved public updates; no precise location/right to private bike data. |
| Friend relationship | O,U,P,T | Mutual grant with block/revoke; friendship does not convey ownership/evidence access. |
| Event / meetup | O,U,P,S,T,H,L | Organizer/time/region; expiry and cancellation; attendance roster private. |
| Ride | C,U,E,P,S,H,L | Actual ride record already exists; social projection optional; bike-linked observations not automatic wear evidence. |
| Route | O,U,D,P,S,H,L | Planned/shared path separate from traveled trace; home endpoints stripped before publication. |
| Location / place | O,E,U,P,S,T,L | Private point versus public venue; provider/curator provenance and freshness. |
| Hotspot / popular area | O,D,S,T,L | Future privacy-protected aggregate, never raw rider points; suppress sparse/reidentifiable output. |
| Notification | O,D,P,T | Event-derived delivery with preference, dedupe, expiry; not retained as truth. |
| Workshop / dealership | O,E,S,H,L | Public business data with source and disputed status; private jobs/customer links remain private. |
| Partner grant | O,P,T,H | Explicit purpose/audience/fields; revoke and audit; no transferable ownership credential. |
| Billing entitlement / credit | O,P,T,H | Provider-qualified commercial state; no Health scoring authority; financial history retention is policy-specific. |
| Admin / audit record | C,E,P,H | Least-privilege operational act with reason; no public actor identifiers; retention/access controlled. |

All derived/public rows consume a permission-filtered view, not raw table serialization. Historic does not mean immutable personal data forever; lawful deletion may leave a minimized tombstone and an explicit unavailable/replay-impossible state.

## 5. Configuration / Configuration Family model

**IMPLEMENTED:** exact configuration and versioned component assignment foundation (I07–I09). **DOCUMENTED:** richer catalog authority/replay constraints in [catalog V2.2](health-v2-d01-catalog-authority-specification-v2-2.md). **PROPOSED:** bounded Family use, with no new table now.

Keep five concepts distinct:

| Concept | Meaning | Must not imply |
|---|---|---|
| Catalog listing | Searchable make/model/year/market record | Approved OEM facts or known installation |
| Exact factory configuration | As-built reference including relevant identity dimensions | This bike still has all those parts |
| Configuration Family | Explicit versioned relation for a stated use/domain/market/date range | Two bikes are identical; every interval or part fits |
| Observed current configuration | Instance-specific current installed generations plus unresolved observations | Owner report is independently verified |
| Historical configuration | As-of installation/removal/modification chronology | Today's component/profile replaces yesterday's evidence |

A visual/navigation family may group similar models without granting technical reuse. Technical family equivalence requires evidence of the *specific* shared property, exclusions, approval, source/version and revocation scope. UNKNOWN cannot match everything; omitted market/variant cannot be guessed. Two bikes in one family may have different tires, ECU tunes, maintenance, odometers, history and evidence. Family withdrawal invalidates affected future derivation eligibility, not the bike's identity.

Do not resolve language/market simplification by deleting existing identity dimensions: translation locale and mechanical applicability are conceptually distinct, but migration requires compatibility review. The saved-configuration/request-context gap in I09 is a **future scoped task**, not permission to change Health today.

## 6. Modified motorcycle model

A modified motorcycle is a legitimate motorcycle state. Use orthogonal attributes rather than a “modified = bad” flag:

| Axis | Required future representation |
|---|---|
| Origin | OEM, aftermarket, custom, unknown; manufacturer claim/provenance separate from seller name |
| Transformation | Unmodified, tuned (including ECU/software/calibration identity), modified OEM, custom fabrication; multiple transformations may coexist |
| Lifecycle | Staged, installed/current, removed, replaced; replacement links old/new instances and closes prior interval |
| Installation intent | Temporary or permanent; intent is not proof of installation/removal |
| Chronology | Installation/removal effective dates, recorded dates, mileage anchors, correction lineage; unknown dates remain unknown |
| Identity | Motorcycle, exact baseline configuration, slot, physical instance where known, installation generation, profile/version snapshot |
| Compatibility | Scoped fitment assertion: confirmed, conflicted, unconfirmed/unknown as policy permits; evidence/source/qualification separate |
| Evidence / verification | Owner description, invoice, image, service attestation and qualified inspection remain distinct; authenticity and physical fitment are different questions |

Current OEM/AFTERMARKET/UNKNOWN and STAGED/CURRENT/REMOVED foundations are narrower than this model (I08). Do not silently relabel custom/tuned states as “OEM verified.” A reinstalled part can be the same physical instance but a new installation episode; a tune may change configuration without changing the physical component. Granularity and multi-slot assemblies require mechanical/domain discussion.

**Different from factory ≠ incorrect ≠ unsafe ≠ unknown.** A supported aftermarket fitment can differ yet be suitable. A known incorrect fitment needs a scoped factual finding. Unsafe needs qualified safety evidence and applicable conditions. Unknown describes insufficient knowledge, not failure or approval.

Removal does not delete evidence; replacement does not inherit the old part's current condition. Documentation completeness is not condition improvement. No wear formula, profile parameter, safe-life prediction or modification score is proposed. Fitment/engineering authority is EXTERNAL_DEPENDENCY; category vocabulary/visibility is DISCUSSION_REQUIRED.

## 7. Future social architecture

All rows are **PROPOSED**, optional and motorcycle-first. Their minimum version is not authorization to build now. Universal minimum controls before launch: report, block/mute, spam throttling, moderator review/appeal, privacy-preserving audit, age/safety policy, and revoke/delete propagation. Moderators resolve conduct, not mechanical evidence authority.

| Concept / why it exists | Minimum useful data / behavior | Private / selectively public / never public | Abuse and moderation |
|---|---|---|---|
| Rider Profile — identify a helpful riding peer | Handle, optional bio, interests and language; no mandatory bike list | Preferences private; chosen bio public; email/legal identity/home never public | Impersonation, harassment; handle disputes and blocking |
| Motorcycle Profile — learn from a particular bike's documented setup | Opt-in photo, public-safe ID, selected configuration/modification summaries | Full Garage/evidence private; approved summary public; VIN/plate/private documents never auto-public | Stolen photos, false setup claims; source labels and reports, no “verified” from likes |
| Garage — manage one's own motorcycles | Existing private bike switch/access view | Private by default; publish individual projection only; whole roster/locations never automatic | Enumeration/theft targeting; ownership checks, no social discovery by internal ID |
| Community — exchange motorcycle-specific knowledge | Topic, post with optional model context, report/block | Drafts private; opted-in posts public; extracted owner data never public | Dangerous advice, spam; label opinion, remove harm, no community vote as Health authority |
| Groups — coordinate a bounded purpose | Name, purpose, invitation, membership/roles | Membership private; optional group description public; private messages/attendance never public | Invite spam, infiltration; approval, ban, appeal |
| Following — receive useful published bike updates | Actor→public-profile subscription and mute | Follower list private by default; already-public post may be delivered; private activity never inferred | Mass following/scraping; rate limits, opt-out |
| Friends — reciprocal ride coordination | Mutual invitation and per-feature grants | Relationship private; no public graph default; location and Garage access never implicit | Stalking/coercion; immediate block, remove sharing grants |
| Clubs — organize recurring motorcycle activities | Name, contact delegate, region, membership rules | Member list private; optional club page public; legal member/customer records never public | False affiliation/extortion; organization claims review separate from issuer verification |
| Events — find a purposeful meetup | Organizer, public venue/coarse area, start/end/timezone, cancellation | Attendance private; approved event details public; attendee tracks/home never public | Fake events/unsafe sites; reports, organizer controls, expiry |
| Rides — remember and optionally share a motorcycle journey | Existing private ride plus redacted share projection | Raw trace private; delayed cropped summary opt-in; live rider/home trace never public by default | Speed contests, unsafe filming, trace stalking; no speed leaderboard, block/report/revoke |

Do not build generic engagement ranking, unsolicited direct messaging or contact-book harvesting. Social rights are revocable grants, not ownership capabilities. A social ban must not falsify factual motorcycle history; lawful evidence retention and account access need separate policy.

## 8. Future map/location architecture

Current map/providers, places, rides and foreground/background location are implemented (I18); friends-nearby, community activity and hotspot aggregation are future work.

**Default: no personal location publication.** Separate public venues (workshops, dealers, organizer-approved meetup points) from rider locations and actual traces. Popular riding areas/route suggestions need source/license/freshness and permitted-use context; popularity cannot certify safe/legal riding.

| Concern | Proposed boundary |
|---|---|
| Precision / delay | Coarse, delayed, opt-in social presence; preserve uncertainty radius and observation time. Numerical radius/delay thresholds need privacy analysis, not arbitrary defaults here. |
| Home protection | Remove start/end areas and repeated sensitive stops before any projection; check metadata/photos and route titles. Coarsening alone can still reveal a rural home. User-configurable zones are additional protection, not the sole defense. |
| Friends nearby | Separate reciprocal grant, foreground intent, short-lived session and immediate stop; friendship alone grants nothing. Never public precise “nearby rider” search. |
| Real-time / ephemeral sharing | Explicit audience, purpose, visible active indicator, expiry, revoke/block cascade; exact sharing only to chosen recipients if policy approved. No silent background continuation or transferable public live link. |
| Public visibility | Public business/place data and deliberately published redacted routes/events; aggregate hotspots only after sparse-cell/reidentification checks. No public raw tracks or attendance presence. |
| Retention / deletion | Minimize live samples, set approved expiry before launch, remove audience caches on revoke, propagate deletion to derivatives; aggregate retention requires reassessment of identifiability. Raw location must not be copied into logs or notification payloads. |
| Offline / outages | Cache licensed map regions/routes with version/expiry and explicit stale status; no fabricated live presence or navigability. Online sharing expires even if sender disappears; receiver UI must not display old location as current. |
| Battery | Reuse existing shared watcher; choose accuracy by active task; avoid social polling/background tracking by default; pause/stop behavior must be visible and measurable. |
| Abuse | Rate-limit queries, suppress sparse results, prevent repeated differencing, block intersections across accounts, moderate false venues; include domestic-abuse and compromised-account scenarios. |

Map-provider licensing, regional rules and location retention are EXTERNAL_DEPENDENCY / DISCUSSION_REQUIRED. No map SDK, location parameter or permission changes now.

## 9. Offline architecture requirements

Build on the actual account-scoped outbox and server receipts, not a generic sync manifesto. I16–I17 show implemented command transport, clear epochs, revision handling and caches. Existing client motorcycle mutations include fields which server generic sync separately constrains; new work must reconcile command-specific contracts rather than copy this envelope indiscriminately.

| Data / action | Current source boundary | Future requirement, not current capability claim |
|---|---|---|
| Cached identity / Garage | Account-scoped sync storage and server authoritative IDs/revisions | Cache exact configuration binding and owner state, mark last-confirmed; local provisional data cannot issue permanent/transfer authority |
| Maintenance/history writes | Durable outbox with operation ID, clear epoch, expected revision and blocked errors | Command-specific validate/rebase/correct UI; do not silently LWW mileage, evidence or component lifecycle |
| Passport | Cached private preview/share metadata | Distinguish cached owner preview from currently valid public grant; show last checked and explicit revocation uncertainty |
| Health | Cached server snapshot; network recalculation; stale flag | Never recompute fresh V2 truth from partial offline inputs; retain as-of/version/coverage and “not current”; pending service does not claim Health improvement |
| Evidence | Private upload claim and local URI staging | References are not locally available bytes; optional encrypted byte cache with quota/expiry and source attribution; missing upload remains pending, not verified |
| QR payload | Existing online locators/credentials; signing contract only | Offline signed snapshots would need key trust, scope, version, audience, issue/expiry and last revocation check; display “revocation not checked offline,” never current certification |
| Components / transfer | Dedicated server lifecycle/ownership transactions | No offline ownership transfer or authority grant; component drafts may queue only after explicit command contract review |
| Rides/routes/maps | Ride journal/outbox; provider-based map capability | Retain private trace securely, respect deletion tombstones, licensed downloadable regions separately; no claim current basemap works offline |

Conflict rules to specify before implementation:

* Preserve operation IDs across retries/lost acknowledgments; changed content requires deliberate new intent, not an accidental duplicate.
* Server revision and command receipt decide concurrency. Client clock is observation metadata, not conflict authority; retain effective, recorded, received and evaluated times where needed.
* Keep **account identity generation**, **garage clear epoch**, **ownership epoch**, **component installation generation** and **schema/calculation version** distinct. A login fence cannot prevent a same-account stale operation crossing an ownership transfer by itself.
* On transfer/replacement/deletion, reauthorize at send **and commit**. Quarantine stale commands with intelligible reason; do not resurrect removed bikes, old installations or revoked disclosure grants.
* Account switch/sign-out must cancel in-flight adoption and isolate/purge sensitive caches according to policy. Device loss/compromise requires encrypted local storage/key lifecycle review; AsyncStorage is not asserted to supply that.
* Separate retryable network failure from rejected auth, conflict, unsupported contract, missing bytes and corrupted outbox. Provide user-visible pending/blocked/export/discard paths, never silent data loss.
* Reconnect pulls tombstones/epoch changes before presenting old data as current. A device offline before revocation cannot prove current permission; limit offline grants and never promise remote erasure of already exported copies.

A full offline Passport/verifier/map platform is NOT_REQUIRED_NOW. Retention, cache lock behavior and maximum offline authorization windows are DISCUSSION_REQUIRED.

## 10. Daily value / retention model

Target appropriate return frequency, not daily opens for every rider. Useful loop: **real event → understandable change → optional action → durable documentation → useful next visit**. No event means the app may stay quiet. These are product hypotheses, not demonstrated RAHAL retention effects.

| Example / principle | Classification and eligibility | Default surface / value measure |
|---|---|---|
| “Your motorcycle Health changed because…” — curiosity/trust | VALUE-DRIVEN only for comparable authorized snapshots with deterministic reason; not “AI thinks…” | Home change detail; measure explanation comprehension, not click count |
| “2 maintenance items are approaching their useful window” — anticipation/loss prevention | VALUE-DRIVEN only if actual applicable rules/state support both items; uncertainty shown | In-app summary; optional user-chosen reminder; measure useful completion, false-alert rate |
| “You completed 4 maintenance actions this month” — progress/achievement | VALUE-DRIVEN factual count, not condition/safety proof; no obligation to reach a target | Private history summary; measure correction burden and perceived usefulness |
| “Your Passport is more complete” — ownership/progress | VALUE-DRIVEN if named sections improved, denominator clear and sensitive fields optional | Passport, not push; measure users finding/understanding history |
| “History is now better documented” — trust/visible improvement | VALUE-DRIVEN when linked to actual added evidence and its real verification state | Receipt/event confirmation; measure successful documentation, not upload volume |
| “Tire information is incomplete” — utility/personalization | VALUE-DRIVEN neutral gap, dismissible, no fabricated wear alarm | When tire context matters; measure legitimate gap resolution |
| “A new verified event” — trust | VALUE-DRIVEN only under scoped approved verification and current disclosure rights; legacy OCR label insufficient | Activity entry; opted-in alert only for meaningful event |
| “A new route nearby” — curiosity/convenience | VALUE-DRIVEN after region consent, license/freshness and home privacy checks | Map discovery on request or opted-in digest; measure relevant saves |
| “A friend shared a ride” — belonging | VALUE-DRIVEN only with deliberate relationship/subscription and redacted share | Optional inbox/digest, muteable; no unread-pressure counter |
| “A community event is happening” — identity/anticipation | VALUE-DRIVEN for explicit topic/region subscription, organizer/time known | Optional calendar/in-app digest; measure useful attendance planning |
| “Battery state not reviewed recently” — care/mastery | VALUE-DRIVEN as documentation gap, not a mechanical deadline absent a valid rule | Contextual checklist; no invented time threshold or deterioration claim |
| Short source-linked lesson after a relevant task — mastery | VALUE-DRIVEN optional learning; distinguish general education from fitment instruction | On demand; comprehension/safe uncertainty recognition |
| Lost streak, random reward chest, guilt, fake urgency/scarcity, mandatory public sharing — pressure | MANIPULATIVE; reject even if opens increase | Never |
| Teasing hidden Health truth to sell AI/subscription; making cancellation/export hard | MANIPULATIVE; reject | Never |

Notification philosophy: quiet by default; explicit topic/channel consent and quiet hours; deduplicate by factual event/revision; batch nonurgent changes; expire stale notifications; recheck audience/ownership before delivery; no precise location or invoice details on lock screens; suppress while riding except approved operational/safety behavior. Existing OS ride-service notification remains operational, not marketing (I18). Push urgency needs a real authorized safety basis, not a model-generated priority. Frequency caps, digest intervals and opt-in copy require discussion, not numeric inventions here.

## 11. Ethical behavioral design principles

Public research consulted **2026-09-30**:

| Source / date / strength | What it supports | Limits and RAHAL hypothesis |
|---|---|---|
| **R1:** Ryan & Deci, *Self-Determination Theory and the Facilitation of Intrinsic Motivation, Social Development, and Well-Being* (2000), [primary paper](https://selfdeterminationtheory.org/SDT/documents/2000_RyanDeci_SDT.pdf). Fetched full-text extraction; theoretical/research synthesis. | Autonomy, competence and relatedness matter for self-motivation. | Not a motorcycle-app retention trial. Hypothesis: control of reminders, honest skill-building and voluntary groups improve perceived utility without coercion. |
| **R2:** Harkin et al., *Does Monitoring Goal Progress Promote Goal Attainment?* (2016; online paper copyright 2015), [APA paper](https://www.apa.org/pubs/journals/releases/bul-bul0000025.pdf), [DOI](https://doi.org/10.1037/bul0000025). Primary meta-analysis: 138 studies, 19,951 participants; abstract reports average goal-attainment effect d=0.40. | Progress monitoring can support goal attainment in studied interventions. | Not a forecast of RAHAL adherence, safety or retention. Public-reporting moderator is **not** permission to expose private maintenance. Hypothesis: private factual progress summaries help chosen documentation goals. PubMed fetch was challenged; claims here use fetched APA paper, not that blocked page. |
| **R3:** FTC, [*Bringing Dark Patterns to Light* release](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers), 2022-09-15. Fetched official regulator account of report/cases. | Identifies deceptive ads, difficult cancellation, buried terms and tricks obtaining data as consumer harms. | Regulatory guidance/case discussion, not causal engagement evidence or universal legal advice. Supports rejection constraints, not a numerical retention promise. |

Translate research conservatively: ownership means control and export, not sunk-cost pressure; curiosity means available explanations, not withholding answers; personalization means relevance from consented bike data, not surveillance; achievement means actual work documented, not a fake reward score. Loss prevention means honest applicable maintenance information, not threats. Anticipation means chosen planning, not artificial scarcity.

Every engagement mechanic in §10 is classified. Any later mechanic must record user benefit, required data, factual eligibility, audience, dismissal/exit, misuse scenario and VALUE-DRIVEN/MANIPULATIVE judgment before approval. Reject hidden ranking optimized only for opens/time spent. Evaluate opt-outs, alert burden, misunderstanding, unsupported maintenance actions and privacy incidents alongside useful completion. Proposed user research/experiments require consent and approval; none was performed here.

## 12. Home screen/product experience principles

Preserve current baseline (I01–I02), rather than creating a feed or dashboard redesign:

| Home question | Existing foundation | Future restrained answer |
|---|---|---|
| Which motorcycle? | Selected-bike photo/name/year/mileage | Keep identity dominant; show configuration uncertainty when relevant |
| How is it doing? | Health snapshot, insufficient/unavailable/stale states | Condition, confidence and as-of clearly separated; no “ready” safety guarantee |
| What needs attention / next? | Next maintenance and shortcuts | One eligible next action with reason and uncertainty, not an AI-generated task pile |
| What changed / happened recently? | Underlying history exists, not a demonstrated Home change feed | Small truthful delta/chronology entry when useful |
| How can I improve it / learn? | Maintenance and AI entry points | Source-linked explanation or documentation gap, not guaranteed score increase |
| What is interesting nearby / worth doing today? | Map/Ride tabs already available | Secondary opt-in contextual route/event, never location pressure or generic infinite feed |

Keep fast cached rendering with honest stale status, progressive detail, accessible contrast, readable technical labels, RTL and text-size support. Charcoal/black foundation and neon red primary accent remain the direction; current light mode and subdued semantic green success are facts, not permission to replace branding with lime. Premium means precision, restraint and confidence with explicit unknowns, not more cards, generic AI gradients, childish trophies or forced daily interactions. Product/design policy is DISCUSSION_REQUIRED; no UI change now.

## 13. Health-as-a-living-system principles

Current V9 and documented V2 must be visibly distinguished (I10–I11). Future domain presentation may cover **Engine & Drivetrain; Brakes; Tires & Wheels; Chain / Final Drive; Fluids; Electrical / Battery; Suspension / Steering**. Domain naming/mapping is not a new oracle or calculator parameter.

For every domain, separately represent:

* factual observation/condition with observed-at and scope;
* predicted wear only when an approved model and valid inputs exist;
* maintenance compliance against applicable authorized schedules;
* confidence/evidence quality and provenance;
* coverage, missing data, contradictions and not-applicable eligibility.

An uploaded receipt may improve documentation coverage without proving a part healthy. An overdue task may establish noncompliance without proving physical damage. Unknown cannot be translated into zero condition, safe, failed or not-applicable. An improved documentation state is not necessarily an improved motorcycle.

“Why is my Health 82?” must resolve to the actual calculation version, eligible evidence, ownership/configuration/installation context, accepted-value manifest where supported, deterministic factors, exclusions and as-of time. If the snapshot cannot support that explanation, show the limitation; do not retroactively invent factor attribution. Historical improvement/decline comparisons require comparable inputs/generations and methods. Replacement can break comparability, and lawful deletion can make replay impossible.

AI may paraphrase permitted deterministic reasons, never invent scores, inputs, wear, mechanical priorities or confidence. Evidence/fitment/calibration authority remains EXTERNAL_DEPENDENCY. All existing accepted repairs and 47 oracles remain untouched; this section authorizes no Health implementation.

## 14. Recommendation architecture

**PROPOSED:** core → eligible action records → permission-filtered explanation → optional AI presentation. Inputs must identify the actual motorcycle, saved configuration, current installed generations, maintenance, observations, usage, evidence, deterministic Health output and known uncertainty.

An action concept includes action ID/type, applicability, input/calculation revision, eligibility reason, disqualifying uncertainty, source links, as-of/expiry, required actor qualification and deterministic safety/priority constraints. “Collect missing tire identification” can be eligible when “replace tire” is not. A conflict should route to clarification or qualified inspection, not a fabricated repair.

Although AI can help order explanations to match user questions, **mechanical eligibility and mechanical priority belong to deterministic approved policy**. AI cannot promote an ineligible action, overrule safety constraints, manufacture urgency, invent a service interval or imply improvement to a numeric score. Convenience ordering may occur only inside a core-permitted equivalence class and must not masquerade as mechanical importance.

Revalidate before action completion because transfer, replacement, source revocation, new observations or deletion can invalidate a recommendation. Provider outage falls back to deterministic reasons, not generated guesses. Sponsored workshops/parts must never influence factual priority. Policy and qualified review are DISCUSSION_REQUIRED / EXTERNAL_DEPENDENCY; a recommendation service/API is NOT_REQUIRED_NOW.

## 15. Trust flywheel

Stable motorcycle identity → relevant maintenance/events → provenance-preserving evidence → scoped verification where legitimately available → installed-component history → explainable Health/unknowns → controlled Passport → owner/buyer understanding → easier future documentation.

The value accrues through recoverable chronology and reduced uncertainty, **not a fake trust score**, document count, expensive subscription, popular rider or “verified” badge applied to everything. Corrections, gaps, disputes, missing evidence and changes in ownership remain legible. Trust includes admitting what cannot be known.

Helpful measures would be time to retrieve a permitted record, comprehension of claim versus verification, successful correction/export, fewer conflicting duplicate events and useful history continuity after transfer. Do not optimize for compulsive uploads or publicly exposing more documents. The flywheel must survive user exit: portability is part of trust, not a competitive weakness to suppress.

## 16. Buyer/seller trust layer

RAHAL is **not a marketplace**, while existing sale pages are acknowledged (I14). Proposed buyer experience is an owner-controlled Passport projection: identity/configuration, actual components/modifications, chronology, maintenance claims, selected evidence, scoped verified events, Health as-of/version, gaps/unknowns and legally appropriate ownership continuity.

Show “not disclosed” separately from “no event exists”; do not let absence of disclosed damage mean accident-free. Do not reveal prior owner identity, private workshop conversations, invoice addresses, exact parked location, private documents, VIN/plate or contact details simply to make a sale more persuasive. Ownership count/history granularity needs legal/product discussion; do not infer that a current owner's consent covers everyone in historic records.

Disclosure grants should specify audience/purpose, sections, selected assets, expiration and revocation. Buyer can verify current grant status online through QR; a cached PDF or screenshot may remain after revocation and must not claim current validity. Signatures, if later implemented, attest to particular bytes/issuer/time, not mechanical truth or continued ownership.

No listing search, bidding, escrow, buyer targeting, transaction commission or insurance eligibility scoring is proposed. Monetization of optional services cannot hide basic uncertainty/truth.

## 17. Marketplace integration philosophy

Partner-friendly credibility/identity/evidence/history layer, not replacement marketplace:

| Partner | Possible bounded value | Boundary / dependency |
|---|---|---|
| Marketplace | Seller-authorized Passport link/summary | No bulk owner search, private-history ingestion or ranking from hidden Health |
| Dealer | Intake/transfer/disclosure workflow | Current ownership checks; dealer statement ≠ independent verification |
| Workshop | Scoped service submission/correction | Qualified issuer authentication and event scope required; QR possession alone insufficient |
| Manufacturer | Catalog/fitment/maintenance source supply | Exact identity/licensing/source authority; no automatic OEM promotion |
| Insurer | User-authorized limited evidence package | Separate consent/legal basis; no covert location/Health underwriting or generalized “trust score” |
| Inspection service | Time-bounded observed-condition report | Inspector qualification, methods, scope and dispute/revocation process |
| Financing provider | Permissioned historical disclosure | No automatic sensitive identity/location feed; legal review |
| Riding community | Redacted ride/event/profile link | Social membership never grants private motorcycle authority |

Future adapters need purpose-bound grants, minimum fields, versioned DTOs, idempotency, audit, rate limits, revoke/delete callbacks and explicit stale/unavailable states. Partners cannot write directly to Health outputs or ownership ledger. Inbound partner assertions enter as attributed claims pending appropriate authority checks; outbound “read access” is not permission to resell/train on data.

No partner API or service now. Contracts, retention, provenance, user redress and regional obligations are DISCUSSION_REQUIRED / EXTERNAL_DEPENDENCY.

## 18. Profile/privacy boundaries

Proposed visibility classes:

1. **PRIVATE_OWNER:** Garage, maintenance documents, financial records, raw observations/traces.
2. **RESTRICTED_OPERATIONAL:** minimum administrator/service access for approved purpose; separately audited.
3. **EXPLICIT_RECIPIENT:** selected friend/buyer/workshop grant, purpose and expiry; not merely “logged in.”
4. **PUBLIC_CURATED:** deliberately published, redacted Rider/Motorcycle Profile, event/venue or Passport projection.
5. **AGGREGATED_PRIVACY_REVIEWED:** hotspot output passing reidentification controls; not automatically anonymous.

Never-public defaults include secrets, authentication IDs, home/exact motorcycle location, raw location trails, private ownership identities, private invoices/workshop details and sensitive identity data. This is not a ban on an authorized private transfer workflow; public publication and controlled legal disclosure are different.

Rider Profile is separate from Motorcycle Profile; public Passport is a disclosure artifact, not the private Garage; community identity need not reveal legal identity. Granting one section never implies all sections. Transfer changes publication authority and invalidates old grants, not the permanent motorcycle identity. Display a preview of exactly what recipients see. Deletion/revocation propagates to server projections and caches under controlled policies; already downloaded third-party copies cannot be promised erased.

## 19. Globalization architecture

Current English/Arabic/Saudi Arabic/Turkish declarations and RTL-aware screens are a foundation, not worldwide readiness (I21).

| Dimension | Future architecture requirement |
|---|---|
| Languages | Stable message/reason codes and translated presentation; catalog/source language kept distinct; fallback shown honestly; RTL and mixed identifiers tested later |
| Units | Canonical dimensional values plus original observed unit/precision; display conversion adapters; no converting a rounded display value back into authority |
| Currency | Amount + currency + effective date; commercial conversion is display-only unless explicit; not a core Health input |
| Dates / time | UTC instants plus relevant timezone/local date semantics; distinguish service date, observed time and received time; avoid midnight/date-only ambiguity |
| Catalog / manufacturer names | Stable IDs, aliases and exact market configurations; no string-name equality as universal fitment authority |
| Privacy / legal differences | Purpose/retention/disclosure/deletion/age policy by jurisdiction, reviewed externally; legal holds minimized and auditable |
| Maps / services | Provider adapters, capability flags, licensing/coverage and outage states; regional workshop services remain explicit |
| Riding cultures | Research service practices, seasonality, group norms and connectivity without treating one region's habits as universal usage severity |

Launch review must explicitly cover Saudi Arabia, GCC, wider Middle East, Turkey, Europe, Asia, North America, Latin America, Africa and Australia/New Zealand—not treat these as interchangeable legal/catalog regions. Regional adapters/configuration may change availability, translations or disclosures, never silently rewrite motorcycle identity or mechanical truth. No invented regional laws, market catalogs, units roadmap dates or compliance certification. EXTERNAL_DEPENDENCY for legal/catalog/licensing authority; DISCUSSION_REQUIRED for launch order.

## 20. Competitive differentiation framework

Research retrieved **2026-09-30** from live official public pages:

| Source | Verified page claim, not independently tested functionality | Strength / limits |
|---|---|---|
| **C1:** [REVER help — Using REVER](https://www.rever.co/help/using-rever) | Documents privacy zones masking ride start/end, offline routes/basemaps, community help links and LiveRIDE/location sharing | Strong evidence vendor documents these features; page publication date not stated. No hands-on test, geographic coverage/security/quality or plan availability verification. |
| **C2:** [Detecht Premium](https://www.detechtapp.com/premium) | Advertises route generation, navigation, crash detection, selected-contact live safety tracking, GPX import/export and social feed in feature table | Vendor marketing/feature table, publication date not stated. No verification of crash performance, legality, coverage or actual safety benefit. Prices not used as durable architecture facts. |
| **C3:** [CARFAX Car Care](https://www.carfax.com/Service) | Describes car maintenance tracking, service history/reminders, recall alerts and finding service shops | Adjacent automobile product, not evidence of motorcycle coverage. Vendor claims only; completeness of histories not independently established. Publication date not stated. |

These actual claims rule out casually calling routes, maps, offline, social, location privacy or maintenance history unique. Failure to find a competitor claim is not proof of absence.

| Candidate pillar | Feature versus potential defensibility | Evidence required before a stronger claim |
|---|---|---|
| Motorcycle identity | Feature today; continuity through ownership may compound utility | Longitudinal identity accuracy, duplicate/error handling and user benefit |
| Evidence-backed history | Potential process/data advantage, not automatic moat | Legitimate source coverage, correction/revocation, permissioned continuity; C3 has adjacent history features |
| Deterministic Health | Architectural principle; not defensible merely because deterministic | Approved methods/calibration, clear uncertainty, usefulness, reproducibility and qualified review; current V2 unresolved |
| Component lifecycle | Real foundation with potential accumulated specificity | Accurate installations/generations, fitment evidence and replacement-safe use |
| Modified-bike support | Proposed differentiation hypothesis | Qualified custom/tuned fitment representation and user usefulness; no supported claim competitors lack it |
| Trust/verification | Operational capability if earned | Issuer governance, dispute/compromise response and legitimate coverage; no universal trust score |
| Passport | Disclosure feature; longitudinal usefulness could compound | Buyer comprehension, accurate boundaries, revocation and portability |
| QR disclosure | Commodity mechanism | Audience/expiry/revocation correctness; QR alone not defensible |
| AI over deterministic truth | Boundary/UX pattern | Measured factual fidelity, unsupported-claim prevention and reliable no-AI fallback |
| Motorcycle-first social | Feature with possible network usefulness | Helpful moderation and consented relevant participation; C1/C2 already describe communities/social |
| Offline | Expected utility feature | Proven command/caching/conflict/ownership correctness; C1 already documents offline maps |
| Global configuration architecture | Enabling infrastructure, potentially costly-to-replicate source process | Verified market-specific catalog coverage, licensed relationships, robust adapters and migration correctness |

RAHAL's potential defensible identity is the **combination of accurate motorcycle-specific continuity, qualified evidence processes and trustworthy controlled disclosure**, not feature count or proprietary lock-in. It remains a hypothesis. No uniqueness, superiority, market-share, network-effect or safety claim is established by this limited scan.

## 21. Security/privacy considerations

Existing owner locks, revisions, private claims, admin DB role checks, origin/proxy validation and credential log redaction are concrete controls (I04–I06,I12,I16,I21), not a complete threat-model verdict.

Required future boundaries:

* Server-authorize each read/write against current owner/epoch/grant; never trust a client role, public-safe motorcycle ID, friendship, QR scan or cached entitlement as sufficient.
* Treat evidence bytes, OCR text, route names and social content as untrusted. Prompt isolation plus output validation is necessary but cannot replace authorization or mechanical eligibility.
* Minimize credentials in URLs/logs, preview crawlers, crash reports, analytics and push payloads. Protect private object paths and EXIF; allowlisted projection DTOs rather than raw table serialization.
* Separate admin operations, verification policy approval and mechanical/issuer qualification. Compromised account/admin/issuer needs scoped revocation and audit, not silent retrospective rewriting.
* Deletion semantics must cover objects, derivatives, caches, queues, backups, partner exports and device copies honestly. Retention/legal holds and historic replay can conflict: minimize data and explicitly return unavailable/replay-impossible rather than keeping secret copies.
* Account exit requires understandable export and deletion state, including pending local writes; existing deletion code is not proof complete export exists. Billing exit must not destroy permanent motorcycle ownership.
* Offline cache encryption, key management, biometric/device lock options and recovery need threat review; do not label AsyncStorage secure by assumption.
* Social/location launch requires abuse staffing and incident response, not just a report button. Children/vulnerable users, coercive sharing and stalking require policy review.

No new security control is implemented here. Existing Health gates remain untouched; security risks are future acceptance criteria, not authorization.

## 22. Scalability considerations

Prefer a **modular monolith** with explicit domain commands/read models and provider adapters. Shared transactional identity/ownership/lifecycle boundaries are valuable. Do not split services merely to match a diagram.

Stress matrix: each row covers a proposed subsystem family; all named future entities in §4 belong to one or more rows. **P** popularity; **A** abuse; **W** wrong data; **D** deletion; **T** ownership change (including account access change and motorcycle sale); **R** component replacement; **O** offline; **U** service outage; **C** compromise; **X** user exit; **K** competitor parity; **G** regional rules. These are required future behaviors, not proven controls.

| Subsystem family | P / A / W | D / T / R | O / U / C | X / K / G |
|---|---|---|---|---|
| Identity, Garage, ownership | Bounded indexed reads and owner locks / enumeration throttles / disputed identity workflow | Tombstones and reservation continuity / epoch reauthorization / bike identity stable, installation changes separate | Provisional cache only / authority writes unavailable / revoke sessions and transfer grants | Portable permitted history / win on accuracy not lock-in / market identity/legal transfer adapters |
| Configuration, Family, catalog, profiles | Versioned cache with bounded import / provenance poisoning quarantine / scoped correction not global overwrite | Withdraw technical eligibility without falsifying historic existence / owner-independent reference / exact fitment reevaluation | Cached reference labeled stale / no guessed authority / source-domain revocation | Licensed export limits explicit / advantage from verified process / exact regional applicability |
| Components, modifications, usage, observations, maintenance | Indexed per-bike generations / forged install/odometer controls / attributed correction | Minimized tombstones / epoch-safe private fields / close old interval, no condition inheritance | Draft commands not committed truth / retry with same intent / quarantine affected authority | Export chronology/unknowns / usefulness over proprietary enums / regional qualified-fitment rules |
| Evidence, verification, scanner, admin | Bounded upload/extraction queues / malicious content and fabricated issuers / scoped dispute | Byte deletion propagated, explicit replay gap / no prior-owner private bleed / evidence stays with original generation | Pending upload not verified / extraction unavailable / scoped key/issuer/admin revoke | Export permitted evidence / authority coverage, not badge count / consent/retention/licensing |
| Health, actions, AI explanations | Bounded derivation and cache keyed by authority/version / prompt injection and gaming rejected / unknown and conflict preserved | Invalidate unavailable inputs / reauthorize readers / recompute eligibility, retain noncomparable history | Stale snapshot only / deterministic explanation without AI / suspend compromised inputs | Export permitted output/version / prove value not exclusive scores / same core meaning, localized policy adapters |
| Passport, QR, buyer/seller pages | Rate-limit public projections / credential scraping / disclose correction/gaps | Revoke grants, copies limitation / terminate retired-epoch grants / current vs historical setup explicit | No fresh validity claim / unavailable verification / rotate grants/key trust as applicable | Portable disclosure / trust not captive marketplace / legal ownership disclosure rules |
| Partner integrations | Quotas/bounded webhooks / purpose abuse and mass extraction / attributed assertions | Delete/revoke propagation contracts / recipient grants rechecked / generation-specific claim references | Queue only safe commands / circuit break, no fallback truth / revoke partner scopes | Revoke/export contract / compete on interoperability / regional processing/legal agreements |
| Rider/Motorcycle Profiles, Community, Groups, Following, Friends, Clubs | Paginate/fanout caps / spam, stalking, impersonation moderation / label claims and disputes | Remove projections not secretly source facts / no inherited social grants / setup posts labeled historical | Drafts private / no falsely current feed / freeze publishing and location grants | Graph/content export where lawful / utility over addictive ranking / regional conduct/age/privacy policy |
| Maps, Locations, Hotspots, workshops/dealers | Provider quotas/aggregate budgets / differencing and fake venues / provenance and freshness | Remove samples/unsafe derivatives / no transfer of rider presence / setup-independent routes not fitment assurance | Licensed stale map / explicit no-live-route state / stop sharing, revoke tokens | Export own permitted routes / C1 parity expected / provider licenses/road restrictions |
| Rides, Routes, Events | Bounded trace ingestion / speed contests, fake meetups, trace stalking / distinguish plan from actual travel | Redact endpoints/delete traces / old-owner traces stay private / usage not remapped to new part | Private journal / no fabricated guidance or attendance / revoke sharing and organizer sessions | GPX/portable data subject to privacy / useful coordination over feed growth / event/route access and cultural rules |
| Notifications/Home engagement | Dedupe/digest backpressure / harassment or urgency spam / verify current factual reason | Cancel pending deleted events / audience recheck / invalidate obsolete action reminders | Local stale notice, no new truth / expire rather than send backlog / stop compromised campaigns | One-step mute/exit / retention from utility / timezone/consent/legal messaging rules |
| Billing/access | Idempotent provider events / forged purchases / reconcile receipts with appeal | Financial retention minimized / never transfers ownership / no mechanical effects | Cached commercial state not authority / explicit pending purchase / revoke compromised provider access | Cancellation/export without coercion / transparent value / currencies/store rules/taxes external |

Explicit architectural-principle check:

| Principle | Proposed test / decision |
|---|---|
| Modularity | Domain-owned commands/read DTOs; social/billing cannot write Health truth |
| Scalability | Bound histories/queues, indexed pagination, backpressure; observe demand before service split |
| Privacy | Default-private, minimized grant projections; pass transfer/delete/stalking cases |
| Security | Current server authorization; credential lifecycle and audit; no trust in client metadata |
| Offline support | Per-command replay and stale reads, not universal offline authority |
| Portability | User-controlled export and provider-neutral boundaries, no deliberate lock-in |
| API stability | Version wire contracts; shared API spec; additive compatibility where safe |
| Versioning | Distinguish source/profile/calculation/policy/schema and installation versions |
| Future migrations | New forward migrations only after approval; no editing applied migrations; explicit UNKNOWN backfill |
| Data ownership | Actor consent and legal rights separate from server stewardship and motorcycle continuity |
| Lifecycle correctness | Recheck owner epoch, deletion and installation generation at commit |
| Auditability | Attributed events/corrections and minimal reason logs, no secret/private-data dumping |
| Observability | Aggregate conflict, stale-read, queue, revocation/cleanup lag and unsupported-claim metrics; no raw locations/documents |
| Internationalization | Reason codes, RTL, locale formatting, translation completeness |
| Regionalization | Catalog/legal/map adapters, never market hacks in core identity |
| Feature flags | Disabled future features grant no hidden access; rollback preserves accepted core behavior |
| Backward compatibility | Legacy V9 consumers remain truthful; no silent V2 substitution or old-client authority bypass |

## 23. Feature dependency graph

```text
NOW: repository inventory + preservation + public research + proposal review
  └─ product/privacy/governance decisions (not approved by this document)
      ├─ exact saved configuration + authority contracts
      │    └─ installed generation / evidence lineage contracts
      │         └─ externally approved Health V2 prerequisites
      │              └─ deterministic actions → optional AI explanation
      ├─ command/epoch/conflict + local security contracts
      │    └─ reliable offline history → separately gated offline Passport/maps
      └─ visibility + revoke/delete/export + abuse operations
           ├─ private-to-public Profile/Passport projections
           │    └─ partner disclosure pilots
           └─ opt-in Friends/Groups/Clubs/Community
                └─ redacted Rides/Routes/Events
                     └─ privacy-reviewed Hotspots / nearby presence

Home/notifications consume eligible, permission-filtered facts from each branch.
Billing remains orthogonal to truth. Social/location never gates or feeds Health
as authority merely because it is popular or available.
```

Some foundations exist already (I05–I18); graph nodes mean reconcile/approve missing contracts, not rebuild them. Social/location planning does not reopen accepted Health work. No task or implementation callback was invoked.

## 24. What should be built now

**This document only.** Immediate schema, API, service, code, dependency, branch and new oracle work is **NOT_REQUIRED_NOW**: the current repository already provides identity, lifecycle, evidence, disclosure and partial sync primitives; outstanding work requires decisions and scoped validation before extending them.

Immediate review work: review the inventory, model, privacy/authority boundaries, research limits and exact conditional phases. Preserve the accepted baseline and inspect proposed next-step scope with the owner. Do not silently implement even a “tiny foundational primitive”; none was justified as necessary for this documentary deliverable.

No current product task is marked complete, reopened or authorized by this output.

## 25. What should NOT be built yet

Do not build Community, public Profiles, Friends, Groups, Clubs, Hotspots, live public tracking, full social graph, broad partner ingestion, offline verification/signing, new recommendation service or global microservices now. Do not redesign Home, replace branding, add engagement push, introduce speed/streak competition or turn sale pages into a marketplace.

Do not implement Health V2, modify definitions/parameters, add oracles/Health branches, generalize accepted repairs, close C33/U17/F1, infer approved evidence from OCR or fill catalog uncertainty with AI. Do not run tests/app/workflows, obtain credentials, acquire Health authority evidence or change integrations as part of this task.

## 26. Recommended product roadmap

Order is by dependency/risk, **not committed dates or approval**:

| Horizon | Outcome | Exit gate |
|---|---|---|
| Now — documentary foundation | This inventory/model reviewed | Motorcycle-centered scope and preservation accepted by product owner |
| Next — bounded correctness contracts | Saved-configuration, evidence-label, lifecycle/replay and offline boundaries clarified independently | Existing proposed work scoped; no unresolved Health permission inferred |
| Later — trustworthy daily utility | Honest change explanations, actionable gaps and reliable offline documentation | Authoritative eligibility, stale/privacy UX and notification policy approved |
| Later — disclosure/partner pilot | Narrow buyer/partner projection with revoke/delete behavior | Consent, external contracts, privacy/legal and operational readiness |
| Later — optional social coordination | Small useful private group/ride/event capability, not feed-first product | Abuse capacity, block/revoke, location minimization and portability |
| Not yet — high-risk expansion | Nearby presence/hotspots/global rollout/advanced wear or scoring | Separate explicit approval, qualified evidence and region-specific readiness |

Health approval may proceed on its own existing governance track; this roadmap neither accelerates nor substitutes for it. Success is usefulness and trust for actual motorcycles, not number of shipped subsystems.

## 27. Risks

Highest consequence risks: catalog family leakage into exact identity; old component evidence applied to a replacement; current V9 presented as approved V2; OCR labels interpreted as issuer-authenticated service; cached Health/QR treated as current after transfer/revocation; private prior-owner material crossing epochs; location reidentification from sparse aggregates; AI inventing mechanical priorities; commercial access mistaken for truth authority.

Execution risks: duplicate sync intent after lost acknowledgments; client clocks used as authority; deletion incomplete across bytes/caches/partners; replay promises incompatible with lawful deletion; provider outages concealed by plausible generated answers; moderation understaffing; premature microservices multiplying consistency boundaries; regional catalog/legal mismatch; “daily use” target pushing dark patterns.

Mitigation is the constrained dependency plan and stress matrix, not a claim these risks are already solved. No architectural proposal here requires abandoning motorcycle centrality. If future implementation makes social popularity, marketplace monetization or rider surveillance the organizing authority, **STOP: conflict with “RAHAL knows the motorcycle”** and seek review rather than implement.

## 28. Architectural decisions requiring future discussion

| Decision | Status / accountable decision type |
|---|---|
| Meaning/granularity of Configuration Family and permissible technical reuse | DISCUSSION_REQUIRED; qualified supporting evidence EXTERNAL_DEPENDENCY |
| Custom/tuned/modified OEM vocabulary, installation episode identity, paired assemblies | DISCUSSION_REQUIRED; fitment/mechanical judgments EXTERNAL_DEPENDENCY |
| Saved configuration versus legacy request context compatibility | DISCUSSION_REQUIRED; scoped API/client migration design |
| Evidence verification presentation and authorized issuer/process model | DISCUSSION_REQUIRED / EXTERNAL_DEPENDENCY; existing D03 gates unchanged |
| Historical replay versus deletion and transfer redaction | DISCUSSION_REQUIRED / EXTERNAL_DEPENDENCY for legal requirements |
| Co-ownership, delegated riders/workshops and business account scope | DISCUSSION_REQUIRED; no implied ownership from social relationship |
| Offline authorization windows, local encryption/key lifecycle and recovery | DISCUSSION_REQUIRED; security review before implementation |
| Location delay/coarseness/retention, home zones and aggregate release thresholds | DISCUSSION_REQUIRED / EXTERNAL_DEPENDENCY for privacy/legal validation |
| Public profile discoverability, age/abuse rules and moderator powers | DISCUSSION_REQUIRED; operational staffing required |
| Quiet notification policy, measurement and basic-truth access across plans | DISCUSSION_REQUIRED; dark patterns remain prohibited |
| Signature trust model and partner data-use/revocation obligations | EXTERNAL_DEPENDENCY plus DISCUSSION_REQUIRED; contract-only code is insufficient |
| Global launch order, catalog licensing, map providers and regional retention | DISCUSSION_REQUIRED / EXTERNAL_DEPENDENCY |

No policy choice in this document appoints an independent verifier, approves a source or changes Health acceptance.

## 29. Open questions

* Which existing proposed correctness task is the next separately authorized implementation, and what exact non-Health-changing acceptance contract bounds it?
* Which actual owner workflows fail often enough to justify offline command expansion? What is expected when local bytes are missing or an operation is permanently blocked?
* Can all current Passport/Health caches be safely reauthorized after same-account ownership changes, not only login changes? This needs later scoped validation, not assumption.
* Which minimal historic facts can legitimately survive transfer/deletion without revealing prior-owner identity or promising full replay?
* What constitutes an independently qualified service/inspection claim in each launch region, and who can review disputes/revocation?
* How should custom/tuned assemblies be represented before fitment evidence exists without implying danger or approval?
* Which basic-truth, uncertainty, export and correction paths must remain available when commercial access changes?
* Is a private group ride/event actually more useful to target owners than improved maintenance/history utility? Research, not engagement intuition, should decide.
* Which map sources allow offline distribution and which sparse-area/home inference attacks remain after coarsening?
* What is the viable abuse-response/incident staffing model before public/social launch?
* What evidence would falsify the differentiation/retention hypotheses in §§10–11,20?

These are review questions, not requests for credentials or permission to run production experiments.

## 30. Exact next implementation phases

**All phases after P0 are conditional proposals, not authorization.** Paths are candidate change surfaces only; no file in them is changed now. No schema/API/service is required for this document.

| Phase | Scope / candidate files | Dependencies and acceptance gate |
|---|---|---|
| P0 — now, complete documentary task | `docs/rahal-product-foundation-and-future-architecture.md` | Exactly 30 required sections, 23 final fields, valid local references, tracked baseline unchanged. Stop for review. |
| P1 — scoped contract decisions | Existing design surfaces: `docs/garage-foundation-baseline-decisions.md`, `docs/component-lifecycle.md`, `docs/ownership-transfer-privacy.md`; do not edit accepted Health documents as a shortcut | Product owner chooses one bounded next task. Define invariants, compatibility, error behavior and explicit implementation authorization. No accepted gate changed. |
| P2 — saved-configuration consumer correctness, only if separately approved | `artifacts/api-server/src/routes/maintenance.ts`, `routes/healthIntelligence.ts`, `artifacts/rahal/lib/healthPhase9.ts`, `lib/api-spec/openapi.yaml` and generated clients **only if contract requires** | Resolve stored configuration/request-context gap without inventing facts/formulas. Proposed later checks: exact market/variant mismatch, UNKNOWN, legacy bike, stale client. Existing accepted Health/oracles remain unchanged; stop if actual change would reopen them. |
| P3 — evidence authority and lifecycle/replay boundaries, separate approval | `artifacts/api-server/src/routes/aiReceipt.ts`, `lib/maintenanceCommand.ts`, `routes/components.ts`, `routes/ownership.ts`; `lib/db/src/schema/rahal.ts` and a **new forward migration only if approved necessity demonstrated** | No OCR→issuer authority promotion; generation/replacement/transfer/deletion cases explicit. New evidence authority depends on existing external/governance gates, not UI labels. Proposed later validation must separate current-compatible change from unauthorized Health V2. |
| P4 — offline/cache correctness and restrained daily utility | `lib/history-sync/src/index.ts`, `artifacts/rahal/lib/historySync.ts`, `context/HealthContext.tsx`, `context/PassportContext.tsx`, `app/(tabs)/index.tsx` | Approved command/cache/security/notification contracts; later lost-ack, conflict, account-switch, same-account transfer, tombstone and stale-state checks. No Home redesign or fresh offline Health invention. |
| P5 — controlled disclosure / narrow partner pilot | `artifacts/api-server/src/routes/passport.ts`, `routes/saleListing.ts`, `lib/passportDocumentSigning.ts`, `artifacts/rahal/lib/passportShare.ts`; API spec only if necessary | Legal/purpose contracts, expiry/revocation, no private evidence bleed, export/copy limitations, provider outage. Signing remains unimplemented until trust/key/renderer decisions and explicit approval. No marketplace expansion. |
| P6 — optional social/location pilot, not yet | Existing seams `artifacts/rahal/context/LocationContext.tsx`, `app/(tabs)/map.tsx`, `artifacts/api-server/src/routes/map.ts`, `lib/mapProviders.ts`; new social modules/tables **not prescribed now** | Motorcycle-first user need demonstrated; approved minimum social entity/policy, moderation staffing, stalking/deletion/transfer/compromise/offline gates from §22. No public live tracking by default. |
| P7 — regional expansion / any advanced Health integration, not yet | Regional localization/map/catalog adapters; Health file selection only through existing Health governance | Qualified evidence, legal/licensing review, backward compatibility and independently required approvals. This document cannot authorize V2 scoring, new oracles, Health branches or mechanical parameters. |

No phase runs here; later checks listed above are **acceptance plans**, not executed tests. Public-source research verifies only the bounded claims cited, not product performance. The only artifact is this document; no separate entity-map file was needed because §4 provides both hierarchy and classified matrix.

**Final decision fields — exact required names**

FOUNDATION_STATUS: DOCUMENTED_FOR_REVIEW; implementation NOT_REQUIRED_NOW.

ARCHITECTURE_STATUS: PROPOSED_MODULAR_MONOLITH; DISCUSSION_REQUIRED before implementation.

MOTORCYCLE_MODEL_STATUS: CORE_IMPLEMENTED_IN_SOURCE; future refinements DISCUSSION_REQUIRED.

MODIFIED_BIKE_STATUS: PARTIAL_LIFECYCLE_FOUNDATION_IMPLEMENTED; expanded model DISCUSSION_REQUIRED; fitment authority EXTERNAL_DEPENDENCY.

SOCIAL_FUTURE_STATUS: PROPOSED_ONLY; DISCUSSION_REQUIRED; implementation NOT_REQUIRED_NOW.

MAP_LOCATION_STATUS: MAP_AND_RIDE_FOUNDATION_IMPLEMENTED_IN_SOURCE; social location DISCUSSION_REQUIRED; licensing/privacy authority EXTERNAL_DEPENDENCY.

OFFLINE_STATUS: PARTIAL_SYNC_AND_CACHES_IMPLEMENTED_IN_SOURCE; complete offline authority NOT_ESTABLISHED; future policy DISCUSSION_REQUIRED.

ENGAGEMENT_MODEL_STATUS: VALUE_DRIVEN_HYPOTHESES_DOCUMENTED; efficacy NOT_VALIDATED; policy DISCUSSION_REQUIRED.

PRIVACY_STATUS: SOURCE_CONTROLS_INVENTORIED; future disclosure/retention DISCUSSION_REQUIRED; legal authority EXTERNAL_DEPENDENCY.

GLOBALIZATION_STATUS: EXISTING_LOCALE_FOUNDATION; regional rollout DISCUSSION_REQUIRED; catalog/legal/licensing EXTERNAL_DEPENDENCY.

HEALTH_INTEGRATION_STATUS: V9_SOURCE_UNCHANGED; V2_UNAUTHORIZED; A01_PLUS_SIX_ACCEPTED_PRESERVED; C33_PENDING; U17_PARTIAL; F1_OPEN; external gates EXTERNAL_DEPENDENCY; AUTHZ_NO.

COMPETITIVE_DIFFERENTIATION_STATUS: BOUNDED_PUBLIC_CLAIMS_VERIFIED; DEFENSIBILITY_HYPOTHESIS_ONLY; uniqueness NOT_ESTABLISHED; further validation EXTERNAL_DEPENDENCY.

CURRENT_IMPLEMENTATION_RECOMMENDATION: NOT_REQUIRED_NOW; documentation only; stop for review.

DO_NOW: Review this foundation, source inventory, hypotheses, preservation and conditional phases; no code/runtime/task changes.

DO_LATER: Separately authorize bounded correctness, offline, disclosure and optional social/location work after DISCUSSION_REQUIRED and EXTERNAL_DEPENDENCY gates.

DO_NOT_DO_YET: Health V2 implementation, speculative social/location expansion, marketplace core, signed/offline verification, UI redesign, new mechanical parameters, new oracles or dark-pattern engagement.

NEW_DATABASE_TABLES_REQUIRED_NOW: NOT_REQUIRED_NOW.

NEW_APIS_REQUIRED_NOW: NOT_REQUIRED_NOW.

NEW_SERVICES_REQUIRED_NOW: NOT_REQUIRED_NOW.

NEW_BRANCHES_REQUIRED_NOW: NOT_REQUIRED_NOW.

NEW_HEALTH_ORACLES: NO — zero; existing 47 unchanged.

HEALTH_DEFINITIONS_CHANGED: NO.

HEALTH_IMPLEMENTATION_AUTHORIZED: NO.