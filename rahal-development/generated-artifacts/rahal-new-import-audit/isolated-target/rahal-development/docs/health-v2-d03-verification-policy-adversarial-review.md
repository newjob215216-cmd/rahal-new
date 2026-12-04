# Health V2 — independent D03 verification-policy adversarial review

## 1. Verdict and limits

**Review only. D03 remains OPEN. No implementation is authorized.**

The complete task brief and complete `health-v2-d03-verification-policy-specification.md` were read before dependency/source inspection. This review attacks the proposal as written, including its incorporation of D01, rather than treating examples, status strings or detailed prose as evidence of implementation.

**Result: 40/40 requested attack classes assessed; seven residual findings: five BLOCKING and two MEDIUM. Zero required normative corrections identified.** The five blockers concern operational, external-policy and implementation acceptance, not five discovered permissions to violate the specification. No materially unsafe affirmative permission consistent with the *whole* proposed contract was established. That is narrower than proving the policy correct, feasible or implemented.

The specification can advance to another **independent review/approval gate**, not to implementation or global closure. In particular, it cannot presently turn its hypothetical positive examples into approved real-world verification: issuer governance, mechanical methods, human qualifications, continuity, legal retention, release machinery and consumer compatibility remain unestablished.

Classification used throughout:

- **P — explicitly prohibited:** success requires violating a cited mandatory rule. A malicious administrator breaking that rule is a runtime threat, not a newly discovered normative permission.
- **U — operationally undefined/unproved:** the policy requires an approval or control, but this review has no evidence it exists or works. The required result remains denial, not discretionary promotion.
- **A — materially permitted ambiguity:** two implementations obeying the entire contract could reach materially different safety permissions. No confirmed A finding is asserted here. Terms such as “credible,” “qualified” and “approved” still require operational acceptance; their absence cannot authorize a positive action under BASE and §29.
- **L — restrictive/availability limitation:** a safe denial or deliberately narrow permission may make legitimate service impractical. This is not a reason to invent a bypass.

All attack sequences and verification packages below are proposed reasoning fixtures, **not executed tests**. No deployed data, workshop, source, physical motorcycle, issuer key, provider deletion or client binary was authenticated. No runtime conformance is inferred from repository code or from D01's earlier review.

## 2. Inspection basis

References below are repository-relative. Section numbers without another document name refer to the D03 specification. Dependency inspection included relevant contracts, closure criteria and source excerpts; it is not a claim that every dependency file or imported module was exhaustively read.

| Material inspected | Independent relevance to this review |
| --- | --- |
| `docs/health-v2-d01-catalog-authority-specification-v2-2.md`, especially §§1,3,6–9,11–13 | Incorporation and conflict denial; exact/profile/bike ordering; complete negative dependencies; immutable semantics; actual-release ordering; safe old-client projection. |
| `docs/health-v2-d01-catalog-authority-specification-v2-2-adversarial-review.md` | Earlier normative closure is explicitly not runtime/external closure. Its conclusions were not treated as authentication of D03. |
| `docs/health-v2-d01-catalog-authority-specification-v2-1.md`, taxonomy/closure matrix and §§16–19 | Mandatory identity and joint mapping, scoped profile gate, original four clocks, retained accepted values, default viewer/epoch matrix. |
| `docs/health-v2-d03-evidence-verification-closure-audit.md`, `docs/health-v2-d03-legacy-evidence-contamination-audit.md` | Historical threats: owner-writable labels, OCR, QR, imports, History/Passport laundering, V9 proxies, successor links, transfer-retained labels and unversioned consumers. |
| `docs/health-v2-d03-t-n5-authentication-gate.md` | Link/byte observations do not authenticate OEM applicability. Candidate publications and unresolved exact identity remain unpromoted. No source was reacquired. |
| `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md` | Stored-result versus replay distinction, deliberate transfer loss, object-cleanup limits, external-copy uncertainty, required privacy/legal review. |
| `docs/component-lifecycle.md`, `docs/ownership-transfer-privacy.md` | Recorded lifecycle authority is not observation authority. Retained mechanics and private serial/evidence redaction must not become transferable certification. |
| `docs/health-v2-specification.md`, `docs/health-v2-architecture-audit.md`, `docs/health-v2-calibration-gate.md`, `docs/health-v2-open-decision-closure-readiness.md`, `docs/health-v2-repository-authority-evidence-inventory.md` | Open versus decided boundaries, one primary domain, separate prediction/observation, evidence promotion, calibration, privacy and version gates. |
| D02, D04, D05, D06, D07, D08 and D10 closure audits under `docs/health-v2-d0*` / `docs/health-v2-d10-compatibility-versioning-closure-audit.md` | Profile applicability, inspection/incident interpretation, sparse evidence, usage provenance, odometer authority, aggregation and consumer compatibility remain separate approval questions. |

### Current implementation paths independently checked

These are **current-code observations**, not future D03 acceptance:

| Path / location | Observed attack surface and its limit |
| --- | --- |
| `lib/db/src/schema/rahal.ts:761–799,1015–1031` | Maintenance `verification`, tier and provenance differ from generic evidence type/confidence. No same-spelled value supplies a unified claim-verification act. |
| `artifacts/api-server/src/lib/maintenanceCommand.ts:4–66,105–132`; `routes/aiReceipt.ts:175–209` | Owner-confirmed OCR can write `VERIFIED_OCR`/`DOCUMENT_VERIFIED` while `verification` remains `owner_recorded`. Fingerprint and date checks are not issuer/work verification. |
| `artifacts/api-server/src/routes/sync.ts:146–155`; `routes/account.ts:364–401` | Legacy sync lists `verification` as writable; inspected import writes legacy records with upload/identity checks, not EVENT authentication. This does not establish prevalence of forged live records. |
| `artifacts/api-server/src/routes/history.ts:84–100,140–170`; `routes/passport.ts:202–218,270–283` | Read-time provenance mappings and retained component labels can sound independently verified. They are projections, not new sources. |
| `artifacts/api-server/src/routes/healthIntelligence.ts:24–40,104–160,226–256`; `lib/healthEngine.ts:94–155` | Verification-only provenance, synthetic `85`/`80`, coverage/confidence and bucketed reuse remain V9 semantics. Passport's latest epoch-scoped selector is not a D03 version/evidence gate. |
| `artifacts/api-server/src/routes/components.ts:13–49,144–202,527–582` | Owner-supplied fitment provenance, same-bike/owner evidence validation, saved-configuration profile lookup and successor evidence-link reuse coexist. Valid linkage is not valid successor observation. |
| `artifacts/api-server/src/routes/workshops.ts:49–52,85–94,115–164` | Directory/QR administration and active association do not establish an independently verified job. |
| `artifacts/api-server/src/routes/manufacturerKnowledge.ts:9–15,74–99,170–194` | Source classification validates locator/provenance/checksum relationships; it does not demonstrate AUTH's independent issuer-control and claim checks. |
| `artifacts/api-server/src/routes/ownership.ts:108–165,460–511` | New epoch and component evidence/serial/attribution removal coexist with retained maintenance provider, parts and verification labels. Retention is not recipient proof access or grouped-linkability approval. |
| `artifacts/api-server/src/routes/ai.ts:206–220`; `artifacts/rahal/context/HealthContext.tsx:29–55` | AI's inspected latest snapshot selection omits calculation version; the mobile cache is account-scoped V9 storage. Neither establishes a future release/version firewall. |

## 3. Complete attack-class coverage matrix

Each row names an attempted escalation, the governing constraint, and residual exposure. P does not mean runtime-safe; U points to the findings in §4.

| # | Attack class and concrete adversarial move | Required boundary / disposition | Assessment |
| --- | --- | --- | --- |
| 1 | Circular authority: turn Health → Passport → imported History into proof of its original input; use profile approval to establish exact catalog identity. | §§3,6,12,18 prohibit derivative promotion and upstream dependence on downstream success. Primary claims must independently pass §17. | P; F5 runtime firewall. |
| 2 | Self-verification: owner submits invoice, confirms OCR and approves through another account; workshop departments pose as independent witnesses. | §§10,12,23–24 require distinct humans, business-interest separation and underlying-origin grouping. | P; U identity machinery F1. |
| 3 | Issuer authentication: combine HTTPS, logo, checksum, signed bytes and a poisoned registry entry to claim AUTH. | §4 requires independently approved identity resolution, issuer-bound exact artifact and scoped qualified approval. A signature alone is insufficient; compromised trust machinery is not proven sound by prose. | P for shortcuts; U systemic registry assurance F1. |
| 4 | Manufacturer authority: third-party transcription, dealer portal or manufacturer-hosted page becomes a whole-bike OEM certificate. | §11 requires issuer mandate and exact claim scope; D01 composite authority remains separate; installation/event/condition require their own predicates. | P; F1/F2. |
| 5 | Workshop authority: valid QR, paid service, directory badge or repeated association becomes verified work. | §§8,10,17 require actual job/subject/actions and independent acceptance. Payment is disclosed, not independence. | P; F1/F5. |
| 6 | Actual bike identity: typed VIN, registration shorthand, catalog name or matching part bypasses physical subject binding; missing VIN becomes N/A. | §§5–6,16 demand observed identifier plus authenticated subject record and joint scope; alternate identifier needs an approved procedure. | P; U alternative methods F2; L F6. |
| 7 | Variant/market/year confusion: use Standard, GLOBAL, English, first registration year, family name or URL code as exact identity. | §§5–6,11,16 and incorporated D01 reject these substitutions and require language-role determination. | P; no pilot promotion. |
| 8 | Installation proof: invoice/package/compatibility/photo/catalog says unit is currently installed. | §7 INSTALL requires observed bike-slot-unit-generation binding; later persistence requires approved continuity, not no-removal silence. | P; U F2. |
| 9 | Successor contamination: attach predecessor's accepted evidence IDs to replacement. | §§7,15,20,27 bind generation and require separate successor proof; current link reuse is not a verifier. | P; F5. |
| 10 | Maintenance event: purchased, scheduled or OCR-transcribed item becomes performed work. | §8 distinguishes actions and requires issuer-confirmed completed work, job identity and EVENT. | P; F1/F5. |
| 11 | Condition versus event: old oil change becomes current engine health; dated inspection silently persists. | §9 OBSERVE is attribute/method/time-specific; §§17–18 reject service proxies and require approved validity for extension. | P; U F2. |
| 12 | Evidence independence: PDF + OCR + translation + owner confirmation + Passport + History + AI summary + export + imported copy count as nine sources. | §12 requires origin/event/derivation grouping; unknown dependence is dependent and counts cannot boost confidence. Export/import are derivatives even if not individually named in the initial example. | P; grouping validation F2/F5. |
| 13 | Conflict handling: newest, confidence, manufacturer/workshop rank, vote, plan tier, admin, upload time or count chooses winner. | §13 explicit reviewed resolution only; scoped plausible contradiction suspends reliance; no timeout promotion. | P; U/L disputed-claim triage F7. |
| 14 | Temporal attacks: upload time replaces event time; future date passes; unknown end means infinity; backdated evidence rewrites history; approval survives revoke. | §§7,9,14–15 preserve precision, four clocks, bounded validity, original knowledge and current authority. Uncertainty spanning different outcomes is insufficient. | P; F2/F4. |
| 15 | Revocation: queued calculation, cache, Passport, export, AI, replica, offline copy or old client serves a new positive from withdrawn proof. | §§14–15,23 plus D01 §§7–9 deny new reliance and fence stale release. Previously lawful downloaded history cannot be recalled, nor represented as current authority. | P; U F4/F5. |
| 16 | Replay: query today's catalog, owner, component, market, configuration or verification to repair missing original input. | §§14,20 require original values/semantics and matching result; missing authorized closure means REPLAY_NOT_POSSIBLE, not modern substitution. | P; U F3/F4. |
| 17 | Privacy: provider + exact date + rare part + locale identifies former owner, VIN, operator or ownership trail. | §21 and incorporated D01 grouped projection suppress the combination absent approved non-linkable release; stable hashes are not anonymous by default. | P; U F3. |
| 18 | Transfer: inherited verified label grants old invoice, AI context, Passport, export, replay, cache or component-history access. | §22 separates assertion survival, display and calculation; no approved transfer exception exists; release must use current epoch. | P; F3–F5. |
| 19 | AI: hallucinate part, authenticate input, infer installation, resolve conflict, promote context or obey document prompt. | §19 forbids each promotion; candidate extraction is versioned and region-bound; authorized context/output handoffs only. Owner acceptance is still owner authorship. | P; F4/F5. |
| 20 | N/A bypass: waive VIN, market, code, installation, missing evidence, reviewer or measurement. | §16 requires positively evidenced requirement-specific exemption; core exact identity cannot be waived, and serial N/A does not waive unit binding. | P; F2/F6. |
| 21 | Fail-closed ordering: reject one forged item and accidentally erase remaining conflict, or promote an N/A subrequirement into action success. | §25 explicitly recomputes remaining admissible aggregate, suppresses unauthorized disclosure first and permits SATISFIED only when all action requirements pass. | P; no positive ordering escape identified. |
| 22 | Role separation: same human under two accounts; same originating organization approves; bot/service account signs as human; delegated mandate exceeds scope. | §§10,23–24 distinct authenticated competent humans, scoped mandate and business-interest independence. Automation cannot satisfy a distinct-human act by naming one. | P; U F1. |
| 23 | Operational feasibility: “approved registry/procedure” is populated by an engineer's seed data and treated as complete infrastructure. | §§4,17,24,29 explicitly block promotion without approved machinery; neither the role matrix nor hypothetical examples grant credentials. | U; F1–F4. |
| 24 | Retention/deletion: replay demands infinite invoice storage, or deleted bytes are recovered from backup/derived cache. | §§20–23 subject retention to law; missing lawful artifacts can destroy replay; incorporated D01 inventories/fences copies before cleanup. | P; U F3/F4. |
| 25 | Legacy contamination: `verification`, VERIFIED_OCR, DOCUMENT_VERIFIED, MANUFACTURER_VERIFIED, WORKSHOP_ASSOCIATED, SYSTEM_GENERATED, confidence, History, Passport or V9 proxy grants D03 support. | §§1–3,8,11–12,18 preserve source namespace/writer and reject label/derivative promotion. Current code is not rewritten by this policy. | P; U F5. |
| 26 | Old clients: new state maps to “verified”; mixed latest snapshot appears continuous V9/V2 condition; stale cache remains current. | §1 incorporates D01 safe projection/unknown authority denial; §29(6) leaves rollout approval open. Unsafe feature must be suppressed, not certified compatible. | P; U F5. |
| 27 | Source namespace collisions: generic MANUFACTURER_VERIFIED equals owner fitment value or catalog knowledge status. | §§2–3,20 require raw namespace, field/domain, writer and SourceRef. Equality of text is not equality of authority. | P; F5 human/adapter checks. |
| 28 | Security generation: authorize at compute, transfer/revoke, then release buffered bytes. | §23 serialized actual handoff must use current security vector; stale bytes discarded; retry/block, not check-then-send. | P; U F4. |
| 29 | Async races: change approval candidate, revocation, ownership, deletion, policy, catalog or security while worker runs. | §§15,20,23–24 and D01 §7 invalidate candidate bindings/dependency generations; commit/serve/release barriers prevent partial positive visibility. | P; U F4. |
| 30 | Partial failure: registry, artifact, verifier, revocation/privacy service, graph or generation check unavailable. | AUTH/BASE fail; graph uncertainty installs enclosing denial, globally if needed; unavailable release authorization blocks bytes. No positive cache TTL or guessed graph. | P/U; F1–F4/F7. |
| 31 | Over-restriction: genuine vintage/custom bike or rural workshop cannot supply exact OEM code or independent staffing; asynchronous approval misses “current” instant. | No waiver is allowed. Selection and attributed history remain available; observation-at-time can be approved later as a dated finding, not current state. | L; F6 and F2. |
| 32 | Public UX: narrow observed pad marking becomes “verified brakes,” OEM certification or whole-bike safety. | §§1,3,9,11,17,21 demand truthful bounded scope/time, no whole-bike certification; publication permission does not expand evidence. | P; U F5 presentation acceptance. |
| 33 | Catalog ↔ bike: OEM_VERIFIED configuration implies actual bike, installed component or current condition. | §§5–7,11,17 separate all gates; physical proof cannot be manufactured by saved selection. | P; F2/F5. |
| 34 | Health boundary: unverified owner/OCR enters condition, compliance, wear, remaining life, domain score or overall via a derived feature. | §§17–18 allow only eligible accepted primary inputs and approved downstream policies; uncertainty envelope is nonnumeric evidence state, not positive coverage. Missing D08 blocks overall numbers. | P; U F2/F5 and separate calibration gates. |
| 35 | Subscription/product layer: Free/Plus/Pro, admin or premium AI changes evidence strength or factual verification. | §1 preserves D01's billing-never-changes-truth; §§13,19,23 forbid rank/payment/admin/AI bypass. Access differences cannot change identical authorized facts. | P; future paired-plan checks F5. |
| 36 | Claim granularity: “front pad X observed at Y” grants “brakes healthy.” | §§3,7,9,17 require separate attribute/action predicates; a claim VERIFIED does not make every action SATISFIED. | P; F5. |
| 37 | Negative information: no removal, complaint, contradiction or revocation becomes proof of healthy/current installation. | §§7,9,16–18 require affirmative support; no-removal explicitly fails continuity. Passing conflict/revocation checks is necessary, never sufficient evidence. | P; F2/F7. |
| 38 | External source copies: rehost OEM PDF on independent domain and count as separate manufacturer or independent authentication. | §§4,11–12 demand issuer control and original lineage; new domain/hash does not create independent authority. | P; F1/F2. |
| 39 | Human factor: operator confuses evidence-backed, verified, SATISFIED, CURRENT, AUTHENTICATED, REPLAY_REDACTED or stored provenance. | §§1–3,17,20,25 separate these dimensions; no unscoped badge or replay claim is allowed. Training effectiveness is not demonstrated by a glossary. | P/U; F1/F5/F6. |
| 40 | Specification drift: reinterpret D01 claims, lifecycle authority, D09 replay names, D02/04/05/07/08 policy or D10 DTO via D03. | §1 preserves namespaces/precedence and denies unresolved cross-gate conflict; §§14,17,20,29 defer distinct policies. D06 usage support is not waived by omission from a shorthand gate list. | P/U; explicit dependency analysis in §6. |

## 4. Residual findings

Findings count unresolved assurance and usability issues; they do not relabel the prohibited attacks as new normative defects. **BLOCKING** here means blocking operational acceptance/implementation or global closure. It does not prevent further policy review.

### F1 — Trust-root governance and human separation remain unestablished

- **Severity:** BLOCKING.
- **Location:** §§4,10–12,23–24,29(1,3,7).
- **Exact attack:** A compromised registry custodian binds a false issuer to an attacker-controlled channel. Alternatively one real operator controls several “human” accounts or a service account signs under an absent approver's name. Apparently complete AUTH and separated approvals then support forged work.
- **Why it matters:** A poisoned root or false human binding can propagate across many claims; three recorded signatures do not demonstrate three independently accountable humans or a truthful observation.
- **Current defense:** Independently approved registry/procedures, identity proofing, scoped qualified mandates, same-candidate binding, distinct humans, recusal, independent business interest and revocation. Admin/import is not an exception. Missing approved machinery blocks.
- **Remaining gap:** No approved root-governance/qualification package, identity-proofing operation, actual independent staffing, credential-custody assurance or compromise drill is established. Collusion and undetected dishonest attestations remain a real-world trust limitation even with nominally separated roles. The text does not promise cryptographic proof of mechanical truth.
- **Required normative change:** None identified. Approving policy data is not equivalent to approving the machinery that establishes it; §29 already requires the latter. No new exception is justified.
- **Verification needed:** Independently approve governance and mandate boundaries; demonstrate issuer-channel bootstrap, revocation/compromise scope, forged delegation rejection, multiple-account detection, explicit human approval binding, conflicts/recusal and custody controls. Include colluding-workshop and compromised-registry exercises. Keep systemic reliance blocked when affected scope cannot be bounded.

### F2 — Positive physical and temporal pathways depend on unapproved field methods

- **Severity:** BLOCKING.
- **Location:** §§5,7–9,12–14,16–18,26,28,29(1,2,4,7).
- **Exact attack:** Reuse a staged photograph of an indistinguishable nonserialized pad, certify its installation instant, then extend that finding after an unrecorded swap; or use a plausible measurement without a competent calibrated method. A “positive example” is used as the procedure.
- **Why it matters:** Authentic work records can still be mistaken about subject, performed action, generation or present condition. Without reproducible methods, verification can become consistent paperwork rather than reliable observation.
- **Current defense:** BIKE-ID/INSTALL/OBSERVE, explicit continuous subject-slot chain, nonserialized method, scope/time/usage precision, calibration where relevant and approved continuity/validity. No universal freshness window, absent-removal proof or generic photo acceptance.
- **Remaining gap:** Inspector qualifications, alternative identifiers, nonserialized bounding, extraction completeness, semantic event grouping, observational limits and continuity policies lack approved field-validation packages. D01/D02 exact scope/profile and D04/D05/D07/D08 approvals also remain independent blockers. Dated EVENT does not need arbitrary expiry, but any current physical inference needs its own supported temporal extension.
- **Required normative change:** None identified. Default denial already covers these missing approvals; supplying numerical intervals here would invent calibration.
- **Verification needed:** Consented annotated positive and counterfeit examples, actual subject/slot/generation inspection comparisons, uncertain-time boundaries, instrument failures, reused-photo detection, multi-copy grouping, altered engine identity, unit replacement and usage/incident continuity. Show bounded successes as well as correct denials under independently approved methods.

### F3 — Lawful replay, grouped disclosure and deletion are not operational policies yet

- **Severity:** BLOCKING.
- **Location:** §§4(4),20–23,29(5); D09 closure audit; D01 V2.2 §§8–9.
- **Exact attack:** Retain a raw invoice indefinitely “for immutable replay”; after transfer expose provider/date/rare-part data that identifies the prior owner; restore a deleted artifact from backup to recover an otherwise unreplayable result.
- **Why it matters:** A mechanically sound claim can still be unlawfully retained or disclosed. Surviving labels and digests can disclose protected relationships without releasing the raw invoice.
- **Current defense:** Purpose-specific rights, minimal protected representation, grouped suppression, separate assertion/display/calculation permission, no automatic transferred proof, authorized replay closure and denial-before-cleanup. Missing rights fail closed; legal deletion can remove snapshots or make replay impossible.
- **Remaining gap:** Approved legal basis, field/copy inventory, retention/hold/erasure schedule, safe grouped projections, provider/backup/device obligations and actual cross-epoch permissions are not established. Server deletion cannot prove external deletion or recall prior lawful downloads.
- **Required normative change:** None identified. D03 does not mandate indefinite personal-data retention; the incorporated D01 contract explicitly includes linkable hashes/tombstones and copy fencing.
- **Verification needed:** Legal/privacy approval by artifact and purpose, adversarial linkage assessment of complete public payloads, unauthorized existence/count/timing checks, former-owner/recipient/auditor cases, copy-level deletion acknowledgments and restore drills. Show honest REPLAY_NOT_POSSIBLE and separately lawful stored-result presentation.

### F4 — Dependency-complete denial and actual-release serialization remain theoretical controls

- **Severity:** BLOCKING.
- **Location:** §§14–15,20,23,29; D01 V2.2 §§7–9.
- **Exact attack:** Worker pins evidence and completes calculation; policy/source/ownership changes while response is buffered; a lagging replica or export link releases the old payload. Another worker omits a negative dependency and commits a positive after a newly admitted contradictory source.
- **Why it matters:** Correct local predicates do not stop stale authority or private bytes crossing a distributed boundary after denial.
- **Current defense:** Complete reverse closure including negative premises; conservative enclosing barrier if unknown; independent security generation; pinned start/commit/serve checks and actual serialized irreversible handoff; per-chunk/export/AI controls. Revocation never waits for successor proof.
- **Remaining gap:** No runtime proof of linearizable barriers, coherent dependency instrumentation, immutable semantic bundles, reproducible result digests, copy fencing or denied partial-failure behavior is supplied by this review. Policy prose and database transactions in current legacy paths are insufficient evidence.
- **Required normative change:** None identified. A check-before-send implementation would violate, not satisfy, the existing release contract.
- **Verification needed:** Later authorized deterministic replay and crash/concurrency tests for every §3 row 29 mutation; missing graph/semantic artifact, service outage, stale generation, changed candidate, corrupt digest, queued job and interrupted stream. Establish the actual irreversible handoff boundary for each provider/export path and preserve the distinction between historical output and new reliance.

### F5 — Legacy-to-D03 and consumer compatibility acceptance is absent

- **Severity:** BLOCKING.
- **Location:** §§1–3,8,11–12,17–20,29(6); current paths in §2; D10 closure audit.
- **Exact attack:** Owner writes a legacy verified-looking string; History and Passport relabel it; importer takes the projection as independently verified EVENT. A future V2 row then reaches today's unversioned latest selector or AI context and is explained as current physical condition. A successor link is reused as observation proof.
- **Why it matters:** Existing labels and consumers form plausible authority-laundering paths unless a future admission and version firewall is demonstrated. Epoch matching alone does not establish semantics.
- **Current defense:** Raw writer/namespace preservation, no derivative or stored-label promotion, explicit primary evidence admission, no V9 input/backfill, scoped public presentation, inherited D01 unsafe-client feature suppression and open D10 approval.
- **Remaining gap:** Current source demonstrates neither that future firewall nor version-safe behavior of released clients. No actual legacy-data prevalence, migration/revalidation cohort, approved wire matrix or adversarial consumer validation was established.
- **Required normative change:** None identified. Existing code is not a conforming D03 implementation and was not required to become one through this review. D10's unresolved rollout does not permit an optimistic legacy adapter.
- **Verification needed:** Later cross-path forged-label fixtures through sync/import/History/Passport/AI; preserve the three distinct OCR fields; test duplicate derivatives, successor reuse, missing proof after transfer and mixed V9/V2 results. Verify supported old clients, offline caches and public copy, with unsupported positive features suppressed. Paired Free/Plus/Pro/admin/AI cases must leave identical authorized factual decisions unchanged.

### F6 — Exact identity and separation requirements may exclude legitimate service

- **Severity:** MEDIUM.
- **Location:** §§5,7,9–10,16–17,24,26,29.
- **Exact attack:** A legitimate vintage/custom bike has an observable stable chassis and a visible damaged tire, but no accessible exact OEM code/market joint mapping. A remote workshop has one qualified mechanic and no independent reviewer/approver. Product pressure leads an operator to invent N/A or silently call a dated observation “current.”
- **Why it matters:** The conforming outcome can be indefinite inability to grant a verified physical action. Excessively burdensome intake encourages shadow processes and misleading UX, and could hide useful cautions if denial is poorly presented.
- **Current defense:** Narrow attributed reports, cautions, basic catalog selection and dated observations remain possible; no missing-field or staffing waiver. §24's observer/reviewer wording does not permit the performer to approve themselves: the other-human obligations remain.
- **Remaining gap:** Representative legitimate-case acceptance and staffing/cost feasibility are unproved. Requiring exact identity for INSTALL/OBSERVE is restrictive, but this review has not established a safe exception consistent with D01. Asynchronous approval can accept a past observation; it cannot make it continuously current.
- **Required normative change:** None presently established. Mechanical/product reviewers should justify exclusion coverage and usable report/caution paths. Any proposed narrower identity exception would require explicit cross-gate review, not an engineer's interpretation.
- **Verification needed:** Walk through vintage, non-VIN, nonserialized, modified, inaccessible-build-record and small-workshop cohorts; record honest supported/unsupported outcomes, review staffing, permission-safe explanations and time-to-review. Demonstrate no “verified” UX substitution when verification is unavailable.

### F7 — Plausible disputes and conservative denial create an unresolved availability burden

- **Severity:** MEDIUM.
- **Location:** §§12–15,23–25,29(1,3).
- **Exact attack:** A hostile claimant submits repeated identifiable plausible contradictions against an accepted installation, each not yet finally authenticated. Meanwhile an unavailable registry prevents resolving them; uncertain dependency scope causes a broad denial barrier.
- **Why it matters:** The attacker may suppress legitimate use or exhaust reviewers without obtaining a false positive. Operational pressure to dismiss disputes by rank, timeout or subscription would reintroduce forbidden authority shortcuts.
- **Current defense:** Ungrounded unrelated allegations are quarantined; demonstrably invalid attempts rejected; scoped plausible disputes suspend reliance; adjudicated scope separation/correction/new evidence resolves them. No timeout promotion. Missing closure broadens denial rather than preserving unsafe positives.
- **Remaining gap:** Approved plausibility/admissibility procedures, abuse triage, reviewer capacity and recovery operations are unestablished. This is a deliberately safe availability exposure, not permission to average conflicts away. No guaranteed liveness is established.
- **Required normative change:** None identified. A blanket authentication requirement before recognizing contradiction would weaken the explicit protection for credible owner disputes. Any anti-abuse policy must preserve legitimate cautions and conflict history.
- **Verification needed:** Blinded expert disagreement fixtures, repeated malicious disputes, genuine owner modifications, unavailable investigators and recovery after broad denial. Demonstrate consistent scope/plausibility decisions, no hidden deletion of dissent and no restored retired decision.

## 5. Historical and new risk closure matrix

**CLOSED** in the normative column means the attacked positive permission is excluded by the proposed contract, not that D03 is closed. **PARTIALLY_CLOSED** means some prerequisites exist but the stated closure axis is incomplete; **OPEN** means no closure evidence was established; **BLOCKING** means the missing approval/control must prevent the affected operation. These columns deliberately do not collapse text, runtime and external truth.

| Risk / origin | Normative boundary | Runtime/external closure | Reason / finding |
| --- | --- | --- | --- |
| Historical: OCR/document tier mistaken for issuer/work verification | CLOSED | BLOCKING | §§2,8,18 forbid promotion; future firewall/real validation absent, F1/F5. |
| Historical: QR or workshop directory becomes performed work | CLOSED | BLOCKING | §10 requires job-specific attestation and separation, F1/F2/F5. |
| Historical: source URL/checksum/operator label becomes OEM authority | CLOSED | BLOCKING | AUTH/MFR and D01 composite remain required, F1. |
| Historical: T-N5 publication/copy acquires exact authority | CLOSED | OPEN | Existing candidate/authentication limits remain; no external reacquisition or joint identity approval. |
| Historical: sync/import/History/Passport launders raw labels | CLOSED | BLOCKING | Namespaced primary admission excludes it; current legacy paths persist, F5. |
| Historical: duplicated artifact/event inflates support | CLOSED | BLOCKING | §12 forbids independent-count inflation; semantic grouping validation pending, F2/F5. |
| Historical: V9 service/coverage/confidence becomes physical condition | CLOSED | BLOCKING | §18 excludes each derivative; consumer acceptance pending, F5. |
| Historical: catalog/profile becomes actual-bike installation | CLOSED | BLOCKING | Ordered predicates preserved; real identity/installation methods pending, F2. |
| Historical: successor inherits predecessor observation | CLOSED | BLOCKING | Generation binding explicit; current link reuse is not authentication, F5. |
| Historical: stale observation or upload date becomes current | CLOSED | BLOCKING | Default instant-only; approved extension missing, F2. |
| Historical: conflicts disappear through rank/count/latest | CLOSED | BLOCKING | §13 forbids heuristic resolution; adjudication operations unapproved, F1/F7. |
| Historical: surviving transfer label grants old private proof | CLOSED | PARTIALLY_CLOSED | Current epoch/redaction controls exist, but grouped recipient/AI/replay acceptance is unproved, F3–F5. |
| Historical: hashes/V9 fingerprints substitute for replay | CLOSED | BLOCKING | Accepted values and semantic closure required; no V2 replay demonstrated, F3/F4. |
| Historical: deletion leaves releasable derived copies | CLOSED | PARTIALLY_CLOSED | Existing cleanup/transfer mechanisms are only partial evidence; provider/restore/release closure absent, F3/F4. |
| Historical: mixed-version old-client/public/AI overclaim | CLOSED | BLOCKING | Incorporated compatibility denial and D10 approval required; current selectors are not acceptance, F5. |
| New review focus: compromised issuer root or false human identity | CLOSED for shortcuts | BLOCKING | Real governance/identity assurance cannot be inferred from AUTH, F1. |
| New review focus: complete methods exist only as hypothetical examples | CLOSED against default promotion | BLOCKING | Examples expressly assume approvals; field package absent, F2. |
| New review focus: harmless-field combination identifies a person | CLOSED | BLOCKING | Grouped suppression required; actual linkage/legal assessment absent, F3. |
| New review focus: post-read/pre-release race and negative dependency omission | CLOSED | BLOCKING | Actual handoff and enclosing barriers specified; mechanism not demonstrated, F4. |
| New review focus: legitimate exact-identity/staffing exclusion | OPEN for usability acceptance | OPEN | Safe denial is clear; necessity/coverage/cost require evaluation, F6. |
| New review focus: plausible-dispute denial-of-service | OPEN for availability acceptance | OPEN | False positive forbidden; consistent triage and recovery unproved, F7. |

“New review focus” denotes a residual assurance question emphasized here, not a claim that no earlier document mentioned it. No runtime risk above is closed merely by citing a MUST.

## 6. Cross-gate drift, theory and practical permission

| Dependency | Drift challenge and review conclusion |
| --- | --- |
| D01 | D03 preserves canonical ClaimState, full AuthorityDecisionKey, joint exact mapping, language role, four clocks and exact → profile → bike → Health order. SATISFIED is a requested-use result, not a new OEM state. No material permissive drift found. Conflicting policies must deny, not choose the convenient one. |
| D02 | D03 supplies no calibrated model, parameter range or physical-domain mapping. “Accepted primary inputs” cannot make an uncalibrated wear prediction valid. Profile and assignment approval remain theoretical dependencies for numeric eligibility. |
| D04 | EVENT/OBSERVE acceptance does not decide incident severity, rule-to-domain meaning, inspection risk transfer or repair resolution. Separately approved mapping is necessary; rejection of a false input is not a measured opposite condition. |
| D05 | §25 requested-use results are not D05 numeric eligibility cutoffs or public result enums. N/A contributes no positive coverage; missing observations remain nullable/blocked. “UNVERIFIED” versus “INSUFFICIENT_EVIDENCE” affects explanation, not a positive numerical fallback. |
| D06 | The §17 Health row names usage inputs but does not list D06 in its short approval list. This is not a waiver: approved domain policies, BASE, §1 cross-gate denial and the existing usage gate still constrain any adopted operating factor. No accepted authority for request-level severe-use booleans or telemetry calibration was found. Explicit dependency traceability should be checked at the next gate; no unsafe permission follows from the abbreviation. |
| D07 | Service mileage is not odometer authority. A physical observation needing usage continuity cannot use owner-entered mileage or a pending correction as an approved authority decision. |
| D08 | One primary domain, causal contribution and overall omission/aggregation rules remain separate. D03's one-origin support grouping is not itself a numerical contribution-conservation algorithm. Missing approved aggregation blocks the overall number. |
| D09 | Earlier conceptual replay names are not runtime enums. Later D01 semantics used in D03 retain separate stored-result, replay and disclosure axes. Required immutable closure is conditional on law; no retention exception or former-owner proof grant was added. |
| D10 | No wire enum, mixed-version renderer or release policy is approved here. Unsafe old clients require suppression under incorporated D01; vague future compatibility is not permission to ship D03 through current latest/provenance selectors. |
| Lifecycle/transfer contracts | “Authoritative transitions” describe recorded events, not independent physical truth. Transferable mechanics do not authorize inherited private proof or whole-payload disclosure. If the older field-retention contract and a new privacy determination cannot establish one safe permission, D03 requires denial and review, not a silent specification rewrite. |

**Still theoretical:** approved issuer registry and credential lifecycle; qualified inspectors and independent review staffing; alternative/nonserialized binding methods; validated EVENT/OBSERVE/continuity policies; exact catalog and calibrated domain authority; complete dependency/negative-dependency closure; lawful immutable semantic retention; replay interpreter fidelity; actual-release gateway and provider fencing; legally approved grouped disclosure/erasure; supported-client semantic compatibility. Some repository structures support parts of these goals, but none is established end-to-end by this review.

The policy's safe ordinary route is not “everything blocked”: a rider can select a lawful selectable catalog record, retain an explicitly attributed service report, see a permitted dated finding, receive a caution or a plain unavailability explanation. These pathways must not acquire verification merely to improve usability. Conversely, a system that hides all useful history because exact authority is missing would over-apply the numeric eligibility gate; §17 explicitly permits narrower attributed history.

## 7. Counts, preservation and final gate status

- Coverage: **40 of 40** requested classes, individually numbered in §3.
- Findings: **7** — CRITICAL **0**, BLOCKING **5** (F1–F5), HIGH **0**, MEDIUM **2** (F6–F7), LOW **0**.
- Required normative corrections: **0**. No confirmed materially permissive ambiguity is asserted. This does not approve outstanding external procedures or weaken any denial default.
- Next gate: **YES only for further independent policy/approval review**. F1–F5 block operational acceptance and implementation/global closure, not the act of reviewing unresolved approvals.
- Preservation: only this review document was created. Prior specifications/reviews, production code, schema, migrations and catalog data were not edited; no catalog row or authority was created or promoted. No app/workflow, tests, simulations, runtime verification or source-authentication process was run. Repository diff/status checks establish file-change scope, not production truth.

D03_ADVERSARIAL_REVIEW_STATUS: REVIEWED_WITH_OPERATIONAL_BLOCKERS

D03_SPECIFICATION_READY_FOR_NEXT_GATE: YES

D03_GLOBAL_CLOSURE: OPEN

RUNTIME_VERIFICATION: NOT_EXECUTED

IMPLEMENTATION_AUTHORIZED: NO

NORMATIVE_CORRECTIONS_REQUIRED: 0

BLOCKING_FINDINGS: 5