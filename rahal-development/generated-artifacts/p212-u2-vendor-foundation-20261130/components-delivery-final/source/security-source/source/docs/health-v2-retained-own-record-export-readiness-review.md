# Retained own-record read / portable-export readiness review

## 1. Scope

**Documentation only. PRODUCTION IMPLEMENTATION AUTHORIZATION: NO.**

Review one prospective package: **retained baseline read and portable export of the user's own already-existing, lawfully accessible records after entitlement loss**. This is the single readiness gate selected by Product P16, not another adversarial review round, an implementation authorization, an all-account-data dump, or a claim that the architecture is complete.

P07/P08 already establish the product direction: identical factual truth across FREE / PLUS / PRO; no payment-triggered deletion, reinterpretation or recalculation; baseline own-record retrieval without subscription renewal; new advanced consumption may be entitlement-gated. Lawful access, origin, independent export rights and deletion constraints remain necessary. “Retained” does not mean perpetual retention or entitlement to all records associated with a motorcycle.

The reviewed minimum destination is an authenticated user's selected local/user-controlled file. No new public link, new recipient-sharing service, cloud destination integration, historical-owner access expansion or provider processing is included. Existing generated outputs are candidates only under the same source/field rights and historical semantics. Unsupported candidates are withheld, not reconstructed.

Prospective accountability requires Product/package ownership, Privacy/Legal source-right disposition, Security release/copy review, and API/storage/mobile/release remits for the participating interfaces. These are required responsibilities, not appointed individuals or invented approvals.

## 2. Source inventory

All repository observations below refer to immutable commit **`b4ec61c5d917e35b12b649802c4c1e9c6604ac12`**, containing **1,460 tracked files**. Source existence is not deployment evidence. Paths beginning `routes/`, `lib/` or `middlewares/` in the C references are relative to `artifacts/api-server/src/`; other paths are repository-relative.

| Ref | Material inspected and bounded use |
|---|---|
| Brief | Entire `attached_assets/Pasted-MAX-RAHAL-RETAINED-OWN-RECORD-READ-PORTABLE-EXPORT-READ_1790900621699.txt`; requested package, matrices and exclusions. |
| PP | Entire `docs/health-v2-product-policy-adjudication.md`; especially §§2–4,8–12,15,17–20. P01–P16 establish product intent; PD02 remains a contract dependency, not a production enum. |
| MR | `docs/health-v2-master-readiness-study.md`, ownership/maintenance/billing/version/cache sections S–W and latest findings AB. Existing guards, retained-row risk and gate namespaces. |
| JC | `docs/health-v2-permission-ownership-resource-contract-closure.md`, §§2,5–7,10–11,16,19–20,22–23; exact source/epoch/action distinctions and admission/commit/release. |
| RT | `docs/health-v2-permission-ownership-resource-contract-adversarial-review.md`, §§15–18,26–27; replay, copies, serialization, billing and residual authority remits. RT-F identities are not latest-F identities. |
| JA | `docs/health-v2-category-j-policy-authority-adjudication.md`, §§6–7,9,11,16–18; lawful original access, derivatives, deletion, fences and latest F01–F08. Earlier undecided Product choices are superseded only where PP explicitly decides them. |
| D01–D03 | `docs/health-v2-d01-catalog-authority-specification-v2-2.md` opening authority/saved-configuration boundary; `docs/health-v2-d02-component-profile-contract.md` opening scope; `docs/health-v2-d03-verification-policy-specification.md` purpose/source/claim boundary. Saved representation is not installation, measurement or verifier authority. |
| D04–D08 | Opening scope/status of `docs/health-v2-d04-causal-boundary.md`, `docs/health-v2-d05-sparse-evidence-eligibility.md`, `docs/health-v2-d06-usage-environment-telemetry.md`, `docs/health-v2-d07-odometer-authority.md`, `docs/health-v2-d08-aggregation-calibration-model-selection.md`; D11 §§6–10 reconcile their remaining external gates. Internal software progress is not physical truth or production acceptance. |
| D09 | `docs/health-v2-d09-manifest-privacy-replay-closure.md`, current V9/replay/deletion/audit/mixed-version sections; particularly §6. Stored result, replay availability and permission are independent. |
| D10 | `docs/health-v2-d10-compatibility-versioning-closure.md`, §§1–16; exact reader meanings, synthetic versus released-reader evidence and rollback. |
| D11 | `docs/health-v2-d11-final-acceptance-and-decision-reconciliation.md`, §§1–14,19–22; whole gates remain OPEN and final Health acceptance NOT_READY. This is not a requirement to close the entire scientific program to export unchanged stored records. |
| C1 | `app.ts:185–219`, `routes/index.ts:31–60`, `middlewares/garageAccess.ts:11–48`, `lib/garageAccess.ts` (`PLUS_STATUSES`, reconciliation, access resolver, owner lock); exact router/middleware reach. |
| C2 | `routes/account.ts` route inventory and deletion/migration sections; `artifacts/rahal/app/account.tsx`; repository searches for account export/download call sites. No account export endpoint found at this pin. |
| C3 | `routes/storage.ts:75–112`; actual object-byte release, document/receipt/part-photo/current primary bike-photo and legacy-image checks, transaction-to-stream boundary. |
| C4 | `routes/garage.ts:849–853`; generic current-bike resource list. JC S04/MR AB trace `routes/ownership.ts:466–529` retained canonical rows versus component/sync redaction. |
| C5 | `routes/healthIntelligence.ts:167–208,231–254,302–339`; exact V9 calculation/reuse versus persisted newest/history readers. D10 reader map traces `artifacts/rahal/context/HealthContext.tsx` and `artifacts/rahal/lib/healthPhase9.ts`. |
| C6 | `routes/billing.ts:27–59,65–110` and JA/JC billing source inventory; event ordering/hash/account binding and differing PAST_DUE handling. Actual provider configuration/events not queried. |
| C7 | `lib/authenticatedUser.ts:11–24`, C1 authentication composition; production identity is not a source-right decision. Tenant/session deployment evidence not inspected. |
| C8 | `lib/api-spec/openapi.yaml` HealthSnapshot; `lib/api-zod/src/generated/api.ts` and `lib/api-client-react/src/generated/api.schemas.ts` Health version declarations; D10 §§11–15 identify missing shipped-reader evidence. |

**Account export hypothesis checked, not assumed.** C2 contains account bootstrap, username availability/update, explicit local migration and account deletion routes, not an account export handler. Searches of source for `account/export`, `exportAccount`, `exportData` and export/photo variants did not establish a user/motorcycles/photos archive endpoint at this baseline. TypeScript `export` declarations are not HTTP exports. C3 nevertheless already releases private file bytes; current JSON readers also release content. Thus neither “no bytes can be downloaded” nor “a complete baseline account export already exists” is supported. An export in a different revision or deployed artifact remains unverified; no deployment inference is made.

**Exact commercial guard reach.** C1 mounts `garageAccessMiddleware` at `/api` before the main router. It matches only `/motorcycles/:id…`, excluding the recalculation path because that handler performs its own locked access check. It returns 423 for a resolved locked motorcycle; absent identity or unresolved bike is not an authorization grant, and handlers remain responsible. `/account…` does not match this guard. `/storage/objects/*path` also does not match, but C3 explicitly invokes the accessible-bike resolver inside an owner-locked transaction. Public Passport/Sale paths do not match this regex either; their own resolvers have garage/epoch/expiry guards (JC S09/S10). Generic motorcycle resource reads, Health/history and other matched motorcycle routes are affected; one must not describe this as a universal account-route billing lock or remove source checks to bypass it.

## 3. Package boundary

“IN, conditional” means a candidate requiring all §5–6 checks, not an approval. These sixteen classes are explicit; none expands into an account-wide dump.

| Source class | In/out and precise boundary |
|---|---|
| 1. Own existing records | IN, conditional: selected evidenced original-user facts, such as own maintenance/history/configuration records, with independently lawful current read/export. Current bike ownership alone is insufficient. |
| 2. Prior-owner records | OUT: private sources belonging to another originator; no current-bike join or technical-continuity shortcut. |
| 3. Unknown-origin records | OUT of this package until independently evidenced; no timestamp/current-owner inference or invented provenance backfill. |
| 4. Source-inaccessible records | OUT of source payload export, even if IDs, hashes or adjacent summaries are visible. |
| 5. Revoked records/rights | OUT of affected new managed read/release; historical allowance is not present authority. |
| 6. Deleted/redacted records | Deleted original OUT; redacted original OUT. A separately lawful existing reduced version may be selected explicitly, never silently substituted. |
| 7. Stored results with unavailable inputs | IN only where the result's own retained representation and reproduced fields remain lawful; input loss disclosed nonrevealingly. Inputs/replay OUT. |
| 8. Attachments without independent content/export right | OUT, including hidden/linked photos, receipts, thumbnails, OCR, EXIF, paths and embedded files. Metadata access is not byte/export permission. |
| 9. Attachments with independent rights | IN only as explicitly selected exact objects/generations; content and export rights both required, including personal/third-party fields. No recursive inclusion. |
| 10. Existing generated reports | IN, conditional, as unchanged lawful historical outputs with original caveats; new report generation, premium formatting and bulk automation OUT. |
| 11. Health results | IN, conditional, exact stored result only under §7; no manifests, replay, new calculation, V2 or new authority. |
| 12. Existing AI outputs | IN only for own selected already-existing output and lawfully reproduced fields; new AI runs, hidden prompts/context and provider archives OUT. No AI verification promotion. |
| 13. Passport projections | Only an existing private, own, separately lawful stored projection is a candidate; live composition, underlying evidence traversal, new Passport generation/sharing OUT. |
| 14. Public links | OUT as a release mechanism, credentials or archive entitlement. No new public destination, SOLD archive or old-link revival. |
| 15. Financial records | Only selected own lawfully accessible existing financial facts/receipts are candidates under independent field/export disposition; provider payment payloads, other persons' data and a billing/audit dump OUT. |
| 16. Audit/security records | OUT. A minimized authorized export operation status/receipt is not a raw audit export. Credentials, permission graphs, bearer locators and incident records excluded. |

PP P07/P09/P11, JC §§5–7, JA §9 support these ceilings. Export of own pre-transfer records would need independently established original-personal rights, not a new historical access path inferred here. No source-right expansion is necessary to preserve the narrower already-lawful subset.

## 4. PD02 analysis

Three viable semantic representations are compared across all thirteen requested dimensions. These are product-contract alternatives, **not proposed production tokens, wire enums, tables or routes**. A product direction can be recommended without pretending that Legal has granted rights or Security accepted enforcement.

| Dimension | A: distinct export action boundary | B: distinct scoped persistent-release capability | C: projection/copy operation with destination semantics |
|---|---|---|---|
| Meaning | Independent action alongside viewing; says what operation needs authorization. | Explicit authority for a particular selected persistent release, separate from managed viewing. | Authorize making a particular projection/copy, not traversing all underlying sources. |
| Source permission dependency | Action alone insufficient; requires each field/content/export right. | Capability bounded by source rights and all parent ceilings; cannot mint missing rights. | Every projected/reproduced field and object needs independent rights; transformation cannot launder content. |
| Recipient/destination | Must add recipient/destination binding; bare action under-specifies it. | Bind authenticated grantee and selected local/user-controlled destination; no onward audience. | Destination/copy type is explicit; each external/recipient expansion is separately authorized. |
| Persistence semantics | Must state that the deliberate file may outlive managed access. | Release permission valid only for its reviewed scope/window; released copy may persist beyond it. | Created artifact is a persistent copy with original identity/as-of and copy status. |
| Revocation limitation | Stops future managed export, not already saved bytes. | Revokes unused/future release authority; cannot revoke possession of an unmanaged file. | Managed derivative may be invalidated; already disclosed copy not recallable. |
| Copy warning | Mandatory additional confirmation/notice. | Integral scope preview: “Saved copies may remain after managed access ends.” | Show destination, included content and persistent-copy warning before release. |
| Audit requirement | Log scoped decision, selection, revisions and handoff, not just action name. | Durable capability/operation/decision references, authority revisions and copy outcome. | Durable source-to-projection selection and handoff references, without raw payload. |
| Version/as-of requirement | Must separately pin original record/semantic versions and timestamp. | Exact member/version/payload plus original semantic/as-of pins are part of scope. | Pin projection meaning and original sources/results; export time is not source as-of. |
| Ownership-epoch binding | Original/current epochs needed in addition to action. | Exact resource original epoch and applicable current authority; no reacquisition revival. | Projection retains original provenance; current-bike composition cannot replace it. |
| Deletion/redaction invalidation | Recheck before every release; action does not override tombstones. | Invalidate affected scoped release; reduced version requires fresh exact selection. | Stop source-dependent unreleased copies and affected derivatives; no old projection fallback. |
| Compatibility implications | New action interpretation requires readers/validators to reject unsupported meaning. | Requires a reviewed capability/interface boundary and explicit unsupported handling; no enum assumed. | Readers must preserve copy/source/omission semantics; familiar report format alone insufficient. |
| Security implications | Simple separation but easy to overgrant as global download privilege. | Strong scope expression; risks include capability theft, replay and stale parent authority, requiring accepted controls. | Clear minimization but risk of hidden embedded content, source drift and derivative laundering. |
| Separate from read_content? | Yes, if independently resolved; naming alone is not enforcement. | Yes, directly expresses the distinction PP P03/P07 require. | Yes, provided copy permission is independent rather than assumed from ability to view/derive. |

**Recommended product-contract direction: B**, with C's explicit destination/copy/content semantics and A's independent authorization boundary. PP P03 separates viewing from deliberate persistent export; P01 requires static selected scope; P07 calls export a fresh persistent release. Therefore a scoped persistent-release capability is genuinely supported as the clearest documentary direction. This recommendation resolves what PD02 should mean for this package, **not its final reviewed permission representation**: Product/Security/API must still accept the bounded contract and interface before route design. No new production enum is selected, and no legal grant is issued.

Managed read necessarily sends bytes to a device. Separating export authority from `read_content` is a product/authorization distinction, not DRM or a promise to physically prevent screenshots, browser saves, clipboard copying or external photography. Both managed reading and deliberate exporting require lawful content release; export adds persistent-copy scope rather than denying the physical reality of viewing.

## 5. Authority chain

The fifteen required bindings below must resolve together. “Established intent” cites PP/JC; “external/interface unresolved” identifies what is not supplied by that intent. A missing required binding denies the dependent release, not every unrelated lawful baseline read.

| Dependency | Established product meaning | Evidence / unresolved disposition |
|---|---|---|
| Actor | Authenticated requesting principal, not arbitrary body owner ID. | C7 supplies source authentication; Security must accept applicable session/device controls. |
| Grantee | Same user's bounded retrieval authority; acting-for relationship explicit. | JC §5 distinguishes actor/grantee; delegation not assumed and not needed for minimum self-export. |
| Grantor | Must independently possess authority over exact sources/actions. | JA §6; rightful grantor/parent ceiling remains Privacy/Legal + Security dependent. |
| Account | Own authenticated account and current permitted account state. | C2/C7; account deletion/clear state and status-recovery authority need reviewed contract. |
| Motorcycle | Exact bike reference, or explicit non-bike financial scope. | C1/C4 establish bike checks, not original-user rights. |
| Ownership epoch | Immutable original record epoch plus applicable current access scope; E1 never E3. | JC §7; legacy provenance absent/unknown cannot be inferred. |
| Resource | Typed exact selected own record/field/content target. | PP P01; accepted source-family/field allowlist still needed. |
| Resource version/generation | Exact record revision and storage generation, plus semantic version. | C3/C5 contain partial version concepts; complete export pins need interface contract. |
| Purpose | Own retrieval/portable archive, not sharing, provider processing or verification. | PP P02/P07; lawful personal representation not an indefinite archive right. |
| Action | Viewing versus deliberate persistent release separately evaluated. | PP P03 and §4 recommendation; PD02 reviewed representation remains open. |
| Destination | Selected self-controlled file/device, no implicit recipient or external service. | PP P03/JA §11; Security must accept destination identity and handoff boundary. |
| Expiry | Current authority/time validity; no silently unlimited capability. | JC §5; actual applicable source expiry and accepted capability validity policy required, no duration invented. |
| Policy revision | Exact policy and permission/parent/selector revisions. | JA §11; revision mismatch cannot silently adopt latest. Interface acceptance missing. |
| Source-right status | Lawful own read plus independent export/content rights per field/object. | PP P07, JA J01/J02/J05; scoped Privacy/Legal disposition absent. |
| Deletion/redaction state | Current tombstones/invalidation frontier dominate past selection. | JC §§10–11; serialized release/restore handling requires Security/API/storage acceptance. |

Authentication, ownership, payment, evidence verification and legal rights are distinct. Entitlement is not an additional payment prerequisite for the baseline release; it matters only for separately gated new premium operations.

## 6. Exact selection contract

Admission must resolve a **static, exact eligible snapshot**: selected member IDs, original-user/original-epoch evidence, fields, versions, object generations, output semantics and destination. Freeze the resolved member set and the exact composed payload, not only a query, bike ID, section name or digest. Integrity hashes may help identify bytes but prove neither origin nor permission.

For each member and every reproduced field: establish lawful own access, independent persistent export permission, original semantics and current nonrevoked/nondeleted eligibility. Attachments require their own selection and content/export decision; no invisible attachments, embedded thumbnails, raw object locators or automatic recursive linked-member collection. Suppress unselected private fields even when a database row or report template contains them.

C4's current-bike selection cannot establish this origin contract. Former-owner/unknown-origin records must not enter through joins, AI/report quotations, history composition, a current assignment, timestamps or reacquisition. A scope preview cannot expand into future records or replacement versions. New members/versions require a fresh explicit selection; changes during preparation invalidate rather than silently roll forward.

Missing original inputs remain missing. Do not recover them from today's configuration, catalog/profile, component generation, mileage, newest Health, another owner's record, backup or provider answer. Export exact stored meaning or return an honest unavailable/omitted representation. No V9/V2 substitution.

Prose acceptance oracles: a new record added after selection is absent; a replaced photo cannot satisfy the old selected generation; a current-bike join that includes foreign or unknown-origin content fails eligibility; a selected report cannot silently include inaccessible evidence; a changed source/grant between composition and release blocks affected disclosure. These are documentary requirements, not executed tests.

## 7. Health boundary

Only the **existing lawful STORED result** is eligible. Preserve original calculation version, category/authority labels, as-of/calculated-at distinction, original limitations, uncertainty and historical status. The export timestamp is separate. Original stored payload and labels are not rewritten; necessary explanatory wrapper text may state the version's historical meaning without promoting or concealing it. If the original representation cannot be rendered safely and accurately, withhold that Health block, not substitute a current one.

C5's calculation/reuse path selects exact V9 version/fingerprint/epoch; persisted Passport/history newest readers do not supply the full future version contract. The export package must not invoke a GET path that recalculates/persists merely to obtain an export. Select only an existing exact eligible result. A fingerprint is not a complete replay manifest.

D09 `STORED_RESULT` is a documentary distinction here, not a newly adopted API enum. Missing/unavailable inputs may coexist with independently lawful result display/export; result existence is not a right to retain or reproduce protected source text. Export does not grant replay, source traversal, manifest disclosure, claim verification, physical inspection or new Health authority. No recalculation, no V9→V2 fallback, no V2 creation, no favorable restoration calculation, no new calibration requirement for unchanged historical display.

All D01–D11 Health gates remain in their prior state. Only the relevant source-right, original-label/display and compatible-reader semantics constrain this package. Closing model selection, physical calibration or all scientific gates is **not** a prerequisite to requesting authorization for unchanged stored-result export.

## 8. Billing transition review

All six rows preserve lawful own-record **baseline read AND portable export**, with original truth/labels unchanged. They describe PP P07/P08 desired behavior, not current implementation proof.

| Transition | Baseline and existing outputs | New advanced operations / commercial handling |
|---|---|---|
| Pro → Plus | Preserve lawful records, existing reports/results and baseline export. | Gate new advanced analysis/generation/convenience at verified effective Plus; no invented quota. |
| Plus → Free | Preserve same factual baseline and export, including over-quota existing bytes. | No unverified paid consumption; only independently permitted in-tier ordinary writes with capacity. |
| Subscription expiry | Baseline survives confirmed expiry; no source-right revival or removal solely from billing. | Use Free after confirmed paid-through end; do not invent grace. |
| Payment failure | Preserve read/export and existing truth; failed renewal does not shorten an already verified paid-through interval. | No unverified extension; confirmed end uses Free. Failure is not automatic proof that every paid entitlement immediately ended. |
| Payment restoration | Baseline unchanged; no favorable recalculation or re-created source. | Restore only currently verified features/capacity after ordered/idempotent reconciliation; no retired epoch/grant revival. |
| Commercially indeterminate | Preserve baseline read/export; communicate uncertainty separately from permission denial. | Hold new dependent paid consumption and reconcile authoritative commercial state before retries; neither fabricate payment nor assume a new grace interval. |

C6 has event hashes/order checks and provider transaction handling, while C1 includes PAST_DUE among time-bounded granting statuses and billing's `plusIsGranting` does not. That inconsistency needs a scoped authoritative event/effective-state contract, not fabricated provider facts or a full billing rewrite. Existing source constants are not new product quotas selected here. Because the baseline is commercially independent, uncertainty must not become a retrieval lock. Real provider integration is not a prerequisite to this narrow package; the existing state interface and the rule separating baseline from paid operations must be agreed.

## 9. Over-quota review

PP P07 decides the invariant independently of numeric packaging: preserve existing data, baseline read, baseline portable export, access-reduction and deletion-request ability. Block new capacity-increasing writes, premium generation and advanced analysis when the applicable allowance is unavailable/exceeded. Do not purge, rewrite Health, demand renewal to retrieve records, or fabricate a retention period/grace deadline.

Pending unsent work remains honestly pending, not discarded, uploaded without permission or falsely accepted. Deletion requests remain subject to their actual authority/lifecycle and C2's historical-ownership blocker; preserving the ability to request reduction does not authorize removing that blocker. C1 currently locks subscription-only bikes and C3 enforces that access for bytes; therefore source shows a mismatch with the desired baseline, not loss of the underlying records or a demonstrated production purge.

Prose oracles: a downgrade over capacity preserves the exact existing eligible export set; an attempted capacity-increasing write remains blocked; deleting/reducing access does not need premium renewal; restoring payment re-evaluates capacity without asserting that over-quota is automatically cleared.

## 10. Export content contract

The portable representation is an explicit allowlisted historical record package, not a database serialization. Requirements are documentary acceptance criteria; format/schema design is later work.

| Content dimension | Required acceptance behavior |
|---|---|
| Original labels | Preserve actual recorded labels; do not translate owner-recorded/OCR/visible-file states into independent verification. |
| Source/authority labels | State only evidenced origin/claim authority, with limitations; never grant access to underlying proof by reference. |
| Version | Carry original record/result/semantic version and export representation version where required for correct interpretation. |
| As-of | Carry original source/result timestamps and separately identify export time; mixed-as-of members remain distinct. |
| Status | Preserve actual historical/current/deleted/reduced availability meaning; missing is not zero/false/healthy. |
| Limitations | Travel with the relevant value or report, not removable optional footnotes. |
| Uncertainty | Preserve unknown/conflict/unverified limitations without inventing precision or resolving claims. |
| Historical/current distinction | Explicit historical saved result; exporting now does not make it current. |
| Ownership epoch | Bind exact original context internally; expose only necessary, lawful epoch meaning, not another person's identity. |
| Source accessibility | Distinguish unavailable inputs/replay from separately lawful stored-result availability without leaking hidden existence. |
| Omitted fields | Only authorized omission summaries; no secret field names, counts, paths or identifiers as an existence oracle. |
| Inaccessible fields | No payload, dereferenceable source URL or concealed attachment; generic unavailable where necessary. |
| Redaction | Export only the selected lawful reduced version; no deleted original in metadata, archive entries, previews or derivatives. |

No raw SQL rows, credentials, permission/audit graphs, source manifests, provider messages, private locator tokens or automatically bundled objects. Own financial/location/personal fields require explicit lawful selection, not inclusion because technically adjacent. Reports/AI/Passport projections inherit dependencies for reproduced content. A safely omitted optional member may leave an accurate bounded package; an invalid frozen payload cannot be silently edited and released under its old decision.

## 11. Destination/copy semantics

| Destination/copy | Bounded disposition |
|---|---|
| Local device export | Selected self-controlled file; authenticate and authorize release online. Explain local storage exposure without claiming app control over the resulting file. |
| User-controlled file export | Core portable-copy case; preview exact selected content and destination class. A user-controlled cloud-synced folder may create additional copies; no promise that it stays solely on device. |
| Persistent copy | May survive managed access expiry/revocation; persistence is not a perpetual server-side archive grant. |
| External destination | Direct service/provider delivery OUT of this package. A later integration needs destination/recipient/processing review, not implied by self-export. |
| Recipient copy | No new app-mediated sharing here. Warn that the user may disclose saved files onward and recipients may keep copies; do not assert a new onward-disclosure legal right. |
| Later revocation | Stop affected future managed releases and controlled unreleased payloads. Already delivered files/screenshots/browser copies cannot generally be recalled. |

UI or documentation must not say “revoking permission deletes your exported files.” Copy warnings inform users of limits; they do not waive source rights, replace consent where needed or manufacture legal permission.

## 12. Release fencing

JC §11, JA §11 and RT §17 require three distinct checkpoints. A second optimistic authorization read is not serialized ordering, and a transaction ending before `pipe(res)` is not a proven release fence.

| Checkpoint | Required frozen references and decision |
|---|---|
| Admission | Resolve actor/grantee/account/session, grantor and parent authority; exact source/record/field/object-generation selection, original/current ownership and account-clear epochs, purpose/action/destination, expiry, grant/selector/policy revisions, tombstone frontier and semantic versions. Freeze member set and intended payload identity. |
| Commit/preparation | No domain truth mutation. Serialize any export operation/copy reservation and durable status receipt against the same authority/source revisions; exact prepared bytes/member set must match the decision. Multi-source snapshot must have been jointly eligible, not independently read at incompatible moments. |
| Irreversible release | Fresh authorization of the exact frozen payload and destination, serialized against revocation/transfer/delete/redaction/account changes. Record known transport handoff and uncertainty. A committed export receipt never grants future response bytes. |

| Race/failure | Necessary serialized fence / current evidence gap |
|---|---|
| Source replacement or concurrent write | Record and object generation fence; invalidate old preparation, never substitute newest. No package-wide fence evidenced in C3/C4. |
| Source deletion/redaction | Tombstone/dependency frontier dominates prepared bytes and report reproductions; reduced payload requires new selection. C3 releases after its transaction. |
| Grant/parent grant revision or expiry | Exact expected authority revision and valid time through release; no silent current-grant substitution. General scoped export resolver not evidenced. |
| Ownership transfer/reacquisition | Serialize epoch retirement versus release; original epoch cannot become new current epoch by account equality. Existing owner locks do not prove network fence. |
| Account closure/clear/session revocation | Account-state and clear-epoch ordering separate from bike epoch; cancel controlled work and deny late response disclosure. C2 is not an export receipt protocol. |
| Mixed source assembly | One accepted consistent membership/source-version cut; two fresh reads alone insufficient. Contract still needs accepted snapshot/ordering semantics. |
| Destination changed | Frozen recipient/destination must match actual handoff; changed destination requires fresh scope decision. |
| Concurrent export/retry | Immutable operation identity and selection/payload binding; deduplicate status without treating prior allow as a reusable content grant. |
| Lost response/timeout | Reconcile exact receipt/status under current authority before resend; known handoff remains known, unknown receipt/send stays unknown. Timeout is not “nothing disclosed.” |
| Audit unavailable | Required privileged preparation/release fails closed; deny still denies even if denial logging fails. No export-specific durable audit evidenced. |
| Buffered/late delivery | Cancel/discard controlled unreleased bytes; record already handed-off or unknown extent. Do not promise recall from transport/recipient buffers. |
| Restore/rollback | Tombstones/grant frontier cannot rewind; restored old receipt/payload cannot authorize new disclosure. Participating reader contract remains unaccepted. |

Receipt/status lookup must itself be authenticated, source-minimized and nonrevealing. Record operation/decision references, selected-member/payload identity, revisions/fence order, destination class, outcome, time, cancellation and copy uncertainty. Do not log raw content, photo names, routes, prompts, bearer URLs or full financial fields. Hashes are restricted correlatable references, not automatically public-safe.

All listed fences require a bounded accepted interface/security contract before authorization; **building them is later implementation work**, not something this documentation must have already implemented. Later acceptance must exercise revoke-before-handoff, revoke-after-handoff, deletion during assembly, concurrent writes, retry after lost response and stale receipt release. No such execution is claimed here.

## 13. Compatibility

Exactly eight reader rows use the required classification vocabulary. Classification concerns evidence for this bounded package, not a claim that an existing application is broken. Source inventory and shipped evidence are separated.

| Reader | Classification | Repository inventory / shipped evidence and bounded acceptance need |
|---|---|---|
| Current shipped readers | UNKNOWN | C1–C8 show checked-in code only; no released binary/version inventory inspected. Identify actual participants and preserve safe independent functions. |
| Mobile | PARTIALLY ESTABLISHED | D10 §4/7 traces V9 cache/account generation guards and local model; no actual portable-export handling or released parser/copy lifecycle proof. Need exact label/unsupported/late-response contract. |
| API | PARTIALLY ESTABLISHED | C3/C4/C5 provide JSON/byte/Health readers; C2 has no account archive endpoint. Existing auth/locks are not the exact selected persistent-release contract. |
| OpenAPI/Zod/generated clients | PARTIALLY ESTABLISHED | C8 has V9 shapes; D10 synthetic shapes are not regenerated production export contracts. Need agreed required fields, unknown handling and participating client boundary. |
| Reports | UNKNOWN | PP P07 decides retention/download intent; an exact existing report inventory and compatible exporter/consumer are not established by that policy. Admit only evidenced existing lawful representations. |
| Website/public renderers | BLOCKED | Excluded as export destinations. D10 §15 identifies distinct JSON/HTML semantics; no public archive permission from this package. Existing public functionality is not changed or declared globally blocked. |
| Old clients | UNKNOWN | D10 §13 explicitly lacks actual binary evidence; no coercion of unsupported versions/statuses or generic download bypass. Agree supported versus feature-unavailable behavior. |
| Rollback behavior | UNKNOWN | D10 §14 simulations do not establish deployed rollback/frontier safety. Need scoped rollback/disable plan that cannot re-enable old unauthorized release paths. |

No row claims ESTABLISHED absent evidence. Preauthorization needs the bounded participating-reader inventory and interface commitments, not proof of already-built new functionality. Actual binaries, generated-contract agreement, copy/read fidelity and rollback execution are later validation obligations before rollout, not a requirement to implement first and ask permission afterward.

## 14. Offline behavior

Already lawfully exported **unmanaged** files may be read offline using compatible local readers. This does not constitute a fresh RAHAL authorization decision or a guarantee of continued lawful use in every circumstance; it describes possession/readability of bytes already released. Managed caches/readers remain governed by their own current approved controls; this package does not expand PP P10 into general private-file offline access.

| Label | Bounded meaning |
|---|---|
| STALE | Original saved content/as-of, not current status or renewed rights. An exported historical result remains historical even when online. |
| OFFLINE | No usable connection; an existing local file may be readable, not a new server grant. |
| PENDING SYNC | Local intent is not canonical acceptance; export cannot treat unsent drafts as already-existing accepted records. |
| LOCKED | Managed access denied or required authority cannot be established; not proof of deletion of an unmanaged copy. |
| REQUIRES CONNECTION | Fresh managed export/retry/status verification needs online authority; cached plan/grant cannot substitute. |

No offline export authority from cached entitlement, no permission renewal, offline cloud release, canonical acceptance, local Health calculation or new sharing. No lease duration, device encryption claim, revocation SLA or full offline architecture is selected. Device compromise/copy exposure still needs narrow Security disposition for handing the file to the user, not a new managed offline implementation.

## 15. Deletion/redaction interaction

| Event/population | Required package behavior and honest limitation |
|---|---|
| Source deletion | Exclude deleted originals and affected unreleased reproductions; no cached/report/export resurrection. |
| Redaction | Original version cannot be released; an explicitly selected lawful reduced version needs its own decision and truthful limitations. |
| Epoch retirement | Retire affected managed authority; historical original-user access only if independently lawful, never new-owner inheritance or E1→E3 revival. |
| Account deletion | Current C2 historical-ownership blocker remains. Request/blocked/accepted are distinct; accepted closure fences affected new releases, with separately reviewed status recovery. |
| Revoked permission | Stop dependent managed releases; prior receipt or previous export success is not current permission. |
| Provider copy | OUT of retrieval/erase guarantees; status unknown absent actual copy-specific evidence. No new provider integration needed. |
| Recipient copy | May persist; no remote recall or deletion guarantee. |
| Local copy | Managed cache handling versus unmanaged file possession distinguished; logout is not universal file erasure. |
| Exported persistent copy | Already handed-off bytes may remain despite source deletion; warn honestly and prevent new managed release of deleted bytes. |
| Backup/restore | No retrieval fallback to resurrect deleted data; restored managed state must apply invalidations before serving. |

Seven independent lifecycle questions remain separate: identity, personal erasure, technical continuity, historical integrity, evidence bytes, financial retention and restricted audit (JA §9, PP P11). Only dispositions affecting this package's sources/copies are required here. No legal retention period, forced purge, global erasure promise or deletion-block removal is invented. Missing historical inputs are not reconstructed for export.

## 16. Privacy/Legal evidence matrix

All thirteen rows require only applicable bounded disposition; **none has legal approval established by this review**. Remits are capabilities, not signatures or appointed reviewers. Out-of-scope populations need an exclusion decision, not a new broad integration program.

| Question | Remit | Evidence/disposition needed for the bounded package |
|---|---|---|
| Original user's access right | Privacy/Legal source-right authority | Establish who may retrieve each selected original-user field now, including any third-party restrictions; present ownership insufficient. |
| Retained own-record representation | Privacy/Legal lifecycle | Identify lawful retained representation after payment loss, without indefinite archive inference. |
| Export right | Privacy/Legal + Product contract | Independent persistent-copy permission, destination/audience limits and warning; read permission alone insufficient. |
| Historical records | Privacy/Legal historical access | Exact original-personal scope where already lawful; no prior-owner transfer or inferred origin. |
| Technical continuity | Privacy/Legal minimization | Confirm this package does not broaden next-owner technical continuity; any included own technical fields independently permitted. |
| Personal fields | Privacy/linkability review | Field allowlist, third-party identities/location/EXIF/narratives and combination risk; suppress nonpermitted content/metadata. |
| Financial fields | Legal financial/privacy remit | Own selected financial facts/export right and necessary minimization; no fabricated retention duty/period. |
| Health results | Privacy/Legal result representation | Separately lawful stored display/export and reproduced-input limits; unavailable replay must not block otherwise lawful result by default. |
| Attachments | Privacy/Legal content/licensing | Independent rights for exact file/generation and embedded material, not just record metadata or a path. |
| Generated reports | Privacy/Legal derivatives | Source-dependent field rights, redaction/invalidation and permitted original caveats; no new report generation. |
| Recipient copies | Privacy/Legal disclosure | Accurate nonrecall notice and destination boundary; no blanket onward legal permission. |
| Backups | Privacy/Legal lifecycle | Applicable export-preparation/status copy treatment and invalidation constraints, without inventing backup retention schedules. |
| Provider copies | Privacy/Legal processing | Confirm no provider archive/direct provider delivery in scope; any necessary existing source reproduction needs actual rights, not provider deletion assumptions. |

## 17. Security evidence matrix

Fourteen rows distinguish acceptance of a bounded contract from later execution evidence. No certification or sign-off is claimed.

| Question | Remit | Required scoped evidence / acceptance |
|---|---|---|
| Authentication | Identity/session Security | Appropriate actual authentication/session state for self-export; C7 code is only partial evidence. |
| Authorization | Security + Privacy/API | Actor/grantee/grantor/parent/source/action/destination intersection; accepted PD02 separation. |
| Exact record selection | API/data Security | Static member/field/version/generation snapshot, original-user proof, no implicit attachment or bike-join expansion. |
| Release fencing | Storage/API Security | Accepted serialization/irreversible boundary for §12; later revoke/delete ordering validation. |
| Copy generation | Storage Security | Exact prepared bytes match selected payload; minimized controlled temporary artifacts and failure disposal policy. |
| Export destination | Client/transport Security | Self-file handoff and warning, no arbitrary external/recipient destination substitution. |
| Audit | Security/operations/privacy | Durable minimized decision/receipt references and protected status lookup; fail closed for required unavailable audit. |
| Replay/restore | Storage/release Security | Retry is fresh disclosure; restored payload/receipt cannot bypass tombstones or recreate missing inputs. |
| Revocation | Authorization Security | Source/parent/epoch/account invalidation ordering and honest already-disclosed limits. |
| Device compromise | Client Security | Accepted persistent-file exposure and destination handling; no false encrypted-vault or remote-erase promise. |
| Stale cached entitlement | Billing/API Security | Baseline independent of payment; cached status cannot authorize new paid consumption or fresh offline release. |
| Rollback | Release/API Security | Supported reader/disable plan, invalidation monotonicity and no legacy bypass revival. |
| Late responses | Client/API Security | Account/generation/scope check before managed presentation; no late old-account response reuse, honest transport uncertainty. |
| Concurrent writes/releases | Storage/API Security | Jointly eligible source snapshot, source/grant/epoch ordering, operation deduplication and lost-response status reconciliation. |

## 18. Current implementation gap matrix

Each row has exactly one of the six required states. Additional columns distinguish preauthorization evidence/contracts from implement-later obligations; absence of future code alone does not mean permission to request implementation must wait for that code.

| Dependency | State | Evidence | Gate meaning |
|---|---|---|---|
| Authenticated account identity helper | CURRENTLY EXISTS | C7, C1 | Source identity mechanism exists; actual applicable controls still reviewed separately. |
| Garage entitlement classifications/locks | CURRENTLY EXISTS | C1 `garageAccess.ts` and middleware | Present source behavior, not baseline-read acceptance. |
| Private object bytes including photos | EXISTS BUT DOES NOT SATISFY THIS PACKAGE | C3: current-bike joins, accessible-bike check, stream after transaction | Real download path; original rights/exact export scope/release contract required. |
| Generic own-bike record JSON | EXISTS BUT DOES NOT SATISFY THIS PACKAGE | C4, JC §23 | Current ownership cannot prove selected original-user provenance. |
| Account export in an uninspected deployment/revision | UNKNOWN | C2 route/call-site search at immutable pin finds none | Do not invent deployment absence or an endpoint; no need to block baseline design on a hypothetical export. |
| Bounded portable package operation | IMPLEMENTATION REQUIRED LATER | C2 inventory; PP §20 | Missing future feature is implementation work after permission, not external evidence by itself. |
| Baseline retained read/export policy | DOCUMENTED ONLY | PP P07/P08 | Product choice settled; source-right and enforcing interfaces remain independent. |
| Persistent-release semantic direction | DOCUMENTED ONLY | PP P03/PD02; this §4 | Recommendation not approved enum or final interface; bounded review needed. |
| Lawful original-personal/export rights | EXTERNALLY DEPENDENT | PP §18 J01/J02/J05/J12; §16 | Necessary preauthorization source/field disposition. |
| Source provenance for each legacy candidate | UNKNOWN | JC §§7,23; JA §17 | Exclude unknown candidates; no global provenance reconstruction prerequisite. |
| Exact static member/field/generation selection | IMPLEMENTATION REQUIRED LATER | JC §5; C3/C4; §6 | Accept contract before authorization; implement scoped selection afterward. |
| Unchanged persisted V9 results | CURRENTLY EXISTS | C5 exact V9 reuse/persisted readers | Existence not source-right or compatible export permission. |
| Historical display/replay separation | DOCUMENTED ONLY | D09 §6, D10 §9, PP P14 | Adopt accurate stored-result boundary; no new replay capability required. |
| Portable label/version/as-of renderer | IMPLEMENTATION REQUIRED LATER | D10 §§4,11–15; §10 | Build only exact admitted representation; unsupported Health can be withheld. |
| Commercial event ordering helpers | CURRENTLY EXISTS | C6 `eventHash`, `compareProviderOrder`, verified transaction handling | Source exists; actual authoritative effective-state mapping still needed. |
| Uniform baseline commercial gating | EXISTS BUT DOES NOT SATISFY THIS PACKAGE | C1/C3 locks; C6 PAST_DUE difference | Scoped separation needed, not full billing rewrite or chosen quotas. |
| Authoritative commercial-state interface | EXTERNALLY DEPENDENT | PP P07/§20; C6 | Agree confirmed/failed/unknown/restored handling; no provider integration authorization. |
| Accepted serialized release protocol | EXTERNALLY DEPENDENT | JA §11, RT §17; C3 | Security/API/storage contract acceptance necessary before implementation request. |
| Export fences, status receipts and privacy-safe retries | IMPLEMENTATION REQUIRED LATER | JC §§11,19; §12 | Engineering after accepted contract, followed by later execution evidence. |
| Deletion blocker and cleanup separation | CURRENTLY EXISTS | C2 DELETE account; JC S15 | Preserve unchanged; not proof of all-copy erase or package invalidation. |
| Export-specific derivative invalidation | IMPLEMENTATION REQUIRED LATER | JA §9, RT §16; §15 | Scoped source dependency/tombstone behavior, not deletion rewrite. |
| Released participating reader inventory | UNKNOWN | D10 §§12–14; C8 source only | Preauthorization scope/support contract missing; shipped acceptance execution later. |
| Generated wire agreement for new package | IMPLEMENTATION REQUIRED LATER | C8, D10 §§11–12 | No current export contract implied by V9 shapes; later generated artifacts/testing. |
| Unmanaged offline file readability | DOCUMENTED ONLY | PP P03/P10; RT §16; §14 | Product copy semantics, not a managed offline authority promise. |
| Privacy/Security bounded acceptance | EXTERNALLY DEPENDENT | PP §20; §§16–17 | No external disposition supplied by repository documentation. |

## 19. Minimal blockers

Only four bounded evidence/contract gaps prevent requesting separate implementation authorization:

1. **Source/field rights and accountable scope:** identify the prospective package owner/remits and obtain applicable Privacy/Legal disposition for the selected existing own-record families, original-user read, persistent export and reproduced/attachment fields. Exclude unknown/foreign/revoked/deleted/inaccessible candidates rather than demanding remediation of every legacy row.
2. **PD02 and content/reader interface acceptance:** accept the recommended scoped persistent-release meaning, destination/copy warning, exact selection/omission/original-label contract and actual participating supported-reader boundary. Source code or synthetic D10 readers do not identify shipped consumers. No production enum or schema must be implemented first.
3. **Security release/status contract:** accept authentication/authorization, consistent snapshot and serialized admission/commit/release ordering, source/epoch/grant/tombstone invalidation, durable minimized receipts, lost-response reconciliation and destination/late-response/rollback limits for this slice. Agree what later implementation evidence must demonstrate; do not claim current streaming already proves it.
4. **Bounded commercial separation contract:** agree authoritative existing-state interpretation for confirmed expiry, failure, restoration and uncertainty, preserving baseline read/export irrespective of allowance and holding only new dependent paid consumption. Resolve relevant PAST_DUE/interface ambiguity without deciding prices, quotas, grace periods or integrating providers.

The remaining engineering rows in §18—selector, route/renderer, scoped fences, receipts, generated contracts and later validation—are **implement-later work**, not separate reasons to require implementation before permission. Full D01–D11 closure, physical/scientific calibration, new Health, universal permission/storage/billing architecture, provider integration, public sharing, full managed offline and broad tier packaging are **not blockers for this bounded request**. Unknown optional report/AI/Passport representations can remain excluded rather than enlarging the prerequisite program.

## 20. Readiness decision

**NOT READY — SCOPED EVIDENCE / CONTRACT GAPS REMAIN**

P07/P08 genuinely settle the product objective, and §4 supplies a supported PD02 product-contract recommendation. Repository evidence establishes current authenticated JSON/file readers, V9 stored results, commercial locks and partial controls. It does not supply the scoped external source/export rights, accepted persistent-release/reader contract or serialized release/status acceptance needed for PP §20's exit criteria. The four blockers in §19 are the necessary bounded evidence request, not an additional review round or an architecture-wide completion demand.

This documentary conclusion does not authorize code, mark Health architecture complete or imply approval from Product/Legal/Security beyond the existing explicit Product choices. D01–D11 and retained latest-F/RT gates are preserved in their own scopes. Actual implementation and validation require later explicit authorization even after these dependencies are sufficiently evidenced.

## 21. Explicit non-goals

This review does **not** authorize any of the fourteen requested categories:

1. Permission engine.
2. Full billing rewrite.
3. Full storage rewrite.
4. Ownership rewrite.
5. Deletion rewrite.
6. Provider integration.
7. Passport rewrite.
8. QR trust changes.
9. Sync rewrite.
10. Offline architecture implementation.
11. AI changes.
12. Health V2.
13. Health V9 changes.
14. Public-sharing changes.

No runtime, tests, schemas, migrations, API/UI changes, secrets inspection, deployed/provider queries, application run, workflow/log inspection or screenshot is part of this work. No public SOLD archive, prior-owner private transfer, all-account export, inferred origin, legal retention period, grace period, numeric allowance, evidence authority or invented signature is introduced.

## 22. Integrity result

Only **`docs/health-v2-retained-own-record-export-readiness-review.md`** is added. All 1,460 previously tracked working files were compared by SHA-256 with their individual blobs at immutable baseline `b4ec61c5d917e35b12b649802c4c1e9c6604ac12`; zero mismatches were observed both before and after authoring. HEAD remained at that immutable baseline. Git status showed only this new document. This is a per-file content comparison, not reliance on a moving HEAD or a clean diff alone.

The comparison includes all five frozen V9 paths:

- `artifacts/api-server/src/lib/healthEngine.ts`
- `artifacts/api-server/src/lib/healthEngine.test.ts`
- `artifacts/api-server/src/routes/healthIntelligence.ts`
- `artifacts/rahal/context/HealthContext.tsx`
- `artifacts/rahal/lib/healthPhase9.ts`

Coverage: exactly 22 requested numbered sections; 16 boundary classes; three PD02 alternatives across 13 dimensions; 15 authority dependencies; six commercial states/transitions; eight compatibility rows with the specified classifications; 13 Privacy/Legal rows; 14 Security rows; one allowed state per implementation-gap row; fourteen explicit non-goals. Source inspection corrected the account-export hypothesis and traced actual file/photo release and middleware reach. No current deployment, test success, external acceptance or whole-gate completion is claimed.

Document-only structural checks confirmed consecutive headings 1–22, all stated matrix counts, all 25 implementation rows using exactly one allowed state, and consistent Markdown table widths. Integrity/structure checks are not application tests or an independent security/legal approval. No application or workflow was run and no screenshot was taken.

PRODUCTION IMPLEMENTATION AUTHORIZATION: NO