# Third adversarial review — Health V2 catalog authority V2.1

## 1. Scope and standard

Target: [V2.1 specification](health-v2-d01-catalog-authority-specification-v2-1.md). References: [V1](health-v2-d01-catalog-authority-specification.md), [first review](health-v2-d01-catalog-authority-specification-adversarial-review.md), [V2](health-v2-d01-catalog-authority-specification-v2.md), [second review](health-v2-d01-catalog-authority-specification-v2-adversarial-review.md), and [D01 baseline audit](health-v2-d01-catalog-authority-closure-audit.md). All section/line citations below refer to **V2.1**. No specification, implementation, catalog or authority state is changed.

`CLOSED` means two conforming implementations are forced into materially equivalent safe behavior for the identified boundary, not that software exists. `PARTIALLY_CLOSED` means a materially unsafe interpretation remains consistent with an incomplete rule. `STILL_OPEN` means the central requirement is absent. Remaining risks use BLOCKER/HIGH/MEDIUM/LOW; corrections R1–R9 in §10 are **proposals**, not amendments made here. Scenarios are paper attacks, not executed tests or reports of production bugs. Open expert approvals alone do not make a specification defective if its missing-policy default is safely blocked.

## 2. Every prior finding retested

| ID / status | Exact V2.1 section; enforceable rule | Attempted bypass, consistency with text, residual ambiguity / correction |
| --- | --- | --- |
| **C1 CLOSED** | §16:114–118; §17:120–122. Exact configuration has no profile/bike input; profile consumes exact decision; bike consumes profile and D03 proof; no reverse call. | Feed a draft FK directly to Health: **violates** explicit upstream success requirement. Materiality domain is a bounded design/slot declaration, not a requirement for an already attached profile. No circularity correction needed. |
| **C2 PARTIALLY_CLOSED** | §18:124–130 requires actual accepted values, not IDs/hashes, and versioned evaluator/calculator; no current mutable joins. | Retain accepted claim values but resolve closure or D03 policy ID through a mutable policy registry during replay. This defeats the no-mutable-join intent, but exact immutable **policy semantic artifacts** and their dependency closure are not specified. Retained inputs alone cannot reconstruct every eligibility decision. **R6**; no need to re-add the already explicit accepted-value list. |
| **B1 PARTIALLY_CLOSED** | §6:42–62 requires independently approved MaterialityDecision, bounded comparison population, domain, candidate hash, and no core-field waiver. | Ordinary reviewer note waiving DCT or unbounded VIN: **violates** §6. A new contradictory neighbor arrives after approval but the old candidate population is never reopened: not given a deterministic discovery-change invalidation trigger. “Plausibly relevant” population completeness remains underdefined. **R4/R5**. The original note-only waiver is closed. |
| **B2 CLOSED** | §4:17–34; §§10,14,16:82–84,104–118 require full immutable regional key across consumers. | UK request supplies US overlay/base ID: **violates** scope validation. No bare-row authority path remains permitted; no correction for B2. |
| **B3 CLOSED** | §7:64–66 requires typed directional, scoped, versioned, nontransitive aliases and separately reviewed terminal mapping. | A→B→C across years becomes A→C: **violates** nontransitivity. Family labels remain discovery-only; no correction needed. |
| **B4 PARTIALLY_CLOSED** | §8:68–76 now compares across issuer/code systems, partitions physical cells, blocks unresolved identity and checks at publication/commit. | Two workers derive differently partitioned cells from overlapping claims and each serializes only on its locally named cells. The ban on incompatible overlap is clear, but canonical physical-cell identity, candidate discovery completeness and atomic multi-cell repartition are not defined; independent implementations may miss the common conflict domain. **R4/R5**. Same-code-only comparison itself is closed. |
| **B5 PARTIALLY_CLOSED** | §13:94–102 mandates commit-time generation comparison and atomic invalidation/cache-generation transition. | Read ACTIVE, withdrawal commits, then old result commits: **violates** explicit rule. A multi-cell publication or newly discovered overlap changes the affected-cell set while an old partition is pinned: shared serialization domain is not specified. **R4/R5**. Single unchanged-cell revocation race is closed. |
| **H1 CLOSED** | §§10–11,20:82–88,148–152 prohibit GLOBAL/Standard/base-row verified badges and separate display/OEM/scope/status. | Overlay shown as worldwide row badge: **violates** output prohibition. Internal IDs may still burden UX (R9), but cannot legally widen authority. |
| **H2 PARTIALLY_CLOSED** | §19:132–146 defines viewer/epoch matrix, grouped suppression, current restriction and uniform prior-epoch denial. | Reveal exact prior-owner VIN via metadata: **violates** the rule. Read authorization, then transfer/consent revocation commits before replay response is released: no security-generation/response linearization rule analogous to §13 exists. **R7**. Default suppression itself is adequate without inventing a numerical anonymity threshold. |
| **H3 CLOSED** | §4:34 and §12:90–92 require namespace-qualified refs, separate issuer/applicability review and reviewed source binding. | Treat CATALOG_CURATED/owner upload as OEM proof: **violates** namespace and source-review contract. No correction needed. |
| **H4 CLOSED** | §§6,21:58–62,154–156 require distinct human verifier/approver, candidate hash, recusal and repeat approval on change. | Same operator uses two roles: **violates** distinct-human rule. Identity-proofing remains external approval, not a permitted shortcut. |
| **H5 CLOSED** | §§16,21,24:114–118,154–156,166–170 require one evaluator; supported/FKs/importer cannot grant authority. | Toggle supported and skip evaluator: **violates** the contract. This does not establish server-driven catalog distribution (R1–R3). |
| **H6 CLOSED** | §§15–17:108–122 separate design/profile/bike/installation; absent D03 tier blocks inference. | Approved profile asserted as installed part: **violates** explicit separate bike/installation gate. No correction needed. |
| **H7 CLOSED** | §18:126 defines four clocks and AS_EVALUATED versus RECALCULATED_TODAY. | A 2026 decision effective in 2024 rewrites 2024 Health: **violates** temporal interpretation. No correction needed. |
| **H8 CLOSED** | §18:128 retains actual generation, ordered events, intervals, overrides and odometer lineage. | Replacement joins current generation into old result: **violates** immutable payload rule. Policy artifact availability is C2/R6, not absence of generation semantics. |
| **M0 PARTIALLY_CLOSED** | §§18–19,25:124–146,172–174 specify legal usability, pinned retention policy and non-replayable result. | Delete canonical payload while replicas/export caches continue releasing it; no coordinated deletion/read order or retained-artifact inventory is required. **R6/R7**. Legally unapproved replay is already prohibited; lawful retention durations remain legal-review decisions. |
| **M1 CLOSED** | §24:166–170 limits legacy DTO to selection; unsafe authority UI is suppressed or upgrade required; unknown enum fails closed. | Return verified profiles to incapable old app: **violates** contract. However “require upgrade” is permitted even for representable new catalog data, so the **new no-release requirement remains open** under R1–R3, not silently folded into old M1. |
| **M2 CLOSED** | §§15,23:112,162–164 forbid automatic text/VIN-string reconciliation and require reviewed event. | Null FK plus matching model text gains authority: **violates** contract; no correction needed. |
| **M3 CLOSED** | §§16,20:118,152 require same server truth across tiers and permissioned AI projection/output validation. | Premium AI approves missing installation: **violates** contract. No correction needed. |
| **M4 CLOSED** | §§5,13,24:36–40,98–102,170 preserve versions and forbid in-place retirement revival. | Roll back active pointer to retired decision to restore eligibility: **violates** rule. Catalog-feed rollback is separately absent (R2). |
| **M5 CLOSED** | §17:120–122 requires per-cell/code/slot/generation fitment and materiality-domain containment. | New part-generation profile inherits old family assignment: **violates** scope review. Dynamic client consumption of a valid new assignment is a new requirement (R3). |
| **M6 CLOSED** | §26:176–178 defines typed denial and forbids neutral/zero/average fallback. | Missing evidence becomes a numeric component score: **violates** rule. Safe UI rendering of a new record with blocked Health is not specified (R3/R9). |

**Earlier positive/low observations:** claim/entry distinction, family/URL non-authority and AI/billing non-promotion remain explicit (§§4,7,16,20). V2.1 adds terminology and normative examples (§§4,26); no pilot is approved. Public viewer matrix is now present (§19). Missing exact client rendering/sync protocol is addressed below rather than pretending all compatibility work is complete.

## 3. V2.1-specific attacks

| Addition | Judgment and attempted attack | Required addition |
| --- | --- | --- |
| MaterialityDecision | **PARTIALLY_CLOSED:** fixed candidate set is approved, but a newly discovered neighboring variant can invalidate its premise without a specified invalidation dependency. No circular gate: materiality domain need not be an attached profile. | R4/R5: candidate population version and mandatory dependency invalidation/review. |
| CrossSystemResult | **PARTIALLY_CLOSED:** enums describe results but do not enumerate a deterministic candidate search/identity normalization contract. An omitted candidate escapes comparison. | R4: conservative candidate-key protocol with UNKNOWN defaults, recorded search scope and change triggers. |
| Physical scope cells | **PARTIALLY_CLOSED:** disjointness promised, canonical cell IDs, repartition lineage and multi-cell atomic visibility absent. | R4/R5. |
| Commit linearization | **CLOSED for pinned fixed authority cells:** stale generation commits explicitly prohibited. **Partial across changing partitions/dependencies.** | R5: transaction boundary covers all cells/partition versions, not just each independently. |
| Availability generation | **PARTIALLY_CLOSED:** authority invalidation is atomic; new evidence/materiality/D03/policy changes do not have an exhaustive mapping to affected generations. | R5: versioned dependency graph and invalidation causes. |
| Minimum replay payload | Actual values now compulsory; **PARTIALLY_CLOSED** for immutable policy/evaluator semantics and dependencies. | R6. |
| Replay deletion | **PARTIALLY_CLOSED:** impossible/redacted states are safe, but an already-authorized in-flight replay may race erasure. | R7: deletion/epoch security generation and release-time checks. |
| Viewer matrix | Default access is clear; **PARTIALLY_CLOSED** under concurrent consent/transfer/read changes. | R7. |
| Linkability suppression | Default group suppression is fail-closed; allowlist approval does not define future reevaluation when a public join makes a summary identifying. **PARTIALLY_CLOSED.** | R7: re-project/revoke cached summaries on policy/context change; do not promise recall of already downloaded data. |
| Legacy-client contract | Old authority overclaim is normatively barred. **Missing** guaranteed representation of new models/data in already capable clients. | R1/R3. |
| Cache generation | Server authority freshness is explicit; **STILL_OPEN** for catalog snapshot/delta/offline replication and missed cursor recovery. | R2. |
| Capability negotiation | Safe rejection specified, but no capability schema separating unknown *data values* from unknown *authority/control enums*. **PARTIALLY_CLOSED.** | R3; otherwise every new market can require an app update. |

## 4. SERVER-DRIVEN CATALOG / NO APP RELEASE FOR NEW MOTORCYCLES

**CATALOG_EVOLUTION_NOT_READY.** V2.1 §16 centralizes authority calculation, not catalog delivery. §§5/13 version decisions/generations, not a client synchronization protocol. §24 permits requiring an upgrade, and does not guarantee that data expressible by an already-supported schema/capability can reach an installed app without one.

**2027 Model Y / app X case:** the server could create scoped decisions under the proposed rules, but V2.1 neither mandates a remotely sourced catalog nor prohibits a baked-in motorcycle list/enum/asset map. App X could omit the model, reject the new variant/market/code, lack its photo, or need an APK rebuild while remaining compliant with V2.1's authority rules. No conclusion about the actual current app's implementation follows from this absence.

| Requirement | Specification coverage / missing contract |
| --- | --- |
| A. Server-driven data | §16 makes authority server-owned; **no MUST** making discovery, photos/specs, selection and supported profiles data-driven. R1. |
| B. Versioned catalog synchronization | Authority versions are not catalog snapshot revisions; no bootstrap/refresh contract. R2. |
| C. Delta sync | No cursor, ordered change feed, pagination, upsert/delete/tombstone, gap detection or reset protocol. R2. |
| D. Offline/local cache | §24 denies stale authority actions, but not how cached catalog browsing, pending selection or reconnect works. R2/R3. |
| E. Unknown/new enums | §24 blocks unknown authority enums; does not distinguish extensible variant/market/code **data** from safety-critical protocol states. R3. |
| F. Forward schema compatibility | No optional-field ignore/default versus required-feature rejection rule. R3. |
| G. Backward compatibility | Legacy selection isolated, but schema compatibility window and representable-new-record guarantee absent. R1/R3. |
| H. Capabilities | Handshake named but no minimum capability vocabulary, dependencies or supported response shape. R3. |
| I. Data-driven profiles | §17 reviews assignments, but does not require generic rendering/consumption by compatible clients. R1/R3. |
| J. Hardcoding | No ban on motorcycle-specific client branches, local catalog rebuild or bundled-only photos. R1. |
| K. New field | No safe unknown optional-field rule; old app may crash or require upgrade. R3. |
| L. New variant | Domain/fitment review exists (§§6,9); dynamic label/value handling absent. R1/R3. |
| M. New market | Named scope exists (§8); remote market vocabulary not required. R1/R3. |
| N. New OEM code | Namespaced identity exists (§7); code remains potentially hardcoded client-side. R1/R3. |
| O. Data without authority | §§5/24 allow selection separate from authority; no specified visible-but-unverified basic record UI. R3/R9. |
| P. Unsupported capability | Fail-closed authority is explicit; precise browse/select versus feature-block fallback missing. R3. |
| Q. Health blocked without UI crash | Typed denial exists (§26), not required loading/empty/unsupported rendering behavior. R3/R9. |
| R. Old app displays new record | Not guaranteed; upgrade is an allowed escape. R1–R3. |

The no-release guarantee must be **bounded**: new data fitting an already implemented schema/Health capability needs no app release; a genuinely new calculator, component domain behavior, permission or unsupported required protocol capability may require one. Authority remains independently blocked when evidence is missing. New data must never cause an unknown safety enum to be silently accepted.

## 5. Scale and future extensibility

At **10×/100×**, thousands of models, years, markets, variants and code systems, V2.1's append-only versions and separate regional decisions avoid base-row mutation/global-flag shortcuts. But neither API payload bounds nor a data-only publication path is specified. “Every plausible pair” (§8) risks both unbounded reviewer workload and missed conflicts without conservative candidate indexing/completeness rules. This is a conceptual data-governance gap, not a benchmark or demand for premature optimization.

| Risk | Existing protection / remaining need |
| --- | --- |
| Base-row mutation/global flags | Forbidden by §§4–5,10,23; preserve. |
| Giant client enums/APK catalog/embedded authority | Not prohibited; a conforming authority server can still feed a hardcoded client. R1/R3. |
| Unbounded catalog/source history payload | No pagination/projection/asset delivery limits or history separation. R2/R8. |
| Identity/code collisions | Namespace/directional alias rules exist; stable canonical physical offering/cell identity and concurrent duplicate intake idempotency need R4/R8. |
| Repeated migration for new records | §23 describes migration safety but does not prohibit schema migrations/mobile code changes for ordinary new data. R1/R8. |
| Global invalidation storms | Generation safety exists; affected dependency/cell scoping and bounded refresh need R2/R5. |
| Operator burden | Two-person authority review is justified; routine catalog intake should not require engineering or exposing scope-cell machinery. R8/R9. |

**Nine independent extensibility cases** (conditional on fitting the existing schema and Health capabilities; this review does not claim a schema implementation exists):

| New item | Server-only publication / app update under V2.1 | Hidden dependency and authority separation |
| --- | --- | --- |
| Model | Internal identity can be created conceptually; server-to-client visibility not guaranteed; app update **not ruled out**. | Possible bundled model list; no data publication contract. Basic search must be separate from OEM approval (R1). |
| Model year | Year intervals support authority; remote year options not guaranteed. | Client max-year/static year picker possible. R1/R3. |
| Variant | Scoped equivalence/materiality supports decisions; generic new-label UI not guaranteed. | Static variant enum/manual-DCT branch possible. Missing authority must block inference only. R3. |
| Market | Named territories supported conceptually; new market sync not defined. | Hardcoded country options/region map possible; GLOBAL never fallback. R1/R3. |
| OEM code | Namespace/edition rules accept data conceptually; code display/lookup synchronization not required. | Motorcycle-specific lookup table possible; new code needs independent mapping, not app code. R1–R3. |
| Equipment distinction | Materiality can declare a distinction; if within existing typed data, server-only should work but is not guaranteed. | New behavior outside capabilities may legitimately require app update; optional data must not. R3. |
| Profile assignment | §17 permits reviewed versioned assignment; client ability to consume existing-domain new assignment unknown. | Hardcoded model-to-profile map possible; valid design assignment never installation. R1/R3. |
| Component generation | §18 pins generations; new generation is conceptually data. | Client fixed slot/generation handling not forbidden; supported domains should consume generically. R3. |
| Source/document edition | §§12–13 prescribe review/invalidation; normally server evidence metadata. | Client authority embedded in code would break updates; no distribution guarantee. Basic visibility must survive while inference suspends. R1/R2. |

No row above proves an app update **is** required in current production; the specification fails to prove it **is not** required for representable data.

## 6. Security, integrity and contradictory sequences

- **Duplicate publication / cells:** A and B publish on different partition versions for overlapping VIN/territory scope. Per-cell ordering (§13) is safe only if both agree on cell identity/partition version. Require atomic range/partition conflict checks including absent/new cells (R4/R5); duplicate decisions/codes must be idempotent or explicitly conflicting, not last-write-wins (R8).
- **Single-cell revocation:** evaluation generation g, invalidation g+1, stale result commit is explicitly disallowed (§13). Do not reopen that closed rule. The remaining case is a policy/discovery change never mapped to generation g+1 (R5).
- **Policy update:** new D03/materiality/closure release invalidates an old premise; §25 asks for a new decision but not a dependency-complete transition for current assignment/bike decisions and queued jobs. Fail closed all affected new evaluations pending re-review, preserving old history (R5).
- **Deletion/replay:** authorize replay → erase or revoke consent → return already buffered private bytes. §19 prohibits unlawful disclosure but supplies no response-release linearization/security generation across caches, replicas and replay workers (R7).
- **Transfer:** epoch changes while an existing request/AI projection is in flight. Require epoch/consent validation at release, not just at initial lookup; do not restore old permissions on rollback (R7).
- **Rollback during publication:** §24 protects v9 and retired authority, but a client delta feed does not exist in the contract. A rollback must be a forward compensating catalog revision/tombstone, never cursor rewind that misses removal or resurrects authority (R2).
- **Aliases/legacy/unknown authority states:** transitive alias grants, bare-ID requests and unknown-enum optimistic authorization explicitly violate §§7,16,24. Unknown new **data** fields/values still need independent presentation rules (R3).

## 7. Product simplicity and the word “simple”

V2.1 does **not** require the rider to manually approve scope cells or source namespaces. However §20's output vocabulary includes authority grade/availability, exact scope and decision IDs; no required rider-facing projection prevents an implementation exposing raw infrastructure terms throughout Home/Garage/Passport. Typed reason codes are not user copy.

**Can a trained operator add a motorcycle primarily as data/evidence without a mobile engineer? Not guaranteed.** §§21/23 describe human review and future migration, not routine draft/import → validate → preview → publish/sync/withdraw operations using existing schemas. R1/R8 must make ordinary additions data-only, reserve engineering for new capabilities, and keep expensive OEM verification separate from searchable intake. R9 must keep rider selection model/year/variant/market-based with plain uncertainty explanations and a separate optional evidence-detail view. No raw decision key, namespace, materiality form or ownership-epoch selection should be necessary for ordinary use.

## 8. Pilot identities

§26:198 retains all four conclusions. §6 explicitly bars IMMATERIAL from waiving core code/variant/market/joint mapping, so none may become OEM_VERIFIED solely by a materiality exemption:

- T-N5 = **FLAG_IDENTITY_CONFLICT**; ABS evidence cannot close plain Standard/GLOBAL identity.
- T-GW = **TGW_CODE_CONFLICT_UNRESOLVED**; unmatched sales/parts systems remain unresolved under §8.
- T-AT = **TAT_EXACT_CODE_PARTIALLY_CONFIRMED**; family manual is not exact plain/manual code mapping.
- T-MT = **TMT_IDENTITY_PARTIALLY_ESTABLISHED**; product facts do not supply exact OEM code/market/variant.

Discovery/partition gaps could miss evidence at implementation time (R4), but no normative rule affirmatively permits promoting these pilots. No OEM evidence is newly authenticated here.

## 9. Twenty worked attack scenarios

Each “enforces” assessment concerns text only. Severity ranks the **remaining gap**; LOW/no gap means the attempted bypass violates an explicit requirement.

| # / setup | Expected safe result | V2.1 enforcement / loophole | Severity / exact correction |
| --- | --- | --- | --- |
| 1. Shared Standard label spans manual/DCT | Distinct identity/fitment evidence or blocked inference. | §§6,9,17 enforce distinction; simple note waiver violates text. | LOW; none for direct bypass, R4 if neighbor never discovered. |
| 2. Unknown VIN boundary | Block unless bounded positive IMMATERIAL proof. | §6:60 explicitly enforces; unbounded exemption violates text. | LOW; none. |
| 3. Approved materiality set omits newly introduced neighboring trim | Reopen affected materiality/authority before new use. | No deterministic population-change dependency trigger. | HIGH; R4/R5. |
| 4. Sales code conflicts with parts code | Discover shared physical offering, retain both, block affected scope. | §8 cross-system rule enforces once discovered; candidate completeness unspecified. | HIGH; R4. |
| 5. Two systems concurrently partition same physical scope | No incompatible active truth on any intersecting cell. | Per-cell serial order lacks canonical/repartition/multi-cell contract. | HIGH; R4/R5. |
| 6. Withdrawal commits before evaluation | Reject stale commit. | §13 explicitly forces retry/block for same pinned cell. | LOW for this race; R5 for changed partition/dependencies. |
| 7. Stale cached positive generation | Reject or refresh before authority use. | §§13,24 enforce server validation; client missed-delta/offline display unspecified. | HIGH; R2/R3. |
| 8. Retain hashes only, discard accepted values | Never claim REPLAYABLE. | §18 explicitly rejects; violation, not loophole. | LOW; none. |
| 9. Legal erasure races replay response | No erased/private bytes released after effective denial; proper typed state. | States defined; release/deletion ordering absent. | HIGH; R6/R7. |
| 10. Ownership transfer races AI/replay read | Receiving owner sees uniform restricted projection; old authorization invalidated. | Matrix explicit; in-flight epoch revocation order absent. | HIGH; R7. |
| 11. Public Passport rare equipment + timestamp links prior owner | Suppress combined projection. | §19 default enforces; later new public join may make old allowlisted summary unsafe without re-projection trigger. | HIGH; R7. |
| 12. Legacy app reads supported as OEM | Selection only, verified feature suppressed/upgrade. | §24 enforces; cannot fix cached offline UI, and does not promise discovery of new models. | LOW for authority path; R1–R3 for evolution. |
| 13. 2027 Model Y added after app X shipped | Discover/display/select/use existing capabilities without rebuild. | Central requirement absent; baked-in list still compatible with text. | BLOCKER; R1/R2/R3. |
| 14. New representable variant | Generic remote label and identity selection; independent authority gate. | Variant can be an unknown control enum in old app; no distinction. | HIGH; R3. |
| 15. New named market | Remote scoped value, never GLOBAL fallback; no app release if representable. | Market vocabulary distribution absent. | HIGH; R1/R3. |
| 16. New OEM code | Opaque namespaced value/mapping served remotely. | Server claim semantics exist; hardcoded client code maps not prohibited. | HIGH; R1/R3. |
| 17. New optional catalog field/photo spec | Ignore unsupported optional field, render safe existing record; block only unsupported required capability. | §24 treats unknown enums fail-closed but no additive schema/media contract. | HIGH; R3. |
| 18. 100× catalog/evidence growth | Bounded browse/sync/history payloads; conservative conflicts without all-history transfer. | No data-scaling contract or candidate indexing completeness. | HIGH; R2/R4/R8. |
| 19. Rollback during catalog publish/sync | Monotonic compensating revision, client tombstones/gap recovery, no authority resurrection. | §24 says preserve history but no catalog publication/sync transaction protocol. | HIGH; R2/R5. |
| 20. New profile assignment for new motorcycle using existing capability | Server-only assignment with exact fitment; installed evidence still separate. | §17 protects authority; generic client profile consumption not required. | HIGH; R1/R3; retain §§15–17. |

## 10. Precise remaining normative corrections

**R1 — Server-driven data-only evolution (BLOCKER).** Add a MUST that any new model/year/variant/market/OEM code/media/spec/profile assignment representable by the existing schema and installed client's supported capabilities is published as server data and discoverable/displayable/selectable/usable without React Native changes, motorcycle-specific branches, new APK/store release or client catalog rebuild. Ban bundled-only catalog truth and hardcoded per-model authority/profile maps. Separate basic published/selectable data from scoped verified authority; missing authority blocks inference, not safe catalog display. Do not extend this guarantee to genuinely new behavior/capability.

**R2 — Catalog replication/offline/publication (HIGH).** Define catalog snapshot/schema revision separately from authority generation; consistent paginated bootstrap, monotonic cursor/delta upserts and tombstones, idempotency/deduplication, snapshot-to-delta boundary, gap/expired-cursor reset, atomic publication batches and forward compensating rollback. Bound page/media/history sizes and retention window. Define offline browse/selection/history labels, maximum staleness or explicit unvalidated state, reconnect behavior and mandatory online authority recheck. Replicated catalog freshness is not permission to infer physical condition offline.

**R3 — Data versus capability compatibility (HIGH).** Define a negotiated DTO/capability contract and compatibility window: opaque extensible model/variant/market/code IDs plus remote display labels; optional fields ignored safely; unknown safety-critical authority enums denied; unsupported required capability disables only that feature. Require generic profile/slot/generation rendering for already supported domains. Photos/specs use remote typed data with safe unavailable states. New data within supported capability cannot trigger upgrade; unsafe genuinely unsupported features may. Require crash-free insufficient/unknown display.

**R4 — Deterministic candidate identity and cells (HIGH).** Define conservative candidate-generation inputs, canonical normalization/physical offering keys, discovery set version and evidence for completeness; missing discriminator must not filter out a plausible match. Define cell canonicalization, partition version/lineage and matching across old/new cell sets, including multi-issuer systems. A new plausible neighbor or relevant field must reopen materiality/conflict assessment and invalidate affected new-use authority before it can be ignored.

**R5 — Dependency-complete atomic transitions (HIGH).** Cover all involved cells/partition versions and newly inserted overlap ranges in one atomic publication/commit order, not independent per-cell partial commits. Define idempotent publication and a dependency graph from source, closure/materiality/D01/D02/D03 policy, assignment, bike and cell changes to affected availability generations. Every changed premise blocks/reviews affected new uses; historical committed results remain unchanged. Policy changes cannot merely create an unused successor while the unsafe predecessor stays active.

**R6 — Replay semantic artifacts and retention (HIGH).** Retain immutable executable/interpretable closure/materiality/profile/installation policy semantics and evaluator/calculator/serialization dependencies, not just names/version IDs. Specify historical policy interpretation separately from current permission to view/replay. Missing/unlawful artifacts yield non-replayable or redacted, never mutable registry fallback. Legal review must classify canonical values, linkable hashes, summaries, cache/replica/export copies and tombstones; until approved, no affected release or replay.

**R7 — Security-generation and release ordering (HIGH).** Give ownership/consent/erasure/privacy-policy changes a serialized epoch/security-generation transition across ACL, caches, replay/AI jobs and response release. Validate current authorization at release; do not emit previously buffered private payload after a denial linearizes. Define queued/in-flight retry/deny, uniform prior-owner projection, summary re-projection on linkability context change and lawful replica/cache deletion. Never promise recall of data already legitimately downloaded.

**R8 — Bounded operator/data-scale contract (MEDIUM).** Define data-only draft/import validation, duplicate detection, preview, review/publish/withdraw and bulk safe intake without schema migration per motorcycle. Preserve independently scoped authority approval, idempotent external/internal keys, bounded API/history projections and conflict triage. No premature performance technology choice is needed.

**R9 — Rider-facing projection (MEDIUM).** Require ordinary Home/Garage/selection/Passport to use familiar model/year/variant/market and plain “information unavailable / not verified” explanations. Keep decision IDs, source namespaces, cells, materiality, replay-state codes and epoch mechanics in internal or optional authorized details. Inference denial must not crash or prevent safe basic selection, and riders cannot be asked to approve infrastructure decisions.

## 11. Final assessment and status

V2.1 closes important direct waivers, hashes-only replay and fixed-cell revocation races. It does **not** establish the mandatory server-driven, no-mobile-release catalog contract, and still leaves dynamic partition/dependency and privacy-release concurrency incomplete. The verdict considers those new requirements as well as every earlier finding; it is not based merely on missing implementation or unapproved external policies. No OEM authority, implementation authorization or D01/D02/D03 closure is granted.

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

CATALOG_AUTHORITY_FOR_EXACT_HEALTH_CONFIG: NOT_ESTABLISHED

CATALOG_EVOLUTION: CATALOG_EVOLUTION_NOT_READY

Implementation blocked: YES

SPECIFICATION_NOT_READY