# Category J — policy and authority adjudication

**DOCUMENTATION ONLY. PRODUCTION IMPLEMENTATION AUTHORIZATION: NO.**

Baseline: clean `dff9129f67b370d8b1fe4bf1c75bd9f75a5aeb6d`; 1,458 tracked SHA256 entries supplied in `/tmp/category-j-adjudication-baseline.json`. Governing instruction: `attached_assets/Pasted-MAX-RAHAL-CATEGORY-J-POLICY-AUTHORITY-ADJUDICATION-J01-_1790898837817.txt`, read completely. This is a structured disposition, not a signature, approval, independent review round, implementation package or completion of the architecture audit.

## 1. Authority, evidence and scope conventions

CURRENT means source-observed, not deployment-tested. PROPOSED ALLOW means **conditional future allowance only**, requiring the applicable policy decisions, evidence and separate implementation authorization. DENY is a documentary safety constraint/default for a future design, not a claim of enforcement today. OPEN means a decision is unresolved; UNKNOWN means evidence is not established. No person is appointed by naming a remit. No product, legal, security, scientific or provider sign-off was supplied or obtained.

The user-constrained separations are decided **as documentary constraints**, not classified as APPROVED PRODUCT POLICY: ownership does not inherit previous-owner private rights; access does not establish evidence authority; metadata permission does not grant bytes; paid features do not change facts; source deletion cannot be bypassed through a derivative; current owner/configuration cannot manufacture historical origin. Actual affirmative policy remains unresolved. In particular, no J01–J13 or F01–F08 row has an approved-policy classification.

The single master register in §4 is authoritative for decisions. Supporting tables expand its cells, not competing decision registers. `M[J01, PROPOSED POLICY]` means the named cell of that register, including the explicitly referenced expansion section. REVIEW TYPE contains **exactly one primary classification** from brief §2. Other required reviewers are dependencies, not additional primary classifications. A required review is not evidence that the relevant institution has accepted the remit.

Primary vocabulary, with no implied equivalence: APPROVED PRODUCT POLICY; REQUIRES PRODUCT DECISION; REQUIRES PRIVACY/LEGAL REVIEW; REQUIRES SECURITY REVIEW; REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW; REQUIRES EXTERNAL PROVIDER CONFIRMATION; TECHNICAL UNKNOWN; OPEN; BLOCKED. Unused labels are not silently assigned to rows.

## 2. Source-grounded research

### Documentary sources

`MR` = [master readiness study](health-v2-master-readiness-study.md), particularly A, E–K, M–Z, AB and AD–AF. `JC` = [permission/ownership resource contract](health-v2-permission-ownership-resource-contract-closure.md), read in full; especially §§2–24 and J01–J13 in §25. `RT` = [independent adversarial disposition](health-v2-permission-ownership-resource-contract-adversarial-review.md), §§1–31; its conclusion remains NO. The earlier Master Architecture & Cross-Domain Contract Review is a **supplied review conclusion**, as JC §1 and RT §2 state; no separate repository artifact or approval is invented.

Relevant gate research below is normative/evidence-boundary reading, not adoption of historical test counts as present acceptance:

| Gate and document under `docs/` | Relevant boundary and adjudication dependency |
|---|---|
| D01 — `health-v2-d01-catalog-authority-specification-v2-2.md` §§1–3 | Exact configuration, prior-epoch proof suppression and grouped linkability; supported catalog data is not authority or new executable behavior. J01/J13/F01/F04. |
| D02 — `health-v2-d02-component-profile-contract.md` §§5–7 and authority boundaries | Representable profile pins are not calibrated/measurable physical methods. J01/F05 cannot declare retained technical data scientifically sufficient. |
| D03 — `health-v2-d03-verification-policy-specification.md` authority/authentication, claim and approval sections | Issuer authentication, qualified claim/method/subject/time and independent approval are distinct from a document, workshop membership or consent. J02/J11/F02/F03. |
| D04 — `health-v2-d04-causal-boundary.md` §§6–20,35 | Incident, finding, rule, generation and causal independence are separate; no supported physical relationship follows from history preservation. J01/F05. |
| D05 — `health-v2-d05-sparse-evidence-eligibility.md` §§8–23,36 | Unknown, unavailable, conflict and ineligibility are not healthy/zero; private evidence withheld is not negative evidence. J01/J10/F05. |
| D06 — `health-v2-d06-usage-environment-telemetry.md` §§10–12,19,26–27 | GPS privacy, device/source attribution and pending offline context; telemetry does not prove mechanical condition. J01/J04/J08/J09. |
| D07 — `health-v2-d07-odometer-authority.md` §§9–12,17,19,27–29 | Application mileage differs from authenticated physical/as-of measurement and approved correction. J01/J09/F05/F06. |
| D08 — `health-v2-d08-aggregation-calibration-model-selection.md` §§6–8,12–21 | Software candidate framework is not calibration, model selection or independent field validation. F02/F03/F05 and every future Health claim. |
| D09 — `health-v2-d09-manifest-privacy-replay-closure.md` §§2–10,17–18 | Exact pins, lawful resolver, display, replay sufficiency and per-copy deletion are independent; simulation production boundary denies. J01/J05/J06/J07/F05/F08. |
| D10 — `health-v2-d10-compatibility-versioning-closure.md` mixed-reader, schema-layer, rollback and §§19–23 boundaries | Internal fixtures do not prove shipped binaries/generated production compatibility. J13/F04/F06/F07. |
| D11 — `health-v2-d11-final-acceptance-and-decision-reconciliation.md` §§2,13–25 | Whole gates remain OPEN/NOT_READY; later bounded code does not retroactively satisfy final acceptance. All future V2 capabilities. |

D01–D11 remain whole-gate OPEN. D11 final reconciliation and historical D11 scale/numerical acceptance are not interchangeable closures. No new external-provider evidence was acquired: repository code and earlier standards citations do not establish deployed tenant, contracts, regions, deletion, legal duties or physical authority.

### Actual affected source readers

In this table only, `routes/` and `lib/` prefix `artifacts/api-server/src/`. Symbols/ranges refer to the unchanged baseline. Direct inspection retains the guards that exist; it does not describe every deployed client or claim exploitation.

| Ref / reader | Source inspected and current fact | Dependency |
|---|---|---|
| S01 Garage | `routes/garage.ts:849–853`, accessible-bike helper: generic resources selected by motorcycle after current-owner access; full retained rows can contain private references. | F01/J01/J02 |
| S02 Storage | `routes/storage.ts:75–112`: documents/receipt/part-photo joins authorize via current bike owner, not original resource epoch or document `isPrivate`; active-primary/legacy-image supersession is a real separate guard. Streaming follows transaction. | F01/J07 |
| S03 Maintenance | `routes/maintenance.ts:58–134,295–406`, `lib/maintenanceCommand.ts:112–132`: saved configuration is already used, commands check owner/revision; new OCR-confirmed record has `verification: "owner_recorded"` despite DOCUMENT_VERIFIED provenance. | F03/J13 |
| S04 History | `routes/history.ts:88–226,230–302`: composed maintenance cost/notes, part notes, document metadata and attachment paths; component redaction is not universal legacy-resource privacy. | F01/F03/F05 |
| S05 Health | `routes/healthIntelligence.ts:24–30,103–160,167–254,302–339`: V9 provenance consumes **verification**; fingerprint/epoch exist, exact V9 lookup differs from newest persisted readers. Not a lawful pinned-input manifest. | F03/F04/F05 |
| S06 Passport | `routes/passport.ts:202–267,316–365,471–507`: consent/selection/expiry/current-epoch resolver; metadata documents, empty photos, no private byte URLs; composition mixes live facts with persisted Health. | J10/F01/F02/F04 |
| S07 Sale | `routes/saleListing.ts:158–174,321–371`: nonprivate selected document metadata labelled DOCUMENT_VERIFIED without independent attestation; SOLD clears/hides contact; ACTIVE/SOLD resolver still requires current epoch and expiry. | F02/J10 |
| S08 AI | `routes/ai.ts:127–263` `userContext`: excludes maintenance notes/receipt URLs, nonprivate document filter, current-epoch Health; retained ride/part/history selection still bike-owner based and Health lacks calculation version in context. `routes/aiReceipt.ts:30–48,189–222` explicitly sends image bytes, then separate proposal commit. `routes/aiMedia.ts` voice/vision and `lib/openAiProvider.ts` are provider boundaries, not grant proof. | J06/J07/F01/F03/F04 |
| S09 Admin | `routes/admin.ts:35–87,347–377,529–553`: active database ADMIN principal, not client role; best-effort denied audit; infrastructure health is not a Health-score editor. | J11 |
| S10 Mobile cache | `artifacts/rahal/context/HealthContext.tsx:66–100` and identity-generation handling; `context/PassportContext.tsx:187–213` under the same mobile root: AsyncStorage account partition/generation and token stripping, not full grant/epoch lease/vault evidence. | J04/J08/F07 |
| S11 Sync | `routes/sync.ts:181–246,541–576`: receipt/hash, owner locks, clearEpoch, revisions/tombstones; saved-receipt branch precedes ordinary mutation checks. `lib/history-sync/src/index.ts` outbox identities/coalescing do not supply universal ownership/grant revision bindings. | J09/F06 |
| S12 Public viewer | Passport `publicPassport` and Sale `publicSale` JSON/HTML; transaction then response, current-epoch checks but no proven serialized all-source release fence. `artifacts/rahal/server/serve.js` serves/redirects public routes, not a separately evidenced website permission model. | J07/J10/F04 |
| S13 QR | `artifacts/rahal/lib/passportShare.ts:19–46`: HTTPS syntax accepts arbitrary host, locator copied to clipboard. `lib/passportDocumentSigning.ts` is contract-only, not deployed issuer trust. | J02/J10/J13 |
| S14 Account deletion | `routes/account.ts:510–540`: **any** ownership history row blocks account deletion, not just CURRENT. `artifacts/rahal/app/account.tsx:291–306`: local clear precedes remote delete. `lib/privateObjectCleanup.ts:120–190`: live-reference block/retry/TERMINAL or named-object completion, not all-copy erasure. | J05/F08 |
| S15 Ownership support | `routes/ownership.ts:408–541`: epoch rotation, Sale archive, component serial/source/attribution redaction and removed evidence links, sync sanitization; retained legacy resources remain. Component current assignment is not immutable original-resource origin. | J01/J09/J13/F01 |
| S16 Billing support | `routes/billing.ts:57–66,296–361`; `lib/garageAccess.ts:46–132`: verified commercial events and garage locks; grace-status discrepancy, no shown factual mutation. Pro transition policy not established. | J12 |
| S17 Generated/wire support | `lib/api-spec/openapi.yaml:3431–3436,4605–4613`; `lib/api-zod/src/generated/api.ts:702–705,7486`; `lib/api-client-react/src/generated/api.schemas.ts:2416,4511`: clearEpoch and literal 9.0.0, not the future dual-epoch/grant contract. | J09/J13/F04 |
| S18 Local/copy/diagnostic support | `artifacts/rahal/lib/accountStorage.ts:65–115,385–403`: pending rides intentionally preserved in some cleanup. `artifacts/api-server/src/app.ts:115–137`: query and long-token sanitization does not cover short RPS locator paths. | J05/J08/J10/F07/F08 |

The public-label defect is distinct from raw-byte publication. The new-OCR ambiguity is **not** a demonstrated V9 document-weight exploit: S03 records owner_recorded; S05 reads verification. Legacy imported labels and other projection interpretations still need F03 disposition. Transfer has real privacy cleanup; old managed Passport/Sale shares already fail retired-epoch resolution. A newly issued share over retained legacy fields is a separate risk.

## 3. Namespace crosswalk — no findings discarded

**F01–F08 in this document are the latest brief §17 / MR AB findings.** The adversarial report's different F IDs are always written `RT-F01` … `RT-F08`. This is a many-to-many dependency crosswalk, not renaming or closure. All eight RT findings remain unresolved in their original scope even where they have no one-to-one latest F equivalent.

| Source namespace / retained finding | Latest requested finding dependencies | J decisions carrying residual issue | Unresolved evidence, including material not in the latest F title |
|---|---|---|---|
| RT-F01 technical metadata/original retention | F01, F05, F08 | J01,J05,J10 | Exact fields, grouped linkability, original personal archive eligibility; neither “technical” nor reduced attribution proves lawful. |
| RT-F02 grantor/delegation/destination | F01,F02,F03,F06 | J02,J03,J06,J11 | Authority chain, upstream invalidation, audience/purpose/action/destination eligibility; verification independently D03. |
| RT-F03 serialized release/commit fence | F01,F04,F05,F06 | J07,J09,J10 | Multi-source snapshot ordering, object generation and buffered disclosure, audit durability; no second-read substitute. |
| RT-F04 lease/time/key/disconnection | F06,F07,F08 | J04,J08,J09 | Exposure window, trusted-time continuity, clone/restore/device proof and disconnected revoke limits. |
| RT-F05 derivative/source invalidation | F01,F02,F04,F05,F08 | J05,J06,J07,J10 | AI answer, public snapshot, saved receipt, backup dependency closure; source deletion cannot launder bytes through output. |
| RT-F06 seven-way deletion split | F01,F05,F08 | J01,J05,J12 | Identity, personal, technical, history, evidence, financial, audit policy; no instruction to remove blocker. |
| RT-F07 legacy/wire/restore/tombstones | F01,F04,F05,F06,F07,F08 | J08,J09,J13 | Released binaries, unknown original epochs, anti-rollback frontier and tombstone survival; duration unresolved. |
| RT-F08 transfer-code/replay/inheritance ambiguity | F01,F04,F05 | J01,J02,J05,J13 | Conditional g/O/a/N, locator-secret plane, provider capability versus right, exact replay state mapping, nine contracts' specialized semantics remain unapproved. |

Conversely, latest F02 and F03 are grounded in MR AB and S03/S05/S07, not substitutions for RT-F02 and RT-F03. Additional MR risks (provider copies, bearer logs, entitlement grace, admin scopes, QR trust) remain in J06/J10/J12/J11 and S18 rather than disappearing because the master has exactly 21 rows.

## 4. Single master decision/disposition register

All ALLOWED cells below are conditional future ceilings, **not authorization today**. Common gate `G`: accountable policy decisions with scope/effective revision; all applicable legal/privacy/security/provider/scientific dependencies evidenced; reviewed concrete contract and acceptance oracle; **separate bounded implementation authorization**, then separately authorized implementation/testing and release acceptance. This document supplies none of that sign-off. Design here means documentary design only (§22).

| ID | SOURCE | QUESTION | CURRENT FACT | PROPOSED POLICY | ALLOWED | DENIED | OPEN | ACCOUNTABLE REMIT | DEPENDENCIES | EVIDENCE REQUIRED | REVIEW TYPE | BLOCKS | SAFE FUTURE CAPABILITY | IMPLEMENTATION CONDITION | DEFAULT BEHAVIOR |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| J01 | JC §25; RT-F01/F08; S01–08,S15; D01/D09 | What continuity crosses owners? | Retained legacy rows; selected component redaction | §5 field-specific lawful minimized projection; no private inheritance | Reviewed technical fields with independent grant | Automatic source bytes, personal attribution, reconstructed origin | Every affirmative field/right and grouped-linkability decision | Product + privacy/legal + domain | J02,J05,J10,J13; D01–D09 as used | Field/purpose rights, aggregate review, all-reader oracle | REQUIRES PRIVACY/LEGAL REVIEW | Cross-owner resource/projection release | Documentary field inventory | G plus all §5 decisions | Withhold unresolved fields/bytes |
| J02 | JC §§4–6,20,25; RT-F02/F08 | Who may grant/delegate? | Current role/owner guards are not universal source rights | §6 independent grantor, chain, ceiling and audience | Proven scoped issuance/revocation only | Role-only grant, redelegation or verifier authority | Eligibility, parent cascade, bearer limits | Security + Product + privacy/legal | J01,J03,J06,J07,J11; D03 verification | Principal/chain mandate, revocation ordering, audience cases | REQUIRES SECURITY REVIEW | Permission engine and exceptional grants | Documentary actor/authority mapping | G plus chain/audience policy | Unknown grantor or chain DENY |
| J03 | JC §§5–6; RT-F02 | Which purposes/actions? | Route flags and commands, no global vocabulary | §7 closed proposed vocabulary; separate per-action decisions | Exact authorized purpose/action intersections | Free text purpose, action implication, wildcard expansion | Product selection, combinations and presets | Product; Security/privacy review dependencies | J02,J06,J07 | Reviewed dictionary/versioning and purpose-action-resource matrix | REQUIRES PRODUCT DECISION | Purpose-based permission resolution | Documentary vocabulary design | G plus published reviewed semantics | Unknown purpose/action DENY |
| J04 | JC §12; RT-F04; S10,S18 | What offline authority/exposure? | Cached results/pending queues, no proven lease | §8 options; DURATION = OPEN / SECURITY REVIEW | Parse/lock concepts; bounded local read/pending only after approval | New online authority, automatic lease renewal | Exposure/time/reboot/clone/restore | Security + mobile/Product | J02,J08,J09; D10 | Approved exposure policy and actual device/time evidence | REQUIRES SECURITY REVIEW | Privileged offline content/full offline Health | Documentary offline option comparison | G plus duration/time/key decisions | Protected offline read DENY |
| J05 | JC §§17–18,25; RT-F05/F06/F08; S14,S18; D09 | What survives deletion? | Ownership history blocker and per-object jobs | §9 separate 11 populations and seven policy questions | Lawful restricted retention or evidenced scoped erasure | Removing blocker by intuition, eternal PII, global erase claim | Rights, holds, periods, derivative/copy outcomes | Privacy/legal; Product/data/security/provider dependencies | J01,J06,J08,J09,J12,J13 | Lawful population rules, copy inventory, scoped receipts, restore oracle | REQUIRES PRIVACY/LEGAL REVIEW | Account erasure changes and replay retention | Documentary deletion/copy model | G plus seven-way decisions | No new retention/read/purge authority from this document |
| J06 | JC §17; RT-F02/F05; S08 | Can grants bind exact destinations? | Media egress observed; tenant/region/retention unknown | §10 exact destination intersection; grant ≠ capability ≠ retention | Confirmed provider/tenant/model/route scope | Consent as deletion proof, silent route substitution | Actual subprocessor/region/training/cancel/delete facts | Provider/account operator; privacy/legal + Security | J02,J03,J05,J07 | Account-specific provider terms/config and copy acknowledgements | REQUIRES EXTERNAL PROVIDER CONFIRMATION | New permission-aware provider egress claims | Documentary provider questionnaire | G plus external confirmation and egress policy | Unknown required destination/capability DENY |
| J07 | JC §11; RT-F03; S02,S11,S12 | When may data commit/release? | Locks precede stream/response, no universal fence | §11 ADMISSION/COMMIT/RELEASE exact revision ordering | Reviewed fenced payload and durable receipt only | Optimistic reread as serialization, recalling sent bytes | Linearization, multisource/transport cancellation | Security + API/storage operations | J02,J06,J09,J10 | Ordering/buffer/audit failure oracle and later authorized race evidence | REQUIRES SECURITY REVIEW | Protected release, egress, multi-source projection | Documentary fence/oracle design | G plus reviewed protocol and proof | Changed/unknown tuple abort; indeterminate send disclosed |
| J08 | JC §§12,18; RT-F04/F07; S10,S18 | What protects local copies? | AsyncStorage scoping, no demonstrated vault | §12 device/key/backup/logout controls | Reviewed device-bound local scope | Encryption assertion from partition keys, clone/restore authority | Keystore/platform guarantees and erase coverage | Security + mobile/release; Product UX | J04,J05,J09,J13 | Actual devices, key/backup/restore/logging/late-response evidence | REQUIRES SECURITY REVIEW | Sensitive local/offline promises | Documentary control and device-test design | G plus independently reviewed device evidence | Local privilege locked if freshness/security unknown |
| J09 | JC §20; RT-F02/F03/F07; S11,S17 | What binds queued authority? | clearEpoch is account-clear, not ownership epoch | §13 eleven bindings; invalidations before outbox/cache release | Exact receipt-status recovery with fresh release decision | Retagged epoch, silent grant upgrade, hash mismatch | Cursor/fence/tombstone wire and rollback | API/mobile + Security | J02,J04,J07,J08,J13 | Seven scenarios, real multidevice/released-client evidence | REQUIRES SECURITY REVIEW | Production sync rewrite/permission-aware retry | Documentary protocol/fixture design | G plus full envelope and restore ordering | Stale/unknown context quarantine and DENY commit |
| J10 | JC §§14–15; RT-F01/F03/F05; S06,S07,S12,S13,S18 | What public/Sale data survives? | Epoch/expiry guards; SOLD contact removed | §14 managed source dependency policy; separate recipient copies | Fresh approved purpose-specific projection | Retired shares, contact reuse, byte traversal, recall promises | Historical SOLD subset and public linkability/labels | Product + privacy/legal; Security; evidence authority | J01,J02,J05,J07,J13; F02 | Field/audience/survival approval, JSON/HTML parity, bearer-safe audit | REQUIRES PRODUCT DECISION | New public projection survival and QR trust | Documentary projection/lifecycle design | G plus public/source policy and authority-safe labels | No continued managed release after scope loss |
| J11 | JC §§4,19,25; RT-F02; S09 | What exceptional authority? | Active DB ADMIN, coarse scope | §15 operation-specific mandates, step-up and durable audit | Minimal reviewed containment | ADMIN as verifier/Health override/owner | Approver eligibility, separation, expiry, emergency rule | Security + accountable operations; privacy/legal | J02,J03,J05,J07; D03 | Scoped mandate, approval separation, post-event review/audit evidence | REQUIRES SECURITY REVIEW | Break-glass/expanded admin access | Documentary incident/access matrix | G plus approved emergency policy | Absent explicit mandate DENY |
| J12 | JC §21 case24,§25; RT-F06; S16 | What changes at downgrade? | Garage locks/grace differences, no shown truth change | §16 feature-only transitions; retained access policy separately decided | Reviewed read/export and eligible restored features | Truth/history/verification mutation, revival of grants | Pro mapping, export/storage/grace/quota policy | Product/billing; privacy/legal retention | J01,J02,J05,J10 | Five-by-nine transition policy, commercial reconciliation evidence | REQUIRES PRODUCT DECISION | New downgrade/access behavior | Documentary entitlement/UX matrix | G plus explicit policies, not invented legal periods | Facts unchanged; no new privileges from plan state |
| J13 | JC §§7,22,25; RT-F07/F08; S05,S15,S17; D10 | How treat legacy origin/version? | Some current assignments rewritten; newest readers incomplete | §17 UNKNOWN ORIGIN restricted; exact reader semantics | Separately approved exact compatible representation | Origin inference, automatic V2 fallback, backfill | Historical origin evidence and actual binary compatibility | Data/API/release; privacy + Security | J01,J05,J09; D09/D10 | Origin provenance and eleven-reader version/rollback evidence | TECHNICAL UNKNOWN | Mixed-version V2 persistence/reader activation | Documentary reader inventory | G plus evidenced semantics and compatible releases | Unknown origin restricted; unsupported result unavailable |
| F01 | MR AB F01; S01,S02,S04,S08,S15; RT crosswalk | Prior-owner resource access? | Current-owner legacy reads/byte joins | §18; separate resource rights from ownership | Approved minimized continuity only | Automatic prior-owner file/private field rights | J01/J02 allowlists and grantor authority | Privacy/legal + Product/Security | J01,J02,J05,J07,J13 | Resource-by-reader transfer/reacquisition oracle | REQUIRES PRIVACY/LEGAL REVIEW | Cross-owner permission implementation | Documentary exposure inventory | G plus J dependencies, no fix here | Proposed original private rights DENY inheritance |
| F02 | MR AB F02; S07; D03 | Public evidence label truth? | Sale metadata DOCUMENT_VERIFIED without act | §18; label only independently scoped authority | Honest record/extraction limitations | File visibility as authenticated service/condition | Approved label semantics and verifier remit | Scientific/evidence authority; Product/privacy | J01,J02,J10,J13; D03,D05 | Claim-qualified mandate and public-reader interpretation evidence | REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW | New public trust/verified labels | Documentary authority/label analysis | G plus independent authority policy | No verification inferred |
| F03 | MR AB F03; S03–05,S08; D03 | OCR versus owner confirmation? | New verification owner_recorded; provenance ambiguous | §18; separate extracted, owner claim, authenticated artifact, verified act | Candidate/owner-recorded interpretation | OCR/confidence/fingerprint as verification; V9 rewrite | Legacy semantics and independently eligible verification | Scientific/evidence authority; Product/API | J02,J03,J13; D03,D07 | Exact producer→reader trace, annotated claim/legacy corpus | REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW | Future scanner/verified-service authority | Documentary candidate/claim contract | G plus D03 and reader agreement | Owner confirmation remains non-independent |
| F04 | MR AB F04; S05,S08,S17; RT-F07/F08 | Reader compatibility? | Newest-row paths omit version, wire literal V9 | §17–18 explicit version admission | Exact approved version/meaning | Latest-as-V9, unknown-as-supported fallback | Released binary/schema/cache compatibility | API/release + Security | J07,J09,J13; D09,D10 | Eleven-reader matrix, actual release/rollback artifacts | TECHNICAL UNKNOWN | Any dependent V2 production persistence/exposure | Documentary compatibility fixtures | G plus all participating readers evidenced | Unsupported tuple unavailable |
| F05 | MR AB F05; S05,S15; RT-F05/F08 | Lawful replay manifest? | Fingerprint/generic refs; transfer redaction | §9,§18 exact pins + lawful sufficiency, separate display | Lawful stored result or sufficiently evidenced replay | Digest as source, erased-source recovery | Retention, redacted sufficiency and resolver availability | Privacy/legal + data; scientific sufficiency | J01,J05,J06,J07,J13; D01–D10 | Pins/resolver/copy rights plus independent sufficiency decision | REQUIRES PRIVACY/LEGAL REVIEW | V2 manifest persistence/replay | Documentary manifest/replay-state analysis | G plus D09 and scientific requirements | No exact replay from missing/unauthorized inputs |
| F06 | MR AB F06; S11,S17; RT-F03/F07 | Stale epoch sync? | Account clearEpoch/receipts not full epoch envelope | §13,§18 dual epochs and revision-bound retry | Exact authorized past receipt status | Old command revival after reacquisition/rollback | Wire, antirollback frontier, devices | Security + API/mobile/release | J04,J07,J08,J09,J13 | Seven scenarios and released-device evidence | REQUIRES SECURITY REVIEW | Epoch-aware Sync and offline V2 | Documentary sync threat/fixture design | G plus J09 protocol approval | Quarantine stale authored context |
| F07 | MR AB F07; S10,S18; RT-F04/F07 | Sensitive local protection? | Scoped AsyncStorage/journals; encryption unestablished | §12,§18 vault/key/restore constraints | Reviewed scoped local storage only | Partition-as-encryption, remote-wipe claims | Device/OS/backup/clone guarantees | Security + mobile | J04,J05,J08,J09 | Real-device at-rest/backup/key/copy evidence | REQUIRES SECURITY REVIEW | Sensitive offline storage/security claims | Documentary device risk/control design | G plus J08 approval/evidence | No privileged offline allowance on assumed security |
| F08 | MR AB F08; S14,S18; RT-F06/F07 | Account deletion/local purge? | Local clear before remote; historical owner blocker | §9,§18 staged truthful deletion and pending-work choice | Reviewed lock/request/status workflow | Local clear as remote success; blindly remove blocker | Product sequence, seven legal splits, all copies | Privacy/legal + Product/mobile/security | J01,J05,J06,J08,J09,J12 | Failure/lost-response/blocked-delete and per-copy receipt evidence | REQUIRES PRIVACY/LEGAL REVIEW | Account deletion/local-purge changes | Documentary lifecycle/error-state design | G plus independent deletion policy | Do not claim deletion accepted/complete without evidence |

## 5. J01 expansion — all 23 field families

This table defines candidate treatment, not enacted rights. `C` = may see **only if** the exact field/purpose, original rights, new grantee and combined-linkability approval plus fresh grant exist; until then DENY. `P` = private default; exceptional explicit lawful content grant remains OPEN, so DENY now. `R` = may propose a request conceptually; request creates no entitlement, existence oracle or obligation to disclose; request workflow itself requires approval. `L` = original owner's personal rights must not be presumed extinguished; their actual scope, retention, access and exceptions are **OPEN / Privacy/Legal**, not a conclusion of permanent access. “No; OPEN” in default-receive means no automatic inheritance; an eventual reviewed technical-default projection is undecided.

| Field family | NEW OWNER MAY SEE? | NEW OWNER MAY RECEIVE BY DEFAULT? | NEW OWNER MAY REQUEST? | ORIGINAL OWNER RETAINS PERSONAL RIGHTS? | LEGAL REVIEW REQUIRED? |
|---|---|---|---|---|---|
| Identity | C, minimal application/bike identity; VIN/plate restricted separately | No; OPEN minimal subset | R, no identity authentication | L where linkable | Yes, identifiers/linkage |
| Configuration | C, exact catalog tuple/version; no private assignment proof | No; OPEN technical subset | R | L for personal assignment evidence | Yes, proof/licensing/linkage |
| Component type | C, type/slot not installation proof | No; OPEN | R | L for associated data | Yes, linked representation |
| Generation | C, technical causal lineage not actor attribution | No; OPEN | R | L | Yes |
| Install date | C, granularity reviewed with other events | No; OPEN | R | L | Yes, temporal linkability |
| Service type | C, closed technical category; no private work narrative | No; OPEN | R | L | Yes |
| Service date | C, approved granularity/as-of | No; OPEN | R | L | Yes, provider/date correlation |
| Mileage | C, value/as-of/authority label, no route right | No; OPEN | R | L | Yes, longitudinal tracking |
| Provider/business identity | C, independently public business name distinct from private customer association | No; OPEN association | R | L including third parties | Yes |
| Damage category | C, bounded claim category not diagnosis | No; OPEN | R | L | Yes, sensitive incident linkage |
| Health result | C, exact lawful derived result/version/as-of | No; OPEN new projection | R, not manifest right | L for source-linked information | Yes; scientific meaning separately |
| Health limitations | C, coupled honest limitations; nonrevealing missing-source wording | No; OPEN alongside permitted result | R | L | Yes, section/existence leakage |
| Technical history | C, minimized events/generations, no personal payload | No; OPEN | R | L | Yes, grouped-linkability |
| Serial numbers | P; no inheritance from component purchase | No | R under exceptional rights review | L | Yes |
| Receipts | P including image/PDF/OCR/filename/hash | No | R; metadata ≠ bytes | L plus issuer/third-party rights | Yes |
| Photos | P including thumbnail/EXIF/background | No | R; content grant separate | L plus depicted persons | Yes |
| Private notes | P | No | R; no promise of access | L | Yes |
| Expense amounts | P, not presumed technical continuity | No | R | L; financial duties separate | Yes |
| Locations | P, including routes and inferred places | No | R; no mileage-to-route traversal | L | Yes |
| Personal narratives | P including free-text work/incident descriptions | No | R | L | Yes |
| Seller contact | P, active-sale specific consent only | No; never a transfer asset | R via separately approved sale purpose | L | Yes |
| Owner attribution | P, actor names/IDs and indirect linkage | No | R; not implied by history integrity | L | Yes |
| AI conversations | P, messages/context/metadata/derived reproductions | No | R only under distinct lawful scope; never new-bike context automatically | L; provider copies separate | Yes |

Field approval must include combinations: dates+mileage+provider, ownership counts+timestamps, filenames+hashes, section presence+hidden record counts. No field-level “safe” label waives repeated-query, difference, timing or availability oracles. Public catalog/business information obtained independently does not authorize a private motorcycle association. Current source does not implement this comprehensive withholding matrix.

## 6. J02 expansion — grantors, delegation and revocation

Seven actors × seven access types below specify **candidate ceilings**. `G` = independently proved delegable resource rights; `O` = independently lawful original-personal rights (OPEN); `D` = explicit delegation permitting that exact onward grant (OPEN); `W` = own business artifact rights, not universal bike/client rights; `S` = separately approved operational mandate; `B` = incident-specific approved mandate, not general ownership; `I` = explicitly authorized issuer workload under reviewed policy. Every symbol is conditional and defaults DENY without its evidence; “—” means no role-based grant path proposed.

| Actor | Metadata access | Content access | AI access | Passport access | Public access | Workshop access | Personal archive access | Ceiling / revocation |
|---|---|---|---|---|---|---|---|---|
| CURRENT OWNER | G | G | G + egress intersection | G, selected projection | G, bounded audience | G, service scope | O if independently eligible | Only own delegable resources; revoke within mandate, no prior-owner authority |
| ORIGINAL OWNER | O | O | O + new purpose/destination | O, not current-bike issuer by history alone | O, if separately lawful sharing | O, no current-bike commands | O | Original-resource personal scope only; continued rights/retention OPEN |
| DELEGATE | D | D | D | D | D | D | D only if permitted by original rights | No redelegation by default; child never exceeds parent |
| WORKSHOP | W | W | W + destination | W selected artifact, not whole Passport | W independent lawful disclosure only | W own service delegation only | O if separately lawful business/personal scope | Client grant is not onward grant or verification authority |
| ADMIN | S | S only explicit necessity | — | S operational grant only | — | S if approved administration operation | — | Role not authority; no public/AI/private archive grants by ADMIN label |
| SECURITY / BREAK-GLASS | B minimal | B necessary | — | — | — | — | — | No ordinary share/egress; containment/temporary access only under §15 |
| SYSTEM | I | I | I under exact user/system purpose + destination | I bounded issuance | I bounded audience | I bounded service issuance | I only reviewed archive policy | Generic worker not issuer; job/system policy cannot self-authorize |

Eligibility must independently resolve grantor mandate, actor acting-for grantee, typed target (not grantee), original/current epochs, resources/versions, scope/plane, actions, purpose, destination, expiry, policy/grant revisions and current parent chain. Delegation ceiling is the **intersection** of all parents and governing policy, never their union. Upstream revocation invalidates dependent authority at commit/release; a stored child grant is insufficient. Parent shortening, reclassification or withdrawal requires dependency invalidation and fresh resolution.

Anonymous/bearer audience is an explicitly approved projection audience, not an anonymous owner. Possessing locator/path/hash permits neither discovery of other sources nor personal archive access. Static selector membership is pinned; additions/replacements need a new revision. Dynamic future membership is OPEN, fixed to the issuing epoch, bounded by reviewed classification and rechecked per member; absent approval use no dynamic privilege. Stale grant/revision mismatch DENY; never silently substitute latest. Revocation request eligibility and audit are separate from byte deletion. No approved emergency/system exception exists in this document.

## 7. J03 expansion — proposed closed purpose/action vocabulary

Proposed purpose tokens are documentary vocabulary, not API enums or approved policy. Unknown/extra tokens DENY. Version changes require review, not arbitrary text:

| PURPOSE | Bounded meaning; exclusions |
|---|---|
| DISPLAY | Human view of selected resource, not AI/public/share right |
| MAINTENANCE | Authorized maintenance planning/record proposal, not physical verification |
| ANALYSIS | Bounded derived analysis of authorized comparable inputs |
| AI_ASSISTANT | Minimal conversational context; no command/verification authority |
| AI_EXTRACTION | Selected artifact to candidate fields; not authentication |
| PROVIDER_PROCESSING | Specific processor destination and instructed processing, not general reuse |
| PASSPORT | Selected recipient Passport projection, not raw sources |
| SALE | Active-sale projection/contact scope, not post-sale reuse |
| PUBLIC_SHARING | Explicit anonymous/bearer selected projection audience |
| WORKSHOP_SERVICE | Scoped service proposal/records; separate verifier mandate |
| SUPPORT | Minimal operational support, no general private read |
| SECURITY_INCIDENT | Identified containment incident with §15 controls |
| BACKUP | Approved restricted copy, not user read or restore authority |
| RESTORE | Reviewed restore/reconciliation; tombstones before serve |
| BILLING | Commercial processing only; no motorcycle truth |
| SYSTEM_OPERATIONS | Enumerated job operation/mandate, never wildcard bypass |
| PERSONAL_ARCHIVE | Independently lawful original-personal access, not current-bike commands |
| OWNERSHIP_TRANSFER | Bounded participant acceptance and technical continuity, not private inheritance |

| ACTION | Independently authorized boundary |
|---|---|
| discover | Existence itself requires permission; no implicit metadata/content |
| read_metadata | Exact allowlist, sensitive filename/hash not automatically metadata-safe |
| read_content | Exact JSON/bytes/version; attachments separate |
| create_pending | Local unaccepted intent; no canonical record |
| submit | Server admission/commit of named domain command |
| bind_attachment | Consume eligible completed upload for exact record/version |
| replace | New authorized version, not overwrite historical interpretation |
| delete | Scoped lifecycle request/acceptance, not all-copy purge guarantee |
| share | New bounded audience/purpose, not source-right inheritance |
| derive | Selected inputs and output dependency policy; no authority promotion |
| egress_provider | Exact destination, processing purpose and content intersection |
| verify_claim | Independent claim/method/subject/generation/time authority; not generic role |

**Every action requires a distinct authorization decision.** One reviewed grant may enumerate several actions; this does not require a separate database row or user prompt per action. Purpose/action combinations remain OPEN; DISPLAY does not imply derive, derive does not imply share, AI_EXTRACTION does not imply submit, upload completion does not imply bind_attachment, and submit does not imply verify_claim. Entitlement remains an additional feature gate, never a replacement.

## 8. J04 expansion — offline choices, not a duration

**DURATION = OPEN / SECURITY REVIEW.** Product must decide the promised experience; Security must accept exposure/time/key assumptions. No lease length, grace interval or revocation SLA is invented.

| Candidate option | Could work/cache/read/create pending | Always-online or denied | Approval prerequisite |
|---|---|---|---|
| O0 least authority | Untrusted QR parsing, local lock/logout/access reduction | Protected cache reads; authoritative acceptance | Product UX and Security validation; does not authorize code now |
| O1 summary-only lease | Approved minimized cached summary, stale/as-of/last-check labels | Private bytes, new public sharing/egress/transfer | Exact fields and bounded exposure approved; valid device lease |
| O2 selected-content lease | Explicit selected encrypted content read, no transitive attachments | New provider/public release or canonical acceptance | Stronger privacy/Security approval for actual bytes and device threat model |
| O3 local pending capture | Notes/photos/rides/queue edits pending only, with reviewed quota/local purpose/OS permission | Canonical mileage, accepted maintenance, verification, upload/binding | Key/vault/durability/unsynced-loss policy, never independent physical truth |

Cloud egress, new public/Passport grants, upload/binding, accepted sync receipt, ownership transfer, permission/billing/admin/account-deletion acceptance always require online authority. Full offline Health calculation/replay additionally lacks V2 scientific/version/input approvals; network availability alone does not authorize it.

| Condition | Candidate fail-closed behavior / evidence needed |
|---|---|
| Trusted time | Server time anchor plus proven monotonic elapsed continuity; exact mechanism OPEN |
| Clock rollback | Never extend lease using wall clock; lock protected reads until validated |
| Reboot | Online renewal if trusted elapsed continuity cannot be proved |
| Backup restore | Restored lease/frontier not current authority; quarantine, apply invalidations first |
| Cloned device | Device-key binding required; no copyable bearer lease; clone detection/protection UNKNOWN |
| Device replacement | New device identity/key/authorization; never copy old lease; unbacked pending work may be lost |
| Grant revoked while offline | Cannot instantly recall disconnected bytes; only explicitly approved residual lease window could persist; no such window approved here |
| Ownership transfer while offline | Same residual-exposure limitation; server rejects retired epoch; reconnect invalidations before pending submission |
| Maximum exposure | OPEN; no privileged content lease until accepted bound and enforcement evidence |

Logout locks managed access even before lease expiry. An exported readable file is not constrained by the app's lease after disclosure. Do not claim instant remote wipe or perpetual right from a cached file.

## 9. J05 expansion — retention, deletion, copies and replay

No retention duration, lawful basis, mandatory financial period, hold exception or erasure entitlement is selected. The current ownership-history blocker stays unchanged; transfer alone leaves historical rows and does not satisfy that branch. Neither “delete account” nor “keep history” answers all questions.

### Eleven deletion populations

| Population | Proposed separation / conditional future states | OPEN decision and evidence |
|---|---|---|
| A Account identity | Credential/delegation invalidation versus identity erasure; FULLY DELETED only within evidenced declared scope | Closure/recovery/re-registration, lawful identity exceptions, transaction receipt |
| B Personal information | REDACTED or scoped purge; no linkable copies hidden inside technical rows | Field/derivative inventory, subject/third-party rights, holds |
| C Technical motorcycle continuity | RETAINED TECHNICAL CONTINUITY only for approved minimal fields, not private payloads | J01 exact scope/rights/linkability and version lineage |
| D Historical events | Preserve approved meaning/order; lawful REDACTED, STORED_RESULT_ONLY or UNAVAILABLE presentation | Minimal event/actor separation; no immutable PII forever |
| E Evidence | Bytes, metadata, attestation and source references separate; REPLAYABLE only with all rights/pins/sufficiency | Artifact rights, generations/object replicas, deletion/claim/replay evidence |
| F Financial records | Segregated lawful retention, restricted access; not bike-wide retention | Privacy/Legal retention/holds/periods and Product post-closure access |
| G Security/audit records | RETAINED RESTRICTED AUDIT only under policy; minimized references, no raw proof | Necessity/access/duration/holds and durable restore consistency |
| H Backups | Backup pending/UNKNOWN COPY; quarantine restores until deletion/revocation frontier applied | Inventory, actual restore process and externally evidenced deletion limits |
| I Provider copies | Provider pending/failed/UNKNOWN COPY; local success never provider completion | Copy-specific cancellation/deletion/retention acknowledgement J06 |
| J Device copies | Per-device acknowledged lock/purge versus device unknown; cache, local DB, pending queues separate | Reachable device/key/OS backup evidence; unsynced choice; no all-device guarantee |
| K Recipient copies | Recipient copy retained/UNKNOWN COPY, exports/screenshots/browser/clipboard | Actual acknowledged deletion if available; no promise of recall |

States are conceptual, not a shipped enum: **FULLY DELETED**, **RETAINED TECHNICAL CONTINUITY**, **RETAINED RESTRICTED AUDIT**, **REPLAYABLE**, **STORED_RESULT_ONLY**, **REDACTED**, **UNAVAILABLE**, **UNKNOWN COPY**. They are orthogonal population/access/computation outcomes, not one universal boolean. A declaration of FULLY DELETED must name population, versions and evidence; never apply it globally while provider/device/backup/recipient status is UNKNOWN.

Operational receipt must separately expose, to authorized readers only: logical deletion/access revoked; canonical purge/redaction; object cleanup pending/completed/TERMINAL; provider pending; provider failed; backup pending; device unknown; recipient copy retained. A failed reference query is not permission to purge. Status is itself restricted metadata. Queues, caches, server buffers, logs, exports and replicas must be included in population discovery; a missing registry entry is not absence of a copy.

### Seven-way account decision split

| Independent question | Product decision still required | Privacy/Legal review still required | Technical design requirement, not implementation |
|---|---|---|---|
| A Account identity deletion | Honest blocked/pending/accepted/partial/recovery UX | Identity obligations, rights and exceptions | Separate credential revoke/identity lifecycle from history FK; no deleted identity resurrection |
| B Personal data erasure | Request tracking and unsynced-work choices | Personal/indirect identifiers, third parties, holds | Locate payloads/derivatives/copies; redact/purge only reviewed scope |
| C Technical motorcycle continuity | Exactly what next owner needs and why | Whether minimal linked facts may remain and for which purposes | Independent minimized versioned projection, not all source rows |
| D Historical event integrity | Honest correction/redaction/result-only meaning | Retained lineage versus personal attribution | Preserve semantic order without recreating erased evidence |
| E Evidence bytes | Missing-proof and archive/retrieval experience | Rights/retention/erasure/third-party content | DB ref versus storage generation versus provider/export copies |
| F Financial retention | Refund/export/post-closure access | Applicable financial duties/periods/holds, not chosen here | Restricted financial linkage separate from bike grants |
| G Audit retention | Incident accountability and safe status recovery | Proportional references, retention and hold exceptions | Durable restricted records/tombstones without copying private content |

**DELETE ACCOUNT ≠ DELETE MOTORCYCLE. KEEP MOTORCYCLE HISTORY ≠ KEEP ALL PERSONAL DATA.** Future staged deletion proposal: authenticated request and truthful pending/blocked receipt; reviewed pending-work handling; accepted server lifecycle transaction when eligible; local lock/purge acknowledged separately; asynchronous per-copy progress. Exact local-first versus server-first sequencing and recovery channel remain Product/Security/Legal decisions. Do not remove current blocker or destroy all local intent on the theory that this document has approved remote erasure.

### RT-F05 / RT-F08 derivative and replay reconciliation

AI output reproducing a receipt, a saved sync response, public snapshot or restored backup remains source-dependent protected content. New release requires current rights for its retained/reproduced fields and an approved dependency/redaction policy. Revocation/deletion invalidates affected managed releases; derivative ID or immutable receipt cannot launder former bytes. Exact dependency graph, partial-redaction sufficiency and minimized historical-receipt response remain OPEN.

| Category J shorthand | D09/D10 internal term | Mapping limit |
|---|---|---|
| STORED_RESULT_ONLY | STORED_RESULT | Lawful original result display only; not calculation or source access |
| REPLAYABLE | REPLAYABLE | Exact historical pins, algorithm/inputs/resolver, lawful current access and independent sufficiency all required |
| REDACTED | No single equivalent; potentially REPLAYABLE_WITH_REDACTION or STORED_RESULT | Redaction alone never proves recomputability; computationally relevant loss denies exact full replay |
| UNAVAILABLE | UNAVAILABLE_TO_REPLAY only for the computation dimension | Replay unavailable may coexist with separately lawful result display; result visibility must be assessed independently |

This resolves explanatory overreading, **not** the final wire/status policy. RT-F08 stays unresolved pending exact API/reader vocabulary and reviewed redacted sufficiency. D09's synthetic trusted fixtures are not authority to retain real inputs. Pin configuration/profile/source/verifier/epoch/generation/mileage/as-of/model/parameters/eligibility/transformations; never substitute today's owner, component, catalog or mileage. Hash equals identity/integrity, not truth, availability, legal rights or replay permission.

## 10. J06 expansion — destination, grant and retention

Candidate permission must bind **specific provider, tenant, model/version, processing destination/route, subprocessors and region** where relevant. Model alias changes, failover routes and changed tenant/subprocessor/region are scope changes, not implicit equivalents. No unknown field is filled from a brand name or source SDK.

| Layer | What it could establish | What remains separately required |
|---|---|---|
| USER GRANT | Exact selected input/version, actions, purpose, recipient/destination and expiry within rightful grantor scope | Cannot bind a provider contract into existence or authorize third-party rights the user lacks |
| PROVIDER CAPABILITY | Externally evidenced processing, cancellation, isolation, destination routing and deletion API scope | Capability is not user permission or proof that a specific copy was deleted |
| PROVIDER RETENTION | Actual account-specific terms/settings, training/log/replica/backup retention and exceptions | Local revoke/delete is not external erasure; duration remains OPEN |

Each of these unresolved facts is **REQUIRES EXTERNAL PROVIDER CONFIRMATION**: actual tenant routing; model alias/fallback behavior; processing endpoints and regions; subprocessor chain and changes; training/reuse setting; request/response/log retention; replicas/backups and expiry; cancellation after send; deletion API coverage and acknowledgement meaning; timeout reconciliation; downstream retained copies and exceptions. Privacy/Legal decides permissible processing and transfers; Security reviews isolation/egress. The selected provider code path is evidence of possible/actual source-level egress only. Never claim inspected deployed settings or expose secrets.

## 11. J07 expansion — admission, commit and release fences

Future stable tuple: actor/grantee/device/session/account state; grantor plus relevant parent-chain authority revisions; current and original ownership epochs; account clear epoch when relevant; grant/policy/selector revision and resolved member set; resource/content/storage generation; deletion/redaction tombstone and invalidation frontier; purpose/action/plane/audience/destination; expiry/time validity; entitlement where separately required; projection/calculation/configuration/profile semantics for derived output.

| Checkpoint | Required future policy / proof |
|---|---|
| ADMISSION | May start this bounded operation under exact tuple. Record decision; no ongoing right from initial allow. |
| COMMIT | Serialize authoritative mutation and its durable receipt with all relevant authority/resource revisions. Upload metadata completion is not attachment binding, service performance or domain acceptance. |
| RELEASE | Serialize eligibility of the **exact composed payload/member set** against revoke/transfer/delete; authoritative accepted receipt does not grant response bytes. New disclosure including retries requires a fresh release decision. |

| Event / failure | Required outcome and audit boundary |
|---|---|
| Grant or upstream grant changes | Abort affected commit/release, discard stale composition; new explicit decision, not latest-grant substitution |
| Ownership changes | Retired epoch fails; same account reacquisition creates distinct E3, never E1 |
| Resource deleted/redacted/replaced | No old-generation release/binding; only separately authorized new reduced version; tombstone dominates |
| Multiple sources change | No mixed set that was never simultaneously eligible; reviewed snapshot/fence ordering required |
| Bytes buffered internally but not irreversibly released | Cancel/discard where controllable; demonstrate actual boundary, do not assume buffer recall |
| Bytes handed to transport/provider/recipient | May arrive after revoke; cannot recall; record known/unknown disclosed extent and stop later controlled chunks |
| Request times out | Outcome may be indeterminate commit/send; reconcile immutable operation/receipt/copy status before retry; timeout ≠ received nothing |
| Audit unavailable | Required privileged commit/release fails closed; denial remains denial even if its audit sink fails |

Audit uses minimized actor/authority/resource/version refs, checkpoint/fence order, revisions, outcome, cancellation, copy uncertainty and receipt links; no raw payload/bearer tokens. Reviewed serialization across storage streaming, AI sends, public JSON/HTML, sync receipt release and attachment binding is still missing. A double check or a transaction ending before network send alone is not proof. This section requires later protocol evidence, not a fence implementation.

## 12. J08 expansion — device/local controls

Product requirements below are **proposed**, not approved. Security requirements are review prerequisites, not implemented claims. All platform guarantees remain UNKNOWN until actual evidence.

| Control | PRODUCT REQUIREMENT proposal | SECURITY REQUIREMENT needing review | UNKNOWN / required evidence |
|---|---|---|---|
| Encrypted local storage | Separate accepted replica, pending intent and cache | Encrypt sensitive DB/attachments with controlled lifecycle | At-rest implementation/real-device tests; AsyncStorage name is not encryption |
| Device keys | Explain unrecoverable unbacked work | Device-bound data keys, rotation/revoke and safe wrapping | Isolation/exportability/compromise behavior |
| Keystore | Unlock/re-auth experience | OS keystore protection and device-unlock policy | Platform/hardware availability and fallback prohibition |
| Backup exclusion | Truthful recovery limits | Exclude sensitive keys/queues or explicitly reviewed encrypted backup; never restore authority | Actual OS backup contents/restore evidence |
| Logout | Lock account, distinguish lock from erase | Invalidate session/local access and fence late writes/responses | Existing generation guards versus all device populations |
| Device replacement | Recover only evidenced lawful server/backup subset | New device authorization/key/lease; old lease invalid | Recovery, key destruction and old-device reachability |
| Restore | Show limited/revalidation state | Tombstones/frontier before cache serving or outbox submission | Antirollback trusted state and release binaries |
| Screen capture | Warn where appropriate; no recall promise | Platform-supported reduction on sensitive screens subject to review | OS limits, external camera/screenshots beyond control |
| Clipboard | Explicit copying and sensitivity notice | Avoid credentials/private text by default; clearing not global purge | OS history/sync/other apps |
| Exported data | Explicit content/purpose/audience and irreversible-copy warning | Exact export authorization/fence and copy tracking | Recipient retention outside app control |
| Local cache | Stale/as-of labels and account isolation | Full scope/version/epoch/grant/policy/expiry tuple, eviction/late-response fence | Released-device enforcement and pending invalidations |
| Pending queues | Visible pending/conflict and unsynced erase choice | Integrity, local encryption, immutable operation hash/context, quarantine stale authority | Crash/kill/backup/clone/lost-response behavior |

No new local database, encryption, key management, cache migration or queue code is authorized.

## 13. J09 expansion — eleven bindings and seven scenarios

| Required binding | Future semantic constraint |
|---|---|
| Ownership epoch | Immutable authored interval; server resolves current epoch; E1 never E3 after reacquisition |
| Account clear epoch | Separate account-wide deletion/clear frontier, never substitute for bike ownership |
| Grant revision | Exact authoring/expected revision; resolve current chain at acceptance/release |
| Policy revision | Exact governing vocabulary/scope semantics, no silent reinterpretation |
| Device identity | Authenticated device/session/workload, not copied local string alone |
| Operation ID | Stable immutable intent identity for exact retries; no re-use for changed payload |
| Payload hash | Canonical payload identity/integrity only, no evidence truth |
| Base revision | Expected aggregate/resource state, not latest-wins |
| Causal predecessors | Required accepted ordering/dependencies, not wall-clock order |
| Receipt ID | Durable accepted/rejected/conflict outcome tied to operation/hash; no payload access grant |
| Tombstones | Monotonic resource/epoch/grant/account/device denial and restore frontier; lifetime policy OPEN |

| Scenario | Future required outcome |
|---|---|
| Grant changes while offline | Preserve authored revision; process invalidations first; revalidation required; no silent upgrade |
| Ownership changes while offline | Quarantine retired-epoch intent; fresh lawful reviewed command needs new ID and epoch |
| Permission revoked while queued | Deny dependent submit/bind/egress; local pending ≠ accepted |
| Payload changes after operation ID | Reject hash mismatch; distinct user-reviewed intent receives new identity, not forged retry |
| Server accepts but response lost | Lookup exact receipt once; no duplicate domain event; freshly authorize released response/minimal status |
| Old client retries after rollback | Check supported wire and non-rewound frontier; reject unknown/missing bindings, no cache/receipt resurrection |
| Old device reconnects | Authenticate/revoke device, apply complete invalidation stream before cache/outbox; gap requires resnapshot and locked dependent use |

Grant/policy/membership changes require a durable ordered invalidation stream, not only source-row updates. Atomic local frontier+cache lock+queue marking prevents stale display; late responses must match generation and tuple. Parent-chain changes and source derivatives join that dependency stream. Cursor absence/gap is not “no change.” Antirollback implementation and tombstone retention are OPEN; never invent a deletion duration that permits ID reuse. Real multi-device/old-binary/provider tests remain future separately authorized evidence.

## 14. J10 expansion — public/Sale survival and copies

| State / projection | Conditional managed RAHAL behavior | Recipient-controlled copy / unresolved policy |
|---|---|---|
| Passport projection | Explicit selected fields/version/as-of/limitations, source rights and current issuing epoch | No raw-source right; saved copy not current permission |
| Sale projection ACTIVE | Separate SALE purpose and seller contact consent; field/label approval needed | Contact already disclosed cannot be recalled |
| Public share active | Explicit bounded audience, expiry and source dependency fence on each release | Public access ≠ universal resource discovery |
| SOLD | No active contact/new active-sale purpose; historical subset **OPEN**, default deny unapproved subset | Current source allows current-epoch SOLD without contact; no claim policy already changed |
| DRAFT / ARCHIVED | No managed public disclosure by draft or archived status | Previous exports may remain |
| Expired/revoked share | No new managed response; nonrevealing unavailability | Browser/export/clipboard/screenshots may persist |
| Ownership transfer | Retire old issuing scope; new owner requires new grant/projection/locator | Current epoch guards already deny old share; never revive on reacquisition |
| Source deletion | Invalidate affected managed payload; no source reconstruction via snapshot | Separately lawful stored-result-only exception requires J05/J10 decisions |
| Source redaction | No old original release; independently approved reduced version only | Previously disclosed original may remain elsewhere |

Public Health must disclose approved meaning/version/as-of/limitations, not claim an inspection or expose private manifests. Public evidence labels require F02/D03, not isPrivate=false. QR states remain orthogonal: PARSED, issuer-integrity verification if actually deployed, cache freshness, online status, current ownership and current grant. No parse/hash/signature alone proves rightful grantor, currentness or physical truth. Bearer-safe diagnostics and JSON/HTML parity are acceptance prerequisites; short-locator log coverage remains unresolved, not fixed.

## 15. J11 expansion — admin and break-glass

`S` = only independently reviewed operation-specific scope, actor eligibility and resource necessity; absent mandate DENY. `B` additionally requires all break-glass controls. These are ceilings, not current implemented permissions.

| Principal | May read? | May modify? | May delete? | May grant? | May revoke? | May verify? | May perform incident containment? |
|---|---|---|---|---|---|---|---|
| Normal admin | S minimal operational DTO; private content separate | S bounded operation, provenance preserved | S reviewed lifecycle only | S explicitly designated issuer operation only | S within mandate | No by role | S only an explicit containment mandate, not ADMIN label |
| Security admin | S incident/monitoring minimum | S necessary containment, no fact rewrite | S reviewed containment; never global erase claim | No general resource grant; separate issuer mandate OPEN | S affected scope | No by role | S exact incident scope |
| Break-glass | B minimum necessary | B containment only | B only specifically approved action; retention/holds separate | No general onward grant | B affected scope | No | B time-bounded incident |

**ADMIN ≠ EVIDENCE VERIFIER. ADMIN ≠ HEALTH OVERRIDE.** No favorable score edit, owner impersonation or physical verification follows from any of these rows. Separate D03 qualified verifier mandate would be a different act, with independent conflict/separation requirements, not an upgrade of ADMIN.

Break-glass requires purpose/incident reference; step-up; exact scope/necessary action; explicit expiry (**value OPEN**); durable audit; post-event review. Approver eligibility, separation of duties, renewal, notification, emergency availability and audit-failure policy need Security and privacy/legal decisions. No self-declared “security” purpose bypass, and no offline exceptional content allowance.

## 16. J12 expansion — five transitions × nine capabilities

Every cell is **proposed/OPEN Product**, not an approved plan. Legal retention never follows from payment state. `R` = reviewed retained-read path needed, no unconditional guarantee today; `E` = export policy/right/capacity OPEN; `S` = storage retention/access separate from entitlement, no automatic factual deletion; `Q` = visible over-quota state and growth policy OPEN; `W` = only newly authorized within-tier writes, no private-right expansion; `P` = Passport feature access separately decided plus source/epoch grants; `U` = public-share lifecycle J10, not silently revoked/restored by guessed plan policy; `A` = paid AI allowance plus J06 egress rights; `C` = scanner allowance plus claim/extraction separation.

| Transition | Read access | Export | Storage access | Over-quota | New writes | Passport availability | Public shares | AI usage | Scanner usage |
|---|---|---|---|---|---|---|---|---|---|
| Pro → Plus | R | E | S | Q | W at reviewed Plus limits | P | U | A lower allowance if approved | C lower allowance if approved |
| Plus → Free | R | E | S | Q | W at reviewed Free limits | P | U | A no unapproved paid use | C no unapproved paid use |
| Subscription expires | R | E | S | Q | W under verified effective entitlement | P | U | A no client self-renewal | C no client self-renewal |
| Payment fails | R | E | S | Q | W; grace policy OPEN | P | U | A; grace policy OPEN | C; grace policy OPEN |
| Payment restored | R, source grants still required | E | S | Q reconciled, not assumed erased | W after verified event/current policy | P, never revive retired epoch | U, no revival of revoked link | A after verified entitlement + source grant | C after entitlement; no verification promotion |

Across all 45 intersections: **facts, Health truth, evidence authority and historical meaning must not change**. No automatic history deletion, concealed prior-owner history disclosure or revoked-grant revival. Current garage subscription locks mean a retained-read/export guarantee cannot be claimed as implemented. Verified payment events must be ordered/idempotent and account-bound; a billing retry or cached Pro label is not a permission decision. Pro itself is candidate product policy, not an established current tier contract.

## 17. J13 expansion — UNKNOWN ORIGIN and eleven legacy readers

**UNKNOWN ORIGIN remains UNKNOWN ORIGIN.** Never infer original owner/epoch from current owner, timestamp alone, current component assignment or current configuration. Missing historical pin is not a legitimate deliberately recorded UNKNOWN tuple. Prospective provenance reconciliation, if later authorized and independently evidenced, must preserve uncertainty and not reinterpret frozen V9/history.

| Reader | Required future behavior and current limitation |
|---|---|
| V9 | Frozen semantics/bytes; no retrospective new authority, no V2 backfill; current fingerprint is not full replay |
| Future versions | Explicit exact calculation/model/config/profile/source/epoch/meaning tuple; no latest substitution |
| Old clients | Unsupported required semantics unavailable; only independently reviewed legacy path, never automatic V2 fallback |
| New clients | Negotiate explicit semantics; unknown origin withheld for dependent privileged/authority use, not repaired from current bike |
| Passport | Exact permitted result/projection/as-of and honest limitations; versionless newest selection not future compatibility proof |
| AI | Carry exact version/meaning and source rights; no comparison/summary laundering across incomparable results |
| Sale | Same version discipline plus F02 authority-safe labels and contact lifecycle |
| Mobile cache | Full tuple and account/device/generation/epoch/grant/policy/frontier; cache-prefix “v2” is not Health V2 activation |
| OpenAPI | Reviewed explicit wire contract; current literal calculationVersion 9.0.0 cannot carry V2 silently |
| Zod | Generated runtime validator agrees with admitted tuple; unknown safety enum never coerced to known good |
| Generated client | Exact TypeScript/serialized semantics match API/Zod; actual shipped binaries and rollback evidence needed |

Design comparison must cover public HTML/JSON, history and admin/website projections as participating consumers in addition to these eleven named legacy reader classes. New schema names or synthetic D10 passes cannot establish deployed compatibility. UNKNOWN original rights DENY dependent content/replay/transfer; they do not erase an existing row or authorize a global shutdown of unchanged V9.

## 18. Latest F01–F08 disposition expansion

Exactly these eight findings retain the latest brief meanings. DECISION references the sole master row; REVIEW is its exact primary classification. No fixes are made.

| FINDING | ROOT CAUSE | DEPENDENT CAPABILITY | DECISION | DEFAULT | EVIDENCE | REVIEW | NEXT CONDITION |
|---|---|---|---|---|---|---|---|
| F01 prior-owner resources | Bike-current-owner joins over retained private rows; sync sanitization not canonical authorization | Ownership transfer, Garage/History/Storage/AI/public projections | M[F01]; J01/J02 separate original resource rights | No inherited private bytes/fields | S01/S02/S04/S15; all resources × readers/epochs, linkability and grantor rights | REQUIRES PRIVACY/LEGAL REVIEW | Accountable J01 rights/fields and J02/J07/J13 prerequisites, then separate scope authorization |
| F02 public evidence labels | Sale nonprivate metadata labelled DOCUMENT_VERIFIED without attestation | Sale/Passport/QR/public trust | M[F02]; label visibility ≠ authenticated service | No verification inferred from file or public status | S07 producer/JSON/HTML trace; D03 qualified claim/method authority and interpretation corpus | REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW | Independent authority + Product label decision, not cosmetic assumed fix |
| F03 OCR / verification ambiguity | Extracted/confirmed provenance strings mix concepts; legacy consumers differ | Scanner, Maintenance, History, future Health input eligibility | M[F03]; new OCR verification is owner_recorded; V9 reads verification, not provenance | No extraction/confirmation/fingerprint-to-verification promotion | S03/S05/S08 exact dataflow and legacy corpus; independent D03 decisions | REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW | Claim-state/legacy firewall policy before future authority work; no V9 rewrite |
| F04 reader/version compatibility | Newest persisted selectors and omitted AI version; V9 wire/cache assumptions | Any mixed V2 persistence, Passport/AI/Sale/mobile | M[F04]; exact-version admission, no silent fallback | Unsupported/incomparable unavailable | S05/S08/S17; actual eleven-reader and released-binary/rollback coverage | TECHNICAL UNKNOWN | J13/D10 evidenced admission across participating readers |
| F05 replay manifest | Fingerprint/generic refs not complete historical lawful inputs; redaction loses sources | V2 replay/persistence/history/public limitations | M[F05]; separate lawful result, computation and authority | Missing/private input denies replay; stored display independently decided | S05/S15; D09 pins/resolver/copy rights, independent redacted sufficiency | REQUIRES PRIVACY/LEGAL REVIEW | J05 rights/retention and scientific sufficiency, exact replay/wire mapping |
| F06 sync epoch | Account clearEpoch and current-owner checks lack complete authored ownership/grant tuple | Sync, queued attachment acceptance, offline Health | M[F06]; J09 dual epochs/immutable intent/current release | Quarantine stale command; no account-equality revival | S11/S17; seven scenarios, devices/rollback/frontier evidence | REQUIRES SECURITY REVIEW | J09 reviewed protocol and actual released-client proof under later authorization |
| F07 local storage security | Scoped AsyncStorage/journals not proven encrypted/device-bound; pending rides may remain | Offline/private local cache/queue and deletion claims | M[F07]; J08 key/vault/copy controls | No assumed secure privileged offline content | S10/S18; real-device keystore/backup/clone/logout/restore evidence | REQUIRES SECURITY REVIEW | J04 exposure and J08 actual device control acceptance |
| F08 account deletion / local purge | Local clear before remote outcome; history blocker; cleanup not universal erasure | Account lifecycle/unsynced data/recovery | M[F08]; seven-way policy and staged copy-specific status | No false remote success or automatic blocker removal | S14/S18; blocked/timeout/failure/ack cases and eleven-population evidence | REQUIRES PRIVACY/LEGAL REVIEW | Product sequence + seven lawful decisions + device/provider conditions |

## 19. Structured “signed disposition” format without signatures

No signatures, named reviewers, approval dates or completed sign-off are present. “Signed” here means the eleven-field structured record requested in brief §22. This is a **view of master cells**, not a second master. Each of the 21 records is expanded by the following deterministic mapping; §20 supplies its explicit applicability and status.

| Signed-format field | Exact source for every decision ID `x` |
|---|---|
| Decision ID | M[x, ID] |
| Status | §20 row for x, mapped from M[x, REVIEW TYPE] using the exact vocabulary below |
| Policy text | M[x, PROPOSED POLICY] including its expansion; ALLOWED and DENIED are mandatory constraints |
| Applies to | §20 x Applies, limited by M[x, QUESTION] and M[x, BLOCKS] |
| Does not apply to | §20 x Does not apply; all current behavior remains untouched |
| Default behavior | M[x, DEFAULT BEHAVIOR] |
| Dependencies | M[x, DEPENDENCIES] plus named expansion dependencies |
| Required evidence | M[x, EVIDENCE REQUIRED] |
| Review owner/remit | M[x, ACCOUNTABLE REMIT]; unappointed/unconfirmed remit, not signature |
| Capability impact | M[x, BLOCKS] and M[x, SAFE FUTURE CAPABILITY], expanded in §21 |
| Implementation gate | M[x, IMPLEMENTATION CONDITION], always including G |

Separate signed-status vocabulary: APPROVED FOR FUTURE DESIGN; APPROVED FOR LIMITED NON-PRODUCTION DESIGN; REQUIRES PRODUCT DECISION; REQUIRES PRIVACY/LEGAL; REQUIRES SECURITY; REQUIRES SCIENTIFIC/EVIDENCE AUTHORITY; REQUIRES PROVIDER CONFIRMATION; UNKNOWN; BLOCKED.

Exact mapping used: REQUIRES PRODUCT DECISION → REQUIRES PRODUCT DECISION; REQUIRES PRIVACY/LEGAL REVIEW → REQUIRES PRIVACY/LEGAL; REQUIRES SECURITY REVIEW → REQUIRES SECURITY; REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW → REQUIRES SCIENTIFIC/EVIDENCE AUTHORITY; REQUIRES EXTERNAL PROVIDER CONFIRMATION → REQUIRES PROVIDER CONFIRMATION; TECHNICAL UNKNOWN → UNKNOWN. If later used, OPEN → UNKNOWN and BLOCKED → BLOCKED. APPROVED PRODUCT POLICY would **not automatically map to any design approval**: scope-specific approval evidence would be necessary before selecting either approved signed-format status. Neither approved status is used here.

## 20. Per-record signed-status and applicability view

Every row inherits all eleven fields through §19, not merely a status. “Does not apply” prevents scope expansion; it is not a waiver of unrelated safety rules.

| Decision ID | Status (brief §22 vocabulary) | Applies to | Does not apply to |
|---|---|---|---|
| J01 | REQUIRES PRIVACY/LEGAL | 23 cross-owner field families/aggregates and original rights | Automatic private-byte transfer or legal rights determination here |
| J02 | REQUIRES SECURITY | Seven grantor actors and seven access types, delegation chain | Role-derived factual verification or generic worker self-issuance |
| J03 | REQUIRES PRODUCT DECISION | Proposed closed purpose/action interpretation | Production enums/API schema or action transitivity |
| J04 | REQUIRES SECURITY | Future managed local read/pending exposure options | Instant disconnected recall or online authority issued locally |
| J05 | REQUIRES PRIVACY/LEGAL | Eleven populations, seven account policies, derivative/replay retention | Automatic deletion-block removal, legal periods or global purge promise |
| J06 | REQUIRES PROVIDER CONFIRMATION | Exact provider destination/capability/retention evidence | Consent as provider guarantee or authority over uncontrolled recipients |
| J07 | REQUIRES SECURITY | Admission/commit/release and multi-source/stream ordering | Recall of already irreversibly disclosed bytes |
| J08 | REQUIRES SECURITY | Managed device keys/cache/queues/backup/logout/restore | Claim that existing AsyncStorage is encrypted or all recipients erasable |
| J09 | REQUIRES SECURITY | Eleven operation bindings, invalidation/receipt/rollback | Sync code rewrite or historical receipt as content permission |
| J10 | REQUIRES PRODUCT DECISION | Managed Passport/Sale/public/QR lifecycle and fields | Physical recall of recipient screenshots/exports |
| J11 | REQUIRES SECURITY | Normal/security admin and break-glass operation scope | Evidence verifier or Health override by admin label |
| J12 | REQUIRES PRODUCT DECISION | Five entitlement transitions and nine access capabilities | Health/factual/verification/history changes or legal retention periods |
| J13 | UNKNOWN | UNKNOWN ORIGIN and eleven legacy-reader classes | Historical owner/config inference, V9 reinterpretation or V2 activation |
| F01 | REQUIRES PRIVACY/LEGAL | Retained prior-owner resource paths in affected readers | Allegation of tested exploitation or blanket absence of transfer cleanup |
| F02 | REQUIRES SCIENTIFIC/EVIDENCE AUTHORITY | Public evidence interpretation/label authority | Claim that Passport publishes private document bytes |
| F03 | REQUIRES SCIENTIFIC/EVIDENCE AUTHORITY | OCR/owner/legacy claim semantics across readers | Alleged new-OCR V9 document weighting or retroactive score rewrite |
| F04 | UNKNOWN | Future mixed-version selectors/wire/cache/released readers | Synthetic fixtures as shipped compatibility approval |
| F05 | REQUIRES PRIVACY/LEGAL | Lawful exact replay/input and stored-result separation | Hash-as-proof, erased input reconstruction or scientific sufficiency by policy alone |
| F06 | REQUIRES SECURITY | Original epoch, clear epoch, queued authority and retry | clearEpoch equated to ownership or E1 equated to reacquired E3 |
| F07 | REQUIRES SECURITY | Sensitive local device/journal/copy protection | Partition naming as encryption or universal remote wipe |
| F08 | REQUIRES PRIVACY/LEGAL | Accepted versus blocked deletion and local pending/copy status | Cascading motorcycle removal or automatic historical-owner blocker repeal |

## 21. Dependent capability map — all 16 capabilities

SAFE TO DESIGN = documentary diagrams, concepts, protocols and fixture specifications only within §22; not permission to write even non-production code. SAFE TO IMPLEMENT is NO for every runtime capability under this task. BLOCKED names dependencies, not a command to disable unchanged current service. External review includes lawful data/authority/provider/released-device evidence as applicable; Security is additionally explicit in the master.

| Capability | SAFE TO DESIGN | SAFE TO IMPLEMENT | BLOCKED | REQUIRES EXTERNAL REVIEW | REQUIRES SCIENTIFIC REVIEW |
|---|---|---|---|---|---|
| Health V2 | Documentary architecture/eligibility/replay contracts | NO | D01–D11, J01/J05/J07/J09/J13, F03–F06 | Lawful sources, privacy/legal, authority and release evidence | Yes, physical methods/profiles/causality/calibration/held-out validation |
| Passport | Documentary fields/version/limits | NO | J01/J02/J07/J10/J13,F01/F02/F04 | Privacy/audience/authority and copy policy | Yes for Health/evidence truth claims; not bare layout concepts |
| QR | Documentary parse/trust/freshness distinctions | NO | J02/J04/J07/J10/J13 | Issuer/key/security/device trust and audience review | If claiming evidence/Health truth; decode alone no |
| AI | Documentary minimal DTO/egress/dependency design | NO | J01–J03/J05–J07/J10/J13,F01/F03/F04/F05 | Provider/account terms, privacy/legal | If physical/evidential conclusions; no authority from generated answer |
| Smart Scanner | Documentary candidate/confirmation flow | NO | J02/J03/J06/J08/J13,F03/F07 | Provider/privacy/device/language/data rights | Claim-verification and measured extraction performance separately required |
| Offline | Documentary options/fixture design | NO | J04/J08/J09/J13,F06/F07 | Real device/OS/backup Security evidence | Full offline Health yes; local pending storage itself not a physical model |
| Sync | Documentary tuple/causal/retry protocol | NO | J02/J07–J09/J13,F06/F08 | Released clients/devices, Security/restore evidence | Not transport itself; domain claim authority remains separate |
| Maintenance | Documentary owner-claim/service/generation boundary | NO | J01–J03/J07/J09/J13,F01/F03 | Qualified verifier/source/privacy rights | Yes for performed/condition/Health inferences |
| Ownership transfer | Documentary per-resource/epoch policy | NO | J01/J02/J05/J07/J09/J13,F01/F08 | Privacy/legal field/rights and Security | Where technical facts are claimed independently verified |
| Storage | Documentary planes/version/copy/fence model | NO | J01/J02/J05–J08,F01/F07 | Provider deletion/region, privacy/legal/Security | Not byte storage itself; evidence authenticity separate |
| Account deletion | Documentary seven-way and copy states | NO | J01/J05/J06/J08/J09/J12,F08 | Privacy/legal, providers and device/backup evidence | Replay sufficiency if historical Health is retained/recomputed |
| Billing | Documentary entitlement/truth isolation | NO | J05/J12, J02 source rights | Financial retention and provider commercial confirmations | No score/authority changes permitted; not required for feature counting itself |
| Public sharing | Documentary fields/audiences/lifecycle | NO | J01/J02/J05/J07/J10/J13,F01/F02/F04 | Privacy/legal, issuer/recipient/security review | Public evidence and Health interpretation yes |
| Sale | Documentary ACTIVE/SOLD/contact policies | NO | J01/J02/J07/J10/J13,F01/F02/F04 | Seller/contact rights and public retention | Verification/Health trust claims yes |
| Admin | Documentary least-privilege/incident matrix | NO | J02/J03/J05/J07/J11 | Independent Security/operations and privacy/legal | Role cannot verify; separate D03 mandate for any evidence act |
| Website | Documentary public UX/limitations/route map | NO | J01/J07/J10/J13,F02/F04 | Privacy, bearer/security and reader-release review | If presenting public physical/evidence/Health claims |

## 22. Default DENY matrix and what can continue

No emergency/system override is approved here. A later documented rule would need independently eligible mandate, exact substitute binding, purpose/action/scope/expiry, step-up where relevant, durable audit and post-event review; it cannot manufacture verifier authority, waive privacy/legal constraints by role, or claim global erasure.

| Unknown prerequisite | Result | Why no fallback |
|---|---|---|
| Grantor | DENY | Current owner/admin label not rightful authority |
| Grantee | DENY | Actor or audience must be exact |
| Resource | DENY | Path/hash/linked bike does not identify permitted version/scope |
| Epoch | DENY | Current owner/account equality cannot supply original interval |
| Purpose | DENY | Free text/no reason does not authorize processing |
| Action | DENY | One authorized action never implies another |
| Destination | DENY | No silent provider/tenant/route substitution |
| Revision | DENY | Stale/missing revision cannot mean latest |
| Expiry | DENY | Missing duration is not unlimited lifetime |
| Policy | DENY | Proposal is not approved governing policy |
| Verification authority | DENY | Confidence, OCR, workshop/admin role not mandate |
| Provider capability | DENY | User permission cannot prove processing/delete ability |

**May continue without waiting for every affirmative policy:** documentary inventories, read-only source research, policy option comparison, architecture diagrams, UI concepts drawn in documents, schema-free synthetic fixture **design**, scientific protocol/literature research, catalog/standards research within lawful public access, provider questionnaires and evidence-request design. This is the task's allowed documentary scope, not an APPROVED PRODUCT POLICY or signed-design approval of the unresolved rows.

Dependencies still apply: UI concepts cannot promise deletion/security/verification; fixture sketches must identify missing approvals as assumptions; scientific protocols cannot collect private/field data without separate rights/authority; catalog research cannot claim authenticated fitment from labels; standards research is not compliance evidence.

Non-production prototypes are **not automatically authorized**. Only their documentary design may continue here; executable prototypes, test code, experiments, provider calls with private data, non-production schema changes, migrations or runtime fixes need a separate explicit bounded authorization. “Not Health” and “not production” do not remove J01–J13 dependencies.

## 23. What must wait

The following runtime capabilities remain blocked under this task until their decisions/evidence and separate gate G are satisfied:

1. Permission engine or grant table — J01–J03/J07/J11, RT-F02.
2. Resource authorization — J01/J02/J03/J13/F01, including every retained-resource reader.
3. Protected storage release — J02/J05/J07, RT-F03.
4. Offline privileged content — J04/J08/J09/F07; no guessed duration.
5. Ownership-resource transfer behavior — J01/J02/J05/J07/J09/J13/F01.
6. Public projection survival — J01/J05/J07/J10/F02/F04.
7. Provider egress — J02/J03/J06/J07 plus external destination/copy facts.
8. Account deletion changes — J05/J06/J08/J09/J12/F08; do not simply remove blocker.
9. Future Health V2 persistence — D01–D11/J05/J07/J13/F04/F05.
10. V2 Passport projection — same Health gates plus J01/J10/F02/F04.
11. V2 QR trust — Passport dependencies plus issuer/key/time policy J02/J04/J10.
12. Full offline Health — all V2 gates plus J04/J08/J09/F06/F07.
13. Production sync rewrite — J07/J08/J09/J13/F06 and released-device evidence.

Later capabilities can be considered separately only when their own dependency slice is evidenced; they need not await unrelated numerical-model selection for a bounded privacy design. That is prioritization, not permission to fix current source in this task. External approval cannot be bypassed for personal-data retention/erasure/disclosure, provider guarantees, privileged local/incident security or physical/evidence/Health claims. No manufactured named reviewer or signature can close them.

## 24. Integrity and coverage evidence

Only this new Markdown file is within the write scope. Baseline SHA256 comparison covers all 1,458 tracked files, including the five frozen V9 files: `artifacts/api-server/src/lib/healthEngine.ts`, `artifacts/api-server/src/lib/healthEngine.test.ts`, `artifacts/api-server/src/routes/healthIntelligence.ts`, `artifacts/rahal/context/HealthContext.tsx`, `artifacts/rahal/lib/healthPhase9.ts`. A mismatch is a stop/report condition, not permission to repair another file.

Coverage inventory for the authoring check: one 16-column/21-row master; eight namespace-crosswalk rows; 23 J01 field families; seven grantor actors × seven access types; 18 proposed purposes and 12 actions; explicit OPEN offline duration; eleven deletion populations and seven account questions; three authorization checkpoints; twelve local controls; eleven sync bindings and seven scenarios; public/Sale source states; three admin classes × seven rights; five billing transitions × nine capabilities; eleven legacy reader classes; eight F dispositions × eight columns; eleven signed-format field mappings and 21 explicit applicability/status rows; sixteen capabilities × the five required disposition dimensions; twelve unknown→DENY rows; final 21 exact primary classifications.

Observed authoring validation: HEAD matches the specified baseline; all 1,458 tracked working files have the same SHA256 as their corresponding Git baseline blobs, including all five frozen V9 paths. Tracked diff is empty; the only untracked file is this document. The supplied `/tmp` hash map was readable during initial research but unavailable at final validation, so the final comparison used the exact immutable Git baseline directly rather than claiming a successful reread of that map. Structural checks found 21 master rows with exactly 16 columns, matching final primary classifications, all stated supporting table counts and no inconsistent Markdown table widths. These checks establish unchanged bytes and documentary coverage, not policy acceptance.

Final handoff checks independently confirmed byte identity against all 1,458 Git baseline files, consistent table widths, the single 16-column/21-row master, 23 field families, and 21 final classifications matching their master rows. A development `/api/healthz` screenshot attempt received connection refused; no application check succeeded, and no workflow was started or changed for this documentation task.

Integrity validation is a documentary/hash/table check only, not application acceptance, an additional independent review or a task-completion sign-off. No runtime/tests/schema/API/migration/permission enforcement/grant table/storage/ownership/AI/Passport/QR/Billing/Sync/Offline/Health V9 file is changed. No Health V2 activation, source backfill, workflow start/restart, production request, secret inspection or provider/device operation is performed. Current source gaps remain unchanged; no successful security/privacy/compatibility/erasure test is claimed.

## 25. Final decision gate — explicit 21 primary classifications

These exactly repeat M[x, REVIEW TYPE]; supporting reviews remain dependencies, and signed-format status remains the separate §20 view.

| ID | Primary classification |
|---|---|
| J01 | REQUIRES PRIVACY/LEGAL REVIEW |
| J02 | REQUIRES SECURITY REVIEW |
| J03 | REQUIRES PRODUCT DECISION |
| J04 | REQUIRES SECURITY REVIEW |
| J05 | REQUIRES PRIVACY/LEGAL REVIEW |
| J06 | REQUIRES EXTERNAL PROVIDER CONFIRMATION |
| J07 | REQUIRES SECURITY REVIEW |
| J08 | REQUIRES SECURITY REVIEW |
| J09 | REQUIRES SECURITY REVIEW |
| J10 | REQUIRES PRODUCT DECISION |
| J11 | REQUIRES SECURITY REVIEW |
| J12 | REQUIRES PRODUCT DECISION |
| J13 | TECHNICAL UNKNOWN |
| F01 | REQUIRES PRIVACY/LEGAL REVIEW |
| F02 | REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW |
| F03 | REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY REVIEW |
| F04 | TECHNICAL UNKNOWN |
| F05 | REQUIRES PRIVACY/LEGAL REVIEW |
| F06 | REQUIRES SECURITY REVIEW |
| F07 | REQUIRES SECURITY REVIEW |
| F08 | REQUIRES PRIVACY/LEGAL REVIEW |

**WHAT IS NOW DECIDED:** documentary non-inheritance/non-promotion constraints, conservative denial defaults, exact latest-F namespace and preservation of all RT residuals, explicit accountable remits/dependencies and source-bound scope. These decisions do not constitute APPROVED PRODUCT POLICY.

**WHAT REMAINS OPEN:** every affirmative field/grantor/purpose/lease/retention/destination/fence/device/sync/survival/admin/downgrade/origin/compatibility policy or proof needed by the 21 rows; whole D01–D11. No approved duration, legal conclusion or scientific winner.

**WHAT IS BLOCKED:** the thirteen runtime capability groups in §23 and the dependent implementations in §21; no current behavior is changed or newly authorized.

**WHAT CAN MOVE FORWARD:** §22 documentary and lawful read-only research/fixture/concept design only. No executable prototype authorization inferred.

**WHAT REQUIRES EXTERNAL REVIEW:** original/third-party rights, retention/erasure and financial/audit duties, provider destination/copies, legitimate claim/issuer mandates, actual shipped readers/devices and independent acceptance.

**WHAT REQUIRES SCIENTIFIC REVIEW:** F02/F03 evidence authority and public interpretation; F05 redacted/full input sufficiency; all physical/model/eligibility/causal/mileage/field validity needed for Health V2. Product permission cannot substitute.

**WHAT REQUIRES SECURITY REVIEW:** J02/J04/J07/J08/J09/J11/F06/F07 primarily, and the audience, egress, public/bearer, device/deletion and release aspects of every dependent row. No existing guard or source inspection proves deployed security.

## 26. Final section

CATEGORY J POLICY + AUTHORITY ADJUDICATION

DECIDED: Documentary constraints, default denials, source-grounded scopes and namespace crosswalk only; no APPROVED PRODUCT POLICY or sign-off invented.
OPEN: J01–J13/F01–F08 affirmative policies and evidence gates; RT-F01–RT-F08 residuals; whole D01–D11.
BLOCKED: All dependent runtime capabilities in §23; permission engine, protected release, new erasure/transfer/public/egress/offline/sync behavior and Health V2 integration.
UNKNOWN: Real origin/released-reader compatibility, device/key/time/backup protection, actual provider/copy/retention/deletion facts and distributed release guarantees.

REQUIRES PRODUCT DECISION: Primarily J03/J10/J12; field, delegation, offline promise, deletion sequence and UX dependencies remain Product decisions too.
REQUIRES PRIVACY/LEGAL: Primarily J01/J05/F01/F05/F08; all applicable original/third-party rights, destinations, public survival, financial/audit and archive decisions.
REQUIRES SECURITY: Primarily J02/J04/J07/J08/J09/J11/F06/F07; cross-cutting egress, public/bearer, deletion and compatibility controls.
REQUIRES SCIENTIFIC / EVIDENCE AUTHORITY: Primarily F02/F03; F05 sufficiency and D01–D11 physical/claim/model requirements where used.
REQUIRES PROVIDER CONFIRMATION: Primarily J06; actual tenant/model/route/subprocessor/region, training/log/backup/retention/cancellation/deletion capability and copy-specific evidence.

CAPABILITIES SAFE TO CONTINUE: Documentary design and lawful read-only research in §22 only; no automatic non-production code permission.
CAPABILITIES STILL BLOCKED: Every runtime implementation in §21/§23 pending its dependencies, external/scientific/security decisions and separately bounded authorization.

PRODUCTION IMPLEMENTATION AUTHORIZATION:
NO

ONE NEXT GATE: Accountable documentary disposition by legitimately eligible Product, Privacy/Legal, Security and required Evidence/Provider remits of this single 21-decision register, supplying scoped decisions and authentic missing evidence or explicitly retaining OPEN; no extra independent review round or implementation follows automatically.

DO NOT IMPLEMENT: Runtime, schemas, migrations, APIs, UI, tests, permissions/grants, ownership, storage, Passport, QR, AI, Billing, Sync, Offline, V9 changes or Health V2 activation under this document. Authorization remains NO.