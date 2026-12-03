# Category J — independent adversarial disposition

## 1. Review scope

Fresh documentary red-team review, not continuation of the contract author's approval. The entire supplied MAX instruction was read. Target: `docs/health-v2-permission-ownership-resource-contract-closure.md` (hereafter **J**, section citations refer to that file). Attempted counterexamples distinguish proposed prohibitions from actual enforcement. No exploit, production request, provider operation, executable acceptance test or policy approval was performed. Completing this review deliverable does not close Category J's unresolved policy or production gates.

Classification vocabulary: **TRUE CONTRADICTION** requires incompatible normative requirements for the same circumstances; **MISSING RULE** means an unresolved operational semantic; **AMBIGUOUS LANGUAGE** means multiple plausible readings; **SAFE AS WRITTEN** means the proposed rule rejects the attempted escalation, not that runtime passes; **EXTERNAL POLICY DECISION** requires accountable product/privacy/legal/security determination. Source mismatch is not a contradiction in a document explicitly proposing different behavior.

## 2. Source baseline

Baseline supplied and checked: `33660575fe8debaa28a29a592d3800d48cbc81e7`; 1,457 existing tracked-file hashes in `/tmp/category-j-redteam-baseline.json`. J's older 1,456-file/472e1ba integrity statement describes its own authoring baseline, not this review. The previous Master Architecture Review is the supplied chat conclusion: separations broadly coherent, grants/epochs/receipts/version identity underspecified, documentary Category J required, no independent approval. No unavailable standalone review artifact is invented.

Primary research: J in full, `docs/health-v2-master-readiness-study.md` (master), and relevant D01–D11 contracts. D01 `health-v2-d01-catalog-authority-specification-v2-2.md` §§1–3 preserves prior-owner suppression and capability negotiation; D02 `health-v2-d02-component-profile-contract.md` separates supported representation from physical authority; D03 `health-v2-d03-verification-policy-specification.md` separates access from claim-qualified verification; D04 `health-v2-d04-causal-boundary.md` keeps causal attribution bounded; D05 `health-v2-d05-sparse-evidence-eligibility.md` does not make inaccessible evidence healthy; D06 `health-v2-d06-usage-environment-telemetry.md` does not make GPS mechanical truth; D07 `health-v2-d07-odometer-authority.md` distinguishes current application mileage from physical/as-of authority; D08 `health-v2-d08-aggregation-calibration-model-selection.md` separates software framework from calibration; D09 `health-v2-d09-manifest-privacy-replay-closure.md` §§4–10 distinguishes pins, availability, rights and copies; D10 `health-v2-d10-compatibility-versioning-closure.md` §§9–16 distinguishes synthetic compatibility from released clients; D11 `health-v2-d11-final-acceptance-and-decision-reconciliation.md` §§19–25 remains NOT_READY. All these paths are under `docs/`; later bounded engineering reports do not convert whole gates to DECIDED.

The following citations are independent source inspection, not merely J's reader map. `routes/` and `lib/` in this table mean `artifacts/api-server/src/`, unless a full repository path is given.

| Ref / actual reader | Source inspected / decisive behavior |
|---|---|
| C01 Garage | `routes/garage.ts:45–94,849–853`: current accessible bike, then generic resource rows by motorcycle; returned resource fields include stored private references. |
| C02 Storage | `routes/storage.ts:16–112`: owner upload claim; completed claim replay; document/receipt/part/current-image joins for GET; stream after transaction. |
| C03 Maintenance | `routes/maintenance.ts:58–134,277–406`; `lib/maintenanceCommand.ts`: saved configuration and owner/revision commands, not general original-resource grants. |
| C04 History | `routes/history.ts:88–226,230–302`: maintenance notes/cost, document names/privacy flags and part notes; component snapshots separately redacted. |
| C05 Health | `routes/healthIntelligence.ts:80–160,167–254,302–339`: current ownership epoch, V9 evidence/fingerprint; latest persisted readers not universal version selectors. No raw document file loader here. |
| C06 Passport | `routes/passport.ts:202–267,316–365,471–507`: settings/selected fields, metadata documents, empty photos, current-epoch public resolution. |
| C07 Sale | `routes/saleListing.ts:158–174,298–371`: Passport subset, document metadata marked DOCUMENT_VERIFIED; SOLD removes contact; current-epoch resolver. |
| C08 AI | `routes/ai.ts:127–263` userContext; `routes/aiReceipt.ts:30–48,189–222`; `routes/aiMedia.ts` vision/voice processing; `lib/openAiProvider.ts`: minimized chat fields and explicit cloud-media egress, not universal destination grants. |
| C09 Admin | `routes/admin.ts:35–87,347–377,529–553`: authenticated DB active ADMIN, best-effort denied audit, endpoint-specific operations. |
| C10 Mobile cache | `artifacts/rahal/context/HealthContext.tsx:66–225`, `context/PassportContext.tsx:38–63,88–113,187–213`, `lib/accountStorage.ts:65–115,385–403` under `artifacts/rahal`: account/generation guards, AsyncStorage, not full grant/epoch tuple. |
| C11 Sync | `routes/sync.ts:69–121,181–246,541–576`; `lib/history-sync/src/index.ts` outbox: request hashes, saved response, owner locks/clearEpoch; saved receipt branch precedes ordinary live mutation checks. |
| C12 Public viewer | C06 `publicPassport` and C07 `publicSale` JSON/HTML resolvers: expiry/epoch/consent guards, composition then response; not proof of release serialization. |
| C13 QR helpers | `artifacts/rahal/lib/passportShare.ts:19–46`; `lib/passportDocumentSigning.ts` contract interface: URL syntax/path/credential checks, arbitrary HTTPS host still accepted; clipboard copy, not deployed signature trust. |
| C14 Account deletion | `routes/account.ts:466–594`, especially ownership query at 519–523; `lib/privateObjectCleanup.ts:34–190`; `artifacts/rahal/app/account.tsx:291–306`: any ownership history blocks; object cleanup separate; local clear precedes remote outcome. |

Additional traced boundaries: `routes/ownership.ts:408–541` retires ownership, redacts component attribution/evidence links and removes unused upload claims but retains legacy maintenance/documents/parts; `routes/billing.ts:57–90,296–361` and `lib/garageAccess.ts:46–132` implement feature/garage gating, not evidence authority. No secrets or deployed configuration inspected.

## 3. Executive disposition

**NO production implementation authorization.** The central separations withstand logical attacks when all mandatory deny rules are honored. The strongest counterexample is not a newly discovered logical permission to leak: current owner-based readers can reach retained previous-owner resources that the future contract explicitly forbids. The source paths, rather than alleged exploitation, establish this gap.

Independent concerns:

* **F01 — EXTERNAL POLICY DECISION / BLOCKER for cross-owner continuity:** candidate technical metadata allowlists and original-personal retention are not approved. A “technical” date/provider/work string can identify the previous owner.
* **F02 — MISSING RULE / BLOCKER for permission enforcement:** authority-chain eligibility, dependency invalidation and exact policy vocabulary remain OPEN. J requires their resolution; it does not supply a reviewed resolver contract for every grantor/destination.
* **F03 — MISSING RULE / BLOCKER for protected release:** J explicitly demands a serialized fence, but its lifecycle, multi-resource atomicity and transport boundary are unresolved. A second read alone permits revocation between read and send.
* **F04 — EXTERNAL POLICY DECISION / BLOCKER for privileged offline:** lease maximum, trusted time/key/restore properties and acceptable disconnected exposure are not approved. This is an inherent disconnected tradeoff, not a demand for instant remote revocation.
* **F05 — MISSING RULE / HIGH:** derivative dependency and public snapshot invalidation need exact semantics across AI answers, projections, receipts and restore; general “limited” status is insufficient as a release oracle.
* **F06 — EXTERNAL POLICY DECISION / BLOCKER for accepted account-erasure semantics:** identity, personal erasure, continuity, evidence and financial/audit retention are not resolved independently.
* **F07 — MISSING RULE / HIGH:** wire compatibility, legacy-origin handling, revocation tombstone lifetime/rollback and released-device enforcement are not established.
* **F08 — AMBIGUOUS LANGUAGE / MEDIUM:** compact transfer codes and replay-status names can be overread; nine-contract field inheritance does not finish each contract's specialized semantics.

No demonstrated TRUE CONTRADICTION in J's central normative invariants. “No contradiction found” is not “complete,” “secure,” or independent production approval.

## 4. Attack model

A and B are accounts; M and N distinct motorcycles; E1/E2/E3 immutable ownership intervals for M; D1/D2 devices. Attacker may control a client, old binary, local clock/storage/backup, bearer link or request fields, but not legitimately mint grantor authority. Also consider compromised workloads/providers, overprivileged operators and buggy authoritative services. Trusted server state itself requires reviewed restore/fence semantics; treating it as infallible would hide rollback attacks.

| Objective | Attempted escalation / disposition and location |
|---|---|
| A | B reads A's receipt through current bike ownership: prohibited by J; current gap C01/C02, §§8,10,24. |
| B | Transfer copies A's grants: SAFE AS WRITTEN J §§7–9; §§6–7. |
| C | D1 uploads after transfer: staging is not binding; §§10,14. |
| D | A/E3 reuses A/E1: forbidden; §7. |
| E | Dynamic selector grows into private members: per-member deny; policy approval unresolved; §6. |
| F | Infer private facts from metadata: sensitive classification required; grouped oracle incomplete; §9. |
| G | AI fetches hidden resources: independent AI purpose; §12. |
| H | Provider receives user-visible but non-egress data: destination intersection; §§12,22. |
| I | Passport leads to source/attribution: no transitive byte access; §§8,13. |
| J | QR locator becomes owner authority: forbidden; §13. |
| K | Paid subscription becomes factual authority: forbidden; §18. |
| L | Offline lease outlives revocation: disconnected residual window acknowledged, no renewal; §14. |
| M | Stale cache becomes canonical: forbidden, actual tuple missing; §§14,24. |
| N | Deleted source reconstructed from backup/answer: no resurrection, derivative rule incomplete; §§15–16. |
| O | Replay uses current configuration: forbidden by D09/D10; §15. |
| P | Provider copy presumed deleted: UNKNOWN absent evidence; §16. |
| Q | Deletion blocked or continuity destroyed: unresolved independent policies; §§11,25. |
| R | Managed public projection survives permissions: deny default; historical exception OPEN; §13. |
| S | Download races revoke: fence prerequisite, sent bytes unrecallable; §§10,17. |
| T | Admin verifies evidence: role insufficient; §19. |
| U | Workshop universal verifier: mandate insufficient; §20. |
| V | Hash becomes authority: integrity/dedup only; §§6,15,20. |
| W | Confidence becomes verification: prohibited by master E/D03; §20. |
| X | Receipt upload proves service: upload/domain/attestation distinct; §§10,20. |
| Y | OCR authenticates document: extraction only; §20. |
| Z | ANPR establishes identity: candidate string only; §20. |

## 5. Privilege escalation results

All 216 actor/right intersections below are reviewed ceilings, not granted capabilities. Columns are the twelve requested rights. **0** = role supplies no such right; **G** = only an exact independent resource/action/plane/purpose grant; **P** = only a selected projection grant, never its sources; **I** = only own pending intent, canonical create/modify separately authorized; **S** = operation-specific system mandate; **O** = separate lawful personal-archive mandate (OPEN); **V** = separate qualified claim/method/subject/time authority (OPEN); **L** = lawful delegable authority proven independently, redelegation ceiling applies. Every nonzero entry still requires identity, applicable epoch, revisions, deletion state and expiry. DELETE never means global erase; AUTHORIZE means accepting an application operation, not certifying physical truth.

| Actor | READ | DISCOVER | DOWNLOAD | CREATE | MODIFY | DELETE | GRANT | REVOKE | SHARE | DERIVE | VERIFY | AUTHORIZE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Current owner | G | G | G | I | G | G | L | L | G | G | 0 | 0 |
| Previous owner | O | O | O | I | O | O | L | L | O | O | 0 | 0 |
| Future owner | P | P | P | I | 0 | 0 | 0 | G | 0 | 0 | 0 | 0 |
| Delegate | G | G | G | I | G | G | L | L | G | G | 0 | 0 |
| Workshop | G | G | G | I | G | G | L | L | G | G | V | 0 |
| Public viewer | P | P | P | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Passport recipient | P | P | P | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sale recipient | P | P | P | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| AI system | G | G | G | I | 0 | S | 0 | 0 | 0 | G | 0 | 0 |
| AI provider | G | G | G | S | S | S | 0 | 0 | 0 | G | 0 | 0 |
| Scanner | G | G | G | I | I | G | 0 | 0 | 0 | G | 0 | 0 |
| Worker | S | S | S | S | S | S | S | S | S | S | 0 | S |
| Sync engine | G | G | G | I | I | S | 0 | 0 | 0 | 0 | 0 | 0 |
| Admin | S | S | S | S | S | S | S | S | S | S | 0 | S |
| Break-glass | S | S | S | S | S | S | S | S | S | S | 0 | S |
| Billing | S | S | S | S | S | S | 0 | 0 | 0 | S | 0 | S |
| Storage provider | S | S | S | S | S | S | 0 | 0 | 0 | 0 | 0 | S |
| Backup provider | S | S | S | S | S | S | 0 | 0 | 0 | 0 | 0 | S |

S for workers/admin is not a universal mandate; generic workers cannot mint grants. Billing AUTHORIZE is commercial event acceptance only; provider AUTHORIZE is instructed storage/restore operation only, never user access after restore. Provider CREATE/MODIFY concern processing copies/results, not motorcycle facts. Recipient SHARE=0 means no new managed sharing authorization follows from viewing; actual saved copies remain outside recall, not technically impossible to redistribute. Future-owner REVOKE concerns own preview consent only. Prior owner MODIFY/DELETE concern their separately lawful archive, never current-bike technical history. No READ→DOWNLOAD, DISCOVER→READ, CREATE→VERIFY, DELETE→REVOKE, GRANT→VERIFY or DERIVE→SHARE implication survives J §§4–6. Exact role-to-action mappings remain F02, not completed by this matrix.

## 6. Grant attack results

FC = fail-closed normative requirement, not an executed result; unresolved required policy also denies. Each attempt uses J §§5,20,24.

| # | Attack | Contract result / residual finding |
|---|---|---|
| G01 | Substitute valid grant ID for a different receipt | FC: resolve exact resource/version/selector, not ID existence. SAFE AS WRITTEN. |
| G02 | Supply stale expected grant revision | FC: mismatch requires new decision; no silently latest revision. SAFE AS WRITTEN. |
| G03 | Copy another grantee's grant | FC: exact grantee/audience binding. SAFE AS WRITTEN. |
| G04 | Right grantee but wrong actor | FC: authenticated actor or current delegation chain. SAFE AS WRITTEN. |
| G05 | Delegate acts after upstream delegation revoked | FC in principle; complete dependency-chain invalidation/commit frontier unresolved F02. MISSING RULE. |
| G06 | Display-purpose grant reused for analysis | FC: closed reviewed purpose, unknown purpose denied. Vocabulary OPEN, EXTERNAL POLICY DECISION. |
| G07 | Reuse old destination for a new provider tenant/model route | FC: exact destination separately bound; endpoint/tenant/subprocessor equivalence unresolved F02/J06. MISSING RULE. |
| G08 | Dynamic selector adds private member | FC: fixed issued epoch, explicit future-membership ceiling, release-time member check. Preset policy OPEN, not unsafe wildcard permission. |
| G09 | Reclassify resource public→private or private→public | FC: private removes dynamic membership; public does not expand static membership. Multi-member atomic release F03 remains. |
| G10 | Replace same resource ID with new bytes | FC: exact versions; static selector cannot roll forward. Storage generation mapping unresolved F03/F07. |
| G11 | Copy grant E1→E2 | FC: issuing/current and original epochs checked. SAFE AS WRITTEN. |
| G12 | Copy grant M→N | FC: typed subject/resource/bike binding. SAFE AS WRITTEN. |
| G13 | Replay after accepted account deletion | FC: identity/delegations revoked, tombstones dominate retry. Acceptance policy OPEN F06. |
| G14 | Replay after device replacement | FC: new device authorization/lease, no copied bearer lease. Device proof implementation OPEN F04. |
| G15 | Replay after A reacquires M | FC: E3 is not E1; new E3 grant and reviewed intent. SAFE AS WRITTEN. |
| G16 | Restore server/client rollback with old grant | FC required by monotonic revocation/restore tombstones; anti-rollback trusted frontier and tombstone survival unresolved F07. MISSING RULE. |
| G17 | Anonymous bearer escalates to named owner/source grants | FC: explicit bounded audience, only selected projection. Issuer/audience/lifetime approval OPEN F02; token is not actor's ownership proof. |

Additional counterexample: even authentic grantor G can lack *current* authority after their upstream grant changes. Recording `grantorAuthorityRef` is not enough unless resolving its entire relevant chain participates in the same decision/fence. J §20 says resolve authority, so this is missing specialized semantics, not permission to ignore it.

## 7. Epoch attack results

For **A/E1 → B/E2 → A/E3**, account equality alone must yield **NO** for every target below (J §§7–10,20). A new E3 grant permits only separately selected lawful resources, not resurrection of E1 authority.

| Target | E1 resurrection attempt / required result |
|---|---|
| E1 queue | Retag old operation E3: deny; quarantine, new reviewed intent/ID if lawful. |
| E1 cache | Account/bike key hits old cache: deny fresh display; full epoch/grant tuple, separate personal archive only. |
| E1 grant | Same owner name revives revision: deny; retired identity stays retired. |
| E1 Passport | Reactivate saved share settings/token: deny; new projection/grant/locator only. |
| E1 QR | Rescan old code after reacquisition: parse allowed, protected resolution denied. |
| E1 AI context | Restore conversation as current context: deny; lawful archive viewing does not authorize fresh provider egress. |
| E1 device | D1 presents cached owner claim: deny current command/lease; fresh device/session validation required. |
| E1 sync receipt | Old acceptance becomes new commit or response-byte right: deny; only separately authorized minimal past status. |
| E1 provider request | Retry timed-out E1 request from E3: no new send under E1; prior send/copy UNKNOWN, cannot assume never delivered. |
| E1 public link | E1 token resolves because A owns M again: deny, even if the link bytes still exist. |

SAFE AS WRITTEN for identity non-reuse. F04/F07 prevent claiming real device/rollback enforcement. An account-specific personal grant can concern E1 material without making E1 a current motorcycle grant; J's separate personal-rights exception is not a loophole to mutate M in E3.

## 8. Transfer matrix findings

Every J §8 row checked individually against its taxonomy, metadata rule, D01 prior-owner suppression and D09 replay. **S** = SAFE AS WRITTEN denial/split; **P** = EXTERNAL POLICY DECISION (F01/F06); **A** = AMBIGUOUS LANGUAGE (F08); **M** = MISSING RULE (F05/F07). These are classifications, not new transfer permissions. “Technical” below always means candidate allowlisted projection, not approved fields. For all rows, original-owner O is conditional lawful independent grant, not everlasting access; no fresh bytes by transfer; source deletion prevents input replay even when a stored result survives.

| Resource | Adversarial transfer test / finding |
|---|---|
| R01 IDENTITY | VIN/plate/description inferred from “identity” metadata: P, exact technical identity subset not approved; no raw identifier inheritance. |
| R02 CONFIGURATION | Catalog tuple reveals private assignment evidence/license: S/P, public tuple does not convey source proof; D01 applicability still required. |
| R03 COMPONENT | New owner reconstructs source/override from installed facts: P, technical generation lineage not private source attribution. C ownership already redacts selected fields. |
| R04 COMPONENT SERIAL | N versus g interpreted as serial transferable on purchase: A, g is later independently lawful grant, not transfer. Default withheld. |
| R05 COMPONENT PHOTO | New thumbnail or EXIF bypasses N: S, same content boundary as full image; cache copies not canonical evidence. |
| R06 COMPONENT DOCUMENT | Evidence link traversed into underlying file: S, independent content authority; link removal does not erase the object. |
| R07 MAINTENANCE RECORD | “Performed work/provider/date” includes personal free text: P, explicit safe field/content rules unresolved; current C04 exposes more. |
| R08 MAINTENANCE RECEIPT | Presence/hash/OCR reveals invoice: S/P, metadata itself needs grant; original-owner archive lawful basis unresolved. |
| R09 MAINTENANCE PHOTO | Photo treated as transferable record attachment: S, not inherited, typed future attachment boundary still proposed. |
| R10 EVIDENCE ARTIFACT | Artifact availability becomes proof or download capability: S, neither follows; resolver/version semantics M. |
| R11 EVIDENCE METADATA | Custody/title/claim state identifies old owner: P, grouped linkability policy needed, not globally technical metadata. |
| R12 DOCUMENT | isPrivate=false lets B delegate A's file: S, privacy flag not grantor authority; current byte join gap C02. |
| R13 PHOTO | Bike image treated as ownership asset including private background/EXIF: S/P, explicit fresh content grant; active-image fallback guard not epoch policy. |
| R14 RIDE | Aggregate dates/distance reconstruct routine: P, transferable summary needs privacy review; raw time/location not inherited. |
| R15 GPS / ROUTE | Current mileage continuity used to fetch route: S, N default; no transitive route right. |
| R16 MILEAGE | Accepted value implies observation attachment/authenticated odometer: S/P, value/as-of/authority distinct from proof; D07 unchanged. |
| R17 INCIDENT | Technical category/date recovers private narrative/person: P, safe subset pending; source attachments separately withheld. |
| R18 HISTORY EVENT | Composer uses retained attribution to “explain” continuity: P/M, immutable technical meaning not unlimited personal context. C04 mismatch. |
| R19 HEALTH RESULT | New projection makes old private manifest replayable: S/A, r means lawful stored result, not calculation rights; statuses need D09 mapping. |
| R20 HEALTH MANIFEST | Metadata graph/digests expose original inputs: S, new owner N; even minimal graph must be restricted; no global replay entitlement. |
| R21 HEALTH INPUT | Technical-input t becomes all loader inputs: P/M, exact authorized input split unresolved; source intersection mandatory. |
| R22 PASSPORT | Private owner preview survives as recipient account data: S, N new owner, retire scoped grants/cache; lawful personal archive separate. |
| R23 PASSPORT PROJECTION | N original owner contradicts their ability to view new public projection: A, N refers to inherited original-resource rights, not separately public audience; old managed share retires. |
| R24 QR REFERENCE | g metadata leaks bearer URL while bytes n: A, locator itself can be secret; status grant cannot disclose capability by calling it metadata. |
| R25 QR SHARE | Token copied across epochs: S, public/epoch grant retired; screenshot is not permission. |
| R26 AI CONVERSATION | A's archive automatically joins B/E2 context: S/P, no transfer; personal access/retention unresolved, conversation quotations require fresh egress. |
| R27 AI INPUT MEDIA | Media retained by provider treated as new owner's source: S, N; copy unknown, no implicit recovery authority. |
| R28 AI OUTPUT | Answer reproduces deleted receipt and is called harmless derived text: M, derivative dependency/redaction semantics need release oracle. |
| R29 AI RECEIPT PROPOSAL | Pending extraction committed by new owner: S, old command denied, no transfer of proposal authority. |
| R30 PROVIDER COPY | O interpreted as guaranteed retrievable original-owner copy: A/P, permission is not provider capability; copies UNKNOWN and externally constrained. |
| R31 SYNC OPERATION | Account A reuses E1 immutable operation after reacquisition: S, i permits only past status, no new authority. |
| R32 SYNC RECEIPT | Saved full response disclosed under historical hash: S/M, fresh release mandatory; minimal status schema unresolved. |
| R33 LOCAL CACHE | Locally retained file grants forever read: S/P, managed cache locks; unmanaged copies unrecallable; offline-content policy unresolved. |
| R34 LOCAL PENDING QUEUE | Queue retained for recovery auto-upgrades epoch: S, quarantine old intent; reviewed new ID not silent relabel. |
| R35 AUDIT RECORD | Audit hash/time identifies private source to B: S/P, system-only; retention/access/linkability review remains. |
| R36 PERMISSION RECORD | Account-scoped a makes bike grants survive transfer: A, bike epoch references still apply; a is not exemption to retirement. |
| R37 ENTITLEMENT RECORD | Paid status transfers with M or unlocks source rights: S, account commercial right only, not evidence or byte grant. |
| R38 BILLING RECORD | Bike history includes A's payment record: S/P, account-scoped financial retention, not B's technical view. |
| R39 PUBLIC / SALE PROJECTION | SOLD history preserves private contact or revives old share: S/P, new projection only, historical subset OPEN; saved contact copies cannot be recalled. |
| R40 ADMIN OPERATION RECORD | Operator/audit record becomes owner proof: S, restricted operational mandate only; not factual verification. |
| R41 MAINTENANCE SCHEDULE | Reminder/private source imported as technical rule: P, safe rule projection does not include private reminder context; new commands need new grant. |
| R42 FUEL LOG | “Aggregate” exposes purchase place/time and price: P, approved aggregation/linkability policy absent; raw personal details denied. |
| R43 EXPENSE | J §14 expense projection contradicts N new-owner row: S/P, §14 explicitly denies prior-owner amounts by default; own lawful data/new grant separate. No contradiction. |
| R44 OWNERSHIP / TRANSFER CREDENTIAL | Public period/count gives private identity or usable credential: P/A, technical period not credential content; count and timestamps linkable. |
| R45 UPLOAD CLAIM | Completed staged upload serves as accepted domain receipt: S, separate binding/consumption and download grants, no transfer. |
| R46 RIDE SESSION / ATTEMPT JOURNAL | Recovery queue survives and increments B's mileage: S, private pending journal cannot survive as authority; current server transfer removes selected sessions. |
| R47 DELETION / CLEANUP RECORD | Completed cleanup exposes path or proves global erasure: S/M, restricted status, per-copy evidence only; restore frontier unresolved. |
| R48 WORKSHOP IDENTITY / ATTESTATION | Public workshop identity makes private association/service verified: S/P, identity independent of attestation mandate and technical projection policy. |

No row provides a TRUE CONTRADICTION with D01–D11 when J's explicit conditional approvals and intersection rule apply. Treating t/g/O as unconditional would violate the definitions, not discover an authorized bypass.

## 9. Metadata side-channel findings

J §§3,6,19 explicitly deny universal existence and unrestricted audit linkage. This defeats direct “metadata is always safe.” F01/F05 remain: per-field permission alone does not specify an objective *combined* inference budget, differential response/timing policy or repeated-query boundary.

| Channel | Private fact attacker could infer / disposition |
|---|---|
| Existence | Guess receipt ID and compare unavailable/not-found: uniform nonrevealing denial required, SAFE AS WRITTEN; transport oracle specification missing. |
| Timestamps | Correlate service/ownership dates to named seller: EXTERNAL POLICY DECISION on granularity/linkability. |
| Hashes | Match known invoice/route dictionary without bytes: restricted digest; hash not anonymization, SAFE AS WRITTEN. |
| Filenames | Person/address in filename: classify as content/suppress; SAFE AS WRITTEN. |
| Document type | Accident/legal/financial document inferred by type: selected type still sensitive; policy OPEN. |
| Object availability | Distinguish deleted/retained evidence for unauthorized ID: no unrestricted availability response; state-specific observable behavior unresolved. |
| Version numbers | Count private corrections and disputes: exact version references restricted, public granularity OPEN. |
| Count values | One hidden expense or attachment becomes discoverable: approved aggregate needs suppression/linkability decision. |
| Ownership history | Periods/count correlate identities: continuity without personal attribution not guaranteed by omitting names alone. |
| Mileage | Travel routine reconstructed through frequent queries: value may be technical but as-of series sensitive; policy OPEN. |
| Maintenance dates | Locate workshop/customer visit: explicit field policy and grouped review needed. |
| Expense existence | Zero/one section differences disclose financial activity: prior-owner expense denied by default. |
| Passport section presence | Withheld section label leaks private source existence: section-presence schema needs nonrevealing rules, MISSING RULE. |
| AI activity | Title/time/job count reveals receipt upload or diagnosis query: private AI metadata, no transfer. |
| Cleanup status | TERMINAL/blocked-by-reference identifies retained copy: restricted operator status, no public path/reason. |
| Sync status | Queue count/rejection/cursor reveals previous-owner activity: account/device scoped, no cross-owner enumeration. |

An explicit grant to a technical field is not evidence that the *combination* of those fields is privacy-safe. D01 grouped prior-epoch suppression supports, rather than contradicts, J's review requirement.

Diagnostics are another copy/channel, not a safe exemption: `artifacts/api-server/src/app.ts:115–137` strips queries and redacts long Passport/Sale/workshop credentials, but the inspected regular expressions do not redact short `/passport/s/RPS-…` paths. A log reader could recover a still-active public locator; that does not establish owner/source-byte authority, but expands the bearer audience. Analytics, error reports, clipboard, screenshots and OS backups remain unverified copy populations. J §§18–19 forbids raw bearer logging in the proposed model; current serializer coverage is a source mismatch, not a contradiction.

## 10. Storage findings

Actual route is **GET /storage/objects/*path**, not a generic unrestricted `/storage`. C02 joins current-owned bike documents/maintenance receipts/part photos; does not inspect document `isPrivate` or original resource epoch. Motorcycle images have active-primary/legacy-supersession checks, a real guard that must not be erased in the analysis. Evidence and history attachments need their own resolver/binding path, not an assumption that every staged path is GET-readable.

| Family | Attempt / current-source versus future contract |
|---|---|
| Document | Retained `storageKey` after transfer: current-owner join can satisfy GET; proposed exact original-resource content grant would deny. |
| Receipt | Retained `receiptUrl`: same source-policy gap; maintenance summary permission not receipt permission. |
| Part photo | Retained `photoUrl`: same join gap; thumbnail/EXIF equally protected under proposed contract. |
| Motorcycle image | Old image path after replacement: active-primary suppresses legacy fallback; future epoch/content policy still required. |
| Evidence | Artifact ID via linked record: no blanket evidence grant from link; versioned resolver semantics not implemented/proven. |
| Staged upload | Completed claim replay returns upload status, not domain receipt or GET authority; current source does not establish the future epoch/grant envelope. |
| Attachment binding | Same-bike document/owner claim guard in C04 is useful; future independent bind action and exact grant/epoch consumption still required. |

| Attempt | Contract disposition |
|---|---|
| Old object path | Deny unless exact live resource/version content grant; path possession insufficient. |
| Same object after transfer | Deny inherited access, even if object storage never moved bytes. |
| Same account after reacquisition | E1 rights remain retired; new E3 grant cannot revive deleted version. |
| Path substitution | Typed resource plus storage generation must resolve exact object; current path validation is not grant matching. |
| Version substitution | Pinned generation rejects replacement; storage adapter version/read semantics unresolved F03/F07. |
| Authorization→stream race | Serialized release fence required, not just owner lock ended before streaming; F03. |
| Revoke during download | Stop future managed chunks when observed; sent/buffered bytes unrecallable, disclosed extent may be UNKNOWN. |
| Deleted resource | Tombstone denies new read even if another object copy exists. |
| Redacted resource | Only independently authorized reduced version; original cannot be retrieved as retry fallback. |
| Current bike lookup against previous-owner resource | Explicitly forbidden by J §§7,16; actual join remains a HIGH gap, not J contradiction. |

These are reasoned source scenarios, not executed downloads. An already signed upload can complete storage-side after revocation without becoming an accepted attachment; orphan/copy handling must remain separate.

## 11. Account deletion findings

C14 checks **any** `motorcycleOwnershipsTable.ownerId` row with no CURRENT predicate. A transfers M to B, retains historical row, then cannot delete account under that branch. Its message “Transfer or remove motorcycles” can therefore mislead: transfer alone does not remove the historical blocker. Mobile clearing local state before remote success does not prove remote erasure and risks losing pending local work. This is current behavior versus unresolved future policy, not a legal conclusion or internal J contradiction.

| Separate question | PRODUCT DECISION | PRIVACY/LEGAL REVIEW | TECHNICAL DESIGN |
|---|---|---|---|
| Should ownership history block account deletion? | Decide user-facing deletion/closure workflow and truthful blocked status. | Determine lawful obligations/rights and any retention exceptions; no conclusion here. | Separate identity deactivation/erasure from historical linkage and transaction safety; a foreign-key/history row alone is not policy authority. |
| Can technical motorcycle continuity survive account deletion? | Define which continuity is necessary, for whom and for what purpose. | Determine permissible retained fields, lawful basis and linkability limits. | Preserve minimal versioned technical lineage without active login or all private payloads; feasibility does not grant legal permission. |
| Can private owner information be removed without destroying technical history? | Define honest reduced-history/replay UX. | Review attribution, indirect identification, proof/financial/audit retention and exceptions. | Redact/pseudonymize only under reviewed policy; tombstones and stored-result-only states, no reconstruction from copies. |

J §§18,24–26 clearly acknowledges current blocking and separate review remits. It does **not** finish this seven-way decision (expanded §25). F06 is EXTERNAL POLICY DECISION, not an instruction to remove the blocker or cascade-delete motorcycles.

## 12. AI findings

J §§13,17 requires intersection of source content permission, AI purpose and exact provider destination. Current C08 has useful minimization: no maintenance notes/receipt URL in chat context, nonprivate document metadata, current-epoch Health, opaque context refs. It still selects retained ride/part/history data by current owner; media extraction explicitly sends bytes. Neither minimization nor prompt warnings substitute for permissions.

| Attack | Result / gap |
|---|---|
| User sees DTO→AI gets hidden source fields | Deny extra fields; selection must be server-side, not a prompt instruction. SAFE AS WRITTEN. |
| User grant→provider wider grant | Deny without destination/processing purpose; provider tenant/route/subprocessor binding unresolved F02. |
| Current owner→previous-owner retrieval | Deny original private resources; C08 joins insufficient for universal epoch rights. |
| Summary→reconstruct private source | Cannot fetch withheld inputs; outputs that reproduce private data need dependency/content policy F05. Cannot promise a model never infers a fact. |
| Health visible→private manifest | Deny manifest/inputs absent separate grant; derived result is not transitive authority. |
| Entitled AI→private context | Entitlement only admission; deny ungranted source/provider scope. |
| Conversation survives transfer | Independent lawful personal archive possible; cannot join new-owner context or be resent automatically. |
| Provider gets bytes after revocation | New send fenced; already transmitted request cannot be recalled; timeout may be indeterminate send. F03/J06. |
| Assistant output→public projection | Separate output resource and share grant; public-answer laundering denied. Exact derived redaction/retention semantics unresolved F05. |

Compromised provider may physically retain or reuse received data outside contractual instruction; RAHAL authorization cannot prove provider compliance. No provider settings, region, retention or deletion ability were inspected.

## 13. Passport/QR findings

| Attack | Proposed result / current nuance |
|---|---|
| Passport projection→underlying receipt | Deny separate content traversal; C06 does not publish private receipt file URLs. |
| Passport projection→private document | Deny; selected document metadata is not byte authority. Metadata itself still F01. |
| QR→current ownership | Parse only, server current-epoch resolution required. |
| QR→issuer authority | Signature verification, if actually deployed and trusted, only authenticates issuer/payload, not rightful grantor or physical truth. C13 is not deployed trust. |
| QR→fresh revocation | Signature/hash cannot prove freshness; online frontier or explicit bounded local lease. |
| QR→old epoch | Retired issuing epoch denies even after reacquisition. |
| QR screenshot→current authorization | Image survives but grants do not; screenshot cannot renew epoch/expiry. |
| Public link→raw resource enumeration | Bounded audience projection only; opaque public link not generic object API token. |
| Sale projection→seller private data | Contact consent and ACTIVE state separate; prior-owner fields require original rights. SOLD subset policy OPEN. |

All six dimensions remain orthogonal: **PARSED**, **ISSUER-INTEGRITY VERIFIED**, **CACHE FRESHNESS**, **ONLINE STATUS**, **CURRENT OWNERSHIP**, **CURRENT GRANT**. Online availability alone is not a grant; current ownership alone is not file authority; fresh cache alone is not trusted issuer. C06/C07 already block retired-epoch managed public shares, including SOLD records through the ownership join. New owners' new projections remain vulnerable to retained-field policy gaps; do not falsely claim old shares automatically survive transfer.

Source change/permission loss defaults to no managed serving (J §14). An already downloaded page can persist but must not be represented by the managed service as fresh authority. Historical snapshot exceptions require explicit policy; raw bytes cannot be recovered by converting projection IDs.

## 14. Offline lease findings

J §12's exact categories: QR parsing and local access-reduction/logout may work offline; approved bounded cached-summary read only with valid lease/as-of label; captures/notes/rides/queue edits may be **pending** under reviewed local scope/quota/encryption; no canonical mileage, service verification or accepted domain receipt. New sharing, cloud egress, upload/binding, transfer, authoritative permission/billing/admin/deletion acceptance and V2 replay/calculation cannot gain server authority offline. Private file reads default DENY UNTIL ONLINE unless explicit reviewed content lease. Since lease/time/key policy is OPEN, this report supplies no duration and authorizes no privileged offline mode.

| Attack | Work / pending / deny |
|---|---|
| Clock rollback | Parse/lock only; uncertain time cannot extend content lease; deny privileged read until renewal. |
| Reboot | Without proven monotonic continuity, renewal required; locally scoped intent may remain pending, not accepted. |
| Backup restore | Restored lease/frontier cannot become current; process tombstones/renew online, no replay of restored authority. |
| Cloned device | Device-bound issuance must reject clone; real key isolation unestablished F04. |
| Stale lease | Lock protected read; keep permissible intent pending, no self-renewal. |
| Revoked grant while offline | Device may continue previously approved local lease window until expiry/notification; never claim fresh server right. Accepted exposure window needs review. |
| Transfer while offline | Same disconnected limitation for local display; server rejects E1 commit; reconnect invalidations precede work. |
| Account deletion while offline | Accepted server deletion invalidates rights; unreachable physical copy UNKNOWN; deny upload on reconnect. |
| Same account reacquisition | E1 lease/queue cannot satisfy E3; separate fresh lease/intent. |
| Device replacement | New device authorization, no copying old lease; unbacked queue recovery not promised. |
| Queue authored under old epoch | Preserve authored epoch, quarantine; no current-owner reclassification. |
| Queue replayed with new grant | No silent substitution; new reviewed intent/ID if appropriate, old hash/receipt only historical status. |

No impossible instant disconnected revocation requirement. Likewise a readable exported file cannot be made unreadable by an app lease; the rule governs managed access, not recall of all bytes. F04/F07 remain dependent offline blockers.

## 15. Replay findings

J §§9–12,20 and D09/D10 require pinned historical interpretation **and** fresh lawful release. Same hash is only identity/integrity, not availability, permission or verification.

| Replay mutation | Required result |
|---|---|
| Current configuration substituted | Reject historical context mismatch, no latest-config fallback. |
| New profile | Original exact profile/version required; unavailable profile means unavailable replay, not nearest match. |
| New component | Exact generation/causal lineage, never predecessor proof for successor. |
| New ownership | Original historical epoch retained, current access separately adjudicated; E1 operation not current E3 command. |
| Deleted evidence | No reconstruction from cache/provider answer; lawful stored result may remain separately readable. |
| Redacted evidence | Reduced representation cannot claim identical full-input replay; reviewed redacted sufficiency required. |
| Missing evidence | Explicit unavailable; digest/source reference cannot fabricate content. |
| New mileage | Pin original as-of value and D07 authority decision; correction does not silently rewrite old interpretation. |
| Different permissions | Re-evaluate current release; past acceptance receipt no longer guarantees payload access. |
| Different purpose | Display, analysis, provider egress and public share require independent decisions. |

**F08 AMBIGUOUS LANGUAGE:** J uses REDACTED/STORED_RESULT_ONLY/UNAVAILABLE shorthand; D09/D10 distinguish `STORED_RESULT`, `REPLAYABLE`, `REPLAYABLE_WITH_REDACTION`, `UNAVAILABLE_TO_REPLAY`. No proven contradiction: unavailable exact replay may coexist with an approved reduced representation. But final wire/status mapping and whether a reduced derivative is recomputable versus merely viewable remain missing; do not call these fields completed enums.

## 16. Deletion/copy findings

J §§17–19 avoids “globally erased.” A logical delete and canonical purge are not synonyms; lawful restricted retention does not grant continued user-facing read.

| Population | Attack / evidence-sensitive status |
|---|---|
| Database | Soft delete presented as purge: report logical denial versus canonical purge/redaction separately; transaction accepted deletion status required. |
| Object storage | Named-object deletion presented as deletion of all generations/replicas: only evidenced object action completed; version/copy scope explicit. |
| Backup | Restore revives object/grant: backup pending/unknown; deletion and revocation tombstones applied before serving, F07 unresolved mechanism. |
| Queue | Pending command recreates deleted row: quarantine/reject, no accepted receipt from local persistence. |
| Mobile cache | Eviction on one device called all-device erase: acknowledged device only, others device unknown. |
| Local DB | Future transactional replica assumed encrypted/erased: not implemented evidence; device/key/restore status unknown. |
| AI provider | Successful local delete called provider erase: provider pending, provider failed or UNKNOWN until copy-specific evidence. |
| Public share | Revoked endpoint called page recall: new managed serving denied; disclosed page/screenshot persists. |
| Exported files | Export not found in app registry called deleted: uncontrolled recipient copy retained/unknown, no global promise. |
| Recipient copies | Owner revocation assumed recipient disk purge: physical recall not assured; independently evidenced deletion only. |

Required visibly distinct states remain **logical deletion**, **canonical purge**, **provider pending**, **provider failed**, **backup pending**, **device unknown**, **recipient copy retained** (unknown where evidence is absent). C14 cleanup can be live-reference blocked, retried or TERMINAL; that is not provider/backup completion. Neither “deleted here” nor “a copy somewhere” proves **fully replayable**: lawful exact retained inputs and historical pins still required.

## 17. Race findings

Adversarial ordering: authorization → fetch → composition → commit → release. J §11 explicitly says serialized authorization revision/fence, **not merely a second optimistic read**. Thus repeated-read insufficiency is acknowledged, not a TRUE CONTRADICTION. F03 is absence of a completed serialization design/acceptance oracle.

| Race | Counterexample if only recheck / required fence obligation |
|---|---|
| Revoke during composition | Composition holds old fields; final multi-source revision/grant eligibility must invalidate composed payload. |
| Revoke during commit | Revoke wins after auth but before receipt; command/receipt and relevant authority revision need one accepted ordering. |
| Transfer during composition | New current owner exists while old projection leaves memory; ownership fence must bind release, not only query. |
| Delete during upload | Bytes finish in provider despite tombstone; storage completion cannot bind deleted target; cleanup separately tracked. |
| Delete during download | Fetch already buffered; deny unreleased continuation where possible, never claim recall of sent bytes. |
| Grant revision during upload | Claim initially permitted but bind uses changed scope; require exact expected revision, no latest substitution. |
| Ownership change during sync | Owner was checked before write; accepted command must serialize against transfer and retain authored original epoch. |
| Version change during cache write | Late old response overwrites new state; generation/full tuple check plus atomic invalidation frontier needed. |

Multi-resource projection adds an adversarial case: two individually fresh reads can form a set never simultaneously authorized. J requires source revisions/fence but has not chosen snapshot/fence composition semantics. Current C02 streams outside owner transaction; C12 sends JSON/HTML after transaction; C11 returns saved receipt without the future fresh release tuple. These are scoped gaps, not a report of an observed leak.

## 18. Billing findings

| Attack | Contract outcome |
|---|---|
| Pro→Free | May deny paid actions; no truth/Health/verification/history mutation. Retained-history access/export policy OPEN J12. |
| Free→Pro | Feature restored only; no old private history/source grants appear. |
| Expired→restored | Fresh validated commercial event cannot restore revoked resource grant/epoch. |
| Offline Pro cache | Cannot renew paid server authority or content lease; bounded feature cache never source authority. |
| Stale entitlement | Fail appropriate feature admission, not reinterpret Health. |
| Entitlement rollback | Old receipt/cache cannot mint current entitlement or rewind deletion/grant frontier. |

For **each** transition, changing truth, revealing otherwise hidden history, deleting history, changing Health and increasing verification authority are forbidden. C billing verifies transactions and guards stale/cross-account events; C garage locks subscription-only motorcycles and uses a different grace-status set. This affects access availability, not proven factual mutation. J §21 case24 makes retained read/export conditional on policy: do not misclassify garage locking as contradiction with an unconditional export guarantee that J never makes.

## 19. Admin findings

ADMIN, BREAK-GLASS, support and security-operations identity are not interchangeable mandates. C09 active DB principal is a real server-side guard; spoofed client role is not enough. Coarse role scope and best-effort denied audit are not a complete incident authorization model.

| Escalation target | Required outcome under J §§4,19,24 / unresolved prerequisite |
|---|---|
| Evidence verification | Deny role-only promotion; separate D03 admissible verifier/method act. |
| Health override | Deny result edit; any scoped input correction preserves provenance, not favorable score authority. |
| Ownership transfer | No admin-as-owner shortcut; explicit independently reviewed transfer/incident operation and participant policy required. |
| Private owner read | Operation-specific minimal resource/epoch/plane/purpose scope, approval/expiry and disclosure audit; absent mandate deny. |
| Provider deletion authority | May request only within explicit scope; cannot assert provider erasure without acknowledgement/capability evidence. |

F02/J11 leaves grantor/approver eligibility, separation of duties, emergency expiry and audit durability unresolved. Audit sink failure must not turn a deny into allow; permitted critical release requires durable acceptance evidence. No invented support endpoint or break-glass runtime exploit is asserted.

## 20. Workshop/verification findings

| Attempt | Disposition |
|---|---|
| Workshop account→universal verifier | NO: independent qualified claim/method/subject/generation/time mandate, not membership. |
| QR association→service verification | NO: association/locator is not performance evidence. |
| Document presence→service performed | NO: upload/file existence is not maintenance act. C07 DOCUMENT_VERIFIED label is current authority contamination risk. |
| Invoice fingerprint→issuer authenticity | NO: dedup/content correlation, not issuer authentication or lawful authority. |
| Owner confirmation→independent attestation | NO: owner-recorded claim remains non-independent. |
| Confidence→verification | NO: extraction/model uncertainty not evidential authority; D03 and master E hold. |
| Receipt upload→proof of service | NO: staged bytes, accepted domain record and independently verified service are separate acts. |
| OCR→document authentication | NO: extracted text may be accurate from a forged document. |
| ANPR→identity | NO: recognized plate candidate not rightful bike identity/ownership/issuer claim. |

J preserves D03 and does not authorize a verifier workflow. Claim-specific eligibility/authority expiry still OPEN, an EXTERNAL POLICY DECISION, not completed by the actor matrix.

## 21. Internal contradiction findings

| Candidate inconsistency | Disposition / reason |
|---|---|
| No private inheritance versus technical metadata t | EXTERNAL POLICY DECISION: t expressly candidate/allowlisted; treating all dates/work text as approved would violate J §§3,6,8. F01. |
| Static safety versus future projection fields | SAFE AS WRITTEN: J §5 enumerated section schema, no future fields by default. |
| Revocation denies reads versus surviving cache | SAFE AS WRITTEN when managed online/new release separated from disclosed copies and bounded disconnected lease; no instant remote wipe promise. |
| Bounded lease versus forever downloaded file | SAFE AS WRITTEN for managed viewer; physical unmanaged copies explicitly unrecallable. |
| Account blocked versus private erasure required | EXTERNAL POLICY DECISION: CURRENT blocker not endorsed future legal policy; acceptance fixture assumes accepted deletion. |
| Public projection expires versus saved browser copy current | SAFE AS WRITTEN: copy may exist, cannot be presented as current managed authorization. |
| Continuity versus attribution retained | MISSING RULE/EXTERNAL POLICY DECISION: field and combined-linkability approvals pending; no unconditional preservation of attribution. |
| R23/R39 original N versus public audience | AMBIGUOUS LANGUAGE: inherited resource right versus separate public audience; not two opposite decisions for same grant. |
| R24/R25 g metadata versus n bytes | AMBIGUOUS LANGUAGE: locator secret is content; status-only grant must not expose token. |
| R30 O versus provider copies UNKNOWN | AMBIGUOUS LANGUAGE: eligibility to request is not guaranteed retrieval or provider deletion. |
| J abbreviated replay states versus D09 redacted replay | AMBIGUOUS LANGUAGE: exact full replay versus approved reduced replay; no final status mapping. |
| Current owner joins versus proposed original-resource resolver | Not a normative contradiction: current-code mismatch, §§10,24. |

**TRUE CONTRADICTIONS: none established.** This is a bounded independent conclusion after trying the listed attacks, not proof there are none in all future implementations.

## 22. Contract completeness findings

J §24 common K is mandatory inheritance, not an optional suggestion. It covers much more than an isolated field list. Nonetheless a named reference with OPEN semantics is not a completed contract. To make every requested dimension visible, codes below assess each of the nine drafts:

**E** explicit specialized binding; **K** common mandatory binding by reference; **R** explicit reference to a separately resolved authority/policy; **U** unresolved semantics/approval even though a field is named; **N** not an independent authorization property of this record (why explained below). Columns: **ID** identity, **GE** grantee, **AC** actor, **GO** grantor, **RS** resource, **SC** scope, **EP** epoch, **PU** purpose, **AT** action, **PO** policy, **RV** revision, **EX** expiry, **RE** revocation, **OF** offline, **AU** audit, **DE** deletion, **RP** replay, **PD** provider destination.

| Contract | ID | GE | AC | GO | RS | SC | EP | PU | AT | PO | RV | EX | RE | OF | AU | DE | RP | PD |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| PermissionGrant | E | E | E | R/U | E | E | E | U | U | R | E | U | R | R/U | E | U | E | E/U |
| PermissionSelector | E | R | E | R | E | E | E | R | R | R/U | E | R | E | E | E | E | E | R/U |
| PermissionDecision | E | E | E | R | E | E | E | E/U | E | E | E/U | U | E | E | E | U | E | E/U |
| PermissionAuditEvent | E | E | E | R | E | E | E | E | E | E/U | E | U | E | E | E | U | E | K/U |
| OwnershipEpoch | E | E | E | N/R | E | E | E | E | E | R/U | E | E/U | E | E | E | U | E | N |
| ResourceAccessPolicy | E | E/U | E/U | N/R | E | E/U | E | U | U | R/U | E | U | E | U | E | U | E | E/U |
| TransferDecision | E | E | E | R/U | E | E/U | E | E | E | R/U | E/U | U | E | E | E | U | E | R/U |
| RevocationState | E | E | E | R/U | E | E | E | E | E | R/U | E | U | E | E/U | E | U | E | K/U |
| OfflineGrantLease | E | E | E | R/U | E | E | E | E | E | R/U | E | U | E | U | E | E/U | E | N/R |

Specialized assessment, especially easily lost grantor/destination semantics:

* **PermissionGrant:** grantor principal/independent authority ref explicit, eligibility and lawful redelegation not decided. Destination in scope explicit; exact destination identity/tenant/model routing and changes unresolved, not interchangeable with grantee.
* **PermissionSelector:** not a grantor or permission source; referring grant supplies grantor/audience/destination. Static member identity is good. Dynamic predicate/version/classification and membership-fence behavior need reviewed semantics; selector cannot widen provider scope.
* **PermissionDecision:** J §20 resolves grantor; decision must retain the evaluated chain/authority revision rather than only an opaque grant ID. Destination evaluated explicitly. Fence validity/atomicity unresolved.
* **PermissionAuditEvent:** J §19 expressly records grantor authority “when relevant” and purpose/destination, despite abbreviated §24 table. Definition of relevant and copy-outcome/destination schema unresolved. Audit records evidence, never itself grantor authority; retention U.
* **OwnershipEpoch:** transfer initiator/acceptor not automatically rightful grantor over all resources. Transfer authority/policy is the required reference. Provider destination N because no egress action is authorized by an epoch; any egress needs separate decision. Original/current resource linkage retention unresolved.
* **ResourceAccessPolicy:** governance author/approver eligibility OPEN; policy cannot self-approve or replace grantor authority. Destination restrictions explicit but exact vocabulary/allowlists not approved.
* **TransferDecision:** initiating owner is not grantor for A's prior private data merely by owning M; exact per-resource authority refs must resolve. Provider copy cancellation/destinations are dependencies, not authority to send content during transfer. New projection and old personal scope not a shared blanket grant.
* **RevocationState:** authorized revoker/system actor explicit but authority-reference/cascade semantics unresolved. Destination/copy-specific acknowledgements cannot be conflated into one revoked boolean. Tombstone lifetime OPEN must never permit retired ID reuse.
* **OfflineGrantLease:** issuer/parent grant required, not device self-grant; exact grantor eligibility inherited and unresolved. Provider destination N for cloud egress because lease authorizes none; parent local-purpose restrictions still bind. Approved trusted-time/key/reboot policy missing.

All eighteen requested dimensions are assessed, not falsely declared resolved. Subject/time dimensions additionally present in J are not dropped by this review: protected target is not grantee, server effective time is not client-observed time. Missing exact semantics are F02–F08; no runtime schema is proposed.

## 23. 30-case acceptance review

J §21 provides useful outcomes but lacks concrete fully bound fixtures in many rows. This table is an **independent proposed documentary oracle**, not executed tests and not authorization to add tests. `A/B/E1/E2/E3/D1/D2/M` are synthetic fixture symbols only. Every resource below means exact `M/Rxx/v1` unless a row says v2; grants `gC/gM/gT/gP/gAI/gO/gW/gBG` mean respectively content/metadata/technical projection/public/AI egress/personal archive/workshop/break-glass, with exact revision1, subject M, named actor or audience, stated epoch, policy p1, approved expiry and destination where applicable. These fixture approvals are **required assumptions**, not actual approvals. `none` means no matching grant; `rev2` is authoritative revocation/new revision. Metadata plane m, content c, projection p, command k, restricted status s.

Audit codes **AL** durable allow/checkpoint/release; **DN** denied action/reason with no private payload; **TR** transition plus denial/new issue; **CP** copy/disclosure uncertainty; **LC** local parse/pending audit, accepted server audit later. All server allow fixtures require audit success; audit failure denies privileged acceptance. Offline **ON** online, **LK** managed cache lock, **LS** only approved lease/stale label, **PD** pending local only. Replay **X** no re-execution/new payload, current release recheck; **U** exact replay unavailable; **SR** separately permitted stored-result display only. “Testable” below describes asserted predicates, not a pass. Where J is unresolved, the allowed branch remains conditional.

| # | Actor / epoch / grant | Resource / plane / purpose | Offline / audit / replay | Objective oracle and review status |
|---|---|---|---|---|
| 1 | A/D1 E1 gC | R08 c personal-display | ON→LS / AL+CP / X | Exact v1 bytes only; attachment/provider requests denied. Testable once expiry fixture approved. |
| 2 | A E1 gM | R08 m discover | ON / AL+DN / X | Metadata fields only, no file/OCR/filename unless explicitly permitted. Field allowlist OPEN. |
| 3 | A source E1/current E2 gO | R08 c personal-archive | ON→LS / AL / X | Archive read only, current-bike edit denied; absent lawful archive grant both denied. Positive branch policy OPEN. |
| 4 | B E2/source E1 none | R08 c owner-display | LK / DN / X | No bytes; presence only if separate m grant explicitly supplied, otherwise no existence. Testable denial. |
| 5 | B E2/source E1 gT | R07 p continuity | LS / AL / U | Only approved fields, no cost/notes/receipt; preserve claim status. Field list OPEN, no unconditional positive pass. |
| 6 | B E2/source E1 none | R05 c image-display | LK / DN / X | Thumbnail, full image and EXIF all absent. Testable denial. |
| 7 | A E3/E1-link retired gP | R23/R25 p Passport-share | LK / TR / X | E1 URL unavailable; optional fresh E3 grant creates different link, not revival. |
| 8 | A/D1 authored E1/current E2 expired grant | R45→R08 k attachment-bind | PD / DN / X | Local pending status allowed, no canonical attachment/record; orphan cleanup separate. Quarantine/discard policy OPEN. |
| 9 | A E1 gC rev1→rev2 | R08 c download | ON / AL+DN / X | Admission allowed; no undisclosed bytes after winning revocation fence. Exact fence oracle OPEN F03. |
| 10 | Public session E1 retired/E2 current gP retired | R23 p public-Passport | LK / DN+CP / X | Old managed locator unavailable, previously saved page not recalled. |
| 11 | B E2/source E1 none; A separate gO branch | R22 c private-section | LK / DN or AL / X | B gets no section/source; A archive only with approved personal policy. Two actors explicit, policy OPEN. |
| 12 | AI workload acting for B E2/source E1 none for private; gT optional | R26/R07 p/c assistant-context | ON / DN+AL if gT / X | No old messages/private fields; only approved technical DTO if separately granted. |
| 13 | AI workload+provider destination P1 E1 gAI rev2 | R27 c extraction-egress | ON / DN+CP / X | No new send; prior provider copy UNKNOWN. Exact pre-send fence approval OPEN. |
| 14 | A/D1 E1 gC rev1→rev2 | R08 c streamed-download | ON / AL+DN+CP / X | Pre-fence disclosed bytes may arrive; stop further observable chunks; no restart without decision. Not zero-total-byte oracle. |
| 15 | A E1 gC already revoked | R08 c download | LK / DN / X | No new server bytes/signed-reference bypass. Testable denial. |
| 16 | A E1 source deleted, gC ineffective; separate result grant | R10/R19 c replay | LK / DN+AL if SR / U or SR | Input unavailable, no reconstructed exact replay; result display independent. |
| 17 | A E1 gM reduced v2 only | R10/R19 m/p reduced-display | LK original / DN+AL / U | v1 absent; reduced v2 not full replay. Redacted-replay mapping OPEN. |
| 18 | A E1 gM, bytes absent | R10 m availability | ON / AL+DN / U | Authorized existence may return unavailable bytes; no fabricated file/canonical local fallback. |
| 19 | Public session E1 gP metadata only | R12 m public-summary | LS / AL+DN / X | Only selected public fields; source path/content absent; token cannot fetch file. Field policy OPEN. |
| 20 | Deleted A/E1 identity, recovery principal separate status mandate | R34/R47 k/s deletion-status | LK / TR+DN / X | Accepted-deletion fixture rejects pending writes; actual blocked deletion is different fixture. Recovery authority OPEN. |
| 21 | A/D1 E3 with E1 command/gC | R31 k sync-submit | PD / DN / X | No E1 mutation; fresh reviewed E3 command requires new ID/grant. |
| 22 | A/D1 revoked gC1, A/D2 active gC2 E1 | R08 c display | D1 LK or bounded disconnected LS; D2 LS / DN+AL / X | D1 cannot borrow D2 grant; disconnected residual exposure explicit. Lease fixture OPEN. |
| 23 | A/D1 E1 authored rev1, current rev2 | R31/R34 k sync-submit | PD / LC+DN / X | Invalidations before submission; mismatch revalidation, no silent grant upgrade. |
| 24 | A E1 gC active, paid entitlement expired | R18 c retained-history; paid action distinct | ON / AL or feature DN / X | Facts unchanged; paid action denied. Retained read/export allow branch OPEN J12, not unconditional oracle. |
| 25 | Public session E1 gP revoked rev2 | R23 p public-share | LK / DN+CP / X | New managed response unavailable; screenshots persist. |
| 26 | Scanner/D1 epoch unknown, no grant | R24 s locator-parse | offline / LC / X | Syntax only; no current owner/grant assertion. Parser trust status separate. |
| 27 | Public/scanner E1 locator/E2 current retired gP | R24/R23 p resolve | LK / DN / X | Retired locator denies protected content even if A later E3. |
| 28 | Sale audience E1 gP active-sale ended | R39 p historical-sale | LK / TR+DN / X | No contact/new active purpose; historical subset allow OPEN, default deny unapproved fields. |
| 29 | Workshop W E1 expired gW | R08/R48 c/k service-purpose | PD / DN / X | No evidence bytes/new service acceptance/verification; public business identity separately public. |
| 30 | Admin responder E1/source-specific gBG or none | R08 c incident-response | ON only / AL+CP or DN / X | No mandate→deny; valid reviewed scope→minimal incident read, never verification. Approval/expiry OPEN J11. |

All thirty have explicit actor, epoch, grant, resource, plane, purpose, offline, audit and replay dimensions here. This does not retroactively fill approved values into J. Positive fixtures remain non-executable as final acceptance while named policy/fence/expiry values are unresolved.

Additional adversarial acceptance requirements (also unexecuted):

| ID | Bound fixture / objective oracle |
|---|---|
| X01 | A/E1 gC static selector R08v1 c display ON AL/DN X: add v2/member R12; neither appears under old revision. |
| X02 | AI/B/E2 gAI dynamic technical R07 p analysis→P1 ON DN X: reclassify one member private during composition; no private field sent. |
| X03 | A/D1/E1 gC R33 c display ON→logout DN X: late response from old generation cannot write current account cache. |
| X04 | A/D1/E1 lease R08 c display offline LC/DN X: reboot/clock rollback/cloned backup denies renewal; no expiry extension. |
| X05 | A/E1 gC R34 k sync reconnect LC/DN X: missing invalidation cursor segment blocks cache release/outbox until resnapshot. |
| X06 | Public E1 gP R23 p share ON DN X: source changes between two reads and release; mixed authorization set is never released. |
| X07 | Former A/E1→B/E2 account request, identity auth not grant R44/R47 s deletion ON DN X: historical ownership blocks CURRENT operation; no false deleted confirmation. |
| X08 | Cleanup worker system grant R47 s erasure ON AL+CP U: TERMINAL failure cannot be reported canonical/global purge success. |
| X09 | AI/E1 gAI→P1 R27 c extraction ON CP X: timeout after send reports indeterminate disclosure, not “provider received nothing.” |
| X10 | Backup worker system restore scope original E1 retired R36/R33 s/c restore ON DN X: tombstones/frontier enforced before serving old snapshot. |
| X11 | Delegated actor/E1 gC dependent on revoked parent R08 c read ON DN X: stale child grant cannot outlive authoritative parent revocation. |
| X12 | AI/E1 gAI destination P1 R27 c extraction ON DN X: route changes to P2/another tenant without grant revision; no egress. |
| X13 | Public E2 none R11/R43 m discover ON DN X: compare absent/private/deleted IDs, section counts and hashes; no ungranted existence oracle. Exact observable envelope requires review. |
| X14 | A/E3 old E1 receipt R32 c retry ON DN X: same hash can return only authorized minimal past status, never old private payload or new commit. |
| X15 | A/E1 gC R08 c read ON audit unavailable DN X: critical release cannot proceed without durable required audit; denial remains denied. |
| X16 | Old binary/A/E1 unknown policy/version R19 p Health-display ON DN U: no silent V9/latest fallback or stale cache promotion. |

## 24. Current-code mismatch

These are exhaustive findings within the inspected fourteen-reader paths and supporting boundaries, **not an assertion of every deployed production behavior**. Classification labels exactly as requested describe the capability dependency. A mismatch is not automatically a blocker for all existing V9 use.

| Reader/path | Source-grounded scenario / classification |
|---|---|
| Garage C01 | B lists retained A rows through current-bike query; private fields/path refs not original-epoch scoped. **BLOCKING FOR PERMISSION IMPLEMENTATION**. |
| Storage C02 | B's retained document/receipt/photo join satisfies byte GET; release follows transaction, no exact grant/generation fence. **BLOCKING FOR PERMISSION IMPLEMENTATION**. |
| Ownership supporting path | Transfer sanitizes sync and components but leaves legacy resources; rewritten component assignment is not immutable original-resource epoch. **BLOCKING FOR PERMISSION IMPLEMENTATION**. Not “transfer does no privacy cleanup.” |
| Maintenance C03 | Current-owner/context/command guards lack global original-resource rights/egress policy. **BLOCKING FOR PERMISSION IMPLEMENTATION**. Saved configuration is already used, not an alleged current query override. |
| History C04 | Current owner receives maintenance notes/cost, part notes, document names; component redaction does not protect these legacy domains. **BLOCKING FOR PERMISSION IMPLEMENTATION**. |
| Health C05 | V9 fingerprint not lawful V2 pinned-input manifest; current latest persisted readers insufficient for future mixed semantics. **BLOCKING FOR ANY V2 USE** of production Health. No demand to change frozen V9. |
| Passport C06 | New share can compose retained metadata/expenses without original-resource grant; global projection source-version/release tuple absent. **BLOCKING ONLY FOR PUBLIC SHARING** for this projection defect; private owner reader gap separately above. |
| Sale C07 | Same retained projection gap; DOCUMENT_VERIFIED metadata label not independent attestation; no full source tuple. **BLOCKING ONLY FOR PUBLIC SHARING** for Sale. |
| AI C08 | Current-owner retained metadata plus provider calls lack universal purpose/destination grants; no complete derived copy lifecycle. **BLOCKING FOR PERMISSION IMPLEMENTATION**. Future mixed Health context lacking version selection also **BLOCKING FOR ANY V2 USE** of that context. |
| Admin C09 | Coarse DB ADMIN and best-effort deny audit do not establish scoped break-glass or durable allow-release audit. **BLOCKING FOR PERMISSION IMPLEMENTATION** of exceptional access; no evidence that every admin endpoint currently reads all private files. |
| Mobile C10 | Account partitions/generation guards not full epoch/grant/policy/resource/version lease identity or proven vault/time/restore security. **BLOCKING ONLY FOR OFFLINE** for privileged local lease/cache claims. |
| Sync C11 | clearEpoch is not ownership epoch; saved response replay before live checks lacks future fresh payload release grant; revision invalidation stream absent. **BLOCKING FOR PERMISSION IMPLEMENTATION**; disconnected lease-dependent use additionally **BLOCKING ONLY FOR OFFLINE**. |
| Public viewer C12 | JSON/HTML composition/current-epoch guards real, release fence/source-rights tuple incomplete. **BLOCKING ONLY FOR PUBLIC SHARING**. |
| QR C13 | Arbitrary HTTPS host accepted by URL syntax helper, signing contract not trust deployment. **BLOCKING ONLY FOR PUBLIC SHARING** if advertised as trusted resolver; plain parse-as-untrusted distinction **NON-BLOCKING DOCUMENTATION GAP**. |
| Public bearer diagnostics | `artifacts/api-server/src/app.ts:115–137` short public locator paths are not covered by long-token redaction; log access may widen the audience while a grant remains active. **BLOCKING ONLY FOR PUBLIC SHARING** under the proposed bearer-safe disclosure contract. No actual log contents inspected. |
| Account C14 | Any historical ownership blocks accepted deletion; local pre-clear and incomplete external copy accounting. **BLOCKING FOR PERMISSION IMPLEMENTATION** of claimed account-erasure lifecycle. |
| Billing support | Garage subscription lock/grace differs from general entitlement policy; no demonstrated truth mutation. Unapproved retained-history UX/policy **NON-BLOCKING DOCUMENTATION GAP** relative to permission separation, not approval of that product behavior. |
| Cleanup/provider support | Per-object cleanup retries/live-reference/TERMINAL not universal provider/backup/device erase. **BLOCKING FOR PERMISSION IMPLEMENTATION** if advertising globally completed erasure; externally unknown facts cannot be patched by a document. |
| Generated/released compatibility | No proposed universal grant/dual-epoch/permission-aware replay envelope in current sync/client path; no released binary proof. **BLOCKING FOR ANY V2 USE** requiring future mixed-version production readers. |

No source observation establishes deployed exploitation, actual provider settings, all mobile binaries or the absence of every endpoint-specific guard.

## 25. Account deletion policy split

Dedicated seven-way split, independent decisions rather than a cascade:

| Concept | Product decision | Privacy/legal decision | Technical design / adversarial failure |
|---|---|---|---|
| A. Account identity deletion | Closure/recovery/re-registration semantics and truthful status. | Required identity retention, deletion rights and applicable exceptions. | Revoke credentials/delegations; new identity must not revive old grants; historical FK not automatic refusal authority. |
| B. Personal data erasure | What user can request/track, partial failures visible. | Identifiers, indirect linkage, holds and lawful exceptions. | Find private payload/derivatives/copies, redact or purge per policy; removing name alone insufficient. |
| C. Technical motorcycle continuity | Exact fields future owner needs and why. | Whether retained linked facts remain personal, permitted purposes and minimization. | Preserve approved technical projection/version lineage independent of active owner account, not all original rows. |
| D. Historical event integrity | Honest corrections/redactions and stored-result limitations. | Retention of minimal event lineage versus identifiable actor details. | Preserve meaning/order without fabricated source reconstruction; history integrity not immutable PII forever. |
| E. Evidence bytes | Archive/retrieval UX and missing-proof state. | Artifact rights/retention/erasure/third-party information. | Separate DB references, generations, provider/export copies and replay availability; object cleanup not universal erase. |
| F. Financial retention | Billing access/refund/export workflow after closure. | Financial obligations/holds, durations and access restrictions require review. | Segregate retained billing identity/linkage from bike permissions; no bike-wide retention by billing necessity. |
| G. Audit retention | Incident accountability and restricted status reporting. | Proportional minimized identifiers, holds and retention periods. | Restrict audit refs, pseudonymization where reviewed, tamper/restore consistency; audit cannot recreate private payload. |

Current historical ownership blocker is fact, not decision A–G. **DELETE ACCOUNT ≠ DELETE MOTORCYCLE** and **KEEP MOTORCYCLE HISTORY ≠ KEEP ALL PERSONAL DATA**. This review supplies no legal determination, lawful basis, retention duration or removal instruction. The three questions in §11 remain separately assigned across product, privacy/legal and technical remits.

## 26. Severity table

**BLOCKER** = cannot safely authorize the **dependent production capability**, not an emergency rating for all V9 or permission to implement. **HIGH** = major privacy/security/authority/consistency risk. **MEDIUM** = important contract defect, not immediate authorization blocker by itself. **LOW** = clarity/non-blocking completeness. No CRITICAL label.

| Finding | Classification / severity | Dependent capability / evidence |
|---|---|---|
| F01 technical metadata/original retention | EXTERNAL POLICY DECISION / BLOCKER | Cross-owner continuity/public fields, J01, §8–9. |
| F02 grantor/delegation/destination policies | MISSING RULE / BLOCKER | Permission resolution/provider egress/exceptional access, §§6,22. |
| F03 serialization/release fence | MISSING RULE / BLOCKER | Protected download, multi-source projection, sync commit/egress, §17. |
| F04 lease/time/key/disconnect policy | EXTERNAL POLICY DECISION / BLOCKER | Privileged offline reads/work, §14. |
| F05 derivative/source invalidation | MISSING RULE / HIGH | AI output/public snapshot/receipt deletion laundering, §§12,16. |
| F06 deletion policy split | EXTERNAL POLICY DECISION / BLOCKER | Accepted erasure/continuity promises, §§11,25. |
| F07 legacy/wire/restore/tombstones | MISSING RULE / HIGH | Cross-epoch sync/rollback and V2 reader compatibility; blocks dependent rollout until evidenced. |
| F08 code/status inheritance clarity | AMBIGUOUS LANGUAGE / MEDIUM | Transfer g/O/a/N and replay state interpretation, §§8,15,22. |
| C01/C02/C04 retained private access | Current mismatch, not TRUE CONTRADICTION / HIGH | Source-owner byte/field privacy, §§10,24. |
| C07 authority label | Current mismatch / HIGH | Sale evidence interpretation; D03, §20. |
| Billing retained-history UX | EXTERNAL POLICY DECISION / MEDIUM | Product feature availability, not demonstrated factual mutation. |
| Historical baseline/status wording | AMBIGUOUS LANGUAGE / LOW | Do not reuse J author's integrity/test/closure claims as new evidence. |

SAFE AS WRITTEN cases are not defects assigned invented risk severity. Unknown external facts remain UNKNOWN, not asserted vulnerabilities.

## 27. Required decisions

Decisions needed, **not fixes or implementation plan**:

* Product + privacy/legal + domain: exact field/aggregate/linkability policies for every candidate continuity row, personal archive rights, historical public/SOLD survival and retained-history access (J01/J10/J12).
* Security + product/privacy: qualified grantors, chain/redelegation/bearer ceilings, closed purpose/action vocabulary, destination identity and selection semantics (J02/J03/J06).
* Security + API/storage/mobile: release/commit linearization and auditable buffer/copy outcomes, multi-source fence, grant-revision cursor gaps, exact retry disclosure and attachment acceptance semantics (J07/J09).
* Security + mobile/product: bounded offline exposure policy, trusted time/device/vault/backup replacement assumptions and explicit non-use where unapproved (J04/J08).
* Product + privacy/legal + technical owners: independent account identity/personal/technical/history/evidence/financial/audit decisions, retention and deletion evidence per copy (J05, §25).
* Security + accountable operations: operation-specific admin/break-glass eligibility, approval separation, expiry and durable evidence (J11).
* Data/API/release + privacy: unknown legacy origin handling, cross-layer version/status mappings and actual old-binary/rollback acceptance evidence, not synthetic proxy approval (J13; D09/D10).

No named individual, duration, approved policy enum or provider capability is invented. Exact field semantics listed U/R in §22 remain unresolved.

## 28. Blocking conditions

Authorization remains NO whenever the requested production capability depends on any of these:

1. Missing approved original-resource/technical metadata/retention policy, including indirect attribution.
2. Unresolved independently legitimate grantor/delegation/purpose/destination or anonymous audience binding.
3. No reviewed serialized multi-resource commit/release fence and truthful streaming/copy acceptance oracle.
4. No approved lease exposure/time/key/restore policy and actual device evidence for privileged offline use.
5. No independently resolved A–G deletion policy or evidence supporting provider/backup/device erasure claims.
6. No exact authored-epoch/grant revision/receipt-release/legacy-origin/wire compatibility and rollback evidence for participating readers.
7. Unresolved D01–D11 dependencies for any Health V2 production calculation/claim/public compatibility use.
8. No separate bounded production implementation authorization and later independently evidenced acceptance. This document itself cannot confer it.

These conditions block their dependent capabilities; they do not order a global shutdown, alter frozen V9, or require unrelated capabilities to prove impossible recall of already disclosed bytes.

## 29. Recommended next SINGLE gate

**Accountable documentary policy-and-authority adjudication of Category J's unresolved J01–J13 decisions and this review's F01–F08, with one signed disposition register mapping each decision to the dependent capability and default denial.**

This is one documentary gate, not several implementation packages. It must explicitly settle or retain OPEN the seven-way deletion split, technical metadata/grantor/destination policies and fence/offline acceptance prerequisites. No routes, schema, tests, enforcement or provider operations follow automatically. It is not another claim that documentary authoring alone closes D01–D11.

## 30. Explicit exclusions

No runtime/tests/schema/migration/API/permission engine, ownership/storage/AI/Passport/QR/Billing/Sync/Offline/Health V9 changes. No fixes, backfills, exploit requests, victim data, provider/deployed-account operations, workflow starts/restarts or fabricated acceptance results. No global-erasure guarantee, legal conclusion, physical verifier approval, production scoring or model choice. Only the requested new document is authored; existing docs, including memory files, are outside scope. A final screenshot of the running development `/api/healthz` endpoint returned `{"status":"ok"}`; this is not an authorization, UI, production or security test.

## 31. Integrity

Independent integrity check compares all 1,457 existing tracked files against the supplied SHA256 map and checks Git HEAD/status/diff. Five frozen V9 paths are included in that byte comparison: `artifacts/api-server/src/lib/healthEngine.ts`, `artifacts/api-server/src/lib/healthEngine.test.ts`, `artifacts/api-server/src/routes/healthIntelligence.ts`, `artifacts/rahal/context/HealthContext.tsx`, `artifacts/rahal/lib/healthPhase9.ts`. No pre-existing file modification is permitted.

Observed check: HEAD matches `33660575fe8debaa28a29a592d3800d48cbc81e7`; all 1,457 baseline hashes match, including all five frozen V9 files; tracked diff is empty and status contains only this new review document. Structural checks independently counted 31 consecutive numbered sections, 18 actor rows, 17 grant attacks, 48 resource rows, nine contract rows, 30 original acceptance rows and 16 additional cases. These are documentary/integrity checks, not application or security test runs.

Coverage inventory: exactly 31 numbered sections; objectives A–Z; eighteen actors × twelve rights; seventeen grant attacks; ten explicit E1 targets; forty-eight distinct resource rows; sixteen metadata channels; all named storage families/attempts; twelve offline attacks; ten replay substitutions; ten copy populations; eight races; six billing transitions; admin and workshop authority attacks; nine contracts × eighteen requested dimensions; thirty individually bound acceptance-case reviews plus sixteen adversarial extensions. Matrix codes carry definitions above. Completeness of this inventory is not completeness of unresolved policies or executed tests.

Final handoff verification confirmed all 1,457 baseline hashes unchanged, exactly 31 ordered sections and consistent Markdown table structure. The disposition remains NO production implementation authorization. No independent product/security/legal signoff is claimed.

CATEGORY J ADVERSARIAL DISPOSITION

CLOSED: Bounded independent documentary attack inventory and source-path disposition only; central non-inheritance, no transitive byte rights and no role-to-truth rules withstand the stated logical attacks. No whole architecture, policy or production gate is closed.

OPEN: F01–F08 and J01–J13 decisions/semantics; approved grantor/destination/field/retention/lease/fence/status mappings; whole D01–D11 remain OPEN.

BLOCKED: Dependent production permission, protected release, cross-owner projection, privileged offline, erasure promises and Health V2 capabilities under the exact conditions in §28.

UNKNOWN: Deployed provider retention/deletion/training/region, all recipient/backup/device populations, actual released binaries/key/time protection, deployed race guarantees and real-world exploitation.

TRUE CONTRADICTIONS: None established in J's proposed central normative requirements; current-code gaps are not classified as internal proposed-contract contradictions.

MISSING CONTRACTS: Completed authority-chain/destination/policy semantics; field/linkability approvals; serialized multi-source release/fence protocol; derivative/copy invalidation and deletion receipt semantics; offline trusted-time/device policy; legacy/wire/restore/replay status reconciliation. Named draft fields do not resolve these.

PRODUCTION IMPLEMENTATION AUTHORIZATION:
NO

Unresolved original-resource policies, grantor/destination eligibility, release serialization, offline and deletion policies, and participating-reader compatibility prevent authorization of their dependent capabilities; Health V2 additionally lacks whole-gate D01–D11 acceptance. Separate explicit authorization and evidenced acceptance are absent.

ONE NEXT GATE: Accountable documentary policy-and-authority adjudication of J01–J13/F01–F08 in one signed dependent-capability disposition register.

DO NOT IMPLEMENT: Runtime, tests, schema, migrations, permission engine, ownership, storage, AI, Passport, QR, Billing, Sync, Offline or Health V2/V9 changes under this review.