# Health V9 — B1 manufacturer-source detachment authorization contract

2026-10-25 · **REVIEW / DESIGN — READ-ONLY**

**Owner-approved direction:** narrowly authorized association detachment during an eligible permanent purge, conditional on trusted authorization, privacy eligibility and atomic rollback. **This report is a proposal, not implementation approval.**

**B1 remains PARTIAL. One-Shot Guard V2 remains PASS within bounded local qualification only. B2 remains separate and unauthorized. Production activation is unauthorized. Health V9/H4 remain OPEN; H0–H20 are unchanged.**

Evidence labels used throughout:

- **SOURCE:** rechecked current code or committed migration behavior, not installed/deployed state.
- **PRIOR LOCAL:** preserved executed evidence, read here without rerunning it.
- **PROPOSED:** required future behavior, not implemented.
- **OPEN / PREREQUISITE:** missing policy, implementation or qualification; default permission is denial.

Path prefixes: **API/** = `artifacts/api-server/src/`; **DB/** = `lib/db/`. They resolve to exact workspace paths. The governing brief is `attached_assets/Pasted--RAHAL-HEALTH-V9-B1-MANUFACTURER-SOURCE-DETACHMENT-AUTH_1792931369484.txt`.

## 1. Approved policy direction and hard limits

**Approved direction, not existing runtime permission:** an eligible owner-confirmed permanent purge may clear only the exact target's association on an explicitly authorized, privacy-eligible set of manufacturer sources. Canonical source data and linked shared evidence remain intact. Ordinary source editing acquires no new permission.

Only this transition is a candidate:

**existing target motorcycle ID → NULL**, with every other source field unchanged.

The authority must bind operation family, actor/owner, target, source identities and observations, lifecycle, logical lease, protected transaction and one permitted attempt. It is not an owner-wide, wildcard-source, bulk-cleanup or family-interchangeable capability. It may not reassign, reattach, modify canonical/applicability/provenance/verification/legal-use/checksum/lifecycle data, delete evidence, or alter unrelated associations.

Privacy eligibility is conjunctive with authorization: a correctly authenticated purge must still fail if even one attached source or its retained evidence cannot safely enter the resulting access model. No source is made eligible by omission from the authority set.

No historical migration, application, trigger, test, role, grant, marker or configuration is changed by this report. The API-server trust root and Option A direction remain selected; no alternate trust root or new global reservation system is proposed.

## 2. Current trigger, migration and B1 findings

| Finding | Rechecked SOURCE evidence | Design consequence |
|---|---|---|
| Two UPDATE bindings share one function | `DB/migrations/0005_cuddly_boom_boom.sql:277–279` creates `motorcycle_sources_append_only_trigger` BEFORE UPDATE OR DELETE; `0028_exact_knowledge_identity.sql:133–137` adds `manufacturer_source_evidence_immutable` BEFORE UPDATE. The earlier binding is not dropped. | Both must validate the identical future rule. Removing one is not a remedy. |
| Final function rejects detachment | `0029_canonical_fact_evidence.sql:32–65`: `prevent_manufacturer_source_evidence_mutation`; line35 compares association with `IS DISTINCT FROM`, line54 raises `manufacturer source evidence is immutable`, SQLSTATE23000. It contains no source-detachment exception. | Detachment currently fails directly at the source UPDATE; nullability is not permission. |
| Earlier policy already protected association | `0005:251–279` includes association in immutable row comparison; `0028:103–131` retains explicit association/content/provenance comparisons. | The blocker is not a newly invented 0029 rule or caused by B1 locking. |
| Narrow verification exception already exists | `0029:30–65` omits verification fields from the immutable comparison, validates official/manually-verified provenance, returns NEW. | Preserve ordinary authorized review; do not confuse it with privacy clearance or purge permission. The final guard is not whole-row equality: it also omits `id`/`created_at`, which the original0005 compared. The proposed detachment branch must nevertheless preserve **all** other fields. |
| Source DELETE independently prohibited | `0028:91–95,138–142`: `manufacturer_source_delete_immutable` calls `prevent_manufacturer_evidence_delete`, raising23000. Versions/chunks/facts retain separate protections (`0028:57–101,144–159`; `0029:67–87`). | No DELETE, evidence rewrite/reparenting or alternate child-cleanup exception. |
| Nullable association, restrictive root FK | `0005:79,163–190`: association nullable; applicability function returns NEW for NULL. `0000_baseline.sql:202`: root FK uses NO ACTION, not SET NULL/CASCADE. | Initial unassociated sources are supported, but skipping detachment leaves a root dependency. Applicability validation does not authorize a state transition. |
| Later source chain | Journal `DB/migrations/meta/_journal.json` contains64 entries through `0063_credit_retained_value`. Rechecking migrations0030–0063 found no later replacement/removal of the source guards or source-detachment permission. `0034_curated_motorcycle_catalog.sql:126–128,139–165` reads sources/facts to preserve configuration identities, not mutate sources. | 0029 remains the final source function definition in this committed chain; no installed-catalog equivalence is inferred. |
| Current B1 transaction | `API/routes/garage.ts:789–886`: existing O then T locks, deleted/revision validation, paths/jobs, markers/teardown, source detachment at835, checked final DELETE at861–872,204 only after transaction resolution. | Current B1 has no privacy/source-manifest admission before destructive work. The future integration must introduce that validation before paths/jobs/teardown, not merely let a late trigger reject. |
| Current markers do not authorize sources | `garage.ts:819–824`; foundation rule `0047_phase1_garage_data_foundation.sql:182–199`, component rule `0058_component_lifecycle_hardening.sql:235–276`, Health rule `0036_authorized_health_snapshot_purge.sql:5–15`. Source function0029 reads none of these markers. | No reuse or addition of a caller-set Boolean/GUC as source authority. |
| Retention/account are not alternate detach paths | `garage.ts:156–217,184` has the same association UPDATE in retention. `API/routes/account.ts:511–523,549–592`, especially567, attempts source DELETE if earlier blockers permit reaching it. | Neither is an authorized route around the invariant. No B2/account behavior change here. |

**PRIOR LOCAL:** `API/test/b1-permanent-delete.integration.test.ts:217–225` asserts the real attached-source rejection,503, terminal ROLLBACK, independently compared state and no final root DELETE. The preserved `/tmp/rahal-b1-test-run-4.log` records27 passing tests including this expected-blocker test, not successful detachment. Its SHA-256 is `a96a3e30b6cc1d9f9a2977fe74d34b47a44b796c7813e8ce3226c12710e7b98c`. SQLSTATE/trigger attribution above comes from SOURCE, not an explicitly captured SQLSTATE/trigger-name assertion. No test was rerun.

## 3. Source eligibility and privacy classification matrix

### What existing fields do and do not establish

**SOURCE:** `DB/src/schema/rahal.ts:348–390` has source type, provenance, locators, applicability, free-text legal-use, checksum, verification and lifecycle; it has no source privacy-clearance field or owner-specific sharing consent. `API/routes/manufacturerKnowledge.ts:170–194` accepts `legalUse` as a nonempty string with default UNKNOWN, accepts HTTP(S) locators, and computes/accepts a checksum. None establishes legal redistribution, public availability, absence of PII or safety of related evidence.

**PROPOSED gate E — per complete retained source closure:** a trusted, owner-approved admission policy must establish canonical reusable origin, rights for the intended audience, content/locator safety, absence of private owner/workshop/upload material, stable linked evidence and no conflict with cleanup ownership. It must cover the **source and every retained version, chunk, fact/excerpt/value, profile/source link and relevant locator/storage reference**, not just the current source label. The proof must be verifiable at the DB boundary and bound to the same immutable observations used for authorization. A request Boolean or operator assertion alone is insufficient.

The repository does not currently supply that privacy decision/proof model. Its trusted evidence format, accountable reviewer/issuer validation and durable representation are **OPEN**; no new stored classification value, enum or schema column is invented here. The terms eligible/ineligible/unresolved below are report dispositions, not database values.

### Every current source type

Type vocabulary is SOURCE at `manufacturerKnowledge.ts:9` and `schema/rahal.ts:387`.

| Source type | PROPOSED disposition | Required distinction |
|---|---|---|
| `OWNER_MANUAL` | Eligible **only after E**; otherwise unresolved/deny | Means a source/document category, not the current owner's consent. A manufacturer's published manual can qualify; an annotated private upload cannot be presumed safe. |
| `SERVICE_MANUAL` | Eligible only after E; otherwise unresolved/deny | Public reuse rights and contents required; a paid/restricted workshop manual is not automatically shareable. |
| `OFFICIAL_CATALOG` | Eligible only after E; otherwise unresolved/deny | “Official” category does not prove a public locator, redistribution rights or safe extracts. |
| `OFFICIAL_SPECIFICATION` | Eligible only after E; otherwise unresolved/deny | Must be canonical reusable specification data, not private mixed content under an official-looking label. |
| `OFFICIAL_SERVICE_DOCUMENT` | Eligible only after E; otherwise unresolved/deny | Distinguish published manufacturer bulletin from vehicle/customer-specific service material. |
| `OFFICIAL_WEB_PAGE` | Eligible only after E; otherwise unresolved/deny | HTTP(S) and official naming do not exclude authenticated pages, signed locators or personalized content. |
| `UNKNOWN` | Unresolved; deny | No origin/category inference. Any future resolution needs separately accepted evidence, without rewriting this source as part of detachment. |

No currently stored type is automatically eligible. This does not reject the approved principle; it identifies its unmet privacy prerequisite.

### Every current provenance class

Provenance vocabulary is SOURCE at `manufacturerKnowledge.ts:10` and `schema/rahal.ts:388`.

| Provenance | PROPOSED disposition | Required evidence / denial |
|---|---|---|
| `URL_RETRIEVED` | Conditional candidate under E; otherwise unresolved | `url` or `documentUrl` is required (`sourceInput:179–185`), but protocol/locator checks do not prove public canonical content or rights. Inspect all retained snapshots and extracts, not a current URL alone. |
| `MANUFACTURER_PORTAL` | Conditional candidate under E; otherwise unresolved | Portal may require authentication/licensing. Official provenance is not a sharing entitlement. |
| `MANUAL_UPLOAD` | Unresolved by label; deny until E is positively established | A genuinely canonical, rights-cleared copy might satisfy E after separately approved review. A private upload, private object locator or owner-specific copy is **ineligible** for this exception. No generic upload-to-shared promotion. |
| `LEGACY_IMPORT` | Unresolved; deny | Legacy origin/mappings do not establish ownership, privacy or consent. No retroactive reinterpretation. |
| `UNKNOWN` | Unresolved; deny | Missing provenance is not neutral/public evidence. |

### Cross-cutting overrides and linked evidence

| Case | PROPOSED disposition |
|---|---|
| Private upload/object reference, owner/customer/workshop PII, signed/private-access locator, owner-specific facts/excerpts/chunks, or private linked version | **Ineligible**, regardless of source type/verification; keep association and abort entire purge. Do not erase/redact/reparent evidence to force eligibility. |
| Ambiguous rights, origin, visibility, source/child disagreement, incomplete closure or unverifiable proof | **Unresolved → deny**. Absence of detected private paths alone is not E. |
| Canonical, rights-cleared, nonprivate source and entire stable retained closure, with accepted trusted E proof | **Eligible under proposed policy**, not an observed current-row verdict or implemented capability. |
| `UNVERIFIED`, `VERIFIED`, `OFFICIAL_SOURCE`, `MANUALLY_VERIFIED`, `SYSTEM_EXTRACTED` | None independently grants privacy eligibility. Existing provenance/verification constraints still apply (`0029:56–63`; `schema:389–390`). System extraction is not a privacy review. |
| `ACTIVE`, `SUPERSEDED`, `RETIRED` | All require E. Retirement is not detachment or consent. Lifecycle state remains unchanged by the exception. |
| `legal_use = UNKNOWN` or arbitrary asserted text | Unresolved rights → deny. No existing free-text spelling is a trusted rights/privacy enum. |
| Already NULL association | Outside the target's attached set. Do not update, reattach or count as successful detachment. |

**Visibility — SOURCE:** `manufacturerKnowledge.ts:145–152` applies an owned, nondeleted-motorcycle check only when association is nonnull. Detachment removes that helper gate, but endpoint/operator authentication remains (`213–224`, child reads at441–459). Operator list projection at232–242 already lists source metadata without this per-motorcycle helper check; do not claim the old model is universally private or that detachment makes data anonymously public.

`publicVersion` omits `storageKey` but returns locators/provenance/applicability (`154–168`); omission of a storage key is not a privacy guarantee. Reusable fact/chunk retrieval selects linked content by applicability (`API/lib/manufacturerKnowledgeRetriever.ts:195–247`), not a source-association privacy clearance. Future acceptance must test actual consumer access, not just this one helper.

**Cleanup — SOURCE:** source-version `storage_key` exists (`schema:419`), and versions contain immutable metadata snapshots; chunks contain text, facts contain values/excerpts (`393–470`). `garage.ts:68–79` collects owner attachment paths, not source-version storage keys. `API/lib/privateObjectCleanup.ts:118–141` checks owner attachment references, not manufacturer sources/versions, before external deletion at165. Detachment cannot implicitly enqueue or delete those shared evidence bytes. Any retained private-source reference or overlap with target cleanup is a hard denial until an accepted ownership/privacy policy resolves it.

`API/lib/objectStorage.ts:11,19–20` recognizes a narrow relative uploads-path pattern. It is not a complete locator/content privacy classifier: HTTP(S) URLs, encoded paths, signed URLs, private external origins and PII-bearing excerpts require accepted analysis. No locator fetch, storage experiment or automatic content transformation was performed here.

## 4. Proposed authority envelope and validation responsibilities

**PROPOSED — not implemented:** detachment is a constrained sub-effect of **one** `OWNER_CONFIRMED_MOTORCYCLE_PURGE`, the Stage A family. It is not a separately minted generic detach credential, second protected attempt or new lease. Retention/account families are excluded.

Reuse selected Option A: trusted API validation/issuance → authenticated purpose-bound authority → controlled database entry → restricted ordinary role/minimal nonlogin function owner. Stage A describes the intended boundary (`docs/health-v9-stage-a-owner-delete-retention-contract.md:49–118`); the lab's demonstrated envelope is not already a production source-detachment serializer.

| Semantic field | Trusted API issuer responsibility | Controlled DB responsibility |
|---|---|---|
| Format, issuer/key reference, purpose, exact family | Issue only an admitted supported format from the selected API trust root; distinguish SETUP from APPLY and owner purge from source review/retention/account. Keep signing/MAC material out of ordinary SQL invocation. | Verify authenticity, supported format and exact purpose/family; reject malformed, duplicate, unknown or missing fields. SETUP cannot mutate domain rows. |
| Actor, validated owner, target ID, confirmed request basis | Authenticate actor; require owner equality and exact confirmation/revision; resolve server-side target. Never sign raw caller claims as validated authority. | Recheck target/owner/deleted/revision under locks. No wildcard target or arbitrary SQL predicate. |
| Permanent identity, expected revision, exact deleted/purge lifecycle observations and existing relevant ownership association | Bind server-observed canonical tuple. No retention-expiry requirement for owner purge; null/future purgeAt remains allowed. | Compare exact DB values including timestamp precision. Do not invent a required CURRENT ownership epoch for a deleted target. Any mismatch rejects; no in-operation refreshed grant. |
| Exact sorted source set and retained-closure observation | Discover actual attached source IDs server-side, not caller-selected IDs. Bind each source's association and full-row observation plus linked-evidence/relationship observations supporting E; define deterministic, unambiguous manifest encoding. | After locks, rediscover **all** attached sources and require exact set/content/closure equality. Extra, missing, substituted or stale members reject entire attempt, not a permitted subset. |
| Privacy decision policy reference and evidence binding | Apply separately approved E using trusted evidence; bind policy semantics and exact source/closure proof. Do not translate `legalUse`, operator status or caller consent Boolean into E. | Verify proof through the approved trusted representation and fresh observations. A digest alone authenticates neither content safety nor rights. Missing/unsupported proof rejects. Proof mechanism is OPEN, not a new database classification. |
| Logical lease, backend incarnation, protected transaction identity | Use exclusive retained checkout; bind actual backend/transaction, not request-provided identifiers. Setup and protected transactions have separate purpose-bound identities. | Validate same logical lease and backend incarnation, correct protected transaction and committed setup. Pooled backend reuse is not lease reuse. |
| Nonce, private context and one-shot guard object identities | Issue only for this protected lifecycle; no duplicate issuance, ACTIVE/UNKNOWN replacement or implicit continuation. | Verify protected ownership/kind/object identities and exact private context, then consume the root operation attempt once before O/T/effects. Missing/destroyed context denies; no recreation. |
| Business/request digest if existing correlation ID is carried | Bind canonical validated request; correlation is not replay permission. | Reject altered inputs; no new success-receipt or global reservation mechanism. |

**OPEN:** exact manifest canonicalization, trusted privacy-proof representation, issuance serialization and installed privilege enforcement must be approved before a functional exception can be built. Discovery before issuance is nonauthoritative; protected revalidation cannot repair stale authority or silently drop a source.

## 5. Exact permitted and forbidden row transitions

**PROPOSED per-row predicate:** trigger operation is UPDATE on the intended manufacturer-source table; valid admitted ACTIVE owner-purge context; source ID is in the exact authorized attached set; OLD association equals the freshly locked target; target still satisfies owner/lifecycle/revision; E proof matches the locked retained closure; NEW association is NULL; **NEW and OLD are null-safely identical for every other column**. The association exception must never run for the older binding's DELETE event.

This includes source ID, all content/locators, applicability dimensions, provenance/legal-use/checksum, verification fields/timestamps, lifecycle status, creation and update timestamps. Detachment must not opportunistically set `updated_at` or review/status fields. Prefer a full-row-minus-association comparison in the eventual design so a future column does not silently become mutable; exact SQL/schema compatibility is for the separately reviewed BUILD.

| Attempt | PROPOSED result |
|---|---|
| Authorized target→NULL, all other fields identical, complete E proof/set match | Accept as one sub-effect of the admitted purge transaction. |
| Ordinary source endpoint or direct UPDATE, even for the actor's own deleted motorcycle | Reject detachment without the trusted boundary. Authentication/operator status/soft deletion is insufficient. |
| Other target→NULL; target→different target; NULL→target; source outside actual attached set | Reject entire operation. |
| Target→NULL plus changed title, URL, checksum, applicability, provenance, review/status, ID or any timestamp | Reject entire operation. No separate permissive verification branch may authorize a mixed mutation. |
| Repeated/no-op NULL→NULL submitted as detach, or partial source subset | Not a successful authorized transition; root entry requires exact intended affected-set postcondition. |
| Source DELETE or version/chunk/fact DELETE/reparent/rewrite | Remains prohibited by independent guards. |

Ordinary existing verification/lifecycle operations retain their current narrow semantics **when no association change is attempted**. The future association-changing branch must reject invalid transitions before considering those ordinary paths.

## 6. Proposed database trigger/function enforcement

**PROPOSED:** a controlled owner-purge entry authenticates the envelope and one-shot context, then performs the root operation including validated source updates. The ordinary invocation role may EXECUTE only approved entry points; it must not directly UPDATE/DELETE source/root/protected child data, forge or edit private authorization state, sign authority, reset the guard, install/replace functions/triggers, SET ROLE to protected owners, or call an alternate function that bypasses the boundary.

Functions require minimal nonlogin ownership, fully qualified objects, a fixed safe name-resolution/search-path policy, protected schema/function ownership, no unintended PUBLIC execution or privilege inheritance, and a complete alternate-writer/role-membership review. Trigger existence alone is not enforcement if an ordinary role can bypass/disable/replace it or invoke equally powerful arbitrary SQL.

Both existing UPDATE bindings remain and call the same replacement `prevent_manufacturer_source_evidence_mutation`. Its association-change branch must independently verify protected context and the predicate in section5. It must not trust session GUCs, arbitrary parameters, SECURITY DEFINER status alone or just the fact that some purge is ACTIVE.

**One root attempt, two trigger evaluations:** consume the one-shot attempt at controlled root entry, not again per source row or per trigger invocation. Both UPDATE triggers perform consistent, non-consuming checks of the same protected transaction/source scope. Their double execution must neither spend a second attempt nor make a second arbitrary UPDATE available. Ordinary direct DML remains excluded; the controlled entry owns and checks the exact once-only source-update set/result.

No caller-visible mutable Boolean can represent “currently inside authorized detach.” Private protected context must bind root family/target/source manifest/transaction/lease/attempt and be inaccessible for ordinary mutation or replacement. Use the already selected private-context/guard architecture; exact integration remains an implementation prerequisite. Guard destruction is fail-closed, not permission to rebuild on an ACTIVE/UNKNOWN lease.

Keep `manufacturer_source_delete_immutable`, source/version deletion protections, chunk/fact guards and ordinary provenance/applicability constraints effective. An additive migration would replace the shared function, not edit0005/0028/0029 in place or delete either trigger. Preserve unchanged behavior outside the newly approved branch.

**Compatibility prerequisite:** old application versions must not accidentally gain detachment from their existing marker-only UPDATE. With no approved authority they must still fail closed. Mixed-version policy, rollback compatibility, source schema evolution/full-row comparison and dependency on issuer/context installation need explicit review before any activation. No roles/functions/grants or issuer are installed by this task.

## 7. Proposed transaction, locking and terminal-disposition contract

All steps below are **PROPOSED**, not current B1 behavior beyond its existing O/T/transaction foundation:

1. API-only preflight establishes trusted request and provisional complete source/E observations. If E is already missing or private, reject before granting protected execution. Discovery alone does not authorize mutation.
2. On exclusive retained lease: establish purpose-bound setup; acknowledge setup COMMIT; begin the one protected transaction; authenticate/consume one APPLY attempt before domain locks/effects. No detach transaction separate from purge.
3. Lock **existing owner O → exact target T → exact attached sources S in deterministic source-ID order**. Do not create/repair O or acquire another owner's O after T. Recheck owner, deleted state, expected revision and exact bound identity/lifecycle. No expiry requirement is added.
4. Freshly rediscover and lock all attached sources; validate exact manifest membership and source full-row observations. Stabilize/revalidate the linked evidence/relationships needed by E through the accepted writer participation boundary. If the closure cannot be stabilized, fail before private-path collection, job insertion/deadline updates, marker setting or destructive teardown.
5. Validate E for every source against its actual post-detachment audience and retained closure. One ineligible/unresolved member aborts the **whole** operation. Do not detach eligible members and leave an undeletable partial root.
6. Collect target cleanup paths and schedule jobs in this transaction; cross-check against retained source/evidence references and approved ownership policy. Preserve existing target teardown/source-detachment ordering unless a later exact BUILD plan explicitly justifies a change. Admission validation precedes all that work; it does not need to move the actual source UPDATE ahead of established child ordering.
7. Controlled source UPDATEs satisfy section5; require exactly the authorized source set returned/observed, no missing/extra row, no other-field delta. Preserve source/version/chunk/fact/profile identities and canonical relationships. Other motorcycles' schedule/source references remain unchanged; the target's own schedules and other target dependents are still torn down under the existing purge contract.
8. Complete required dependent teardown; final parent DELETE must match the validated ID/owner/revision/permanent identity/deleted/lifecycle tuple and return exactly one intended root, as in B1. Unexpected source or parent count, trigger/FK/cleanup/dependency failure throws out of the entire transaction. No selective catch, savepoint recovery, retry or partial204.
9. Only confirmed terminal COMMIT plus acceptable connection disposition permits204. Confirmed rollback must restore source associations, relational children and new/existing cleanup-job changes. Unknown commit/rollback/disposition remains UNKNOWN; row absence, timeout, callback disappearance or `release(true)` is not proof.

No protected automatic retry, source re-discovery/re-issuance continuation, same-lease replacement, ACTIVE/UNKNOWN guard rebuild or issuer-restart reset is allowed. A genuinely separate later business decision requires the selected predecessor-disposition rules; UNKNOWN is never silently reclassified.

**SOURCE/PRIOR LOCAL boundary:** current `garage.ts:796–877` uses the ordinary Drizzle transaction and awaits it before204; it is not the proposed production issuer/setup executor. V2 report `API/test/health-local-lab/lease-guard-corrective-v2-report.md:145–195` establishes bounded local one-shot/spend/no-replacement behavior and expressly excludes real transport loss/restart. That evidence is neither production source eligibility nor installed privilege proof.

## 8. Existing writers, compatibility and exclusion requirements

| Existing SOURCE writer | Conflict to address | PROPOSED requirement / current gap |
|---|---|---|
| Source creation, `manufacturerKnowledge.ts:465–487` | Operator performs a plain live-target read then INSERT of optional association; target might change between discovery and FK validation. | Fresh target/association checks at a trusted write boundary; enforce participation and verify actual FK/lock schedules. O/T/S discovery cannot ignore a concurrently attaching row. Current root-source FK can block/reject an insertion against a locked/deleted root, but is not a complete privacy/issuer exclusion protocol. |
| Verification review, `561–598` | Locks S and changes review fields used by eligibility; may race the earlier discovery/manifest. | Stable authoritative S read under lock; any bound-field mismatch rejects stale purge authority. Review remains permitted only through its existing separately authorized contract, not a detach capability. |
| Lifecycle transition, `600–622` | Locks S; status may change during discovery. | Revalidate full source observation; serialize source mutation. Purge must not overwrite review/status changes or treat retirement as consent. |
| Version creation, `490–529` | Reads source **before** locking S at505–506, copies that earlier source into a new version, locks for version-number allocation. | Mere existing S lock use does not establish fresh content eligibility; writer must revalidate under the accepted participation contract. Any version appended before purge's stabilized closure requires manifest/E revalidation; after-admission append must not introduce unreviewed private evidence. |
| Chunk/fact append, `633–720` | Plain source/version reads, then child INSERT; excerpt/text/value is caller-supplied. Source-row locks are not an application-level closure admission policy. | Writers and relationship appenders must participate in a common **source-local** admission/lock discipline with fresh policy checks. Source/version FK locks alone do not establish content safety. Post-detachment future writes must also respect the approved shared-source privacy model. |
| Profile/source links and maintenance schedules, `DB/src/schema/rahal.ts:323–330,695–709` | New references or applicability relationships may change retained closure; another motorcycle can retain a source reference. | Inventory/restrict all writers that affect E; stable source/relationship checks and no unrelated-reference deletion. FK relationship preservation does not prove privacy. |
| Raw/alternate DML, privileged maintenance, old code | May bypass cooperative application locks or append evidence through another callable function. | Ordinary-role DML/alternate-entry exclusion and privileged-activity disposition must be demonstrated before activation. Not established by this workspace inspection. |
| Retention/account, `garage.ts:156–217`; `account.ts:511–592` | Existing incompatible detach/delete paths and different authorization basis. | They receive no owner-purge authority. Fail closed under current guards; B2/account changes require separate design/approval. |

**PROPOSED concurrency detail:** deterministic O→T→S is the purge order, not a claim that every existing writer already follows it. Holding T does not by itself lock all S/version/chunk/fact/profile rows. Locking existing S rows does not automatically exclude a new association or all child-set phantoms, and a FK-valid append to a retained source can remain structurally valid after detachment. Strong source-row/FK conflicts, child/relationship locks, fresh reads and restricted writer participation must be designed together.

Any source/version/child writer allowed concurrently must either complete before the protected closure is captured and be included, or wait/reject through the same source-local boundary and revalidate before committing. It must not decide privacy using an earlier plain read and resume on stale eligibility. Existing immutable rows do not prevent appending new private evidence.

No global advisory lock, global reservation table or invented universal mutex is proposed. Exact source-local lock modes, all child/profile/schedule writer entry points, potential O/T/S/FK/unique-index wait cycles and bounded failure behavior are **implementation and native-qualification prerequisites**. If safe participation cannot be established without changing excluded writers, stop that BUILD portion and request separate approval; do not assert safety from a lock diagram.

## 9. Design option comparison

All options below are evaluations, not implemented changes.

| Option | Security and both UPDATE bindings | Data/privacy effect | Transaction, migration and tests | What remains unproven |
|---|---|---|---|---|
| Trusted association-only exception | Exact envelope/one-shot root entry plus shared guarded function; both bindings retained; ordinary DML excluded. | Only association changes; E required for full retained closure and resulting access. DELETE/child protections unchanged. | Same purge transaction; additive migration only after prerequisite approval. Must pass section10, including double-binding behavior and full rollback. | Trusted E representation, issuer integration, writer participation, installed privileges, native/mixed-version/transport/restart qualification. |
| Reuse an existing authorized lifecycle | No such detachment path found in current function/routes. Verification/status endpoints do not change association; null applicability validator is not permission. | Retirement leaves root FK; deleting/replacing evidence changes history and is unacceptable. | No evidence-supported workflow-only implementation exists. Tests must not fabricate one or disable guards. | This option is unsupported by current source, not a competing already-available fix. |
| Retain immutable association for private/unresolved cases | Existing guards remain authoritative; no grant/exception for ineligible rows. Future controlled entry rejects entire mixed set as well. | Prevents newly sharing private/ambiguous retained sources; no evidence deletion, redaction or reparenting. | Current attached case returns503/rollback. Future privacy rejection must occur before effects and still preserve atomic failure. No migration needed merely to retain rejection. | Product deletion remains unavailable for these motorcycles; owner must accept that limitation or separately approve a different data/privacy contract. It cannot be counted as B1 PASS. |

No acceptable option disables a trigger, drops a binding, removes the association comparison broadly, uses a session marker as authority, suppresses a failure or silently exposes a private source.

## 10. Future tests and acceptance criteria — not run

The later BUILD must add separate focused tests; do not rewrite the preserved expected-blocker evidence into a claim of earlier success. Use the actual committed migration chain plus the additive candidate migration, real transactions and independent post-termination observers. Local tests and production qualification are separate evidence classes.

| Group | Minimum cases | Required evidence / acceptance |
|---|---|---|
| Authorized success | One/multiple E-qualified sources on exact owner-deleted target; no-source case; null/future purgeAt | Full intended purge commits; only each source's association changes, byte/semantic-exact canonical fields and timestamps preserved; exact root removal, durable cleanup responsibility. No expiry requirement. |
| Shared relationships | Multiple versions/chunks/facts/excerpts, shared profile links, another motorcycle's source-referencing schedule | Source/child/profile identities and content retained; intended links remain; target schedules handled by existing teardown only; unrelated rows unchanged. |
| Two UPDATE bindings | Real trigger stack containing both bindings; multiple source rows | Both enforce same predicate without duplicate attempt spend; neither can be bypassed by dropping/renaming/shadowing context; no extra UPDATE opportunity after controlled entry. |
| Ordinary denial | Direct DML, ordinary source endpoint, operator-only claim, authenticated-owner-only claim, GUC/Boolean marker forgery | No detachment/evidence effect. Exercise actual restricted role and alternative callable functions, not only a mocked Boolean verifier. |
| Wrong authority | Wrong target/source/owner/family/purpose/format/issuer/key/lease/backend incarnation/protected transaction/nonce/context/guard; stale tuple or privacy proof | Exact reject; no wildcard/cross-family substitution; no affected rows/jobs; no refreshed authority or retry. |
| Set integrity | Omitted source; substituted ID; extra source; concurrent attached-source creation; changed source/child/profile observation | Exact full-set/closure mismatch aborts. Caller cannot authorize a subset of actual attached sources. |
| Mutation isolation | Reassignment, NULL→target reattachment, NULL→NULL replay, detachment plus every other source field change, including ID/createdAt/updatedAt | Reject; ordinary permitted review/status flows still behave as before when association is unchanged. |
| DELETE/evidence invariants | Source/version/chunk/fact DELETE, source-ID replacement, evidence reparent/rewrite; attempts via alternate privileged function | Existing prohibitions remain effective for ordinary invocation; source detachment does not grant any of these operations. |
| Privacy matrix | Every type/provenance combination as applicable; all verification/lifecycle states; unknown legal-use | Labels alone never satisfy E; positive fixtures include accepted proof, negative/ambiguous rows fail closed. |
| Private payloads | Private uploads, absolute/relative/encoded locators, signed URLs, private external locators, PII in title/chunk/excerpt/value, old private versions, mixed safe/private source set | Entire purge rejects before paths/jobs/teardown; no silent shared visibility, redaction, deletion or eligible-subset success. Never log private locators/tokens as evidence. |
| Access consumers | Operator detail/provenance/child APIs, list projection, publicVersion and reusable fact/chunk retrieval | Intended post-detach audience verified; anonymous/nonoperator/unrelated-owner denial wherever policy requires it; no blanket “all sources public/private” assumption. |
| Cleanup overlap | Retained source-version bytes and paths shared with owner cleanup candidates; new and existing jobs | Cannot schedule/delete shared/private retained evidence to make E pass. Approved ownership policy honored; no provider byte-erasure claim from relational commit. |
| Admission failure | Missing O, missing/live/wrong-owner target, stale revision, changed lifecycle, bad source/E | Existing public denial/precedence preserved; no premature paths, job changes or teardown. |
| Atomic failure | At eligibility, source mutation, Health/category teardown, restrictive dependency, cleanup insertion/existing deadline update, late child delete, zero/unexpected parent/source count | After confirmed transaction termination, independent connection verifies root/association/children restored, new jobs absent and previous deadlines intact; no204. Do not rely only on savepoints. |
| Source writers | Real schedules for create/review/status/version/chunk/fact/profile/schedule writers before admission, while locking, after detachment | Each commit is included under fresh E or blocked/rejected/revalidated; no stale plain-read decision or unreviewed evidence append. Record real waits/victims, no inferred universal T exclusion. |
| Attempt lifecycle | Repeat after success/failure/savepoint, destroyed guard, ACTIVE/UNKNOWN replacement | One root attempt remains spent as selected; second invocation and guard/context rebuild rejected; no automatic retries. |
| Terminal uncertainty | COMMIT/ROLLBACK acknowledgement loss, unsafe disposal, real transport loss and issuer restart in separately authorized qualification | UNKNOWN remains UNKNOWN; no success/rollback/termination inference or replacement authority. Separate backend-termination proof from release requests. |
| Upgrade/operations | Already-migrated DB, fresh install, both bindings, older app versions, restricted role/PUBLIC/search_path/ownership/role inheritance | Additive compatibility and effective privileges independently established; old marker-only callers fail closed. No deployment/activation until separately authorized. |

A future passing positive fixture must establish both trusted permission and real E evidence, not merely preset a synthetic “eligible” flag and call that production safety. Any unavailable fixture must be reported as an unrun limitation, never weakened to PASS.

## 11. Open decisions, operational prerequisites and smallest next BUILD

**Decisions still necessary despite approval in principle:**

1. Approve E's exact rights/privacy audience and scope, especially portal/licensed manuals, uploads, historical copies, private locators and linked evidence. No legal/privacy entitlement is inferred from existing strings.
2. Select the trusted, durable, target/closure-bound evidence representation and accountable validation process. Current source fields are insufficient; this report does not invent a classification column or authorize changing source metadata.
3. Approve exact authority serialization, private context integration, source-local writer participation and privilege boundaries under selected Option A. No source-only Boolean bypass or new global reservation system.
4. Accept fail-closed inability to hard-delete a motorcycle with any unresolved/ineligible attached source, or separately design an alternative product/data-retention treatment. Never silently delete evidence or report partial success.
5. Define the precise writer and deployment compatibility scope needing separate approval. Retention/account and production issuer/role work remain excluded until named explicitly.

**Smallest recommended next BUILD — conditional, not authorized now:** a narrowly bounded **owner-purge source-detachment slice**, only after items1–3 have approved concrete contracts. Its eventual file plan should be:

- One additive migration replacing the shared source guard's association-changing branch and only the necessary explicitly approved controlled authorization integration; retain both existing trigger bindings and all source/child DELETE protections. Add journal metadata through the normal migration convention; do not edit old migrations.
- `API/routes/garage.ts`, owner permanent handler only: source-set/E admission before current paths/jobs/teardown and integration with the accepted protected transaction entry; preserve existing target/identity/cleanup/final DELETE semantics.
- Dedicated new focused tests/fixtures covering the exact accepted slice. Preserve B1/V2 tests, prior expected failures, logs and reports unchanged.

That is **not presently a code-ready two-file fix**: source E proof, trusted authorization and writer participation are missing. If implementing them requires changes to issuer/executor/shared DB bootstrap or excluded source writers, the first BUILD must name those as prerequisites and obtain separate scope approval rather than disguising them as a trigger tweak. A standalone exception must not be enabled on ordinary API validation plus a GUC while those prerequisites are absent.

Do not initiate this BUILD, install roles/functions/grants, run tests, activate production, apply Main or manipulate the pending rebase from this report. Real transport/restart, installed-catalog/privilege census, mixed-version and native concurrency work each require separate authorization.

## 12. Evidence ledger, preservation and delivery

| Significant conclusion | Classification |
|---|---|
| Narrow principle approved, not implementation | Owner brief, especially34–104,298–324; policy boundary for this report. |
| Two bindings, association/DELETE prohibition, no later source exception | SOURCE: section2 rechecked migrations and current handler, not deployed catalog. |
| Existing schema lacks reliable privacy eligibility; readers can change audience when association clears | SOURCE: section3 fields/routes/reader/cleanup citations. No existing-row privacy verdict or external-resource inspection. |
| Attached-source503/rollback and27 completed tests | PRIOR LOCAL: preserved B1 test/log; no rerun, no detached-source success inference. |
| V2 attempt/UNKNOWN behavior | PRIOR LOCAL: existing `lease-guard-corrective-v2-report.md:145–195`; bounded local only, not production privilege/transport/restart proof. |
| Manifest, E, controlled exception, lock/exclusion and acceptance tests | PROPOSED: sections3–10, not implemented. |
| Source classification/proof, production issuer/privileges/writer exclusion and operational qualification | OPEN / PREREQUISITE: section11. Missing evidence means deny, not inferred safety. |

Only this new report is written. No application/B1 patch, test/assertion, migration/schema/trigger/function/role/grant, custom GUC/cleanup marker, configuration, project memory, previous report/log/manifest or failure evidence is changed. No tests, services, runtime experiments, database connections, dependency operations, deployment/publish, Main application, Git operations or rebase manipulation are performed.

Read-only integrity scope: API source/tests, DB source/migrations, existing docs/memory and the four preserved B1 run logs. Before writing this report, **1,511 existing files** produced aggregate SHA-256 `818163326f49cc1da7919550dfc334c532b4973cecae57e3cc0ba371751f02d7` using compact sorted JSON of `{workspace-or-log-path: file-SHA256}`. Delivery compares the same scope excluding only this new report; the baseline was printed, not written as a new manifest.

Report path: `docs/health-v9-b1-manufacturer-source-detachment-authorization-contract.md`. Its final SHA-256 is supplied with delivery after writing rather than embedded in the hashed document.

**Design delivered; no exception implemented or implementation approval inferred. B1 remains PARTIAL. B2 remains separate and unauthorized. Production activation is unauthorized. Health V9/H4 remain OPEN; H0–H20 are unchanged.**
