# Health V2 — internal product-policy adjudication

## 1. Scope

**DOCUMENTATION ONLY. PRODUCTION IMPLEMENTATION AUTHORIZATION: NO.**

This document exercises the Product choices delegated in `attached_assets/Pasted-MAX-RAHAL-PRODUCT-OWNER-DECISION-PACKAGE-INTERNAL-PRODU_1790899869170.txt`, read in full. It establishes desired behavior, not existing functionality, legal rights, security certification, scientific validity, verifier eligibility or provider guarantees. Completion of this documentary deliverable does not close the whole architecture or production gates.

The immutable authoring baseline is `770b9a8f30d9019b58439d897e46b491be40b645`, containing 1,459 tracked files. Only this new file is in scope. Earlier documents' smaller integrity inventories describe their own baselines.

Source conventions:

| Reference | Source and use |
|---|---|
| MR | [Master readiness study](health-v2-master-readiness-study.md), read in full: current/proposed distinctions, A–AF, especially public projections, entitlement access, deletion, scientific gates and latest findings in AB. |
| JC | [Permission/ownership resource contract](health-v2-permission-ownership-resource-contract-closure.md), read in full: 48 resources, metadata/content planes, nine draft contracts, original J01–J13. |
| RT | [Adversarial review](health-v2-permission-ownership-resource-contract-adversarial-review.md), read in full: unresolved authority, release, copy, offline and reader boundaries. Its findings use the separate RT-F namespace here. |
| JA | [Category-J policy/authority adjudication](health-v2-category-j-policy-authority-adjudication.md), read in full: 21 original decisions, 23 continuity families, seven-way deletion, eleven populations, latest-F/RT-F crosswalk. |
| D01 | [Catalog specification V2.2](health-v2-d01-catalog-authority-specification-v2-2.md), §§1–3,8–11: saved exact configuration, capability negotiation, prior-owner proof suppression, grouped linkability, original semantic replay and release boundaries. |
| D02 | [Component profile contract](health-v2-d02-component-profile-contract.md), §§5–12,25–29: versioned representation is not physical measurement, fitment or installation authority. |
| D03 | [Verification policy specification](health-v2-d03-verification-policy-specification.md), authority/claim, minimum evidence, privacy, transfer, reviewer separation and final-gate sections: file visibility, OCR and owner confirmation cannot confer independent verification. |
| D04 | [Causal boundary](health-v2-d04-causal-boundary.md), §§5–21,35: generations, causal independence and maintenance versus condition; retained events cannot establish causation. |
| D05 | [Sparse evidence eligibility](health-v2-d05-sparse-evidence-eligibility.md), §§7–23,36: missing, unknown, unsupported, stale and inaccessible are not healthy/zero; scientific public eligibility remains unresolved. |
| D06 | [Usage/environment/telemetry](health-v2-d06-usage-environment-telemetry.md), §§10–12,19–27: location minimization, device observations and pending work are not physical truth. |
| D07 | [Odometer authority](health-v2-d07-odometer-authority.md), §§9–12,17–20,27–30: application mileage, physical measurement and historical correction are distinct. |
| D08 | [Aggregation/calibration/model selection](health-v2-d08-aggregation-calibration-model-selection.md), §§6–8,12–22: research execution and confidence labels do not establish calibration, probability or a production winner. |
| D09 | [Manifest/privacy/replay closure](health-v2-d09-manifest-privacy-replay-closure.md), §§1–13,17–18: exact lawful inputs, stored result, replay and per-copy deletion remain separate. |
| D10 | [Compatibility/versioning closure](health-v2-d10-compatibility-versioning-closure.md), §§1–16,23: synthetic readers do not demonstrate shipped-client, generated-wire, public rendering or rollback safety. |
| D11 | [Final acceptance reconciliation](health-v2-d11-final-acceptance-and-decision-reconciliation.md), register, dependency/evidence map and final acceptance: whole gates remain OPEN/NOT_READY, notwithstanding later bounded engineering work. |

Status vocabulary for this adjudication is exactly **DECIDED — PRODUCT**, **OPEN — EXTERNAL REVIEW REQUIRED**, **OPEN — PRODUCT DEPENDENCY**, or **UNKNOWN**. The central register in §17 owns product decision IDs; tables in §§2–16 expand those decisions, not parallel approvals. External prerequisites do not turn an established product choice back into an undecided product preference. Conversely, a product decision cannot close an external prerequisite.

“Desired,” “shall” and “retain” below specify future product intent subject to lawful access, externally accepted controls and separate authorization. They neither promise current support nor authorize indefinite retention. Current garage locks, current ownership-history deletion blocker, local-first account clearing, existing public serializers, V9 and all runtime behavior remain unchanged.

## 2. Product principles

**P01 — DECIDED — PRODUCT.** Simple on the surface; deep underneath. Show ordinary task wording, a selected-data preview, audience/destination, meaningful status and a clear next action. Do not expose the whole authorization graph as dozens of unexplained switches.

| UX preset | Chosen product meaning | Not implied |
|---|---|---|
| PRIVATE | Default for personal resources; no optional sharing or cloud-AI use selected. Account-authorized private use only. | Device-only storage, no required system processing, legal consent to all uses, or secure storage certification. |
| SHARED | User explicitly selects a named audience or knowingly selects a bearer/public audience, approved sections and expiry. Static selection by default. | All present/future resources, attachment access, redelegation or provider egress. |
| LIMITED | A narrower selected task/resource/purpose/audience/destination with visible restrictions and expiry. | A vague weak form of security or hidden future membership. |
| OFF | Stop future optional purpose use and request revocation of its managed grants. | Delete all stored data, erase provider copies or recall recipient files. |

No dynamic expansion into future resources is selected for the initial product policy. Explicitly adding members or replacing selected versions requires a new scope preview/decision. Required operational processing is explained separately, not disguised as optional consent.

Permission, entitlement, factual truth and verification remain four separate questions. Ownership does not inherit former-owner personal rights. Unknown authority denies the dependent privileged use, without fabricating evidence or ordering a shutdown of unchanged V9. Revocation controls future managed release; already disclosed bytes may survive.

## 3. Purpose vocabulary

**P02 — DECIDED — PRODUCT.** Adopt these 18 documentary meanings. “Visible” means plain-language task explanation where relevant, not a mandatory raw-token toggle. Each purpose is internally distinct; none grants an action, another purpose, another recipient or resource rights. Backend purpose/action/resource combinations and wire representation still require reviewed contracts; these are not production API enums.

| Purpose | User-visible treatment | Internally distinct? | Bounded meaning; no implied right |
|---|---|---|---|
| DISPLAY | “View selected information” in access details | Yes | Human managed viewing; no sharing, analysis or persistent export. |
| MAINTENANCE | “Plan or record maintenance” | Yes | Scheduling/record task; no performed-work verification. |
| ANALYSIS | “Analyze selected records” | Yes | Declared comparable authorized inputs; no public release or diagnosis authority. |
| AI_ASSISTANT | “Use this context in the assistant” | Yes | Conversation context only; no domain-write authority. |
| AI_EXTRACTION | “Extract fields from this file” before processing | Yes | Candidate transcription; no authentication, acceptance or verification. |
| PROVIDER_PROCESSING | “Send these categories to this provider for this task” | Yes | Exact external destination and instructed processing; not unrestricted AI or reuse. |
| PASSPORT | “Create/share selected Passport sections” | Yes | Purpose-limited projection; not source files or SALE consent. |
| SALE | “Publish a sale listing” with contact preview | Yes | Active-sale selection; not continuing seller-contact use after sale. |
| PUBLIC_SHARING | Explicit “Anyone with this link” or public audience warning | Yes | Bounded knowingly public/bearer projection; not universal discovery. |
| WORKSHOP_SERVICE | “Share for this service task” | Yes | Scoped proposal/service collaboration; workshop role is not verifier mandate. |
| SUPPORT | Request-specific support explanation | Yes | Minimal diagnostic assistance; no operator private-file browse by default. |
| SECURITY_INCIDENT | Incident-specific notice where externally permitted | Yes | Named containment purpose; no self-declared emergency bypass. |
| BACKUP | Backup settings/status and recovery limitations | Yes | Restricted copy operation; no independent read or restore authority. |
| RESTORE | Explicit restore/revalidation status | Yes | Recover lawful subset after invalidations; no resurrected grants or deleted evidence. |
| BILLING | Payment/plan task and necessary-data explanation | Yes | Commercial processing only; no Health truth or evidence authority. |
| SYSTEM_OPERATIONS | Plain service/privacy explanation, not a broad consent switch | Yes | Enumerated necessary job mandate; never a wildcard permission. |
| PERSONAL_ARCHIVE | “Your archived records” with scope limitations | Yes | Separately lawful original-personal access; no current-bike control or permanent retention right. |
| OWNERSHIP_TRANSFER | Transfer preview showing continuity versus private exclusions | Yes | Participant acceptance and selected technical continuity; no private-data inheritance. |

## 4. Action vocabulary

**P03 — DECIDED — PRODUCT.** Approve these 12 documentary action boundaries. One scoped grant may enumerate multiple actions without twelve separate prompts; each action still needs its own applicable authorization decision.

| Action | User-visible treatment | Internally distinct? | Meaning; no implied action |
|---|---|---|---|
| discover | Usually implicit in an authorized list; no private existence hints | Yes | Learn existence only; not metadata/content. |
| read_metadata | “View summary/details” with selected field preview | Yes | Allowlisted fields; filenames, hashes and counts are not inherently safe. |
| read_content | “View” selected exact content/version | Yes | Managed JSON/file viewing; not durable export, share or linked attachment access. |
| create_pending | “Save draft / pending sync” | Yes | Local unaccepted intent; not canonical creation or successful submission. |
| submit | “Submit / save to account,” then actual outcome | Yes | Domain admission/commit; not verification. |
| bind_attachment | “Attach” with pending/accepted outcome | Yes | Bind eligible completed upload to exact authorized record/version; not service acceptance. |
| replace | “Replace,” preserving historical meaning | Yes | New authorized version; not silent historical overwrite or selector roll-forward. |
| delete | “Request deletion” and scoped progress | Yes | Scoped lifecycle operation; not revocation or all-copy purge by implication. |
| share | Explicit audience/sections/expiry preview | Yes | New purpose/audience release; not onward grant or source-file access. |
| derive | Plain task label such as “Analyze” | Yes | Authorized transformation with source dependencies; not sharing or new evidence authority. |
| egress_provider | Explicit cloud-send disclosure | Yes | Exact permitted content/destination/task intersection; not guaranteed provider deletion. |
| verify_claim | Only future qualified workflow; ordinary users see scoped claim status | Yes | Independent method/claim/subject/time mandate; never upload, owner confirmation or admin role. |

**READ does not imply DOWNLOAD:** `read_content` is managed viewing. Rendering necessarily sends content bytes to the viewer/device; it is not a claim that users never receive bytes. Product distinguishes that release from a deliberate persistent file/export/download operation with selected content, destination, copy warning and separate permission evaluation. The 12-action list has no dedicated download/export action. **PD02 — OPEN — PRODUCT DEPENDENCY:** settle that representation in a later reviewed product/security contract; do not invent a thirteenth production enum or silently use viewing as export authority. Until its contract is resolved, a future managed viewer must not expose an implicit unrestricted export route. Screenshots, browser saves, external cameras and copied rendered information cannot be guaranteed prevented or recalled.

The following non-implications are mandatory: DISPLAY does not imply SHARE; READ does not imply DOWNLOAD; DERIVE does not imply SHARE; AI_EXTRACTION does not imply VERIFY; UPLOAD does not imply ATTACHMENT ACCEPTED; SUBMIT does not imply VERIFIED. Upload completion, binding, domain receipt and claim verification each need their own honest outcome.

## 5. Passport product policy

**P04 — DECIDED — PRODUCT.** Passport is a private owner preview first, not an automatically published certificate. Normally show the viewer's authorized minimal bike identity/saved configuration, component and maintenance summaries, eligible technical history and an exact permitted Health result with limitations. A missing section says “Information unavailable for this view,” without revealing prior-owner evidence existence/counts.

| Question | Chosen behavior |
|---|---|
| Always private in the standard Passport projection | Raw receipts/photos/evidence, serials, VIN/plate details, private notes, expenses, routes/locations, personal narratives, prior-owner attribution/contact, AI conversations, manifests, source paths/hashes, credentials and permission/audit records. A separate reviewed content-sharing product would need independent rights; no attachment inclusion by Passport toggle. |
| What can be shared? | Explicit selection of the minimized technical projection in §10, separately assessed for audience and source rights. Preview exact released fields and authority wording; selecting a section does not include future fields. |
| What expires? | Recipient/bearer access and managed projection eligibility at the earliest applicable source permission, share expiry, revocation or issuing-epoch retirement. Expiry is visible before confirmation; no silently unlimited link and no duration chosen here. |
| After ownership transfer | Old managed Passport grants/links remain retired, even on same-account reacquisition. New owner needs new selected projection, lawful source rights and new locator; no old personal content follows. |
| After source deletion/redaction | Stop affected managed releases, including derivatives reproducing removed fields. Do not preserve a public snapshot as a bypass. Regenerate a reduced projection only under current independent rights and reviewed dependencies. |
| Stale Passport | Prominent “STALE — information as of …; last access check …” with section-level dates where mixed. Never imply that live bike fields made old Health current. Refresh is explicit; inability to refresh does not invent a result. |
| Historical snapshot | Yes, desired as a private, explicitly historical stored projection where lawful. Pin original version/as-of/limitations and mark “Historical — not current.” No automatic public historical archive. Current access still required; retention/replay rights are external, not granted by immutability. |
| Recipient Health display | Always include calculation version, original as-of, meaning, availability and limitations alongside the result; no optional hiding of caveats while retaining the score. No raw manifest or proof traversal. |
| Public coverage/confidence | Yes, only alongside a lawfully shared Health result, with the exact approved version-specific meaning and limitations; never standalone trust badges, inspection probabilities or certification. If scientific/public interpretation is not accepted, withhold the affected Health block rather than substitute guessed values or remove necessary caveats. |

Public coverage/confidence direction is decided; numerical meaning, eligibility, calibration and public interpretation remain **OPEN — EXTERNAL REVIEW REQUIRED** under D03/D05/D08. Stored-result display is not replay. D09 `STORED_RESULT` corresponds only to documentary stored-result-only viewing; REDACTED is not automatically `REPLAYABLE_WITH_REDACTION`, and unavailable replay can coexist with separately lawful result display. Final computational/wire mapping remains externally and technically blocked.

## 6. Public sharing product policy

**P05 — DECIDED — PRODUCT.** Default OFF for public disclosure, PRIVATE for underlying personal resources. Require an explicit audience choice, selected fields, meaningful expiry, source-rights checks and a “Recipients may save copies” warning. A publicly shareable summary does not make its sources public.

| Event | Desired managed behavior | User/recipient message |
|---|---|---|
| Explicit new share | Preview and issue only current eligible selected projection; no raw-source URLs or unselected contact | “These sections will be visible to this audience until the stated expiry.” |
| Revoke | Stop future managed release; cancel controllable pending release, report any indeterminate send honestly | Issuer: “Link revoked; saved copies may remain.” Recipient: nonrevealing “This link is unavailable.” |
| Motorcycle sold/transferred | Retire old issuing scope, invalidate managed caches and prevent reacquisition revival | No former seller contact or old link renewal; new owner issues a new share if eligible. |
| Account deletion request blocked | Do not falsely claim account or all links deleted; show actual separately acknowledged link-revocation status | A request is not completed deletion. User may separately request access reduction. |
| Account deletion accepted | Retire affected account-issued links; no public historical exception selected | “Access removed” separately from per-copy erasure status. |
| Source/right loss or expiry | Withhold affected projection until a separately eligible reduced version exists; no stale public fallback | Uniform unavailable response, no source-existence oracle. |

Current epoch/expiry guards already protect old managed shares in inspected source; this is not a claim that they currently survive transfer. Newly composed shares over retained legacy fields, release races, JSON/HTML parity and short bearer-locator logging remain implementation/security blockers (JA S06/S07/S12/S18). Revocation cannot recall bytes already handed to transport, screenshots, exports or recipient storage.

## 7. Sale product policy

**P06 — DECIDED — PRODUCT.** Sale is a separate purpose from Passport/public sharing. An explicit sell action does not grant the seller rights over previous-owner private material.

| Sale state | Public projection/contact | Owner experience and transitions |
|---|---|---|
| ACTIVE | Selected minimized listing only with current issuing scope, rights and unexpired consent; contact requires separate explicit seller selection | May edit through reviewed commands or choose SOLD/REVOKED; expiry moves to EXPIRED. No verification inferred from document visibility. |
| SOLD | No managed public historical listing or contact; generic unavailable response to recipients | Private lawful historical status “Sold” may remain for the seller. No active-sale requests or reactivation of this locator. Transfer also retires the epoch. |
| EXPIRED | No new managed public release, no contact | Show “Expired” privately. Renew only by a fresh current-rights decision and new link, not silent extension of an old grant. |
| REVOKED | No new managed public release, no contact | Show “Revoked” privately. A later sale requires a fresh listing/share decision and locator, not resurrection. |

DRAFT/ARCHIVED, where existing source uses them, grant no public disclosure. SOLD may occur before a transfer; that still ends active-sale disclosure. Expiry/revoke/source loss wins over an otherwise ACTIVE display. Saved third-party listings/contact copies may persist; no erasure guarantee. This intentionally chooses no public SOLD archive, whereas existing source can serve current-epoch SOLD subsets without contact. No code changes follow.

## 8. Billing policy

**P07 — DECIDED — PRODUCT.** Retain a baseline managed read path and portable export of the user's own lawfully accessible existing facts, regardless of downgrade, expiry or payment failure. Include original labels/versions/as-of/limitations; do not require renewing a plan merely to retrieve those records. This is a desired product decision, not an implemented guarantee or legal archive right. Prior-owner private records, revoked source rights, erased data and incompatible semantics are not unlocked by this baseline.

**Common policy for every one of the 50 cells below:**

1. Existing lawful records/results stay readable and eligible for baseline portable export; paid advanced views may lock, but not the factual baseline. No deletion, hidden reinterpretation or unfavorable recalculation solely because payment stops.
2. Storage use beyond the effective tier is visibly **over-quota**. Preserve existing data; allow baseline read/export, access reduction and deletion requests. Block new capacity-increasing writes until quota is resolved; no forced purge or invented grace/retention period. Pending unsent work is not discarded or falsely acknowledged.
3. New in-tier ordinary writes still require source/epoch/action rights and capacity. New advanced analyses, AI, scanner runs, premium Passport convenience and new advanced report generation require verified effective entitlement. Existing outputs are not locked merely because their creator stopped paying.
4. Offline: no new paid authority or allowance renewal from a cached plan. Read only an otherwise permitted compatible cached subset under §11, mark stale, keep eligible local work pending. Server uncertainty means “Requires connection to check allowance,” not “payment confirmed.” No offline cloud AI, new sharing, canonical acceptance or V2 recalculation.
5. Existing public links continue under their original source/audience/epoch/expiry rules despite downgrade alone. Billing never extends, revives or creates a link. Sale/transfer/revoke/deletion still ends access. Tier-based convenience may lock for new issuance, not retroactively change a recipient's facts.
6. Existing lawfully accessible generated reports remain readable and downloadable with their original limitations even if above the new tier/storage allowance. New advanced report runs and premium export formatting/bulk automation are entitlement-gated. Baseline portable own-fact export is not a premium convenience.
7. Portable export is a fresh authorized persistent release under §4, never a backdoor to underlying evidence or inaccessible historical inputs. Existing attachments can be included only if the user has the independent content/export right. Archived AI/report reproductions still depend on source rights.

Cell codes specify the remaining dimension, and **inherit all seven rules**, including offline, links, reports, retained data, export and over-quota behavior. `B` = baseline facts/read/export retained, ordinary eligible writes at effective tier; `Q` = existing bytes retained/read/export with over-quota growth block; `X` = baseline portable export retained, premium formats gated; `P` = existing lawful Passport view retained, new premium convenience gated; `L` = existing eligible links continue, new optional premium sharing convenience gated; `A` = existing lawful outputs retained/read/export, new advanced runs gated; `R` = existing reports remain downloadable, new advanced runs gated. No code permits rights expansion.

| Transition | Health | History | Evidence | Storage | Export | Passport | Public sharing | AI | Smart Scanner | Reports |
|---|---|---|---|---|---|---|---|---|---|---|
| Pro → Plus | B; new advanced views/runs Plus-gated | B | B; attachments Q | Q at Plus | X at Plus | P at Plus | L at Plus | A at Plus | A at Plus | R at Plus |
| Plus → Free | B; no paid advanced runs | B | B; attachments Q | Q at Free | X at Free | P at Free | L at Free | A at Free | A at Free | R at Free |
| Subscription expires | B; effective Free after confirmed expiry | B at Free | B; attachments Q | Q at Free | X at Free | P at Free | L at Free | A at Free | A at Free | R at Free |
| Payment fails | B; no failure-based truth change | B | B; attachments Q | Q at verified effective tier | X at effective tier | P at effective tier | L at effective tier | A at effective tier | A at effective tier | R at effective tier |
| Payment restored | B; no forced favorable recalculation | B | B; attachments Q re-evaluated | Q against restored tier, not automatically cleared | X after verified restoration | P after verified restoration | L; no retired-link revival | A after verified restoration | A after verified restoration | R after verified restoration |

Payment failure policy is concrete: a failed renewal does not cancel an already verified paid-through interval early; no new unverified paid extension or product-invented grace is granted. At the confirmed end, use Free. If commercial state is indeterminate, preserve baseline access, block new dependent paid consumption and reconcile before retries. Verified restoration restores only currently entitled features/capacity; lost/revoked rights and retired epochs do not return.

**PD01 — OPEN — PRODUCT DEPENDENCY:** exact FREE/PLUS/PRO prices, feature catalog, numeric allowances, storage quotas and premium convenience packaging are not selected. This does not reopen baseline read/export, no-payment-deletion, no invented grace or advanced-new-run gating. Commercial source-event semantics, ordered/idempotent restoration and lawful financial retention remain externally dependent. MR U and JA S16 document existing garage locks/grace inconsistencies; the desired baseline needs a later scoped design, not a claim that today's app already offers it.

## 9. Free/Plus/Pro truth isolation

**P08 — DECIDED — PRODUCT.**

| Tier | Factual truth | Verification authority/evidence weight | Historical meaning |
|---|---|---|---|
| FREE | SAME FACTUAL TRUTH | Same qualified requirements and same weights for the same eligible inputs/version | Same original facts, uncertainty and corrections |
| PLUS | SAME FACTUAL TRUTH | Same qualified requirements and same weights for the same eligible inputs/version | Same original facts, uncertainty and corrections |
| PRO | SAME FACTUAL TRUTH | Same qualified requirements and same weights for the same eligible inputs/version | Same original facts, uncertainty and corrections |

Permitted differences: capacity, analysis depth, report generation, AI/scanner usage, storage, Passport convenience, premium export formats and advanced views. Pro is a desired product tier, not proof of an existing complete tier contract.

Never sell better Health truth, higher verification authority, stronger evidence weight or more trustworthy history. Additional separately authorized analysis may expose more detail, not turn the same missing evidence into certainty. Future Health model inputs must not include subscription tier. A downgrade does not change calculation version, score, confidence, coverage, source authority or replay feasibility; if access or source availability separately changes, explain that actual cause without rewriting the prior result.

## 10. Technical continuity product policy

**P09 — DECIDED — PRODUCT.** Product wants a minimal technical continuity view, not transfer of source ownership. `SHOW` means a technical-projection candidate Product wants shown **only after** exact source rights, audience, grouped-linkability, origin/version and applicable authority constraints are satisfied. It is not a grant, current behavior, public default or legal conclusion. Until required review succeeds, withhold dependent fields.

`HIDE` means exclude by default, including metadata/derivatives that disclose the same private information. `SHARED ONLY` needs explicit independently valid source/audience scope; `LIMITED` permits only an approved minimized subset; `USER REQUEST` would offer a request without an entitlement or existence oracle. No request guarantees release. All rows below carry **REQUIRES PRIVACY/LEGAL REVIEW**, including individually technical fields and their combinations.

The first 19 rows are the requested categories; four additional JA field families preserve source coverage.

| Category | Product default | Product boundary | Status | External condition |
|---|---|---|---|---|
| Identity | SHOW | Minimal application/bike identity, not public VIN/plate or authenticated physical identity | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Configuration | SHOW | Exact saved catalog tuple/version; no private assignment proof or inferred historical configuration | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Component type | SHOW | Recorded type/slot, not verified installation | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Generation | SHOW | Technical replacement lineage, no personal actor linkage | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Install date | SHOW | Recorded event date at approved granularity, not physical attestation | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Service type | SHOW | Bounded technical category, not free-text narrative | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Service date | SHOW | Recorded date with precision/claim limitations | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Mileage | SHOW | Value/as-of/authority label, no route or physical-odometer inference | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Approved technical history | SHOW | Minimized events/corrections/generations, not inherited proof or attribution; “approved” requires actual applicable approval | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Health result | SHOW | Exact separately lawful historical result, version/as-of/limitations; no manifest or recomputation right | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Receipts | HIDE | Bytes, OCR, sensitive name/hash/issuer/payment details excluded | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Photos | HIDE | Includes thumbnails, EXIF, faces/background and inferred locations | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Private notes | HIDE | No transfer via history/AI summary | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Expense amounts | HIDE | Financial facts are not assumed necessary technical continuity | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Locations | HIDE | Includes routes, precise/approximate places and inferred routines | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Personal narratives | HIDE | No free-text incident/service story inheritance | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Seller contact | HIDE | Separate active-sale opt-in only; never transfer asset | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Owner attribution | HIDE | Names, IDs and indirect identification; history order does not require public identity | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| AI conversations | HIDE | Messages, titles, context and reproduced source content remain personal | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Serial numbers | HIDE | Component purchase/ownership does not inherit original private serial proof | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Provider/business identity | LIMITED | Independently public business identity only where the private bike/customer association is separately permitted; sole-trader identity remains sensitive | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Health limitations | SHOW | Required with permitted result, using nonrevealing unavailable-input wording | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |
| Damage category | LIMITED | Minimized reported category, not diagnosis; no narrative, attachment or person | DECIDED — PRODUCT | REQUIRES PRIVACY/LEGAL REVIEW |

No former-owner private raw proof, serial, attribution, operation hash, evidence link or manifest inherits a transfer grant. A source-dependent positive verification label cannot survive merely because a row survived (D03). Private personal archive eligibility for the original owner is separate and externally unresolved, not a perpetual right chosen here. Dates+mileage+provider, ownership counts, rare parts, section presence, hashes and repeated queries need combined-linkability review. A permitted field in an owner continuity view is not automatically permitted publicly.

## 11. Offline UX policy

**P10 — DECIDED — PRODUCT.** Select minimized cached-summary viewing plus local pending capture as the desired future offline experience, conditional on approved device/local-scope controls. Do not select general private-file offline access or full local Health calculation. No security lease duration, revocation SLA, clock trust or encryption guarantee is chosen.

| Label | Exact user-facing meaning |
|---|---|
| OFFLINE | Device has no usable connection; local actions listed below may be available, not server acceptance. |
| PENDING SYNC | Work saved locally, not accepted by the server; may still conflict or be rejected. |
| STALE | Last saved view, with original as-of and last successful access check; not current authority. |
| ONLINE VERIFIED | “Access/status checked online at …”; checks permission/epoch/status, **not** physical bike, service, evidence, ownership proof or Health certification. Always show this qualification, not a bare verified badge. |
| REQUIRES CONNECTION | This action needs an online check/acceptance; no silent local substitute. |
| CONFLICT | Recorded intent differs from current accepted context; user review required, no latest-wins rewrite. |
| LOCKED | Managed access currently denied or required authority cannot be established; not deleted. |
| UNAVAILABLE | The requested representation/input/capability cannot be supplied; not proof of false/zero/healthy. |

| Scenario | What user sees | Exactly allowed versus held/denied |
|---|---|---|
| Offline | OFFLINE plus STALE/as-of for permitted cached summary | Untrusted QR parsing, local lock/logout and access reduction; reviewed minimized cached summaries and local notes/photos/ride intent only under valid local scope. No approved lease/control means protected reads LOCKED. |
| Stale | STALE with dates; refresh action | Historical cached summary only while independently eligible. No “current” relabel or automatic lease extension. |
| Ownership changed | LOCKED — access changed; affected intent CONFLICT | Apply invalidations before any reconnect release/submission. Quarantine authored old-epoch work; no E1→E3 retagging. A disconnected device cannot know a new transfer instantly. |
| Permission revoked | LOCKED when known; show access removal, not wipe | Stop affected managed access/new egress. Offline residual exposure depends on external lease policy; cannot promise immediate recall. |
| Subscription expired | Baseline retained view under §8; paid action LOCKED or REQUIRES CONNECTION if unknown | Preserve own facts/pending work; no new unverified advanced consumption. Source permission and local lease still independently required. |
| Sync pending | PENDING SYNC, explicit not-yet-accepted status; conflict if returned | Keep original operation/epoch/revision, no duplicate submit after timeout; reconcile exact receipt online. Attachment upload is not attachment acceptance. |
| Server unreachable | UNAVAILABLE for server action, retained permitted view STALE, queue PENDING SYNC | Distinguish service failure from no connection and from access denial; offer retry/status lookup, never false success. |
| QR cannot verify online | REQUIRES CONNECTION; “Code read; current access/status not checked” | Parse only; permitted cache remains STALE. No ONLINE VERIFIED, trusted issuer or current ownership claim from parse/signature alone. |
| Health cannot recalculate locally | UNAVAILABLE for recalculation; saved permitted result STALE | Display exact historical compatible result if independently eligible. No guessed score, V9→V2 fallback or new local Health run. |

All new public/Passport grants, provider egress, uploads/binding, accepted sync, transfers, permission changes, billing confirmation, admin privileged acts and account-deletion acceptance require online authority. OS camera/location permission is not cloud-purpose consent. Reboot/clock rollback/restore or uncertain key/frontier continuity cannot extend a lease; require reviewed online renewal. Device replacement recovers only evidenced lawful server/backup data, never promised unbacked local work.

## 12. Account deletion UX

**P11 — DECIDED — PRODUCT.** Desired future flow: authenticated request/preflight, honest durable status, explicit handling of unsynced work, then scoped accepted lifecycle and per-copy progress. Do not irreversibly erase pending local work merely because the user pressed “request deletion” or because the server timed out.

Before irreversible local discard, show unsynced work and choices: cancel/defer deletion and sync if still authorized; obtain a lawful local/portable copy if available; or explicitly confirm loss. Lock sensitive access separately from destruction. Do not upload queued private work during an accepted deletion. Blocked/failed/indeterminate requests must not silently destroy pending work or claim recoverability from a nonexistent backup.

This is desired UX only. Current mobile local-first clearing and the server's **any historical ownership** deletion blocker are unchanged. Transfer alone does not remove that blocker. No new sequencing, recovery channel or blocker repeal is implemented/authorized.

| State | Required user meaning and action |
|---|---|
| REQUESTED | Request recorded or local request awaiting server, explicitly distinguish which; not accepted deletion. Show pending-work warning/status reference if actually issued. |
| BLOCKED | No accepted deletion. Explain applicable restriction without sensitive details; historical ownership can still block after transfer. Offer review/support, not a guaranteed “transfer fixes it.” |
| PENDING | Accepted named scope is processing; local, canonical, storage/provider/backup/device stages separately visible where authorized. |
| PARTIALLY_COMPLETE | Some named populations completed, others retained/restricted/pending/failed/unknown. Show precise scope and next action. |
| COMPLETE | Only “Complete for [named population/version/action scope]” backed by evidence. Never global “all data deleted” while any copy is unknown or retained. |
| FAILED | Named operation failed; show whether acceptance or any partial cleanup occurred. Safe retry/status reconciliation, not duplicate destructive intent. |
| REQUIRES_REVIEW | Rights, holds, historical continuity, unresolved outcome or technical exception requires the appropriate remit. Do not invent legal reasons or a completion date. |

Seven independent questions remain separate: identity closure, personal erasure, technical continuity, historical integrity, evidence bytes, financial retention and restricted audit. Product selects visible request/progress/partial-state handling, not their lawful retention answers.

| Population/domain | Desired handling and honest limits |
|---|---|
| Account identity/credentials | Accepted closure revokes managed identity/delegations; identity erasure separately evidenced. Recovery/status access needs reviewed authority; new account cannot revive old grants. |
| Personal information | Request scoped removal/redaction of direct and indirect identifiers, notes, routes, locations, photos, expense narratives and attribution; no eternal PII hidden in technical rows. |
| Motorcycle technical continuity | Preserve only independently lawful minimized §10 projection if approved; account deletion is not motorcycle deletion. No inferred approval to keep all original rows. |
| Historical events | Preserve lawful meaning/order/corrections with honest redaction/unavailability; do not rebuild erased personal payload. |
| Evidence | Separate DB references, metadata, bytes, object generations and claim/attestation availability; inaccessible proof does not mean event false. No resurrected source for replay. |
| Health results/manifests | Lawful original result may be stored-result-only; otherwise unavailable. Inputs/semantic pins and replay rights separate. No reinterpretation of V9 or fabrication from hashes. |
| Passport/public/Sale/QR | Retire affected managed grants on accepted closure; request status is not revoke acknowledgement. Disclosed projections/QR images remain recipient copies. |
| AI conversations/input/output | Personal, no transfer/new owner context. Remove/restrict under reviewed scope; reproduced source text inherits dependencies. Provider request/response copies separate. |
| Financial records | Separate restricted financial lifecycle and lawful own-record export/status; no chosen period or financial-duty justification for bike-wide retention. |
| Security/audit/permission records | Minimal restricted evidence/denial frontier under reviewed rules; not raw proof dumps or unlimited operator access. |
| Backups/replicas/CDN/server buffers/logs | Inventory by copy/version; report pending/unknown/retained restriction. Restore must apply invalidations before serve, not resurrect content. |
| Provider copies | Deletion requested/confirmed only at externally evidenced copy scope; local permission deletion is not provider deletion. |
| Device/cache/local DB/pending queues/uploads | Per-device lock/purge acknowledgement; unreachable devices UNKNOWN. Explain unbacked-work loss, backup limits and orphan/staged-object status. |
| Recipient/export/browser/clipboard/screenshots | Already disclosed or unknown copies; no remote recall/global erasure claim. Registry absence is not evidence of absence. |

JA's eleven populations are all represented here, with Health/Passport/AI explicitly separated for product clarity. Retention periods, lawful bases/holds, original-personal archive rights, restore safety and provider/device completion remain **OPEN — EXTERNAL REVIEW REQUIRED**. Scoped COMPLETE must not conceal overall partial/unknown state.

## 13. Admin Center boundary

**P12 — DECIDED — PRODUCT.** Expose operational tasks, not a motorcycle-truth editor. Every category needs independent operation-specific authority; these are product ceilings, not permissions granted to current ADMIN accounts.

| Category | Desired operator read | Desired permitted task ceiling | Explicit prohibition |
|---|---|---|---|
| Catalog | Minimal catalog publication/validation/conflict status | Stage, preview, submit reviewed catalog changes; separate qualified authority review | Publish physical/OEM authority by admin label or alter saved historical semantics |
| Subscriptions | Minimum commercial status/events | Reconcile verified events and review supported billing requests | Fabricate payment confirmation or change Health |
| Entitlements | Effective feature/capacity and source-event status | Scoped correction through approved commercial policy/audit | Grant source-data rights or verification weight |
| Users | Minimal account operational status | Scoped support/account-state actions under mandate | Impersonate owner, browse all private resources or transfer as owner |
| Operational health | Service/queue/error metrics, minimized diagnostics | Reviewed operational remediation | Treat infrastructure health as bike Health editing |
| Audit | Restricted opaque decision references/outcomes | Read/export only within independent audit scope | Edit evidence history, dump raw prompts/files/tokens |
| Support | User-selected issue and minimal diagnostic view | Request explicit scoped support access; revoke that access | Default private content or unlimited archive browsing |
| Security incidents | Incident-specific minimum status | Separately mandated containment/revoke/lock actions | Universal emergency data access or fact rewriting |
| Content moderation if ever needed | Only reported content within reviewed moderation scope | Hide/restrict offending managed publication, preserve lawful review status | Scan all private evidence/AI conversations or decide service truth |
| Data lifecycle status | Named-copy deletion/retention/retry status | Scoped retry/escalation under reviewed lifecycle mandate | Global “deleted” confirmation from a worker result or override holds |

No product UI offers **“Edit Health Score,” “Make this verified,” “Approve this receipt,” or “Change ownership history.”** A future independently established authority workflow, if ever authorized, is separate and claim/operation-specific; it is not an admin toggle added by this policy. Admin cannot overwrite past score, verification or ownership history.

Break-glass is not a default product feature. Any future exceptional access requires externally accepted responder/approver eligibility, step-up, necessary resource/action/purpose/incident scope, explicit expiry, separation, durable audit and post-event review; notifications and renewal also require review. Missing mandate or required audit means deny. No offline break-glass, self-approved “security purpose,” generic grant issuer, onward sharing or verification right.

## 14. Provider disclosure UX

**P13 — DECIDED — PRODUCT.** Before cloud AI, show exactly the selected categories that may leave the device: for example selected image/audio content, extracted text, chosen service/Health summaries and necessary request metadata. State local versus cloud processing, named provider/task and material limitations. No hidden previous-owner content, whole-garage context or automatic cloud fallback from a local-only choice.

After user approval, retain a readable scope summary: resource selection, task/purpose, provider/destination at a meaningful level, time and status. Internal binding still needs exact provider/tenant/model/version/route/subprocessors/region as relevant; do not expose secrets. A material destination/task expansion needs a fresh decision. Source rights, user grant, provider capability and provider retention are independent.

| Status | Evidence required and permitted wording |
|---|---|
| SENT | RAHAL has evidence of the named handoff/send boundary. “Sent for [task]”; not proof of provider receipt, processing or success unless separately acknowledged. |
| PROCESSING | Actual provider/job acknowledgement supports processing. Do not infer from a spinner or mere elapsed time. |
| RESPONSE_RECEIVED | Response received for the exact request; candidate/answer only, not verified truth or proof retained copies are gone. |
| PROVIDER_STATUS_UNKNOWN | Handoff/receipt/processing outcome indeterminate, including timeout where send cannot be established. Explain possible disclosure, reconcile before resend; never “provider received nothing.” |
| DELETION_REQUESTED | Actual deletion request dispatched for stated copy scope; local revoke alone does not qualify. |
| DELETION_CONFIRMED | Authentic external acknowledgement for exact covered copies/actions, interpreted under confirmed provider capability; disclose exclusions/unknown populations. No global deletion claim. |
| DELETION_UNKNOWN | Provider completion/coverage cannot be established, including timeout, unsupported deletion or unresolved failure. Show known failure separately in detail; do not convert it to success. |

If a timeout occurs **after a known handoff**, keep the known SENT event and show current provider outcome PROVIDER_STATUS_UNKNOWN. If the send itself is indeterminate, do not invent SENT. Processing and deletion are separate status dimensions; a received response does not settle retention.

Never display “Deleting permission deleted provider data.” Stop future managed egress upon revocation and offer copy-specific request/progress where genuinely supported. Actual routing, training/reuse, retention, logs, backups, cancellation, subprocessors and deletion acknowledgements remain **OPEN — EXTERNAL REVIEW REQUIRED**; deployed facts remain **UNKNOWN** until evidenced.

## 15. Unknown/incompatible UX

**P14 — DECIDED — PRODUCT.** Communicate uncertainty calmly and precisely. Preserve lawful historical display separately from unsupported actions. Never turn UNKNOWN into FALSE, HEALTHY, ZERO, VERIFIED or CURRENT.

| Scenario | User sees | Desired restricted behavior / next action |
|---|---|---|
| Unknown origin | “Origin not established; use is limited.” Authorized owner detail only | No inferred owner/epoch from current assignment/timestamp; withhold dependent cross-owner/replay/authority use, request independently reviewable provenance. |
| Unsupported Health version | “This Health result needs a supported viewer.” | No latest/V9 fallback or comparison; exact compatible reader only if approved, otherwise unavailable. |
| Incompatible cache | “Saved view cannot be used; reconnect to refresh.” | Quarantine incompatible view, preserve separate pending work; never relabel cache as supported. |
| Missing historical input | “Original inputs are incomplete.” | Lawful original result may remain with version/as-of; no current profile/catalog/mileage substitution. |
| Replay unavailable | “This saved result cannot be reproduced from available authorized inputs.” | Display and computation rights separate; no claim stored result is false or exact replay succeeded. |
| Redacted evidence | “Some information is unavailable in this view.” | Authorized detail may state redaction; unauthorized/public view must not reveal hidden existence. No reconstruction or automatic full-replay badge. |
| Provider copy unavailable | “Provider copy cannot be retrieved; deletion status may be unknown.” | No promised recovery or inference of erasure; use only separately lawful known data. |
| Old client | “Update required for this feature.” | Disable affected unsupported feature, not all safe independent functions; no unknown-enum coercion or silent V2 interpretation. |
| Offline stale projection | “Saved information as of …; current access/status not checked.” | Only independently allowed cached subset; no fresh verification/currentness, refresh when available. |

Wire/version semantics and actual coverage of V9, future readers, old/new clients, Passport, AI, Sale, mobile cache, OpenAPI, Zod and generated client remain J13/F04/D10 blockers. History/admin/website and public JSON/HTML must also preserve meaning. Product UX does not prove their implementation.

## 16. User trust wording

**P15 — DECIDED — PRODUCT.** Use scoped verbs and evidence-qualified outcomes. Explain uncertainty without alleging fraud, danger or wellness from missing data. State what was checked, by whom/what qualified process if established, when and within which limitations.

| Never say on the stated basis | Prefer |
|---|---|
| “Verified” because a file is visible | “Document provided” or “Owner-recorded”; independent verification status separate |
| “Secure” because access is scoped | “Access limited to the selected audience”; actual security claims require evidence |
| “Deleted” while provider/device copies are unknown | “Removed from [evidenced scope]; other copy status unknown/pending” |
| “Current” for a stale projection | “Saved as of …; last access/status check …” |
| “Offline verified” without current online checks | “Read offline; current status not checked” |
| “AI confirmed” as truth | “AI-extracted candidate” / “AI explanation; review the source” |
| “Health certified” | “Versioned Health interpretation with stated limitations; not a physical inspection” |
| “Ownership proven” by QR alone | “Code read” or “Current access/status checked online”; no legal/physical ownership proof |

Do not replace an owner-recorded label with a falsely reassuring badge on public HTML, report export or an AI summary. Scope and caveats travel with every permitted representation. Errors are explicit but unauthorized users receive nonrevealing unavailable responses, not identifying denial details.

## 17. Product decisions

This is the sole product-decision register. The delegated Product authority establishes these preferences without signatures, named approvers or external sign-off. Detailed rows in prior sections inherit the referenced decision status. Original J03/J10/J12 no longer remain open as broad product questions; only their named dependencies remain open.

| ID | Original decision(s) | Decided product direction / authoritative expansion | Status | What this does not close |
|---|---|---|---|---|
| P01 | J03/J10, Product portions of J02 | Four small UX presets, static selected scope, private default (§2) | DECIDED — PRODUCT | Grantor/delegation/security eligibility |
| P02 | J03 | 18 separate purpose meanings and task-facing disclosure (§3) | DECIDED — PRODUCT | Purpose/action/resource enforcement matrix and wire design |
| P03 | J03 | 12 action boundaries, managed read versus persistent export (§4) | DECIDED — PRODUCT | Export representation PD02, independent action rights |
| P04 | J10 | Private Passport, version/as-of/limits, historical private snapshots, conditional public coverage/confidence (§5) | DECIDED — PRODUCT | Scientific meaning, source rights, lawful retention/replay |
| P05 | J10 | Public opt-in, source-dependent revocation, no automatic survival (§6) | DECIDED — PRODUCT | Serialized release, bearer and privacy controls |
| P06 | J10 | ACTIVE/SOLD/EXPIRED/REVOKED; no public SOLD archive/contact (§7) | DECIDED — PRODUCT | Seller/contact rights, authority and source policies |
| P07 | J12 | Own-fact retained read/portable export; 5×10 matrix; no unverified grace, no plan-triggered deletion (§8) | DECIDED — PRODUCT | PD01/PD02 and lawful access, billing/release controls |
| P08 | J12 | FREE/PLUS/PRO same factual truth, authority/weights/history (§9) | DECIDED — PRODUCT | Scientific validity or plan-specific prices/allowances |
| P09 | J01 Product portion | 19 requested plus four source continuity categories (§10) | DECIDED — PRODUCT | Original rights, legal continuity and combined linkability |
| P10 | J04 Product portion | Bounded summary/pending offline promise, nine scenarios/eight labels (§11) | DECIDED — PRODUCT | Lease duration, device/key/time/restore and sync security |
| P11 | J05 Product portion | Seven honest deletion states, pending-work loss choice, all populations (§12) | DECIDED — PRODUCT | Legal retention, blocker removal, device/provider erasure |
| P12 | J11 Product portion | Ten operational admin categories, no truth/history editor (§13) | DECIDED — PRODUCT | Real mandates, break-glass eligibility and authorization |
| P13 | J06 Product portion | Pre-send categories/scope and seven evidence-qualified provider statuses (§14) | DECIDED — PRODUCT | Actual provider terms, routing/copies/deletion |
| P14 | J13 Product portion | Nine uncertainty/incompatibility experiences, no coercion (§15) | DECIDED — PRODUCT | Historical origin and released-reader compatibility |
| P15 | J01/J03/J10/J13; F02/F03 | Honest wording and authority separation (§16) | DECIDED — PRODUCT | Qualified verifier/claim/public interpretation evidence |
| P16 | J12 prospective package; all runtime gates | One readiness-review next gate only, no automatic implementation (§20) | DECIDED — PRODUCT | Scope authorization, external acceptance or runtime release |
| PD01 | J12 remaining packaging | Exact tier feature map/prices/allowances/quotas; not needed to decide truth/read/export invariants | OPEN — PRODUCT DEPENDENCY | No invented commercial values |
| PD02 | J03/J12 export representation | Exact persistent-export permission representation with security/contract review; no implicit `read_content` export or production enum | OPEN — PRODUCT DEPENDENCY | Baseline portable-export intent remains decided |

No unspecified Product signature is required to pretend these choices are still open. Future changed requirements need an explicit revision; external authorities may reject an intended use, which blocks that use rather than silently manufacturing approval.

## 18. External decisions retained OPEN

The following preserves all 21 original JA decision identities. Product-only progress is mapped, not substituted for external closure. Remits are required capabilities, not appointed people or fabricated signatures.

| Original ID | Product disposition | Residual status | Evidence/remit still required |
|---|---|---|---|
| J01 | P09 selected continuity; no inherited private rights | OPEN — EXTERNAL REVIEW REQUIRED | Privacy/legal exact fields, original-personal rights, third parties, grouped linkability and permitted audiences |
| J02 | P01 scope UX only | OPEN — EXTERNAL REVIEW REQUIRED | Security/privacy rightful grantors, parent chain, redelegation, bearer audiences and issuer mandates |
| J03 | P01–P03 meanings decided; PD02 remains | OPEN — EXTERNAL REVIEW REQUIRED | Security/privacy admissible combinations, rights and enforcement semantics; no unreviewed enums |
| J04 | P10 promise decided | OPEN — EXTERNAL REVIEW REQUIRED | Security accepted exposure/lease maximum, trusted time/reboot/clone assumptions; no duration selected |
| J05 | P11 UX decided | OPEN — EXTERNAL REVIEW REQUIRED | Privacy/legal seven independent lifecycle questions, periods/holds, derivative/copy rights and replay sufficiency |
| J06 | P13 UX decided | OPEN — EXTERNAL REVIEW REQUIRED | Actual provider/account routing, tenant/model/region/subprocessors, retention/training, cancel/delete coverage; privacy/security processing review |
| J07 | No race guarantee asserted | OPEN — EXTERNAL REVIEW REQUIRED | Security/API/storage admission/commit/release serialization, multi-source payload, transport cancellation and durable audit |
| J08 | P10/P11 user expectations only | OPEN — EXTERNAL REVIEW REQUIRED | Real device encryption/keys/keystore/backups/logout/restore/clone/late-response evidence |
| J09 | P10 pending/invalidations expectations only | OPEN — EXTERNAL REVIEW REQUIRED | Security/API/mobile dual epochs, immutable operation/hash, grant/policy revisions, causal/base revision, receipt and tombstone frontier |
| J10 | P04–P06 affirmative lifecycle decided | OPEN — EXTERNAL REVIEW REQUIRED | Privacy/legal public/recipient/source rights; Security release/issuer/bearer; Science public Health/evidence meaning |
| J11 | P12 admin ceiling decided | OPEN — EXTERNAL REVIEW REQUIRED | Independently scoped normal/security/break-glass mandates, step-up, separation, expiry and audit acceptance |
| J12 | P07/P08 affirmative transition policy decided; PD01/PD02 remain | OPEN — EXTERNAL REVIEW REQUIRED | Commercial event/reconciliation evidence, financial retention/legal source rights, secure retained-read/export implementation |
| J13 | P14 UX decided | UNKNOWN | Actual original lineage and supported released readers; provenance/release remits must evidence compatibility, no current-owner inference |
| F01 | P09 private/technical split | OPEN — EXTERNAL REVIEW REQUIRED | Prior-owner resource rights and all-reader release coverage; real transfer cleanup not universal authorization |
| F02 | P04/P06/P15 honest public labels | OPEN — EXTERNAL REVIEW REQUIRED | Scientific/evidence authority for public verification semantics; file visibility is not attestation |
| F03 | P03/P13/P15 extraction/owner/verification separation | OPEN — EXTERNAL REVIEW REQUIRED | D03 claim authority and legacy producer/reader interpretation; no V9 rewrite |
| F04 | P14 exact compatible presentation | UNKNOWN | Actual shipped binaries/wire/cache/rollback across all participating readers, D10 |
| F05 | P04/P11/P14 result versus replay UX | OPEN — EXTERNAL REVIEW REQUIRED | D09 lawful pins/resolver, retained semantic artifacts and independent scientific redacted sufficiency |
| F06 | P10 old intent quarantine | OPEN — EXTERNAL REVIEW REQUIRED | Security epoch/grant/receipt-release/invalidation/rollback protocol and released-device evidence |
| F07 | P10/P11 no false offline/erase promise | OPEN — EXTERNAL REVIEW REQUIRED | Security actual local key/vault/backup/device protection; AsyncStorage partition is not encryption |
| F08 | P11 staged truthful deletion choice | OPEN — EXTERNAL REVIEW REQUIRED | Privacy/legal population rules plus actual blocked/timeout/accepted cleanup/device/provider outcomes |

Latest F01–F08 are MR AB / JA latest findings, **not** RT's same-numbered findings. Latest F03 does not assert new OCR currently receives document weighting in V9: the described writer uses `owner_recorded`, and V9 reads verification. F02 public metadata label risk is not a claim that Passport emits private receipt bytes.

| Retained RT namespace | Original residual scope | Latest-F dependencies / J carrier |
|---|---|---|
| RT-F01 | Technical metadata and original retention/linkability | F01/F05/F08; J01/J05/J10 |
| RT-F02 | Grantor/delegation/destination and vocabulary | F01/F02/F03/F06; J02/J03/J06/J11 |
| RT-F03 | Serialized commit/release, multi-source/transport fence | F01/F04/F05/F06; J07/J09/J10 |
| RT-F04 | Offline lease/time/key/disconnection exposure | F06/F07/F08; J04/J08/J09 |
| RT-F05 | Derivative/source invalidation in AI, snapshots, receipts and restore | F01/F02/F04/F05/F08; J05/J06/J07/J10 |
| RT-F06 | Seven independent account deletion questions | F01/F05/F08; J01/J05/J12 |
| RT-F07 | Legacy/wire/restore/tombstone durability and released binaries | F01/F04/F05/F06/F07/F08; J08/J09/J13 |
| RT-F08 | Conditional transfer-code inheritance, locator secret and replay vocabulary | F01/F04/F05; J01/J02/J05/J13 |

All RT residuals retain their external/technical scope; Product choices clarify desired behavior without claiming enforcement or final wire semantics. D01–D11 whole gates remain OPEN; D11 remains NOT_READY. Later internal engineering passes do not supply manufacturer authority, physical methods, real field calibration/held-out validation, lawful source retention, production compatibility or final acceptance. Deployed provider/device/copy/security facts and original missing provenance remain UNKNOWN.

## 19. Capability impact

Each row has **product direction established**, not implementation authority. Planning below means documentary scoping/acceptance criteria only; none permits executable prototypes, tests or runtime changes. All sixteen implementation answers are blocked under this task.

| Capability | Product direction established? | External blocker? | Implementation blocker? | Planning eligibility |
|---|---|---|---|---|
| Health V2 | Yes — P08/P09/P14/P15, versioned honest truth | D01–D11 physical/authority/scientific/privacy acceptance | Yes — lawful pins, eligibility/model, exact readers, no activation | Dependency map only; not a formula/persistence package |
| Passport | Yes — P04 private/selected/versioned | J01/J02/J05/J07/J10/J13, F02/F04 | Yes — source/epoch/version/release and snapshot invalidation | Projection/acceptance scope only |
| QR | Yes — P04/P05/P10/P15 parse versus status | Issuer/key/security/audience/current-status evidence | Yes — trusted origin, resolver and truthful offline distinctions | Trust-dimension scope only |
| AI | Yes — P02/P03/P13, minimal explicit egress | J01/J02/J06/J07, provider/privacy; authority for claims | Yes — filtered inputs, destination, copy/dependency/version controls | Disclosure/egress dependency inventory only |
| Smart Scanner | Yes — P03/P10/P13/P15 candidates only | Provider/device/privacy, D03 methods; actual extraction performance | Yes — capture/pending/submit/verification separation | Candidate-flow scope only |
| Offline | Yes — P10 summary/pending, no general private-file promise | J04/J08 Security exposure/key/time/device evidence | Yes — local protection, leases, stale-state/frontier and recovery | Bounded UX/control criteria only |
| Sync | Yes — P10 immutable pending intent, no resurrection | J07–J09/J13, released clients/security | Yes — dual epochs/revisions/causal receipts/invalidation/restore | Protocol criteria only, no rewrite |
| Maintenance | Yes — P02/P03/P09/P15 claims not verified acts | D01/D03/D04/D07 and source rights | Yes — exact saved context/generation/claim/source boundaries | Owner-claim versus act scope only |
| Ownership | Yes — P05/P06/P09 private non-inheritance | J01/J02/J05/J07/J09/J13 privacy/security | Yes — all-reader original-resource rights, epoch invalidation | Field/reader scope only |
| Storage | Yes — P03/P07/P11 viewing/export/copy separation | J01/J02/J05–J08 rights/provider/security | Yes — object generation, bind, release and copy evidence | Candidate retained-own-read/export dependency slice only |
| Account deletion | Yes — P11 honest stages and pending-work choice | Seven legal questions, provider/device/backup review | Yes — blocker unchanged, local-first loss, durable scoped receipt | Desired flow/criteria only; no blocker removal |
| Billing | Yes — P07/P08 baseline access/truth isolation | Financial/commercial event evidence and source rights | Yes — garage locks, grace reconciliation, PD01/PD02 | Candidate retained-own-read/export slice readiness review |
| Public sharing | Yes — P05 default off/explicit/revoke | Audience/linkability/issuer/release and public interpretation | Yes — per-field rights, derivatives, JSON/HTML and bearer diagnostics | No survival implementation; documentary scope only |
| Sale | Yes — P06 lifecycle, no public SOLD archive | Seller/contact/source rights; D03 public authority | Yes — existing SOLD behavior differs, shared composer/release checks | Lifecycle/acceptance scope only |
| Admin | Yes — P12 operations not truth | Security/privacy mandates and exceptional-access review | Yes — scopes, approval separation, durable audit | Operational ceiling only; no privilege expansion |
| Website | Yes — P04–P06/P14/P15 honest public presentation | Public privacy/security/scientific meanings | Yes — actual reader/rendering/version/release parity | Public wording/reader criteria only |

## 20. Implementation prerequisites

**P16 — DECIDED — PRODUCT.** The **one next gate** is a **readiness review of one bounded prospective package: retained baseline read and portable export of the user's own already-existing, lawfully accessible records after entitlement loss**. This is selection of a dependency slice for review, not a new independent adversarial review round or permission to implement it.

Why this slice: P07/P08 now settle the central product choice; MR U/JA S16 identify concrete current garage-lock/grace obstacles. It can be assessed without selecting a new Health formula, creating V2 records, changing ownership, or deciding public historical survival. It is still blocked if source rights/export/release evidence is absent. Do not substitute a global permission engine or a full billing rewrite.

Review inputs and exit criteria for that single gate:

- Name an accountable prospective package owner/remits and exact participating existing readers/resources; no invented appointment here. Bound it to the same user's own evidenced original records, not current-bike joins over prior-owner resources. Unknown origin remains excluded.
- Reuse P07's baseline regardless of quota and preserve all current source-rights/epoch/privacy guards. Explicitly exclude new advanced analyses, new Health versions, new sharing, transfer changes, retention schedules, physical verification and deletion-block removal.
- Settle PD02's persistent-export permission representation before any route design; document lawful source/content/export entitlement and recipient-copy warning. Export cannot mean `read_content` silently grants unrestricted bytes.
- Obtain scoped Privacy/Legal disposition for original-user access/export and necessary retained representations, and Security disposition for authentication, exact version/source selection, release fencing, audit and export copies. Existing permission is not proof of lawful indefinite retention.
- Inventory the commercial event state used for confirmed expiry, failed renewal and restoration; retain baseline access under uncertainty and require authoritative paid-state reconciliation for new paid operations. No invented quota/prices needed for baseline; affected premium packaging still needs PD01.
- Define acceptance oracles in prose: downgrade/expiry/failure/restoration, over-quota reads, pending work, revoked source, foreign/prior-owner/unknown-origin denial, export of exact labels/as-of, report download, timeout/receipt recovery, old clients and late/revoked release. These are not tests added or executed.
- Decide at that gate whether authentic dependencies are sufficient to request a separately bounded implementation authorization. Missing remit/evidence yields a scoped evidence request, not a claim of readiness. No automatic implementation even if the readiness review is favorable.

Cross-cutting prerequisites remain: current grantor/grantee/action/purpose/destination/version/expiry must be known; admission, commit and actual irreversible release separately fenced; multi-source payload consistency proven; account-clear and ownership epochs distinct; source/redaction/parent-grant invalidations durable; device restores cannot rewind tombstones. Wire/API/generated validators, actual released clients and rollback need separately authorized validation. Health V2 additionally requires every applicable D01–D11 gate and independent scientific acceptance. None is satisfied by this authoring.

## 21. Explicit exclusions

Only `docs/health-v2-product-policy-adjudication.md` may be added. No existing file, including memory or source documents, is edited. No runtime/test/schema/migration/API/UI/permission enforcement/grant table, ownership, storage, AI, Passport, QR, Billing, Sync, Offline or Health V9 change; no Health V2 activation. No provider operations, deployed data queries, secret inspection, app run/restart, workflow/log inspection, build or application tests. No legal periods, security lease durations, verifier roster, scientific weights/thresholds, prices/quotas or provider guarantees invented.

Integrity procedure compares SHA256 of **all 1,459 tracked working files** to their blobs at immutable baseline `770b9a8f30d9019b58439d897e46b491be40b645`, not just a moving HEAD or a changed-files list. The five frozen V9 paths are included: `artifacts/api-server/src/lib/healthEngine.ts`, `artifacts/api-server/src/lib/healthEngine.test.ts`, `artifacts/api-server/src/routes/healthIntelligence.ts`, `artifacts/rahal/context/HealthContext.tsx`, `artifacts/rahal/lib/healthPhase9.ts`.

Structural authoring checks cover exactly 22 consecutively numbered requested sections; 18 purposes; 12 actions; five billing transitions × ten capability cells with seven common attributes/rules; three truth-isolated tiers; 19 requested continuity rows plus four JA families; eight offline labels and nine scenarios; seven deletion states; ten admin categories; seven provider statuses; nine unknown scenarios; 16 decided product IDs plus two named product dependencies; 21 original decision dispositions; eight RT crosswalk rows; 16 capability rows; table widths and exact final labels. These checks are documentation/integrity evidence only, not product/security/legal/scientific acceptance or a task-completion claim.

Observed authoring validation: HEAD matches the immutable baseline; SHA256 comparison of every one of its 1,459 tracked files found zero mismatches, including all five frozen V9 paths. Git status shows only this new document. Structural checks confirmed the stated table counts, the 5×10 billing matrix, 22 ordered headings, consistent table widths and final-label order. No application test, security review or independent approval is claimed.

Final handoff checks separately confirmed all 1,459 baseline files byte-identical, exactly 22 ordered sections and consistent Markdown table widths. A development `/api/healthz` screenshot attempt received connection refused; application availability was not verified. No workflow was started or changed for this documentary task.

## 22. Final status

RAHAL PRODUCT POLICY ADJUDICATION

DECIDED: P01–P16 — DECIDED — PRODUCT. J03 vocabulary, J10 Passport/public/Sale lifecycle, J12 retained own-fact read/export and feature-only transitions; Product portions of J01/J04/J05/J06/J11/J13, trust wording and one bounded next gate.
OPEN — PRODUCT: PD01 exact tier packaging/prices/allowances/quotas; PD02 reviewed persistent-export permission representation. These do not reopen the decided product direction.
OPEN — EXTERNAL: Original rights/linkability/retention and seven deletion questions; grantor/security/release/device/sync/break-glass; provider/commercial facts; independent evidence/scientific interpretation; applicable D01–D11 and retained latest-F/RT residuals.
UNKNOWN: Actual missing original provenance, deployed reader/device/key/backup/copy/provider outcomes and distributed-release guarantees not independently evidenced.

PRODUCT DIRECTION NOW ESTABLISHED: Private by default; deliberate scoped sharing; historical not current; no public SOLD archive; same factual truth across FREE/PLUS/PRO; retain lawful own-record baseline read/portable export; gate new advanced runs, not truth; honest offline/deletion/provider/unknown states.

RUNTIME CAPABILITIES STILL BLOCKED: All sixteen §19 capabilities' dependent changes, including permission enforcement, protected release/export, public lifecycle, provider egress, ownership/deletion/offline/sync/admin changes and every Health V2 activation path.

WHAT CAN ENTER IMPLEMENTATION PLANNING: Documentary readiness scoping and acceptance criteria for the single prospective retained-own-record read/portable-export package in §20; not executable work or automatic implementation authorization.

WHAT STILL REQUIRES EXTERNAL EVIDENCE: Scoped legal/privacy source and export rights; actual commercial-state evidence; Security release/identity/copy controls for that slice, plus every broader capability's applicable provider/device/authority/scientific/compatibility gates before its own authorization.

PRODUCTION IMPLEMENTATION AUTHORIZATION:
NO

ONE NEXT GATE: Readiness review of the single bounded prospective retained baseline own-record read/portable-export package after entitlement loss, against §20's dependency slice; request missing scoped evidence if necessary, never automatically implement.

DO NOT IMPLEMENT: Runtime, tests, schemas, migrations, APIs, permission enforcement, storage, ownership, AI, Passport, QR, Billing, Sync, Offline, Admin, website/UI, V9 changes or Health V2 activation under this document.