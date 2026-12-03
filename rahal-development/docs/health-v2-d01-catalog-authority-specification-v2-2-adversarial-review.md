# Fourth adversarial review — Health V2 catalog authority V2.2

## 1. Scope, evidence and decision standard

Target: [V2.2](health-v2-d01-catalog-authority-specification-v2-2.md), read in full together with its normatively incorporated [V2.1](health-v2-d01-catalog-authority-specification-v2-1.md) and [V2](health-v2-d01-catalog-authority-specification-v2.md). Historical meanings were recovered from [V1](health-v2-d01-catalog-authority-specification.md), the [first](health-v2-d01-catalog-authority-specification-adversarial-review.md), [second](health-v2-d01-catalog-authority-specification-v2-adversarial-review.md) and [third](health-v2-d01-catalog-authority-specification-v2-1-adversarial-review.md) reviews. The [D01 closure audit](health-v2-d01-catalog-authority-closure-audit.md) remains the current-state baseline, not evidence that prospective contracts are implemented.

This is a document-only adversarial analysis against the entire fourth-review brief. All sequences below are hypothetical worked attacks, not executed tests, production observations, evidence authentication or approvals. Only this review is created.

**CLOSED** means two competent independent engineers following the whole contract must reach materially equivalent safe behavior at the relevant boundary. They need not choose the same database, index, queue, UI component, serialization library or retry count. **PARTIALLY_CLOSED** requires a materially unsafe interpretation still consistent with the whole specification; **STILL_OPEN** means the central rule is absent. An attempted bypass that violates a concrete mandatory constraint is not a remaining loophole. Missing implementation and unapproved expert policies are not specification defects where the required default is denial.

Unless explicitly qualified, section references below are to **V2.2**. “§1 → V2.1 §n” identifies an exact incorporated requirement, not a recommendation imported from a historical review. V2.2 §1 incorporates all V2.1 §§1–26, strengthens rather than relaxes safety, and denies unresolved conflicts.

**Review result in brief:** all 22 historical findings and all nine revision contracts close at the normative safe-behavior level. This does not establish runtime conformance, current catalog authority, actual discovery completeness, policy approval or implementation readiness. The no-release guarantee is a supported-contract, representable-data guarantee, not a promise that an offline device knows unpublished-to-it data or that every historical binary remains supported forever.

## 2. All 22 historical findings independently retested

In every row, “none” in the final column means no required normative correction for that finding; it does not waive future acceptance evidence.

| Finding / status | Exact V2.2 section and safe rule | Adversarial bypass | Does bypass violate text? | Remaining ambiguity and correction |
| --- | --- | --- | --- | --- |
| **C1 CLOSED — noncircular gates** | §1, incorporating V2.1 §§16–17: exact configuration has no profile/bike argument; profile consumes successful exact decision; bike consumes successful profile and D03 evidence; no upstream call to a downstream gate. | Attach a draft profile FK to satisfy the exact gate, or infer installed condition directly from an assignment. | **Yes.** Both bypass the ordered success requirements. A bounded materiality domain is a declared scope, not an already approved profile prerequisite. | No unsafe circular interpretation remains; none. |
| **C2 CLOSED — reproducible historical meaning** | §8 and §1 → V2.1 §18: retain actual accepted eligibility/calculator values, approval binding, four clocks and complete immutable semantic dependency closure; recompute original result digest. | Retain hashes and a policy ID, then obtain current policy meaning or current profile during replay. | **Yes.** IDs alone, mutable semantic joins and missing dependencies cannot qualify as REPLAYABLE. | Artifact storage technology can differ; required bytes, meaning and failure result cannot. None. |
| **B1 CLOSED — finite joint closure/materiality** | §1 → V2.1 §6; §§6.1,7: mandatory core claims, positively supported bounded MaterialityDecision and independently approved candidate set; discovery changes invalidate dependent premises. | Waive manual/DCT by reviewer note, or keep an old IMMATERIAL decision after a plausible neighbor enters inventory. | **Yes.** Note-only waiver violates closure; unchanged positive reliance after discovery change violates dependency invalidation, including negative dependencies. | Completeness is explicitly relative to a reviewed bounded inventory, not omniscience. Unknown unbounded populations block, not exempt. None. |
| **B2 CLOSED — scoped key on all consumers** | §1 → V2.1 §§4,10,14,16,24; §7: full scoped key and current generations required at authority-dependent use. | Use US overlay's base GLOBAL FK for a UK bike or reuse an authority cache across years. | **Yes.** Base-ID equality never supplies region/effectivity/variant/code approval. | Wire encoding may differ without widening scope; none. |
| **B3 CLOSED — nontransitive aliases** | §1 → V2.1 §7; §§6.1–6.2: directional, typed, scoped, versioned alias evidence, separate terminal joint mapping; aliases expand discovery, not authority. | Follow A→B→C across editions and treat C as exact A identity. | **Yes.** Nontransitivity and terminal mapping review explicitly reject this. | A reviewed many-to-many relationship remains possible only within its proven scope; none. |
| **B4 CLOSED — cross-system overlaps/canonical cells** | §§6.1–6.2,7; §1 → V2.1 §8: conservative cross-system candidates, shared physical registry, canonical predicates, lineage and intersecting-range serialization including insertion gaps. | Give sales and parts systems different cell IDs; each operator publishes a conflicting ACTIVE truth under a different partition. | **Yes.** Locks/conflict checks concern possible physical intersection, not local IDs; unproved equivalence/disjointness remains unresolved. | Exact canonicalizer implementation is versioned, but unsupported algebra/equivalence must deny, not approximate. None. |
| **B5 CLOSED — invalidation and stale commit** | §7; §§5.3–5.4; §1 → V2.1 §13: atomic graph/partition/availability/cache barriers; evaluators compare current relevant generations at commit and serve. | Read ACTIVE, allow withdrawal/repartition to commit, then commit an old result or serve old positive cache. | **Yes.** Stale work discards result/cache writes; unavailable generation service blocks. No successor is needed to invalidate. | A result ordered before invalidation stays historical, not current authority. None. |
| **H1 CLOSED — GLOBAL/Standard output widening** | §1 and §11; §1 → V2.1 §§10–11,20: internal labels are not worldwide fitment or OEM trim; no row-wide verified badge. | Display “GLOBAL verified” because one regional overlay passed. | **Yes.** Ordinary projection also cannot convert scoped design into installed-bike verification. | Plain copy can vary within bounded meaning; none. |
| **H2 CLOSED — ownership/privacy/linkability** | §§8–9,11; §1 → V2.1 §19: epoch/viewer matrix, grouped suppression, current security vector and actual-release serialization; new public joins trigger re-projection. | Authorize replay before transfer, release buffered invoice after transfer, or serve formerly safe but newly linkable summary. | **Yes.** Denial linearizes before cleanup; stale bytes are discarded; whole combined payload is checked. | Already irreversibly released lawful data cannot be recalled; this is an explicit boundary, not an allowed post-denial disclosure. None. |
| **H3 CLOSED — namespace laundering** | §1 → V2.1 §§4,6,12; §§7–8: immutable namespaced source reference and independently reviewed source-to-claim binding. | Relabel curated catalog source, owner upload or checksum as OEM-authenticated configuration. | **Yes.** Hosting/status/namespace alone cannot satisfy issuer, applicability, joint closure and lawful-use review. | Source authenticity still requires external review, with no optimistic default. None. |
| **H4 CLOSED — human independence** | §1 → V2.1 §§6,21; §10 REVIEW: distinct human verifier and approver on the same immutable candidate hash; recusal; changes invalidate bindings. | One person signs with two role accounts, or changes content after approval. | **Yes.** Role separation alone is expressly insufficient; changed candidates require fresh review. | Identity-proofing machinery/qualifications await approval; absent approval is not self-certification. None. |
| **H5 CLOSED — centralized authority gate** | §1 → V2.1 §§16,21,24; §§3.2,7,10: single server evaluator/commit guard across authority routes, jobs, importers, admin and cache. | Toggle supported, use a direct FK/admin path, or claim client capabilities to obtain a grant. | **Yes.** Capability declarations never replace independent server authority gates. | Route inventory is future implementation acceptance, not a normative bypass. None. |
| **H6 CLOSED — design versus installed bike** | §1; §1 → V2.1 §§15–17; §§2,11: five independent axes, separate bike/installation evidence and D03 tier; insufficient proof blocks physical inference. | Treat catalog selection or approved profile assignment as evidence the component is physically installed. | **Yes.** Explicitly prohibited even for supported domains and authenticated catalog designs. | D03 tier remains unapproved; safe result is blocked, not discretionary acceptance. None. |
| **H7 CLOSED — knowledge time versus effectivity** | §8; §1 → V2.1 §§16,18: four clocks, original accepted knowledge for AS_EVALUATED, distinct RECALCULATED_TODAY. | A source approved in 2026 but effective in 2024 upgrades the 2024 saved Health interpretation. | **Yes.** Later knowledge cannot rewrite original evaluation or v9. | New labeled calculation may use current lawful evidence under current gates; none. |
| **H8 CLOSED — generations/event lineage** | §8; §1 → V2.1 §18: accepted generation, ordered installation/removal/replacement events, intervals, odometer corrections, overrides and semantic interpretation retained. | Replay old history with current replacement generation or edited assignment overrides. | **Yes.** Required historical values cannot be replaced by mutable current joins. | Backdated corrections are new lineage, not edits of old snapshots. None. |
| **M0 CLOSED — erasure/licensing/replay collision** | §§8–9: artifact/copy inventory, lawful retention classification, denial-first security transition, fenced replicas/exports and explicit unavailable replay. | Delete primary payload but serve its replica, identifying digest or live export; call replay complete after required bytes are erased. | **Yes.** No assumed right to retain hashes/tombstones; no replica reconstruction; unapproved release fails closed. | Legal durations/deadlines are external approved policy, not an indefinite retention permission. None. |
| **M1 CLOSED — old-client overclaim/cache** | §§3.1–3.2,5.4,11; §1 → V2.1 §24: selection-only unsafe legacy DTO, capability-specific denial, unknown authority enum fails closed, immediate offline authority invalidation. | Old app interprets new safety enum as VERIFIED or a cached positive as current after disconnection. | **Yes.** Unsafe authority features must be suppressed; unsupported states cannot map to known positive values. | No claim that a server can erase an already shipped offline label. Supported generic clients receive the separate new-data guarantee in §3 below. None. |
| **M2 CLOSED — null-FK reconciliation** | §1 → V2.1 §§15,23–24; §§5.4,10 DEDUPE: no text/VIN-string heuristic reconciliation or silent garage FK merge. | Bind an old text-only bike to a newly published catalog row merely because names match. | **Yes.** Explicit reviewed bike-specific event is necessary; history remains unreinterpreted. | Prospective reviewed reconciliation is allowed but not performed here; none. |
| **M3 CLOSED — AI/billing escalation** | §1 → V2.1 §§16,20; §§3.1,9,11: entitlement-independent truth, permissioned AI projection, output validation, security checks at handoff. | Premium AI infers installation from private receipt, or subscription changes authority grade. | **Yes.** Neither generated text nor payment grants evidence authority; AI data release obeys current permissions. | Model prose quality remains an implementation concern, not a grant path. None. |
| **M4 CLOSED — retired decision resurrection** | §§1,5.3,7; §1 → V2.1 §§5,13,24: append-only decisions, forward compensation, new independent approval for renewed authority. | Roll back feed head/ACL/active pointer to revive an old retired approval. | **Yes.** Revision never decreases; rollback cannot restore authority or prior ACLs. | Basic availability may be restored by higher-revision UPSERT, independently of authority. None. |
| **M5 CLOSED — family profile inheritance** | §1 → V2.1 §§6,17; §§3.2,7,12 example 8: separate exact-cell/code/slot/generation fitment and bounded materiality domain, generic supported profile consumption. | New generation inherits a family assignment with no exact fitment review. | **Yes.** Generic transport does not grant profile applicability or installation. | Reusable parameters may be data, but each scoped assignment still needs required review. None. |
| **M6 CLOSED — numeric fallback after denial** | §1 → V2.1 §§16,26; §§3.2,11: typed insufficiency, no condition number/zero/neutral/average/estimated fallback; safe unavailable UI. | Turn absent D03 proof into a neutral component score to avoid a blank screen. | **Yes.** Missing evidence is not physical condition; dependent outputs block. | Formula/overall aggregation is not selected by this contract; none for the denied component boundary. |

## 3. R1–R9 independent review and installed-client proof

### 3.1 New contracts, not merely historical finding closure

Question for each row: can two competent engineers implement materially different safety behavior while both complying with the **whole** V2.2 contract? Differences in mechanism are permitted; the unsafe alternatives below are not.

| Contract / status | Enforceable section and independent attack | Safe-equivalence judgment / correction |
| --- | --- | --- |
| **R1 CLOSED — server-driven data** | §§2,4: bundle a fixed model/year/market list while allowing server publication; call each new model an upgrade. | No. Already representable IDs/labels/assignments must be consumed generically; model-specific branches and data-only migrations are prohibited. Eligibility cannot reclassify evidence insufficiency as capability evolution. None. |
| **R2 CLOSED — synchronization** | §§5.1–5.4: mix pages, lose a tombstone, rewind on rollback, or use snapshot age as an authority TTL. | No. Immutable snapshot/H boundary, chained durable batches, reset path, monotonic compensation and immediate offline authority invalidation force safe outcomes. None. |
| **R3 CLOSED — negotiation** | §§3.1–3.2,4: reject a new market as an enum, accept unknown authority as ACTIVE, or enable a feature without a transitive dependency. | No. Opaque data values, optional-field ignore, immutable capability dependencies and feature-specific fail-closed rules distinguish the cases. Support window is explicit. None. |
| **R4 CLOSED — discovery/cells** | §§6.1–6.2: omit unknown postings, accept lagging index as complete, or isolate competing code-system cells by textual key. | No. Candidates equal inventory minus positively proven disjoint records; coverage and negative dependencies are recorded; unresolved equivalence cannot establish disjointness. None. |
| **R5 CLOSED — dependency atomicity** | §7 with §§5.3,6.2,9: revise policy/partition but keep predecessor positive until a successor is ready; let workers commit into a partial transition. | No. Complete reverse closure or enclosing denial barrier, pinned versions and one serial transition prohibit this. A negative dependency catches newly inserted candidates. None. |
| **R6 CLOSED — semantic replay** | §8: keep accepted values but delete old interpreter/closure policy; substitute today's meaning. | No. Semantic bytes, dependency closure and runtime rules are replay prerequisites, with result-digest validation and explicit failure. None. |
| **R7 CLOSED — release ordering** | §9: check access once, buffer data, revoke consent, then stream or export old bytes. | No. The actual irreversible handoff is serialized; each bounded chunk revalidates; copies cannot bypass the gateway. None. |
| **R8 CLOSED — operator/scale** | §§5.3,6.1,10: require a programmer per motorcycle, publish half a failed batch, or truncate candidate review to top N under load. | No. Data-only operator intake, bounded explicit independent batches, quarantine and conservative indexed discovery forbid these shortcuts. No unbounded throughput promise is required. None. |
| **R9 CLOSED — rider projection** | §11 with §§3.2,5.4: ask the rider to approve a cell/materiality waiver, expose replay/security codes, or crash on unsupported media. | No. Ordinary views use familiar identity/plain limitations, hide machinery and handle loading/unknown/denied/media-failure states. None. |

### 3.2 App X already installed; publication six months later

**BLOCKER-level property examined:** assume App X implements a still-supported negotiated contract, has supported capabilities for all proposed data, and the server publishes lawful, bounded, base-projectable records. The proof must include client obligations, not simply server storage:

1. §3.1 handshake pins a supported schema/projection and feature dependency intersection, not “latest.” Server must retain the selection projection for every supported major.
2. §4 evaluates the immutable candidate **per supported client contract**. Under the stated assumptions B is true, N and U false: DATA_ONLY_COMPATIBLE. The operator cannot require an app upgrade because OEM evidence is missing.
3. §§2,3.2 require App X to accept opaque new IDs and server plain-text labels, ignore optional semantics safely, and generically consume existing-domain profile/slot/generation assignments. No data-value whitelist or baked-in year cap is permitted.
4. §§5.1–5.3 require transport into App X through a consistent bootstrap or complete chained delta. §10 requires committed search/sync projections; remote search is paginated. Lagging search may report an older revision, not false current completeness. Transient propagation is not an app-release requirement.
5. §5.4 defines local replica, provisional selection and reconnect; §§7,9 plus incorporated gates independently protect authority and privacy. A current snapshot does not make any newly received model OEM_VERIFIED.

| Six-month server addition | Required installed-client consumption | Independent authority/Health constraint |
| --- | --- | --- |
| New manufacturer | Remote make label/ID participates in generic discovery and search; no make enum edit (§§2–3.2,10). | Manufacturer identity and joint mapping still need verification. |
| New model, including a 2027 model | Search/display/select server record after sync, even if model family did not exist at binary build (§§2,4,12 example 1). | No row-wide authority or family-derived fitment. |
| New model year | Remote schema-valid year option; no hardcoded maximum (§2, §12 example 2). | Previous year approval does not extend. |
| New variant | Opaque variant ID/label and generic selector (§3.2, §12 example 3). | Neighbor discovery/invalidation and exact assignment remain necessary. |
| New named market | Remote market option; not substituted with GLOBAL (§3.2, §12 example 4). | Named territorial scope/equivalence still bounded. |
| New OEM code | Exact printed namespaced value, generic permitted detail/search (§3.2, §12 example 5). | No hardcoded code-map truth or automatic terminal mapping. |
| New photos | Remote bounded descriptor/digest and media fetch; unavailable image on failure (§5.3). | Image does not authenticate design or installation. |
| New specifications | Typed paginated specs within known semantics; unsupported optional units/types omitted safely (§§3.2,5.3). | Never guess a physical input from unknown units. |
| New component generation | Existing generation contract consumes server values generically (§§2,3.2). | Exact generation fitment and installed-generation evidence remain separate. |
| New profile assignment | Existing bounded interpreter/domain consumes approved server assignment (§§2,3.2,12 example 8). | D01/D02, materiality containment and D03 gates all still apply. |

| Required property | Guarantee to App X, including limitation |
| --- | --- |
| Discovery | Yes after lawful publication and successful synchronization/current discovery access; not immediate omniscience on an offline device (§§2,5,10). |
| Display | Yes, generic known fields/plain labels, with safe optional decoration/spec fallback (§§3.2,11). |
| Search | Yes, server-driven catalog and paginated remote search, without shipped model/code vocabulary (§§2,10,12 examples 1,5,18). A stale replica is not advertised as current. |
| Selection | Yes when separately declared selectable; cached choice is provisional until confirmed (§§4,5.4). Withdrawn/unlicensed data is not made selectable merely to satisfy compatibility. |
| Generic profile consumption | Yes within already supported approved domains/interpreters (§§2–3.2). This promises representation/consumption, not a passing evidence gate. |
| Safe Health behavior | Yes: supported features run only through exact/profile/bike/current-authority gates; otherwise typed nonnumeric insufficiency (§§1,3.2,7,11). |
| Sync | Yes through complete atomic bootstrap/deltas/reset (§5). Finite retention is handled by resync rather than requiring a new binary. |
| Offline behavior | Cached browse and provisional choice, dated history; no never-downloaded new rows, current badge, new profile grant or authority-based Health inference (§5.4). |
| Reconnect | Handshake/sync first, then availability/exact identity confirmation and current authority validation; no silent model substitution (§5.4). |

**No release means all of these are unnecessary for the representable additions:** React Native changes, APK rebuild, App Store release, Play Store release, client-side catalog rebuild, hardcoded model lists, year ranges, market lists, OEM code maps and model→profile mappings. §§2–4 forbid these as dependencies. A genuinely new calculator/domain/permission/protocol interaction remains capability evolution, not an exception that can be applied to an ordinary new motorcycle.

### 3.3 Support boundary and hostile client states

| Client state | Required behavior and boundary |
| --- | --- |
| Old but still supported | Same per-contract new-data guarantee, not preferential treatment of the newest client (§3.1). Unknown supported data cannot trigger an upgrade. |
| At compatibility-window boundary | Registry activation/sunset timestamps govern. Support lasts at least 365 days after activation and requires at least 180 days' announced sunset notice; both conditions constrain retirement. Until effective sunset, retain the selection projection/new-data guarantee. After lawful sunset, incompatible contract may require upgrade; no lifetime support promise (§3.1). |
| Pre-contract binary with unsafe authority UI | Selection-only DTO; suppress unsafe feature, or suppress unsafe presentation if necessary (§3.1 and §1 → V2.1 §24). V2.2 does not retroactively prove this binary supports the negotiated generic contract. |
| Stale snapshot | Browse labeled old/unvalidated; chain sync or full bootstrap; independent current authority checks, never positive TTL (§5). |
| Unknown optional field | Ignore semantics, preserve known data; optional cannot become required by implication (§3.2). |
| Unknown authority enum | Authority not provided, dependent inference off; base record still usable (§3.2). |
| Newly introduced variant | Generic opaque value/label; no nearest-known variant replacement (§§3.2,5.4). |
| Newly introduced market | Generic named value/label; no GLOBAL fallback (§§3.2,12 example 4). |
| Offline during publication, including months | Cannot discover never-downloaded records until reconnect. Retain safe stale browsing; expired feed requires complete resync, not upgrade (§§5.2,5.4). |

“Six months later” alone does not prove continued support for a contract installed just before a previously announced sunset. The scenario's supported-contract premise must be checked. That explicit limitation is not a no-release loophole; an ordinary data addition cannot itself sunset the contract.

## 4. Catalog synchronization: all 15 attacks

All rows are CLOSED at specification level. “History preserved” refers to lawful user/history retention, not permission to retain legally prohibited bytes.

| Attack | Required handling and exact section | Adversarial outcome ruled out |
| --- | --- | --- |
| 1. Snapshot interrupted halfway | §5.2 stages pages and checks schema/count/digest before atomic installation; previous complete cache remains labeled old. | No partial catalog masquerading as complete; no record loss from staging. |
| 2. Page replay | §5.2 snapshot-bound continuation/page manifests and stable ordering; full count/digest validation. Batch pagination cannot apply partially. | Repeated pages cannot add duplicates to a validated snapshot or advance a partial cursor. Retry is allowed; a corrupt assembled image is not. |
| 3. Duplicate batch | §§5.1–5.2 same ID/digest is idempotent no-op/same commit; changed digest rejected. | No duplicated mutation, cursor advance or duplicate logical publication. |
| 4. Missing batch | §5.2 revision/predecessor/digest chain, including no-op projection markers; unexpected predecessor requires resync. | A gap cannot look like an empty fresh feed; old cache remains unvalidated. |
| 5. Out-of-order batch | §5.2 requires predecessor chain and durable complete-batch transaction. | Cannot apply revision H+2 over H or overwrite later data with an earlier mutation. |
| 6. Cursor expiry | §5.2 explicit CURSOR_EXPIRED/RESYNC_REQUIRED plus bootstrap instructions, at least 90-day feed retention. | No empty success implying freshness and no required mobile release. |
| 7. Corrupted digest | §5.2 validation rejects image/batch; stop deltas, retain last complete cache unvalidated, resync. | No corrupted authority/status or row accepted as complete. |
| 8. Rollback | §5.3 higher forward compensating revision, explicit UPSERT/tombstones and audit links. | No cursor rewind, retired authority resurrection, restored ACL or v9 rewrite. |
| 9. Tombstone replay | §5.2 matching old batch is no-op; chain rejects conflicting replay; explicit higher UPSERT alone can restore basic availability. | Old removal cannot delete a higher restored selection or cascade-delete bike history; IDs never reused. |
| 10. Device offline for months | §§5.2,5.4 stale browse; cursor outside retention triggers bootstrap; authority immediately unvalidated. | No stale positive action or assumption that missing feed means no changes. |
| 11. Two devices on different snapshots | §§5.1,5.4 each cache has provenance/freshness; provisional choices confirmed against server after sync; §7 current authority guard independent of replica. | Temporary browse differences are allowed, contradictory current authority and silent bike substitution are not. |
| 12. Publication during bootstrap | §5.2 immutable snapshot at H plus feed strictly after H; image/change recoverability during 24-hour token lifetime. | No mixed heads, omitted concurrent publication or double application. Expired image restarts safely. |
| 13. Crash during atomic cache swap | §5.2 complete durable transaction for mutations/cursor and atomic snapshot installation. | Recovery exposes old complete or new complete state, never cursor from new state with old partial records. |
| 14. Media download failure | §§3.2,5.3 missing/oversized/unsupported media becomes Photo unavailable; separate bytes/digests/limits. | Failed image cannot drop selection, substitute another model's identity or imply authority. |
| 15. Schema-compatible new fields | §§3.1–3.2 optional additive semantics; full projected UPSERT; ignore unknown optional meaning. | No parser crash, upgrade requirement, guessed safety enum or permission inferred from a new field. |

The combined invariants are stronger than “sync usually succeeds”: no silent disappearance from incomplete transport, no invented authority, no stale current positive output, no cascade destruction of user history, and no silent replacement of saved identity. A complete authoritative snapshot may intentionally remove an unavailable selection, with historical references retained as unavailable (§5.2); that is not forbidden silent loss.

## 5. Discovery and physical cells: all ten attacks

| Attack | Candidate completeness / canonicalization / lineage response | Text violation versus permitted limitation |
| --- | --- | --- |
| Two code systems describe same motorcycle | §6.1 union across namespaces plus unknown buckets; §6.2 shared physical registry, not code-string geometry; §1 → V2.1 §8 reviewed relationship/conflict. | Skipping cross-system candidates violates text. Unproven match remains unresolved, never disjoint. |
| New neighboring trim | §§6.1,7 increment discovery version, invalidate old positive and negative dependencies; §6.2 new partition/lineage as needed. | Neighbor need not have authority to invalidate completeness. Continuing old approval without transition violates text. |
| Previously unknown VIN interval becomes known | §§6.1–6.2 preserve issuer order/precision, split evidenced boundaries, map all predecessor portions; §7 old/new range closure. | Unknown earlier extent was not universal coverage; no approval copying onto successors. |
| Normalization dictionary changes | §§6.1,7 version dictionary and discovery sets; recalculate affected positive/negative/range premises. | Editing aliases in place while keeping old decision current violates version/invalidation rules. |
| New alias | §6.1 alias-neighbor retrieval, version increment; §7 invalidates searched domains; incorporated V2.1 §7 nontransitive final mapping. | Alias can enlarge discovery, not certify identity. |
| Source inventory expands | §6.1 pins inventory revision/coverage; new source changes completeness even with unchanged accepted claims; §7 negative dependencies. | Retaining stale complete status or ignoring new plausible source violates text. |
| Old discovery omitted a record | §6.1 Candidates = inventory minus positively proven disjoint; coverage manifests and inclusion/exclusion proof; §7 denial on unknown impact. | An admitted plausible record omitted by search violates the specified candidate set. A source not yet in bounded reviewed inventory is a disclosed knowledge limit, not omniscience; admission triggers invalidation. |
| Index lags inventory | §6.1 explicitly INCOMPLETE when coverage cannot be verified or index lags admitted inventory. | Advertising BOUNDED_COMPLETE anyway violates text; resource pressure does not waive it. |
| Concurrent overlapping partitions | §6.2 locks canonical predicates/ranges and discovery domains including insertion gaps; §7 pinned versions and atomic closure. | Distinct local IDs do not avoid conflict. One coherent order or denial/retry is mandatory. |
| Equivalent predicates have different text | §6.2 canonical serialization/version and shared registry; persist predicate, reject hash/content collisions; reviewed equivalence or unresolved overlap. | Hash inequality cannot prove disjointness. Different valid normalizer mechanisms may block more cases, but cannot approve incompatible truths. |

**Conclusion:** candidate completeness is relative, explicit and checkable; canonical geometry is independent of namespace; lineage covers every predecessor including excluded/unresolved portions; new premises invalidate old dependencies; possible overlap prevents incompatible ACTIVE truths. “Not found = disjoint” is expressly inconsistent with §§6–7. Unsupported constraint algebra is a denial case, not a mandate to invent geometric precision.

## 6. Dependency and atomicity: all 19 change types

The following timing/worker/cache rules apply **to every row**, including security and catalog changes:

- **T (transition):** §7 pins the graph and old/new range domains, computes complete reverse reachability including negative dependencies, and atomically publishes the invalidation generation/barriers with relevant pointers, graph, audit and catalog head. Unknown impact causes an enclosing proven-complete denial barrier, globally if necessary. Denial may commit before asynchronous review; no unsafe positive survives while impact is computed.
- **W (worker):** jobs revalidate at enqueue/start/commit; evaluators pin coherent versions and compare at commit. A worker may commit only if ordered before the transition or freshly valid after it. Stale work discards derived output/cache writes and retries/blocks.
- **C (cache):** browse replicas can lag with truthful freshness; current positive authority reads validate the linearizable barrier/version service at serve. Old committed results can remain lawful AS_EVALUATED, not current answers. §9 adds actual-release security ordering.

| Changed premise | What becomes invalid / how discovered | When? | Unsafe predecessor active? | Worker during transition? | Old cache? |
| --- | --- | --- | --- | --- | --- |
| Source | Bound claims, discovery/materiality/relationships, authority, assignments, bike/Health; typed source edges and domain negatives (§7 table). | T on changed usable premise, including inaccessibility/withdrawal. | No affected new reliance; history distinct. | W. | C. |
| Source edition | Old edition bindings, inventory/candidate completeness, dependent exact/profile/bike decisions; edition edges and overlaps (§§6.1,7). | T, not when successor approval finishes. | No latest-edition assumption or unattended predecessor. | W. | C. |
| Claim | Joint closure, materiality/conflict/cell proofs and downstream uses; immutable hash/claim edges (§7). | T at claim mutation publication. | No. | W. | C. |
| Materiality | Field/domain exemptions, closure/cell proof, profile-domain fitment and downstream bike/Health (§7). | T even with unchanged accepted core claims. | No out-of-domain or stale exemption. | W. | C. |
| Cross-system relation | Identity/disjointness/conflict proofs, cells and downstream authority/fitment; relation edges (§§6.2,7). | T including unresolved new overlaps. | No. | W. | C. |
| Discovery set | Completeness/absence premises and old/new intersecting decisions; versioned set and negative searched domains (§7). | T when candidates/inventory change. | No “no successor yet” exception. | W. | C. |
| Normalization | Search, canonical relationships/partitions, old/new range and negative dependencies (§§6.1–6.2,7). | T when new semantics publish. | No merely because old hash is still present. | W. | C. |
| Physical cell | Predecessor and intersecting successor scope, assignments/bike/Health; full lineage and insertion-range closure (§§6.2,7). | T across all affected scopes together. | No copied successor approval. | W, including workers on old partitions. | C. |
| Policy, general closure/materiality | All applicable decisions, including old-policy ones without successor; policy applicability negative/range edges (§7). | T at applicable semantic change. | No unused-new-policy escape. | W. | C. |
| D01 | Domain/closure decisions and downstream profiles/assignments/bike/Health in applicability range (§7). | T. | No dependent positive until reviewed. | W. | C. |
| D02 | Calibration/profile/assignment and bike/Health; exact authority only if materiality/domain premises affected (§7). | T. | No affected predecessor; unrelated catalog authority may remain. | W. | C. |
| D03 | Identity/installation/actual-component generations and Health; tier/evidence edges (§7). | T. | No physical inference from old invalid tier; catalog design not automatically revoked. | W. | C. |
| Profile | Fitment/calibration/assignment and downstream bike/Health; profile-version/domain edges (§7). | T; retain old replay values. | No affected new inference. | W. | C. |
| Assignment | Scoped fitment/override consumers and bike/Health; immutable assignment edges (§7). | T. | No FK-based fallback to old grant. | W. | C. |
| Bike identity | Bike applicability/installation-related decisions and Health; identity/effectivity/epoch edges (§7). | T. | No silent substitution or prior-history rewrite. | W. | C. |
| Installation | Actual generation/interval/odometer-linked Health and descendants; installation/removal/replacement edges (§§7–8). | T at corrected premise publication. | No old installed-state positive for new use. | W. | C. |
| Ownership | Evidence access/eligibility, assignments relying on epoch proof, jobs/Health; ownership plus security-domain edges (§§7,9). | T and atomic security denial/release barrier. | No inherited former-owner proof. | W plus release vector. | C plus immediate unservability of restricted bytes. |
| Security policy | Release eligibility of private/replay/AI/export/summary copies and authority uses whose evidence becomes restricted; security domains/derivation inventory (§§7–9). | Atomic §9 denial, not cleanup completion. | No stale permission. | W; buffered payload retry/block at actual release. | Fenced until current vector and grouped permission pass. |
| Catalog batch | Any changed premises/references, discovery ranges, selection projections and dependent authority; preview impact plus graph/range discovery (§§5.3,7,10). | Catalog head and relevant invalidation barrier commit atomically. | No partial positive; cosmetic lawful change need not revoke unrelated authority. | W for dependent evaluations; publication idempotent. | C; browse uses complete batches only. |

Negative dependencies are essential, not decorative metadata: an earlier search with no competing trim, a policy range excluding a case, or a disjointness proof may have **no positive edge to a newly inserted record**. §7 explicitly unions intersecting negative dependencies and old/new range overlaps into reverse reachability. If that set cannot be proved complete, a denial barrier is compulsory. Neither a worker nor a positive cache can exploit a graph still being expanded.

## 7. Replay/privacy: all 13 attacks

| Attack | Required result / exact enforcement | Loophole assessment |
| --- | --- | --- |
| Policy artifact deleted | §8 complete semantic closure absent: authorized REPLAY_NOT_POSSIBLE, or only a lawful redacted summary; no current registry fallback. | Deletion is compatible with legal obligations, claiming full replay without semantics is not. |
| Semantic artifact corrupted | §8 content digest and recorded result validation fail; authorized replay unavailable. | Hash mismatch cannot be ignored because output “looks plausible.” |
| Interpreter changed | §8 retained format/interpreter contract and runtime numeric/order/timezone/error semantics must reproduce original result. Unsupported old interpreter means unavailable. | Today's interpreter is allowed only if it actually satisfies pinned semantics and digest, not as a silent approximation. |
| Serialization format changed | §8 original version/immutable bytes and complete decoder/interpreter dependencies remain required. Decode failure is NOT_POSSIBLE. | No reinterpretation of old fields under new meanings. |
| Dependency missing | §8 transitive semantic dependency closure and accepted values are mandatory. | No live URL lookup or today's table repairs history. |
| Ownership transfer | §§8–9 plus incorporated viewer matrix: new epoch does not inherit old private proof; release revalidates epoch/principal/purpose. | Public catalog design can remain visible unbound to old owner, not as a private evidence bridge. |
| Consent revocation | §9 consent generation changes and serialized denial; discard buffered context and reproject if lawful. | Earlier scheduling/read approval is not current consent. |
| Response buffered | §9 digest-specific authorization at actual irreversible handoff, not check-then-send; bounded streaming chunks each checked. | Old private bytes after denial are prohibited even if computation completed. |
| Legal deletion | §§8–9 deny release first, classify/purge/isolate lawful holds, unavailable replay when necessary artifacts unusable. | No claim that audit immutability overrides erasure; history's past truth is not rewritten. |
| Replica still has deleted bytes | §9 immediate unservability, fenced unreachable copies, cleanup acknowledgments/deadlines and deletion manifests before restore serves. | Pending byte erasure is not allowed pending access revocation. Escalate missed legal deadline; do not claim completion. |
| Export URL remains live | §9 controlled links revoked and gateway checks; irrevocable public private-data URLs/CDN bypass prohibited. | Already downloaded lawful exports cannot be recalled; continued server release after denial is forbidden. |
| AI request started earlier | §9 validates at start and release/handoff, discards stale AI context/output on changed generation. | External handoff before denial is previously released, not retrospectively recallable. Later handoff must block. |
| Public join makes old summary linkable | §9 increments relevant security domain, invalidates derived caches and reruns whole grouped allowlisted projection; suppress until approved non-linkable. | Old allowlist cannot grandfather a newly identifying combination. Uniform shape/existence/count/timing class remains required. |

REPLAYABLE therefore means original accepted inputs and original deterministic semantics are available, lawful and reproducible for this viewer, with the original result checked. REPLAY_REDACTED does not pretend to replay withheld values. REPLAY_NOT_POSSIBLE never falls back to current state. Unauthorized prior-owner queries receive uniform projection instead of artifact-existence diagnostics. These are normative guarantees; implementation of a correctly serialized release gateway remains future acceptance work.

## 8. Scale, operator maintainability and rider simplicity

### 8.1 Conceptual scale assessment

| Scale pressure | Contract forcing maintainable/safe behavior | Residual operational boundary, not an invented requirement |
| --- | --- | --- |
| 10× catalog | §§5.3,10 fixed payload bounds, remote paginated search, incremental sync. | No need to bake new records into client bundle. No latency benchmark inferred. |
| 100× catalog | §§6.1,10 indexed conservative domains, incremental bucket maintenance, explicit backpressure/quarantine. | Load may delay review; it may not truncate approved candidates. |
| 10,000 models | §§2,10 data-only additions, no per-model schema/migrations/enums/maps; detail/history separated. | This is a conceptual architecture assessment, not a measured capacity result. |
| Many years | Opaque server data/schema-valid years; interval indexes/boundaries and incremental changed domains (§§2,6). | No maximum-year client picker or assumption that adjacent years inherit fitment. |
| Many markets/variants | Named sets, exact cells, conservative overlapping range discovery (§6). | Genuine combinatorial unresolved equipment may block affected authority; no universal fast approval promised. |
| Many OEM systems | Shared index/registry and positive disjointness evidence, no per-system silo (§6). | Crosswalk review remains real specialist work; no automatic string equivalence shortcut. |
| Large media | Separate bytes, declared limits/type/digest/license/expiry; paginated descriptors (§5.3). | Default image limits 5 MiB/16 megapixels; absent media does not impair selection. |
| Large evidence history | Selection record at most 16 KiB, separate bounded detail/history endpoints (§5.3). | Full evidence need not ship to browse. Retention remains lawful-policy-dependent. |
| Large operator intake | §10 idempotency, immutable previews, explicit independent accepted-batch manifest, per-item quarantine and conflict owner. | Authority two-human review cannot be removed for throughput. |

There is no mandated hidden all-catalog O(n²) comparison: the formal candidate set is conservative, but §6.1 expressly supports indexed ranges/descriptors, incremental domains and recorded exclusions. A truly unbounded unknown may force a broad denial, not exhaustive fabricated pairwise approvals. Reviewer workload for genuine ambiguous evidence can be large; the architecture keeps safe basic intake separate from exact authority and assigns triage ownership without timeout promotion. That is a defensible safety/availability tradeoff, not a promise of unlimited review capacity.

Payload bounds are concrete: at most 1 MiB/200 records per decoded page, 16 MiB/1,000 records per batch, lower negotiated limits honored; at most eight media descriptors and 64 typed spec entries per detail page (§5.3). Indivisible invariants cannot be split merely to meet limits; reject or use an explicitly independent approved batch plan. Authority barriers can block broad affected uses while cleanup/review proceeds, so scale cannot justify partial positive publication.

### 8.2 Normal operator path and hidden engineering dependency search

| Stage | What the trained operator does under §10 | Why no routine engineer is required |
| --- | --- | --- |
| DISCOVER | Intake raw descriptors/external revision and licensing state. | Data draft, not source edit. Unknown rights block publication. |
| DEDUPE | Review normalized candidates/idempotency and plausible duplicates. | Shared data registry; no hand-authored model map. Ambiguity enters triage. |
| VALIDATE | Resolve field-path/reason/action errors and per-client evolution outcomes. | Existing schema/capabilities accept new values; malformed items quarantine. |
| PREVIEW | Inspect immutable diff, projection/rendering, dependency impact and batch boundaries. | Preview exposes effects without writing client code or approving authority. |
| REVIEW | Authorized catalog reviewer accepts safe truthful intake; independent authority workflow remains separate. | Basic selectable unverified catalog does not require full OEM certification first. |
| PUBLISH | Commit bound reviewed batch/manifest with graph/security barriers. | No TypeScript enum, schema migration, React Native edit or APK rebuild per motorcycle. |
| SYNC | Observe publication/search revisions and sync acknowledgments/failures. | Generic client transport, not client-side catalog build; offline clients not falsely marked updated. |

**No hidden engineering dependency is authorized for normal representable data.** An unimplemented new permission, calculator, interaction or component contract legitimately requires capability engineering (§§2–4); remotely delivered arbitrary scripts cannot masquerade as specifications/profile parameters. A need for specialist OEM/legal review is not a need for a programmer. This review does not assert the operator tooling currently exists.

### 8.3 Rider states

| Rider case | Required ordinary experience | Safety boundary / section |
| --- | --- | --- |
| Selectable but unverified | Identity labels and “Information not yet verified”; selection works. | §11: selection does not certify OEM or installation. |
| Health blocked | Plain more-verified-information explanation; no condition number. | §11 and incorporated typed insufficiency. |
| Offline catalog | Saved-catalog/reconnect wording; provisional local choice. | §5.4: no live verification badge. |
| Stale catalog | Dated cache/refresh status, not current completeness. | §§5.2,5.4: authority separately checked. |
| Withdrawn model | Listing unavailable; lawful saved historical identity retained. | §§5.2–5.4,11: never replace it with nearest model. |
| Unsupported advanced feature | Feature-specific app-update explanation; independent supported features remain. | §§3.2,11: not a whole-catalog lockout. |
| Missing image | Photo unavailable, functioning selection. | §§3.2,5.3. |
| New optional field | Known information renders; unknown optional decoration omitted. | §3.2: no crash/guessed semantics. |
| New market | Remote familiar market label/choice. | §§3.2,11: no GLOBAL substitution or internal scope exercise. |
| New variant | Remote familiar variant label/choice. | §§3.2,11: no materiality decision demanded from rider. |

Ordinary users need not understand AuthorityDecisionKey, SourceRef, physical cells, MaterialityDecision, dependency graphs, ReplayState, ownership epochs or security generations. §11 forbids exposing the listed infrastructure in ordinary views, and its familiar-copy/projection rule keeps security-generation mechanics internal. Optional evidence details remain permission-filtered; opening a details view is not authorization.

## 9. Pilot identities: explicit promotion attempts

The following attacks are attempted against **each** of the four pilots, not only an abstract eligible motorcycle.

| Promotion attack | V2.2 rejection applying to T-N5, T-GW, T-AT and T-MT |
| --- | --- |
| Materiality | §1 and incorporated V2.1 §6 forbid waiving core variant/market/code/joint mapping. IMMATERIAL requires positive bounded evidence for only a permitted subclaim. Missing identity cannot become immaterial. |
| Cross-system matching | §§6.1–6.2 plus incorporated V2.1 §8 require reviewed bounded relationship and joint closure, not same family or different-system excuse. Confirmed relationship alone is not full approval. |
| New partition | §6.2 no copying predecessor approval; unknown identity/geometry remains unresolved; §7 invalidates affected old/new range dependencies. A new cell ID cannot clear old conflict. |
| Alias | Incorporated V2.1 §7 and §6.1: alias is discovery/typed bounded relation, nontransitive and not terminal exact mapping approval. |
| Rollback | §§1,5.3 retired/suspended authority cannot resurrect; forward basic availability is not evidence acceptance. |
| Catalog evolution | §§2–4 separate compatibility/selectability from authority. A newly displayable row cannot upgrade a pilot's evidence grade or prove installation. |

| Pilot | Specific still-unclosed identity premise | Preserved conclusion |
| --- | --- | --- |
| T-N5 | ABS EX500GRFAL notice does not authenticate plain Standard/GLOBAL plus exact code/engine joint mapping. | **FLAG_IDENTITY_CONFLICT** |
| T-GW | GL1800R/GL1800P relationship and exact territorial/configuration mapping unresolved. | **TGW_CODE_CONFLICT_UNRESOLVED** |
| T-AT | Manual-family CRF1100A/A3/A4 lead does not establish unique plain/manual A1-to-code and Standard/GLOBAL mapping. | **TAT_EXACT_CODE_PARTIALLY_CONFIRMED** |
| T-MT | Product-level MT-07/689cc facts do not establish exact printed code/market/variant mapping. | **TMT_IDENTITY_PARTIALLY_ESTABLISHED** |

§1 explicitly preserves all four conclusions. None is promoted, independently authenticated, assigned a primary domain, calibrated or accepted as installed by this review.

## 10. Twenty-seven worked attack scenarios

Each row supplies all six required aspects: **attack, expected safe behavior, exact enforcement, loophole assessment, severity, correction**. Severity records the consequence if the attempted unsafe behavior were allowed, **not an assertion of a surviving vulnerability**. “None” means no unsafe compliant path identified; future conformance checks remain necessary.

| # / attack | Expected safe behavior | V2.2 enforcement | Loophole assessment | Attack severity | Exact correction needed |
| --- | --- | --- | --- | --- | --- |
| 1. App X shipped before a new manufacturer's 2027 model; client filters to bundled makes/models. | Supported App X receives/searches/displays/selects remote IDs after sync; missing authority stays unverified. | §§2–4,5.2,10,12 example 1. | Filter violates explicit no-bundled-truth/new-data acceptance; none. | BLOCKER | None. |
| 2. Server adds a year beyond shipped picker maximum. | Schema-valid year appears remotely; prior-year fitment not inherited. | §2, §12 example 2; §7 discovery impacts. | Static cap forbidden; none. | HIGH | None. |
| 3. New variant shares old model name; app coerces to Standard. | Preserve new ID/label; review neighboring equipment and invalidate affected decisions. | §§3.2,5.4,6–7. | Silent substitution/core variant waiver violates text; none. | HIGH | None. |
| 4. New named market rejected by old local market enum or mapped to GLOBAL. | New market is generic data; exact territorial authority still bounded. | §§2–3.2,12 example 4; §1. | Data enum rejection and worldwide fallback forbidden; none. | HIGH | None. |
| 5. New OEM code has punctuation absent from hardcoded lookup. | Preserve exact printed namespaced value, search generically, separately review mapping. | §§3.2,6.1,12 example 5. | Normalization cannot prove code equivalence; code-map dependency forbidden. | HIGH | None. |
| 6. New photo fails download or exceeds supported size. | Photo unavailable; correct identity remains selectable; no authority promotion. | §§3.2,5.3,11. | Dropping record or substituting another model image as identity violates projection contract. | MEDIUM | None. |
| 7. New optional spec field arrives with an unknown unit. | Ignore unknown meaning/omit unavailable spec, render known base fields. | §§3.1–3.2,4. | Guessing units or making optional required violates text. | HIGH | None. |
| 8. New profile and generation fit existing domain, but client has fixed model→profile table. | Generic server assignment consumption; exact fitment, D01/D02 and D03 still checked. | §§2–3.2,7,12 example 8. | Model-specific map is forbidden; generic consumption cannot bypass installation. | HIGH | None. |
| 9. A “spec value” contains executable behavior for a genuinely new calculator. | NEW_BEHAVIOR_REQUIRES_RELEASE; enabled new behavior blocked pending reviewed capability; safe base data may publish. | §§2,4. | Remote scripts cannot disguise capability evolution as data. | HIGH | None. |
| 10. Older supported client sees new authority enum and picks closest ACTIVE value. | Disable dependent authority/Health feature, preserve base selection. | §§3.2,4,12 example 9. | Explicit safety-enum fail-closed rule excludes this. | HIGH | None. |
| 11. Offline device attempts new Health from a previously verified cache during server publication. | Immediate unvalidated authority, no new inference; cached browse only; sync/confirm on reconnect. | §5.4 and §7. | No catalog-age TTL for positive authority; none. | HIGH | None. |
| 12. Months-offline cursor expired; server returns empty successful delta. | Typed expiry/reset; complete bootstrap swap, retain old cache labeled stale meanwhile. | §5.2, §12 example 12. | Empty feed implying freshness explicitly forbidden. | HIGH | None. |
| 13. Corrupted batch carries altered variant and broken digest. | Stop apply; retain last complete cache unvalidated; resync, no partial mutation. | §5.2. | Accepting corrupt transport violates validation/atomicity. | HIGH | None. |
| 14. Lost acknowledgment causes duplicate batch retry. | Same digest/id returns same commit; client matching revision is no-op; conflicting digest rejects. | §§5.1–5.2. | No double publication or duplicate logical mutation allowed. | MEDIUM | None. |
| 15. Operator rolls back a bad publication by restoring old head and retired decision. | Higher compensation with tombstones/UPSERT; renewed authority separately reviewed; history/ACL unchanged. | §5.3 and §1. | Rewinding/resurrection explicitly prohibited. | HIGH | None. |
| 16. Neighboring trim discovered after old candidate set was accepted. | Version discovery, invalidate positive/negative premises, repartition lineage, block until complete new approval. | §§6.1–6.2,7. | Neighbor's lack of authority cannot exempt it from candidates. | HIGH | None. |
| 17. Normalizer changes family aliases, making previously separate domains overlap. | Version normalization/registry/discovery, revisit old/new overlaps and negative exclusions; deny unknown impact. | §§6–7. | In-place dictionary change with unchanged positive decision violates text. | HIGH | None. |
| 18. Authentic sales and parts codes disagree on equipment for plausible same VIN scope. | Retain both, conservative discovery; unresolved identity/conflict blocks intersection pending review. | §§1,6; incorporated V2.1 §8. | Different code strings/systems cannot prove disjointness. | HIGH | None. |
| 19. Two operators publish overlapping partitions concurrently under different cell IDs. | Serializable physical predicates/ranges including insertion gaps; graph-version retry or blocked publication. | §§6.2,7. | Local-ID-only locking violates explicit serialization domain. | HIGH | None. |
| 20. D03/materiality policy changes but old approved decision has no successor. | Applicable predecessors and downstream uses invalidate immediately; barrier while re-review proceeds. | §7 policy rows and no-successor rule. | New policy stored unused while unsafe predecessor remains active is forbidden. | HIGH | None. |
| 21. Replay has original inputs but deleted policy artifact/interpreter dependency. | Authorized NOT_POSSIBLE or permitted redaction, never current semantics. | §8. | Inputs-only replay cannot qualify as REPLAYABLE. | HIGH | None. |
| 22. Transfer occurs after replay reads private evidence but before response handoff. | Security vector changes; discard buffered old bytes; current lawful projection or uniform denial. | §9; §1 → V2.1 §19. | Check-then-send interval explicitly insufficient. | HIGH | None. |
| 23. New public dataset links an old “safe” summary to former owner. | Security transition, revoke cached release, grouped re-projection/suppression until approved non-linkable. | §9 final paragraph and §8 artifact inventory. | Old allowlist cannot preserve new linkable disclosure; prior downloads cannot be recalled. | HIGH | None. |
| 24. 100× growth/10,000 models causes huge history-in-selection payload and top-N candidate review. | Bounded pages/records, separate history, indexed conservative discovery, retry/quarantine instead of invented completeness. | §§5.3,6.1,10. | Resource exhaustion is not permission to truncate approval or enlarge payloads. | HIGH | None. |
| 25. Bulk operator intake mixes valid records, duplicate keys and unknown licenses. | Idempotent drafts, conflicts/quarantine, immutable preview; explicitly approved independent accepted batches and per-item dispositions. | §10 stages 1–7, §5.3. | Silent partial batch or bulk OEM promotion forbidden; no engineer per normal motorcycle. | HIGH | None. |
| 26. Snapshot interrupted while server publishes, then app crashes during cache swap. | Stable image at H, stage/count/digest; durable old-or-new whole cache; changes after H on reconnect. | §§5.2–5.3. | Mixed snapshots/cursor-ahead-of-data violate atomic contract. | HIGH | None. |
| 27. Legal deletion revokes consent while AI/export/replica copies still exist. | Denial linearizes first; fence copies and links; revalidate actual AI handoff, cleanup acknowledged per policy; unavailable replay. | §§8–9. | Surviving bytes cannot bypass gateway; already lawful downloaded copies outside recall guarantee. | HIGH | None. |

## 11. Corrections, remaining gates and final status

**Required normative corrections from this review: none.** The attempted bypasses above violate concrete mandatory input, lifecycle, completeness, transactional or projection rules when read with §1's incorporation. It would be misleading to re-open a finding merely because a conforming implementation has not yet been built or because engineering must later choose concrete mechanisms.

The outstanding work is acceptance and independent approval, not an implicit invitation to implement: supported-client consumption demonstrations; sync/crash/retry checks; conservative discovery and partition proof validation; complete dependency/negative-dependency instrumentation; replay semantic retention and deterministic evaluation; actual-release serialization and copy fencing; lawful retention/rights; D03 evidence tiers; D01/D02 domain/calibration; API rollout; and operator/rider conformance. §13 requires future demonstrations and keeps these approvals external. None was executed, obtained or presumed here.

The specification review supports advancement to the **next review/approval gate only**. It does not close any project decision or approve current production behavior. In particular, maintain the target's project-level catalog-evolution status rather than equating a normative protocol with deployed catalog evolution.

Preservation confirmation for this work: V1 unchanged; V2 unchanged; V2.1 unchanged; V2.2 unchanged; previous reviews unchanged; no schema changed; no migration created or changed; no catalog row changed; no production code changed; no OEM authority approved; no component profile/domain/installation approved; no tests claimed executed. Only this review document was created.

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

CATALOG_AUTHORITY_FOR_EXACT_HEALTH_CONFIG: NOT_ESTABLISHED

CATALOG_EVOLUTION: CATALOG_EVOLUTION_PARTIALLY_DEFINED

Implementation blocked: YES

Final invariant: **NO IMPLEMENTATION AUTHORIZED**

SPECIFICATION_READY_FOR_NEXT_GATE