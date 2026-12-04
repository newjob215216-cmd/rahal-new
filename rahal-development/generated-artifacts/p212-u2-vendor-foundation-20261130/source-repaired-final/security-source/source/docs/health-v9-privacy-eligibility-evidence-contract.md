# Health V9 — Privacy eligibility evidence contract

2026-10-25 · **REVIEW / DESIGN — READ-ONLY**

**Recommendation:** a durable, protected, source-local review ledger containing immutable positive review evidence and append-only withdrawals, with a separately authenticated, operation-bound reference in the selected Option A purge authority. A signed review capsule may transport that evidence; a standalone stateless signature is not the recommended authority of record.

This is a **proposed design, not implementation permission**. No ledger, policy, review privilege, attestation, issuer integration or source-detachment exception described here is implemented by this report.

**B1 remains PARTIAL. One-Shot Guard V2 remains PASS within bounded local qualification only. B2 remains separate and unauthorized. Production activation is unauthorized. Health V9/H4 remain OPEN; H0–H20 remain unchanged.**

Governing brief: `attached_assets/Pasted--RAHAL-HEALTH-V9-PRIVACY-ELIGIBILITY-EVIDENCE-CONTRACT-_1792931872892.txt`.

Evidence labels:

- **SOURCE:** rechecked repository behavior/declarations, not deployed database or runtime observations.
- **PRIOR:** preserved reports/evidence, not rerun qualification.
- **PROPOSED:** recommended future behavior, not implemented.
- **BLOCKED:** policy, installation or qualification prerequisite; absence means denial.

For citations, **API/** expands to `artifacts/api-server/src/` and **DB/** to `lib/db/`. All abbreviated paths below identify exact workspace paths.

## 1. Source-grounded findings

| Finding | SOURCE evidence | Consequence |
|---|---|---|
| Current source metadata is not privacy clearance | `DB/src/schema/rahal.ts:348–390`: nullable association; type, title, locators, applicability, provenance, free-text legal use, checksum, status and verification. `API/routes/manufacturerKnowledge.ts:170–194` accepts these inputs. | No existing field proves sharing rights, absence of private content or complete-closure review. |
| Verification is a narrower existing concept | `manufacturerKnowledge.ts:86–98,561–591`; `DB/migrations/0029_canonical_fact_evidence.sql:56–63`. Official/verified states require specified provenance and a locator; manual verification requires upload provenance. | Preserve this contract; do not reinterpret verification as privacy consent. Operator authentication is not proof of review performance. |
| Versions retain independent metadata | `DB/src/schema/rahal.ts:393–424`: immutable metadata snapshots, checksum, locators, historical dates, `storageKey`, status and verification. Route `manufacturerKnowledge.ts:513–527` copies source metadata and currently sets new version `storageKey` to NULL. | Inspect all retained versions, including historical or differently ingested records. A current writer setting NULL does not establish that every retained storage reference is absent. |
| Text and structured evidence may contain private content | `schema/rahal.ts:435–448,458–480`; `manufacturerKnowledge.ts:651–659,678–708`: chunk text/headings, fact values/JSON and source excerpts/chunk references. | Source-row inspection or checksum alone cannot approve the retained evidence closure. |
| Shared context is explicit | `schema/rahal.ts:308–330`: configuration profiles contain JSON facts and source links with applicability/primary flag. `schema/rahal.ts:695–709`: maintenance schedules can reference sources. | Include relationship identities and the relevant profile/schedule exposure context; do not remove unrelated references during purge. |
| Clearing association changes one read gate, not all visibility | `manufacturerKnowledge.ts:145–152,213–224`: detail helper requires an owned live motorcycle only when association is nonnull; endpoint remains operator-gated. List projection `232–242` already lacks that association filter. `154–168` omits version storage keys but returns locators and metadata. | Review the actual resulting audience. Neither “all attached sources are private” nor “NULL makes them anonymously public” is a supported blanket claim. |
| Retrieval has a separate exposure path | `API/lib/manufacturerKnowledgeRetriever.ts:195–247` selects joined facts/chunks and version metadata using applicability and lexical/ranking logic, without a source-association owner filter in these queries. | A privacy proof must account for reusable retrieval, not just the operator detail route. This finding does not prove the authorization of every upstream caller. |
| Path recognition is not classification | `API/lib/objectStorage.ts:11–20`: private relative uploads-path grammar. Source URL parsing `manufacturerKnowledge.ts:106–115` checks HTTP(S), not sharing rights or content safety. | Absolute/signed/encoded/external private locators and embedded private text require review beyond this path predicate. |
| Current cleanup does not protect all retained source objects | `API/routes/garage.ts:68–79` collects target attachment paths. `API/lib/privateObjectCleanup.ts:118–141` checks owner-object references but not source/version references; provider deletion follows at165. | Do not treat cleanup as a privacy remedy or assume a retained source object cannot overlap a cleanup candidate. |
| Detachment remains prohibited | `DB/migrations/0005_cuddly_boom_boom.sql:277–279` and `0028_exact_knowledge_identity.sql:133–137` retain two UPDATE bindings to the same function; final definition `0029:32–65` rejects changed association at35/54. Source DELETE protection is separate at `0028:138–142`; child append-only guards at144–159. Later migrations0030–0063 contain no later source-detachment exception. | A privacy ledger does not unlock current detachment. Both UPDATE bindings and independent DELETE/evidence protections must remain effective. |
| Existing B1 effects begin before source UPDATE | `API/routes/garage.ts:796–835`: O/T locking, validation, paths/jobs, markers/teardown then source UPDATE. Exact parent DELETE and transaction response are at861–879. | Future privacy admission must precede paths/jobs/destructive teardown, not merely cause a late trigger failure. No change is made here. |
| General audit storage is not a durable eligibility registry as-is | `schema/rahal.ts:1545–1555`; `garage.ts:830`; `API/routes/account.ts:555`: general audit records are deleted in these workflows. | Do not store the only review proof in target-owned audit rows being purged. |
| A stronger audit container exists, but has a different contract | `schema/rahal.ts:1573–1591`; `DB/migrations/0022_phase18_admin.sql:11–41`: append-only admin audit, 4,096-byte metadata bound, ADMIN-user FK with RESTRICT. `API/routes/admin.ts:147–167` emits small redacted access metadata. | Reuse must evaluate payload limits, reader exposure, reviewer/account retention and privileged write paths; its existence does not make arbitrary metadata an eligibility authority. |

**PRIOR:** `docs/health-v9-b1-source-detachment-investigation.md` and `docs/health-v9-b1-manufacturer-source-detachment-authorization-contract.md` distinguish the attached-source blocker from successful detachment, preserve Option A/API trust root and define privacy gate E as unresolved. Those reports were read, their source assumptions rechecked as above, and neither was changed. No local/native/deployed catalog, privilege or source-row census was performed.

## 2. Current eligibility gaps

**SOURCE + design implications:**

1. There is no reviewed whole-closure privacy decision in the inspected source model. `legalUse` is arbitrary text, verification is provenance-related, and labels do not establish rights or privacy.
2. There is no established source-local privacy-review issuer, authorized-reviewer policy, review manifest format, audience contract, revocation check or source-detachment enforcement integration.
3. Existing append-only protections limit rewrites but do not exclude new versions, chunks, facts or relationship links. In particular, version creation reads S before taking its lock (`manufacturerKnowledge.ts:500–506`), and child creation uses plain source/version reads (`640–641`). A source lock is not already a demonstrated closure admission protocol.
4. Database-installed ordinary-role restrictions and the trusted production Option A issuer/executor remain unproven. A valid-looking review row written by an ordinary caller cannot be trusted merely because it exists.
5. External rights, object identity/ownership, retained-object overlap and access changes cannot be established from an HTTP(S) locator or absence of a recognized private path.
6. A signature without a durable decision and current invalidation check cannot answer whether an approval was withdrawn after issuance. A digest cannot establish that someone reviewed the actual content or had authority to grant sharing rights.

**PROPOSED invariant:** eligibility is a conjunction of an accountable accepted review, a complete and matching retained closure, accepted audience/policy, current validity, and source-local admission. Purge authorization is a separate conjunction. Failure of either denies the whole intended operation.

## 3. Comparison of viable evidence mechanisms

All mechanisms below are **design options**, not current capabilities.

### A. Narrowly scoped signed review attestation, no durable registry

1. **Authorized review:** trusted API issuer authenticates a specifically delegated reviewer/process, verifies completed review evidence, then signs a distinct-purpose review envelope. Knowledge-operator status alone is insufficient.
2. **Exact subject:** signature covers source ID, observed association, canonicalization version, complete closure manifest/root and counts, audience, policy and supporting-evidence commitments.
3. **Reuse resistance:** separate review-purpose domain, unique review ID, source/manifest binding and expiry prevent substitution. A separate operation grant binds this review to the exact owner purge, lease and transaction.
4. **Completeness:** the issuer must discover all relationships and protected DB entry must rediscover them under a valid writer boundary. The signature itself provides no phantom exclusion.
5. **DB verification:** verify signature, trusted issuer/key/purpose, time/policy/audience, actual closure and operation-reference equality. No callback to an arbitrary URL may stand in for validation.
6. **Storage:** the signed capsule and supporting decision must be durably retained somewhere restricted to remain auditable; client-supplied bytes alone are not a durable review history.
7. **Migration/policy/rollback:** no new source column required. Signature verification and policy handling still require controlled-entry changes. Old sources have no approval by default. Expiry does not provide immediate revocation; a withdrawal service/registry or fresh online admission would add state. Domain rollback must not erase review history.
8. **Unproven:** signing boundary, key rotation/revocation, independent durable retention, online revocation race, external-storage access/lifecycle and real DB verifier. A short TTL only bounds staleness; it does not eliminate it.

**Assessment:** viable only with explicitly accepted bounded revocation semantics or an added durable/current control boundary. Not the smallest defensible complete solution for auditable, revocable database admission here.

### B. Reuse existing append-only admin audit as signed evidence events

1. **Authorized review:** a new purpose-restricted trusted writer would create authenticated approval/withdrawal events; current access-audit writes are not review authority.
2. **Exact subject:** compact signed metadata could contain source/manifest/audience/policy commitments, with external evidence references.
3. **Reuse resistance:** unique review ID, immutable signed payload and permanent withdrawal events; never resolve by “latest timestamp wins.”
4. **Completeness:** still requires S-local discovery/revalidation and participating writers; audit immutability does not provide those.
5. **DB verification:** verify authenticated event type, issuer and payload, no applicable withdrawal, and matching source closure. Ordinary admin-audit INSERT access must not manufacture accepted approvals.
6. **Storage:** 4,096-byte metadata bound cannot be assumed to fit a complete manifest and supporting decision. Compact receipts would need a separately retained restricted manifest/evidence object. Existing admin-audit readers need a privacy review before adding sensitive references.
7. **Migration/policy/rollback:** potentially no new table, but new trusted writers/verifiers, event conventions, lookup/index design, retention/access contract and revocation serialization are still necessary. The existing `admin_user_id` RESTRICT FK intentionally couples audit retention to administrator accounts; do not silently impose that on every eligibility reviewer or change account deletion.
8. **Unproven:** capacity, safe disclosure, event-write privilege exclusion, suitable reviewer retention and artifact durability. Existing immutable audit guards alone do not prove these.

**Assessment:** technically possible after explicit changes, but not a schema-free implementation today. It couples a new rights/privacy authority to privileged access logging and may require another storage mechanism. Do not enlarge its metadata bound, relax its protections or reuse arbitrary action text without separate approval.

### C. Dedicated protected durable review ledger, with separate operation authority

1. **Authorized review:** trusted API review workflow authenticates a specifically delegated reviewer, validates a completed review package and writes authenticated evidence through a controlled entry. Authenticated reviewer identity and the issuer's decision assertion are both retained.
2. **Exact subject:** immutable record holds a canonical manifest of identifiers/row commitments, rights/privacy decision assertions and supporting-proof references, policy and audience. It does not copy historical source evidence into modified source fields.
3. **Reuse resistance:** exact source/closure and policy binding; irrevocable withdrawal of a review ID; separate owner-purge grant binds review ID and payload digest. No source-ID-only permission.
4. **Completeness:** root entry independently rediscover/rechecks the source set/closure under the participating source-local boundary.
5. **DB verification:** restricted reads of committed authenticated evidence, current withdrawal checks, accepted policy/audience, exact manifest comparison and operation-envelope validation. Ledger content is not itself mutation authority.
6. **Storage:** one narrow append-only evidence-event relation can hold immutable approvals and withdrawals. Supporting material may be referenced only if its retained restricted representation is actually available; no speculative public artifact store. Section6 defines minimum semantic storage.
7. **Migration/policy/rollback:** additive schema/controlled-function changes require separate approval. No old source backfill to eligible. Strict policy mismatch/withdrawal denies; new review creates a new ID. Purge rollback preserves existing review evidence and rolls back operation-side effects.
8. **Unproven:** installed privileges, exact canonical encoding/size, writer coverage, revocation schedules and operational proof. This is not ready for production merely because a table is specified.

**Recommendation:** C. It supplies durable audit and source-local revocation without changing canonical evidence or forcing a large review manifest into unrelated bounded logs. It adds no global reservation service and does not replace the existing one-shot guard.

**Why additional durable state is justified:** the inspected source model has no suitable privacy decision; general audit is purged; admin audit has different limits/readership/actor retention. The combination of reconstructible review evidence, current withdrawal and DB-side checking needs controlled durable state somewhere. A new source classification column is not necessary; an external registry or altered admin-audit contract would also introduce state and integration. A dedicated narrow ledger is the recommended **schema option**, not an approved migration or a claim that the existing schema cannot physically store JSON.

## 4. Recommended privacy eligibility contract

Everything in this section is **PROPOSED**. Field names are semantic descriptors, not committed columns, enum values or an approved wire format.

| Semantic information | Minimum meaning and binding |
|---|---|
| Evidence identity and format | Unique review ID, payload format and canonicalization version, immutable payload digest; purpose specifically “privacy review for possible association detachment,” distinct from mutation authority. |
| Accountable issuer and reviewer | Established API trust root, trusted issuer/key identity if signed, authenticated reviewer/process reference, delegated review scope at issuance, completed-review time. No copied display name or operator Boolean as proof. |
| Source identity and observations | Exact source ID, observed association and full source-row commitment including locators, status/review fields and timestamps. This conservative initial policy rejects changes even if later judged benign. Historical association is an observation, not a live FK to the root being purged. |
| Complete retained closure | Explicit manifest membership, relationship edges, per-kind counts, deterministic row/content commitments and manifest root. All retained versions/chunks/facts, referenced chunks, profile-source links/relevant profile content, source-referencing schedules and retained locators/object identities. Include inactive/retired/superseded evidence; no “active-only” shortcut. |
| Intended audience and uses | Explicit named consumer/access-policy contract and semantic version: operator detail/list, retained version/child views and reusable retrieval, plus allowed reuse/quotation/storage uses. Do not substitute a bare `public=true`. Rights must cover the resulting audience actually permitted by all affected consumers. |
| Review conclusions and basis | Positive assertions of canonical reusable origin, sharing rights for the named uses/audience, no private owner/workshop/upload material, no unresolved conflicts, complete retained closure and retained-object/cleanup compatibility. Retain the reasoned basis and inspectable supporting-proof references/commitments, not merely a favorable score. |
| Accepted policy and validity | Exact review-policy version/digest, validity start/end, rights or license expiry if applicable, and rules for withdrawal/content/access changes. No indefinite default; a missing validity end denies under the initial policy. Actual maximum TTL and delegation/rights rules are owner policy decisions, not invented numeric constants here. |
| External proof and objects | Stable object identity/generation/content digest where relevant; restricted support-evidence reference/digest and retention contract; locator-access review. Missing stable identity or inaccessible proof denies. A public-looking live URL alone cannot bind mutable bytes. |
| Operation linkage | The review is referenced by ID/payload digest/manifest root in a **different** authenticated owner-purge envelope binding actor/owner, exact target/lifecycle/revision, complete source→review mapping, family, logical lease/backend/protected transaction/nonce/guard. No wildcard source or family substitution. |

### Manifest rules

- Enumerate by authoritative relational edges, not an API listing limit, search results, recent rows or caller-supplied source IDs. Include negative/exhaustiveness commitments: no unenumerated retained versions/children/relationships and exact actual attached-source set for the purge.
- Canonical encoding must type/domain-separate rows, edges and collections; distinguish absent/null/empty; sort by stable primary/relationship identity; reject duplicates/ambiguous encoding; preserve exact DB timestamps, numeric and JSON meaning without JavaScript precision loss. Hashes must be collision-resistant with explicit algorithm/version.
- Bind both relationship topology and content. Counts or a set of version IDs alone miss new chunks, changed profile JSON, alternate references and hidden historical locators.
- Keep raw private text, signed locators, credentials and owner contact details out of general logs. The restricted manifest may contain identifiers and commitments rather than copied content; the reviewer must actually inspect the retained content and supporting rights proof. “All rows hashed” does not prove that review happened.
- Relevant shared profile/schedule material requires a bounded dependency specification: include content/relationships capable of exposing or identifying the source, not every unrelated owner's full history. If the boundary cannot be defined and enumerated completely, deny; do not silently truncate or claim a limitless graph was reviewed.
- Record the pre-detachment observation. After success, the association changes by design; do not reinterpret the old proof as a reusable approval for a now-different source row or recalculate its old manifest to make it match.

### Privacy/access case decisions

| Case | Required review outcome |
|---|---|
| Canonical manufacturer information with independently verified sharing rights | Candidate for positive review only after actual content, audience, full closure and object/cleanup checks; not automatic eligibility. |
| Publicly accessible material with uncertain redistribution rights | Unresolved; deny. Access without authentication is not a license. |
| Licensed/authenticated manufacturer portal | Deny unless independently evidenced rights explicitly permit all resulting uses/audiences and retained copies. Authentication or official provenance alone is insufficient. |
| Manual/service-manual upload | Neither automatically public nor automatically eligible. Require rights-cleared canonical nonprivate copy and whole-closure review. No conversion of a private upload into shared evidence. |
| Private owner/workshop upload or owner-specific annotation/material | Ineligible for this exception, even if verified or mixed with canonical facts. No purge-time redaction, deletion or reclassification. |
| Signed/private-access locator | Ineligible where retention/access would expose private material or credentials; ambiguous locator rights deny. Do not paste signed locators into audit metadata. |
| Private title, chunk, excerpt, fact JSON/value or historical version | Ineligible entire source; a clean current version cannot hide an old private one. |
| Unknown/ambiguous provenance or conflicting privacy/rights evidence | Deny until a separately accountable review resolves the uncertainty without rewriting historical evidence. Labels alone cannot resolve it. |
| Incomplete or unstable relationship closure | Deny before effects; do not approve the discovered subset. |
| Shared profiles/schedules | Preserve other motorcycles' references and inspect relevant access/context. Sharing a profile or having a source FK proves no privacy right. Target-owned schedules still follow the existing intended teardown. |
| Retained objects overlap target cleanup candidates | Deny until an accepted object-ownership/retention policy and trustworthy reference checks establish nondeletion and permitted sharing. Do not rely on the current cleanup scan, which omits source/version references. |

Every source type/provenance/verification/lifecycle label from `schema/rahal.ts:386–390` remains merely an input to review. No positive stored label is introduced on those rows, and no evidence is deleted, rewritten, redacted, reparented or reclassified to pass this contract.

## 5. Required trusted review and invalidation behavior

**PROPOSED review workflow:**

1. Approve the policy, intended audiences and a specifically delegated review role/process. Existing `admin_principals` ADMIN membership (`schema/rahal.ts:1563–1570`) and knowledge-operator status are not automatically that delegation.
2. Trusted API discovery builds a complete candidate manifest. Review examines actual retained content, rights/consent evidence where applicable, locator/object ownership, privacy conflicts and all intended consumer access.
3. The reviewer attests to completed checks and accountable conclusions; the trusted issuer validates delegation, required supporting evidence, audience/policy and exact manifest. Automated scanning may assist but cannot independently infer rights from a URL, checksum or absence of detected PII. A trusted signature proves who asserted a decision, not that the legal/privacy conclusion is objectively infallible.
4. Under the participating source-local write boundary, freshly revalidate the candidate against current source/closure before recording positive evidence. If long human review allowed changes, reject that candidate; do not silently bless a refreshed manifest the reviewer never inspected.
5. Persist authenticated immutable review evidence and acknowledge its commit before issuing an operation grant that relies on it. A transient callback result, uncommitted audit insert or caller-held Boolean is insufficient. Do not hold a purge transaction open during human review.

**PROPOSED invalidation:**

- Review ID withdrawal is permanent. New evidence requires a new review ID; no “unrevoke,” timestamp-last-wins ordering or UPDATE of the approved payload.
- Any relevant source/content/version/relationship/object change makes the old manifest nonmatching. Participating writers also withdraw affected approvals in their transaction, preventing an A→B→A restoration from reviving an old decision. Append-only source children are not exempt.
- Loss of rights, discovered private content, conflicting proof, reviewer/issuer compromise, loss of retained supporting proof, object-ownership conflict or changed audience invalidates new use. Delegation/key acceptance is rechecked under the installed trust policy; compromised keys cannot remain acceptable just because a record was previously signed.
- Policy/audience versions use strict matching initially: no automatic grandfathering. Activation of a new policy must block old-version new admissions and drain or explicitly dispose of in-flight old-version operations before declaring the change effective. Mass withdrawal and key revocation need an approved operational procedure, not a fabricated global reservation lock.
- Expiry is checked at protected admission and immediately before the first destructive effect. The operation must have a bounded execution budget compatible with the evidence validity interval; if that cannot be assured, deny/rollback rather than extend approval. The precise execution budget/expiry policy is a prerequisite.
- A withdrawal is effective when its transaction commits through the source-local boundary. A purge already holding the conflicting source lock can finish before the withdrawal becomes effective; this ordering must be recorded, not presented as instantaneous wall-clock revocation. If policy demands emergency immediate stop, pause admission and establish/terminate in-flight operations through a separately authorized procedure. Stateless signatures cannot supply that guarantee.
- Privacy review can remain reusable only while the exact pre-detachment observation, policy, audience and validity remain matching and unwithdrawn. Such reuse never permits retry/replacement of an ACTIVE/UNKNOWN protected purge attempt. A separate later business operation must independently satisfy the selected predecessor-disposition rules.
- Withdrawal after a completed detachment cannot undo earlier disclosure or resurrect a purged root. Stop future unsafe reads/reuse and invoke a separately approved privacy-incident/access-remediation process; do not automatically reattach/rewrite history. This report does not implement those consumer controls.

## 6. Minimum data and schema implications

### Recommended schema option — not an approved change

**PROPOSED:** one dedicated protected append-only evidence-event relation. It is a review ledger, **not a source classification column, operation reservation table, success receipt or replacement one-shot guard**.

Minimum semantic record:

- Unique event identity; exact source identity; evidence format/event purpose.
- For positive review: unique review identity, immutable section4 payload/manifest and payload authentication, decision time and validity. A positive record represents a completed favorable review, not a nullable source eligibility flag.
- For withdrawal: referenced review identity, same source identity, authenticated withdrawing authority, reason commitment and time. The controlled writer verifies it references a genuine review of the same source. Duplicate withdrawals are harmless denials; they never reopen permission.
- Creation time and bounded immutable event data; explicit indexes/uniqueness/reference constraints for exact review lookup, source membership and withdrawals. Exact SQL identifiers, column layout and event-tag spellings require later review.

Maintain full review payload immutability and forbid ordinary UPDATE/DELETE/INSERT. Only constrained trusted entries may append accepted review/withdrawal events. Restrict reads because even identifiers, manifest commitments and rights evidence can reveal private relationships. Do not expose the ledger through existing public/version/admin-list responses automatically.

A source FK may preserve the existing retained-source identity, but **no restrictive live motorcycle FK may prevent the very root purge**. A pre-detachment association is immutable evidence in the payload, not an instruction to preserve/recreate the motorcycle. Reviewer accountability must survive legitimate account lifecycle without silently introducing the existing admin-audit RESTRICT behavior; choose a non-contact internal reviewer reference and retention policy explicitly, not an unreviewed new account-deletion blocker.

Do not duplicate private source text if retained source/version rows can reconstruct the review. Store exact manifest identities/commitments and concise decision basis. Supporting rights evidence must remain inspectable in an accepted restricted retained representation; if large proof requires external objects, prove generation/content identity, retention, access and independence from owner cleanup first. `API/lib/storage/types.ts:3–19` exposes metadata/generation, optional sealing, reads/upload/delete; this interface alone is not a dedicated durable audit-retention or revocation implementation.

Set explicit size/cardinality limits and reject oversized review packages rather than truncate. Inline protected manifest data avoids assuming a new external service; retaining larger supporting material is a separate implementation prerequisite if needed. No raw credentials or signed-access tokens are necessary ledger fields.

### Existing representations evaluated

| Representation | Why not recommended as the complete proof |
|---|---|
| Existing source `legalUse`, verification, status or checksum | Wrong semantics; cannot bind complete review/audience/withdrawal. Mutating these to add privacy status would alter protected canonical evidence. |
| Version/chunk/fact/profile metadata | Protected historical evidence or shared catalog context, not trusted authorization storage; arbitrary JSON capacity is not an appropriate trust boundary. |
| `audit_logs` | Purged with target/account; no suitable durable review authority. |
| `admin_audit_logs` | Existing immutable container, but 4KB bound, access-audit audience and restrictive actor FK. Reuse optionB remains possible only with explicit contract changes; not assumed suitable. |
| Existing ingestion idempotency response | `manufacturerKnowledge.ts:130–143` uses `syncOperationsTable` claims/responses. Idempotency is not a privacy review, irrevocable withdrawal registry or protected proof serializer. |
| External signed capsule only | Requires durable storage and a current revocation/online-admission boundary elsewhere; does not remove those needs. |

### Migration and rollback implications — proposals only

- Additive migration for the ledger/constraints/protection and controlled review/invalidation entries only after schema/security approval; preserve historical migrations and both source UPDATE bindings. An exception enabling detachment belongs to a later separately authorized step.
- Existing sources start with **no accepted review**. No backfill from type/provenance/verification/legalUse. Existing NULL-associated sources are not retroactively certified; reviewing attached-source detachment is not a general privacy cleanup.
- Keep retained proof during failed purge and application rollback. Disable admission if an older application/verifier cannot understand evidence format, policy or protection. Do not drop the ledger to roll back the feature or reinterpret old approvals under a new policy.
- Ledger record protections, actor lifecycle, retention/legal deletion policy, indexes/query limits, mixed-version behavior and safe downgrade require qualification. No migration is created or executed here.

## 7. Database verification requirements

**PROPOSED Option A sequence:**

1. Trusted API authenticates owner purge, reads accepted review evidence and issues a distinct authenticated operation envelope with exact source→review/payload/manifest mapping and all previously selected target/family/lease/backend/transaction/nonce/guard bindings.
2. Controlled root entry verifies that operation envelope using the selected API trust root, not arbitrary caller parameters. Review evidence cannot be supplied in place of root authority; root authority without a valid review also fails.
3. Consume the one-shot **root** attempt at the selected protected entry before domain locks/effects. Preserve setup/APPLY purpose separation, private context ownership and fail-closed guard destruction. The ledger neither resets nor consumes another root attempt.
4. Acquire existing O→T→sorted S locks; validate owner/deleted state/revision/exact lifecycle/permanent identity. Owner-confirmed purge does not gain an invented retention-expiry requirement.
5. Freshly discover the entire attached source set and retained closure under the established writer boundary. Check committed authenticated review payload, issuer/reviewer delegation, exact policy/audience, time validity, no withdrawal and exact manifest/operation equality. No external network lookup or untrusted user-defined callback inside the protected transaction.
6. Any missing source, extra source, stale relationship, ambiguous privacy proof or unverifiable evidence rejects before paths, cleanup-job changes, markers or teardown. Do not replace authority or refresh the reviewed manifest in that operation.
7. Protected root execution performs the sole eligible source transition: target association→NULL, every other source field unchanged. Both source UPDATE bindings validate the identical admitted per-source context; neither independently spends an attempt. Association exception applies only to UPDATE on the intended table, never DELETE.
8. Preserve independent source/version/chunk/fact DELETE/mutation guards, target teardown rules and exact final parent DELETE cardinality. Relational effects, source detachment and cleanup scheduling remain in one intended transaction. Only acknowledged terminal COMMIT allows success; any failure rolls back effects. UNKNOWN never authorizes automatic retry, guard rebuild, replacement grant or success.

**Required DB trust controls:** restricted ordinary invocation privileges; no direct domain/ledger DML or ability to forge accepted evidence/withdrawals/context; minimal nonlogin controlled-function owners; safe fixed name resolution; no unintended PUBLIC execution, role inheritance, alternate powerful entry point, context shadowing, trigger bypass or issuer-secret access. If stored evidence is signed, signatures must be purpose-separated and key acceptance verified; if authenticity relies on protected insertion, installed grants/function ownership must establish that invariant. This design recommends authenticated payload plus protected insertion, not signature **or** ordinary table access as interchangeable shortcuts.

Installed cryptographic verification, encoding support and privilege boundary are **BLOCKED prerequisites**, not proven by this repository inspection or the prior local guard lab. A function name or SECURITY DEFINER declaration alone proves none of them.

## 8. Source-local concurrency and stale-evidence handling

**PROPOSED common serialization boundary:** purge locks existing O→T, then S rows in stable source-ID order. Review issuance, withdrawal, relevant source/evidence writers and relationship writers participate using the affected S rows before changing the closure or appending accepted review events. They may not acquire O/T after S. Multi-source/profile operations discover and lock the full affected S set deterministically and revalidate; if not possible without cycles/phantoms, the integration remains blocked.

Withdrawal events are append-only; there is no mutable “approval state row” requiring a new global lock. Checking absence of a withdrawal is safe only when all accepted withdrawal writers serialize on the same held S lock and the protected verifier obtains a fresh read after acquiring it. At READ COMMITTED use a fresh post-lock statement/snapshot; at an older transaction snapshot or incompatible isolation, reject/restart the business decision outside the spent attempt rather than silently miss a committed withdrawal. No protected automatic retry is added.

| Writer/race | Present SOURCE | Required future behavior |
|---|---|---|
| New source attaching to target | `manufacturerKnowledge.ts:475–480`: plain target validation then INSERT | Controlled association admission must serialize with target deletion and exact-set recheck. T/FK waits may reject/block some insertions but do not prove complete source-writer exclusion. O/T/S ordering and FK conflict behavior need real qualification. |
| Source verification/lifecycle | `561–588,600–615`: locks selected S or version | Freshly check source/closure; under source-local participation withdraw affected approvals before committing relevant changes. Version-only lock must not bypass the source boundary. |
| Version append | `500–506,513–527`: source read before S lock | Reread after source-local lock; append and approval invalidation atomically. Version-number serialization alone is not privacy admission. |
| Chunk/fact append | `640–641,651–708`: plain parent reads | Participate on S; no private evidence appended based on stale eligibility or parent verification. New child changes the closure even if old children are immutable. |
| Profile/schedule link/content changes | `schema/rahal.ts:308–330,695–709` | Enumerate affected source dependencies, lock participating S set, recheck relationships and invalidate relevant proofs. A profile-row update cannot bypass review invalidation. |
| Review completion racing a writer | Human review may be long | Recompute exact closure under S before recording positive evidence. Changed content needs actual renewed review, not a signed fresh digest attached to old approval. |
| Withdrawal racing purge | No current protocol | Whichever obtains participating S first determines admission order. Withdrawal committed first denies; admitted purge holding S may commit before later withdrawal becomes effective. Record that limitation. |
| Remote rights/object change | Database locks do not freeze external systems | Bind stable inspected copies/generations and accepted validity; withdraw on discovered change. Where external stability/rights cannot be established, deny. Do not promise instant remote revocation from a local lock. |
| Delayed append after detachment | Retained source FK still valid | All subsequent shared-source writers must enforce the resulting audience/privacy rules. A successful pre-purge review is not a perpetual permit to append private evidence. |

No existing source-local participation/exclusion contract is claimed. Locking S does not automatically freeze all child/relationship phantoms; T alone is even less sufficient. Incompatible privileged writers, old application versions and FK/unique-index waits must be inventoried and qualified. Bounded lock timeout/deadlock/cancellation is failure/rollback, not authority to skip a source. Do not introduce a global advisory lock/reservation system.

## 9. Focused future acceptance tests — not run

| Test family | Required future cases and evidence |
|---|---|
| Positive evidence | Explicit completed trusted review, canonical rights-cleared content, matching full manifest/audience/policy; durable acknowledged evidence before operation issuance. Source/type labels alone never make a fixture positive. |
| Identity versus review | Authenticated operator/ADMIN without delegated review; delegated reviewer without completed supporting checks; forged issuer/signature/record; ordinary ledger INSERT/UPDATE/DELETE; alternate privileged entry points. All fail to produce accepted clearance. |
| Manifest encoding | Null/empty/absent, ordering, duplicate IDs/edges, exact timestamps/numerics/JSON, alternate canonicalization versions, same digest label with wrong source, incomplete counts or missing historical rows. Reject ambiguity/stale content. |
| Closure races | Source attachment, version/chunk/fact append, version review, profile/schedule link/content change before/while/after review and purge. Fresh complete inclusion or bounded failure, never subset approval. Qualify real isolation snapshots and wait ordering. |
| Review invalidation | Withdrawal before grant, after grant before admission, while purge holds S, A→B→A change, missing proof artifact, expired rights/review, withdrawn/compromised issuer, changed delegation/policy/audience. No expired/unwithdrawn-state assumption from a cached signature. |
| Withdrawal ledger | Cross-source/reference substitution, nonexistent referenced review, duplicate withdrawal, fabricated later approval under same ID, timestamp ties and reversed event timestamps. No latest-timestamp resurrection. |
| Privacy cases | Every section4 case, including historical private versions, private text/JSON, mixed public/private evidence, ambiguous rights, signed locators and unknown provenance. Deny entire source set before effects; no redaction/reclassification workaround. |
| Storage and cleanup | Retained source/version object overlap with target candidate path, unrecognized absolute/encoded locator, changed generation, unavailable external proof and cleanup-job failure. No shared byte deletion or privacy inference from regex absence. |
| Two authorities | Review alone cannot mutate; operation grant without valid matching review cannot mutate; wrong target/owner/family/purpose/lease/backend/transaction/context/guard or missing actual source rejects. Same review never resets a spent/ACTIVE/UNKNOWN attempt. |
| Trigger/immutability | Both existing UPDATE bindings enforce same future rule without double spend. Only exact target→NULL allowed; all other source fields unchanged. Reassignment, reattachment, mixed changes and independent source/child DELETE/reparent attempts reject. |
| Atomicity | Failure at eligibility, source UPDATE, dependent teardown, new/existing cleanup-job update and exact final root DELETE. Independently observe restored root/associations/children/jobs after terminal rollback. Review evidence remains retained; no successful partial purge. |
| Access semantics | Operator detail/list, version/child projections and retrieval callers tested against accepted post-detachment audience; no unrelated owner/object disclosure. Future writers cannot append private material to reviewed detached sources. |
| Ledger lifecycle | Existing sources not backfilled; migrated/fresh schema; ledger read restriction/size limits; reviewer account lifecycle; old verifier/app rejection; rollback preserves records and stops admission. |
| Operational limits | Policy/key activation and withdrawal ordering; actual restricted-role/installed-trigger census; transport-loss/restart/mixed-version/native concurrency qualifications separately authorized. No claim that local guard tests establish these. |

Run these only in a separately authorized BUILD/qualification task. Positive unit fixtures, real database integration and production privilege/transport evidence are distinct. Do not weaken failure assertions or rerun/replace preserved B1/V2 evidence.

## 10. Unproven and blocked prerequisites

**Policy decisions required before BUILD:**

- Named review authority, delegated scope and acceptable documentary rights/consent/privacy proof; whether special cases need additional independent review.
- Exact intended access/usage contract, dependency boundary for profile/schedule evidence, policy version and validity/execution-budget rules.
- Review/support-evidence retention, restricted reader access and reviewer account/privacy lifecycle; external-proof storage only if needed and actually supported.
- Rights loss/emergency withdrawal semantics, policy/key transition and already-detached unsafe-source incident response. Previously admitted transactions and disclosures cannot be undone by a later approval row.

**Implementation/qualification prerequisites:**

- Canonical manifest serialization/recomputation, full relationship inventory and safe size limits.
- Authenticated ledger insertion/withdrawal and effective ordinary-role exclusion; issuer/key verification and protected DB entry.
- Common source-local writer admission/invalidation, including version-only review, child/profile/schedule writers, old/privileged paths and post-detachment append behavior.
- Stable objects and cleanup overlap protection; current cleanup reference scan is insufficient for this proof.
- Integration with selected root guard/lease, dual UPDATE bindings and atomic B1 handler; installed privilege/trigger behavior and bounded concurrency disposition.

No runtime, production or database qualification was performed. No existing source row is certified by this report. Bounded local One-Shot Guard V2 remains only its prior qualification: `API/test/health-local-lab/lease-guard-corrective-v2-report.md:145–168,187–195` explicitly excludes real transport-loss, production executor/pool and issuer restart proof.

**Preservation:** only this new report is written. No source, schema, migration, trigger, function, test, role, grant, marker, configuration, project memory or prior evidence was changed. No tests, migrations, services, runtime experiment, database query/connection, hosted access, dependency operation, deploy/publish, commit/push/Main operation or rebase manipulation was performed.

Before writing, 1,512 existing files in API source/tests, DB source/migrations, docs, project memory and the four preserved B1 run logs produced compact sorted `{path: SHA256}` JSON aggregate SHA-256 `30cbfe98cde2a825bb95c1a474f74736d08408e9d4072e48ce7a4ff376f2a996`. Delivery compares that same scope excluding only this new report. The baseline was printed, not written to a new manifest.

Prior-report SHA-256 values:

- Investigation: `989d6ad0c6b2943f8d1d79216fc31b5659a53bec380c72f2c5b14ba0eea4e765`.
- Authorization contract: `1822582d5fb1527468d36e79b6a82798d11b0c78ab9e530d7b953b769d9a88a1`.

## 11. Smallest recommended next implementation task

**Recommendation, conditional on explicit approval of sections4–6 and10:** build a **privacy-review evidence foundation only**, not a detachment exception.

Scope that later task explicitly:

1. Implement the accepted manifest builder/validator and policy/audience serialization.
2. Add the minimal protected append-only review/withdrawal ledger and controlled authenticated review entries, preserving canonical source data and historical migrations.
3. Establish source-local review issuance/invalidation participation for the specifically inventoried writers and restrict ordinary DML. If that coverage is not approved, keep the foundation non-authorizing and do not expose a “usable approval” path.
4. Add focused evidence/forgery/withdrawal/closure/concurrency tests in new files. Keep existing B1/V2 tests, reports and logs unchanged.

Likely later modules: `lib/db/src/schema/rahal.ts`, one new additive migration plus migration metadata, new focused API privacy-review/manifest/ledger modules, and explicitly approved writer integration in `artifacts/api-server/src/routes/manufacturerKnowledge.ts` and relevant profile/schedule writer modules identified by the inventory. Separate activation/security work must name issuer/executor/grant changes rather than hiding them in a trigger edit.

**Exclusions:** no source-association exception, no change to the B1 permanent handler, retention/account deletion, Health calculations, source-history interpretation or production activation in that foundation slice. A later separately approved integration can reference accepted review evidence from the owner-purge operation envelope and implement/qualify both-trigger detachment plus atomic purge.

This sequencing is smaller and safer than simultaneously changing review policy, historical source semantics, all writer contracts and deletion authorization. A foundation test PASS does not close B1; successful qualified detachment/purge remains a later gate.

Report path: `docs/health-v9-privacy-eligibility-evidence-contract.md`. Final SHA-256 is provided with delivery after writing.

**Proposed evidence and authorization design only. B1 remains PARTIAL until source-detachment policy is implemented and required behavior qualified. B2 remains separate and unauthorized. Health V9/H4 remain OPEN; H0–H20 remain unchanged.**
