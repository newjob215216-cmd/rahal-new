# P2.12 — first mutation-guard implementation package

## Result: IMPLEMENTATION-READY for the bounded reference-backend package below

This is a design deliverable, not implemented code, executed tests, qualification, activation, or closure of P2.12. Approval of this document is not inferred. Implementation must wait for the Owner's package approval.

The first package is the isolated Node reference backend's retained Invocation/Journal/Projection mutation kernel and its tests. It is not a production Bridge, Linux Helper, Final Fence, production recovery orchestrator, mobile backend, or new public API. Those mechanisms must not be simulated and presented as real authority.

The complete live P2.12 integration is **not** declared implementation-ready by this narrower result. In particular, an unresolved entry or recovery prerequisite causes refusal or preserved uncertainty, never a permissive default. Finding 7 A/B remains unresolved. This package does not implement either policy.

## 1. Evidence and precedence

All source paths below are relative to `artifacts/rahal/lib/rawEvidence/persistence/`.

Current source:

* `sqlite.node.ts:21–41,73–79`: six-table V1 backend, not the retained V2 model.
* `sqlite.node.ts:89–120`: synchronous transactions, BEGIN IMMEDIATE for writes, ambiguous-commit quarantine, and failed-rollback connection invalidation.
* `store.ts:4–17`: synchronous transaction/read abstraction; no admitted-Invocation or physical-entry authority.
* `namespace.ts:8–40,42–50,56–119`: fixture Access authority, metadata counting, identity allocation, Session/Stream creation, Writer checks and logical recovery epochs.
* `repository.ts:47–60,62–159`: quota checks, standalone Prepare, publication, and direct Append.
* `lifecycle.ts:27–45,49–77`: registration after Adapter invocation; Close currently writes Session CLOSING and uses local totals.
* `lifecycle.ts:81–104`: current finalization checks PREPARED rows and supplied Stream accounting rather than reconstructing retained Invocation history.
* `recovery.ts:9–31,34–80`: reconciliation, logical fencing and recovery publication.

Retained documentary contracts, all under `attached_assets/`:

* `0_RAHAL_P2_12_Option_B_Part1_Accepted_Response_1793678984513.md`, §§1–4: authoritative Invocation identity, numbering, Journal enum, projection, replay, recovery and finalization.
* `0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md:1793–1857`: Permit restoration/state/confirmed-phase rules. Its duplicated Permit invocation number is superseded by accepted Part 1 §2.1.
* `0_04_DDL_Final_Audit_1793731502889.md:124–375`: complete Invocation-column classification, accounting circularity and independent reducer requirement.
* `1_03_DDL_Final_Completion_1793731502890.txt:132–173,445–465,768–784`: continuation predicate, exact-image FK limitation and immediate Record-to-Ride FK.
* `RAHAL_P2_12_Accepted_Evidence_Continuity_Pack_1794545053598.md:1486–1539`: D9A mapping, E/S/W atomicity, resource conservation and unselected Sequence policies.
* The current Owner directive: bounded guard/reducer design, explicit relational resolution, no implementation or activation.

An older retained fragment cannot override D8, D9A, accepted Part 1, Stream-local Close, or the current directive. Proposed rules below are identified as design choices, not discovered implementation.

## 2. Package boundary and exact allowlist

The proposed patch may modify only the following existing files under the source prefix above:

| File | Permitted change region and purpose |
|---|---|
| `model.ts` | Lines 5–59 and 81–94: retained internal state/evidence types, explicit resource-policy validation, uncertainty classification. Keep raw contracts and public Sink signatures unchanged. |
| `store.ts` | Lines 4–21: transaction-disposition and test-fault contract only. No public Invocation/retry token. |
| `sqlite.node.ts` | Lines 9–20,21–80,89–120: backend-local V2 schema/guards, explicit schema selection and transaction safety. Preserve isolation comment, file-backed requirement and configuration checks. |
| `namespace.ts` | Lines 42–119: retained identity/reservation/admission/Cut/continuation checks and complete metadata accounting. Preserve fixture-only Authority designation at lines 6–7. |
| `repository.ts` | Lines 47–159: distinguish new AP2/AP3 admission from bound continuation; guarded Prepare/Publish; atomic owner and publication effects. |
| `lifecycle.ts` | Lines 27–77 and finalization's validation portion from line 81: owned preregistration, Journal-derived Stream Close, history validation before V2 classification. No new Recovery ordering. |
| `recovery.ts` | Lines 9–80: consume independently established current recovery prerequisites, preserve uncertain-transition identity, prohibit premature absence claims. Do not turn logical `fence()` into physical Fence. |
| Existing `namespace.test.ts`, `repository.test.ts`, `recovery.test.ts`, `lifecycle.test.ts`, `sqlite.node.test.ts`, `qualification.node.test.ts` | Relevant persistence fixtures and regressions listed below. Keep test-only policy visibly test-only. |

No new module is necessary for this first package. Reducer rules may be organized as focused internal functions in `model.ts`; backend guard generation belongs in `sqlite.node.ts`. If implementation cannot stay maintainable in these files, stop for a revised allowlist rather than expanding it silently.

Excluded: `transport.ts`, `jsonParser.ts`, their tests, Phase 1/2 files, application database schemas/migrations, application API/UI/Health/AI/billing, dependencies, lockfiles, startup configuration, physical Helper implementation and production wiring.

These are proposed future edit ranges. No source edits are authorized by this report.

## 3. Schema and compatibility contract

### Current versus proposed

Current V1 has meta, scopes, sessions, streams, records and rides only. Proposed V2 adds the retained Permit, Invocation Ledger and Invocation Evidence relations; it adds the scoped immutable Witness relation required by accepted E/S/W. The precise SQL is an implementation output, not already-delivered executable DDL.

Use the retained complete keys/index inventory and exact BINARY scoped relationships. Do not substitute shorter PKs, partial unique indexes for FK parents, or head-identity-only matching for the selected exact-image head FK.

The V2 schema must:

1. Place ordinary numbering only on Invocation; Permit contains immutable `creating_invocation_id`.
2. Enforce immediate Record→Ride, Record→Session/Stream/owner and receipt identity relationships.
3. Preserve the specifically deferred Journal→Invocation creation relationship required for event-first admission. Do not defer all FKs.
4. Make Journal rows immutable. Restrict Ledger INSERT/UPDATE to the independently derived event result, with the selected exact head/image FK as an additional check.
5. Make admitted identity, namespace, origin, original Writer epoch, creator linkage, bound Candidate tuple and historical receipt immutable once established.
6. Preserve D8's non-owning RESOLVED_EXISTING state and D9A's distinct CORE_DISPATCH_PREVENTED failure shape. Earlier generic Permit CHECKs must be amended accordingly rather than forcing these outcomes into construction failure.
7. Keep meta incarnation immutable and namespace/publication counters monotonic and safely bounded.
8. Prevent publication facts from being rewritten through coordinated updates of their referencing rows.

### E/S/W Witness design choice

W is the already-required immutable Witness, not an admission authority, new counter or Cut representation. Its proposed relational key is the exact Settlement event identity. It references E and S with full Invocation/scope/Session/Stream linkage; stores the accounting facts that the transaction independently verifies; and cannot be updated or deleted by ordinary operations.

S must be `INVOCATION_SETTLED` immediately after the corresponding D9A `INVOCATION_FAILURE_OBSERVED` E in the same Invocation's Journal. Enforce S.event_no = E.event_no + 1. No other event may be inserted between E and S.

Use a narrowly deferred, bidirectional S↔W completeness relationship for this branch so neither may survive COMMIT without the other. E must likewise require its matching S for the D9A branch. Other Journal relationships stay at their selected timing. This specific exception is necessary because E, S and W cannot all be first under mutually immediate existence checks.

No boolean such as `validated=true` constitutes W. W records exact scope, event identities, non-entry evidence association and the independently computed one-time accounting change.

### Fresh-only first implementation

The first package creates V2 only for a genuinely new isolated reference repository. It performs no V1→V2 data conversion. Existing V1 is not overwritten, upgraded in place, reidentified or relabeled as having Invocation history.

Existing V1 support must remain an explicitly separate V1 behavior, or V2-only opening must reject it before mutation. V1 manifests/history are not V2 manifests/history. Never synthesize past Invocations, original ACKs or original ownership from retained Records.

V2 schema creation and its version identity must commit atomically. Schema mismatch, missing guards or incompatible policy rejects opening before any operational mutation.

## 4. Independent reduction and database enforcement

For Invocation i, reduce the contiguous authoritative Journal from nonexistent P0:

`Pn = reduce(Pn-1, En, verified event-specific facts)`

For every event, require:

* Exact deterministic event ID, next event number and current scoped Invocation identity.
* Current applicable authority, actor category and epoch. Actor labels are not credentials.
* Legal prior disposition, confirmed Permit phase and orthogonal facts.
* Event-specific typed evidence and exact custody/comparison requirements.
* Preservation of every independent column not explicitly changed by that event.
* Independently computed complete next Projection, head and reservation effects.
* Exact canonical BINARY equality with submitted `result_projection`.

The database guard must independently implement these transitions over OLD/current relational facts and typed event columns. It must not call a caller-controlled “validate” callback or accept a supplied result merely because the Ledger can match it.

A BEFORE INSERT Journal guard checks legality and derived result. An AFTER INSERT action applies the exact derived Ledger result. Ledger guards reject all other changes. Event insertion failure, Projection failure or FK failure rolls back the entire operation. The admission event's deferred relationship permits its AFTER INSERT action to create the initial Ledger row.

Core additionally verifies facts unavailable to SQLite: current fixture Access, exact trusted Frame association, original bytes/custody and actual observed Adapter outcomes. Database checks do not prove these physical or in-memory facts by themselves.

The Core reducer and SQL enforcement must be tested against the same positive and negative transition vectors. A second read-only replay verifier starts from P0 and checks all events, complete Projection values, scoped evidence, receipts, head and continuity. It reports divergence; it does not repair it.

## 5. Legal event/transition contract

The Journal enum remains exactly the accepted Part 1 enum. No synthetic Cut, retry, Witness or “validated” Journal event is added.

Global rules:

* Admission is event one, once. No non-admission event creates an Invocation.
* Once bound, Candidate/owner identity cannot change. Matching evidence does not transfer ownership.
* Failure observations remain historical. Settlement and ACK are independent facts.
* Quarantine cannot be exited. A supported recovery observation may preserve quarantine while adding permitted knowledge; it cannot restore ordinary processing.
* Construction-no-Candidate and refused-admission outcomes cannot later acquire Candidates.
* Settled unknowns may receive authorized recovery refinement without becoming another capture or receiving a second original settlement release.
* No event writes another Invocation's ACK.
* Invalid transitions reject, not normalize.

| Event | Legal prior state/evidence | Derived changes; everything else preserved | Reject in particular |
|---|---|---|---|
| INVOCATION_ADMITTED | No prior Invocation; current entry/admission and capacity; valid origin | Immutable admission facts; awaiting Candidate; unsettled; ACK null; initial holds; event-one head | Existing identity, closed ordinary admission, reused counter, unsupported entry, incomplete reservations |
| ADAPTER_ADMISSION_REFUSED | Coordinator awaiting Candidate; exact typed Adapter refusal; no Candidate | ADMISSION_REFUSED; Adapter admission 0; NOT_ADMITTED capture; no storage | Inferring refusal from exceptions, absence or Core prevention; overwriting a bound Candidate |
| CONSTRUCTION_FAILURE_OBSERVED | Coordinator; exact construction-stage outcome proving admitted capture but no Candidate | KNOWN_INVOCATION_FAILURE; construction failure/capture facts; no Candidate or storage | Binding a Candidate, claiming Core prevention, untyped throw |
| CANDIDATE_BOUND | Eligible unresolved/awaiting original attempt; complete original tuple and trusted association | Complete tuple; supported capture fact; canonical owning Permit only through legal uniqueness/ownership admission | Partial tuple, reassignment, hash-only equality, unsupported original linkage |
| CANDIDATE_PREPARED | Bound phase; exact original bytes or established custody; current authorization/capacity | Storage PREPARED; owning Permit BOUND→PREPARED; reservation→actual materialization | RESERVED→PREPARED jump, new owner for existing Record, absent Ride parent, unsupported capacity |
| EXISTING_CANDIDATE_MATCHED | Eligible non-owning attempt; complete byte equality or explicitly established custody chain to P0 | Existing-candidate disposition; P1 RESOLVED_EXISTING; reference P0; storage knowledge from P0 | P1 ownership/creator transfer, hash-only equality, PURGED/UNAVAILABLE treated as exact |
| EXISTING_PUBLICATION_MATCHED | Same matching requirements plus validated immutable existing receipt | Existing-publication disposition and receipt; no new ordinal/counter | Fabricated ACK, receipt regeneration, unverified receipt provenance |
| PUBLICATION_COMMITTED | Legal PREPARED obligation; current Writer continuation or separately established Recovery prerequisites; exact retained custody | Published storage/receipt and owning Permit PREPARED→PUBLISHED; publication effects once | New-work admission, stale authority, missing retained bytes, duplicate ordinal/counter |
| INVOCATION_FAILURE_OBSERVED | Exact typed unsuccessful outcome, or separately proven D9A non-entry branch | Sticky failure facts; only supported current failure disposition | Treating failure as proof of non-retention; D9A without its special atomic E/S/W requirements |
| OUTCOME_UNKNOWN_RECORDED | Explicit unresolved facts under current authority | UNKNOWN outcome where permitted; keep bindings, custody and outstanding charges | Erasing protected conflict/quarantine/failure, releasing resources merely for uncertainty |
| CANDIDATE_CONFLICT_RECORDED | Proven identity/sequence conflict under a settled policy, or actual byte inequality | CONFLICTING_CANDIDATE and typed conflict evidence; canonical owner/content unchanged | Choosing unresolved Sequence A/B, treating unavailable comparison as inequality |
| INVOCATION_QUARANTINED | Established frozen quarantine reason/evidence | QUARANTINED_INVOCATION; preserve known facts and obligations | Success/loss inference or automatic resource release |
| RECOVERY_RESOLUTION_RECORDED | Current RECOVER and established applicable barrier/control prerequisites; direct evidence | Only evidence-supported refinement; current resolution epoch; no original-linkage or ACK fabrication | Logical epoch substituted for physical Fence/final barrier; stale actor; guessed original attempt |
| ACK_OBSERVED | Trusted observation of this exact attempt's actual qualifying result/receipt | Own ACK null→1; no publication allocation | Recovery discovering publication substituted for original ACK, another Invocation's result |
| INVOCATION_SETTLED | Explicit supported outcome and independently verified accounting/custody obligations | settled=1; exact eligible one-time discharge; preserve knowledge/disposition | Label-only release, unresolved running local work, duplicate release, incomplete D9A Witness |

Permit phases retain RESERVED→BOUND→PREPARED→PUBLISHED without regression. Unknown reconciliation cannot invent a skipped phase. CANDIDATE_NOT_RETAINED restoration remains KNOWN_FAILURE/BOUND→PREPARED in one authorized recovery transaction, with original provenance and reacquired capacity; no intermediate BOUND-state restoration.

D9A is an explicit additional RESERVED failure case, not the earlier construction-only `C` case. It uses the accepted exact shape: Coordinator origin, admitted null, Candidate/Sequence/Record/ACK null, CORE_NOT_DISPATCHED, storage NONE, KNOWN_FAILURE/CORE_DISPATCH_PREVENTED, confirmed phase RESERVED.

D8 does not advance P1's owning storage phase to impersonate P0. P1 remains a non-owner with references to P0; observations of P0's prepared/publication facts do not transfer its retained relationship.

## 6. Deterministic accounting without circularity

Proposed logical accounting rule:

1. Form the complete typed event and independently derive its next Projection except the resulting evidence reservation balances.
2. Construct an accounting-only canonical image containing the full Journal event and its full resulting Projection. Replace the resulting numeric reservation balances with MAX_SAFE_INTEGER for charge calculation only. Do not change stored canonical Projection representation.
3. Charge the UTF-8 byte length of that image for the Journal allocation. Nonnegative safe integer balances have at most the charged digit width, so their final values cannot increase that component. The replacement is a conservative logical bound, not an exact on-disk byte measurement.
4. Charge each separately materialized Ledger image, Witness and retained metadata/index-key image in its own dimension using the same explicit representation rule. A component is not free because its content also appears elsewhere. Canonical payload uses actual canonical byte length.
5. Index key content charges follow the selected retained index inventory. B-tree pages, page splits, free lists, WAL/SHM, filesystem overhead and emergency capacity require separate admitted physical bounds/qualification; canonical image bytes are not a physical-space guarantee.

Canonical accounting uses the retained Projection column order and event field order, explicit nulls, canonical escaping, no omitted or extra fields and the same deterministic UTF-8 convention as canonical verification. No floating-point estimates, locale encoding or JSON object iteration order may determine a charge. Grant values are inputs, never the amount consumed.

For one event:

`new reserve_events = old reserve_events + authorized grant_events - 1`

`new reserve_bytes = old reserve_bytes + authorized grant_bytes - chargeBytes(event)`

Validate safe integer arithmetic before mutation. Materialize usage and consume its matching reserve atomically. Duplicate exact events do neither twice. Existing retained Journal/index/Witness allocations remain materialized after settlement.

Unused reserves may be released only by the supported accounting transaction after all corresponding obligations and required physical-capacity proof are satisfied. A terminal label, timeout or successful publication alone does not authorize release.

For each resource r retain:

`protectedCapacity[r] >= materializedUsage[r] + initialOutstandingHolds[r] + outstandingOutcomeReserve[r] + recoveryReserve[r]`

Outcome Reserve covers cumulative allocations along each admissible path, including sequential Prepare, Publish, ACK and settlement. Take the maximum cumulative obligation over mutually exclusive branches, not a maximum of isolated event costs. Concurrent attempts' coexisting obligations add.

No production numerical policy is chosen. The first package's successful unit/integration paths use explicitly marked test policy and proof fixtures. Missing admitted physical-capacity prerequisites must fail closed; tests cannot promote fixtures into real capacity qualification.

## 7. Exact transaction schedules

All write schedules use one synchronous BEGIN IMMEDIATE body with no user callback, Adapter call, await or asynchronous lock acquisition inside it.

### Admission

Owned setup and preregistered completion ownership precede dispatch. Independently established entry permission is checked; it is not inferred from possession of an Invocation ID.

Within admission: validate current namespace/Writer and entry facts; validate open Session and target Stream admission; check safe counter headroom and complete initial/outcome reserves; allocate Core ID and Stream number; insert and validate event one; apply initial Ledger/Permit reservations; advance namespace counter and `next_invocation`; commit together.

No dispatch on failed or ambiguous commitment. Slot/hold ownership remains charged until definite non-admission or supported unresolved handoff. An ordinary rollback consumes no durable Invocation number.

### Cut

Validate target Stream authority; on its first ordinary closure freeze `close_high_water = next_invocation - 1`, immutable closed Writer epoch and close kind; close only that Stream's ordinary admission. Retain `next_invocation = H+1`. Repeated Cut verifies/returns the same committed boundary. It does not reopen, recount or change H.

Session admission closure is a separate operation. Coordinator Close must not write Session CLOSING as a substitute for Stream Cut.

### Prepare and Ride resolution

Design choice: first guarded Prepare creates the **actual existing Ride publication-counter row**, keyed from the verified real scope, if absent, in the same transaction **before** Record insertion.

This row is not a product Ride, fake acquisition, placeholder parent, publication or reserved ordinal. It is the existing `rides(key,next_ordinal)` counter initialized to 1. This explicitly relocates counter materialization from `repository.ts:118–123`; it does not relocate publication.

Schedule: verify current original Invocation/continuation; prove bytes/custody; validate reservations; insert the actual counter if absent; consume/convert the corresponding Ride metadata reservation; create or exactly match canonical owning Permit/Record; apply legal bound/prepared events and Projection; commit.

The immediate Record→Ride FK remains immediate. All new parent/child effects roll back together. Reusing an existing real counter creates no second counter or second materialized-row charge. Publication must now require this parent and reject missing/corrupt V2 ancestry rather than lazily repairing it.

The externally observable change is earlier counter metadata creation/capacity consumption. The Record is still PREPARED, no receipt exists, next ordinal remains 1 until first publication, and a standalone Prepare does not silently publish. This explicit design change requires package approval.

### Publish / AP4

Select the actual existing PREPARED obligation and original owner from verified persisted relationships, not a caller's claimed Invocation. Validate current access and applicable Writer continuation or established Recovery authorization.

In one transaction: verify original retained bytes/owner; check required outcome capacity; allocate canonical publication counter/ordinal once; update Record and owning Permit; append PUBLICATION_COMMITTED and apply derived Projection/accounting. Commit all together.

If already published, verify and return the historical receipt without allocating again. An event for a newly observed matching attempt is separate from republishing.

Do not discard the PREPARED obligation merely when the Record bit flips. At the same atomic boundary its published-but-unsettled Invocation/accounting obligation remains visible. Required completion/ACK observation and settlement follow only supported evidence.

### Completion and ordinary settlement

Use the captured original attempt association, but independently validate current authority. Append exact supported observations; settlement consumes/releases only eligible resources once. Delayed completion cannot use expired Entry Authority or rewrite original ownership.

If current Writer authority has been lost, do not force an old-Writer mutation. Preserve custody/charge and use separately authorized reconciliation. Recovery does not invent the original completion observation.

### D9A E/S/W

Within one transaction: current authority → exact reserved Invocation/Root association → trustworthy proof Adapter never entered → protected capacity → E → independently derived failure Projection and Permit mapping → S → immutable scoped W → settlement Projection and one-time accounting → COMMIT.

The narrow deferred completeness constraints in §3 make every incomplete prefix uncommittable. If an event guard, Witness or accounting step fails, all E/S/W effects roll back together. An uncertain non-entry fact produces uncertainty, not D9A.

### Recovery

The mutation kernel accepts only the established current Recovery prerequisites for the specific action. It does not decide when physical Fence, epoch change and Final Recovery Barrier occur.

An existing Invocation is reconciled by its recorded identity. Independent survivor work receives the retained RECOVERY_SURVIVOR admission above H without changing ordinary H/next_invocation or claiming an unknown original relationship.

Authoritative absence requires the applicable established exclusion/barrier proof. The current logical `Namespaces.fence()` alone is insufficient for the broader final recovery guarantee. Without the required proof, preserve UNKNOWN and prohibit absence-dependent failure/settlement.

### Close evaluation

In one authorized consistent transaction, validate the frozen prefix and independently reconstructed history, all directly applicable retained PREPARED/published-unsettled obligations, unresolved commit/accounting facts, scoped receipts and required settlement proof.

Persist clean-close evidence only if these checks succeed together. Checking just `records.published=0`, local Promise counts or cached counters is forbidden. Unsupported recovery-prefix obligations remain blockers; they cannot disappear merely because ordinary counting uses `1..H`.

## 8. Path-to-source integration matrix

Global transition/reducer/accounting rules above apply to every row.

| Mutation / current source | Existing behavior | Required identity, guard and event | Projection / atomic effects | Post-Cut and failure / regression |
|---|---|---|---|---|
| Coordinator invoke, L27–45 | Calls Adapter before adding tracked Promise | Owned preregistration; authorized matching private Frame; own admission event | One hold converted to registered Slot, not charged twice; original Invocation retained | No new ordinary admission after Cut; pre-Cut work stays owned. Test nested entry, registration failure, reentrant Close and unknown admission |
| Direct Append, R132–159 | Local pending counters; public Prepare then await then Publish | Independent direct entry and admission; internal bound Prepare, not AP3 re-admission | Own Invocation, bound/prepared/publication observations | No Entry Authority across await; later current continuation required. Test one admission and stale authority after suspension |
| Standalone Direct Prepare, R62–70 | Writer check then Record insert | AP3 own entry/admission; origin uses retained non-Adapter DIRECT_APPEND category, explicitly also covering direct Prepare; no new enum | Bound/prepared events and actual retained obligation | New AP3 fails after Cut; original eligible continuation drains. Test direct/Coordinator separation and throw/return compatibility |
| Prepare core, R82–95 | Exact byte duplicate reuse; otherwise quota/Record insert | Current bound association, canonical identity/bytes, Ride/owner guards | Parent before child; legal phase/event; atomic reserve conversion | Retention or admission uncertainty never maps automatically to rejection. Test absent Ride, concurrent first Prepare, rollback and duplicate bytes |
| Ordinary Publish/AP4, R96–102,112–130 | Writer plus allowClosing; publish Record/counters | Persisted obligation, current continuation; PUBLICATION_COMMITTED or verified existing receipt | Record/owner/Journal/Projection/counters atomic; no new admission | Pre-Cut obligation may continue; stale authorization rejects mutation without erasing obligation. Test every visibility boundary |
| Recovery Prepare/Publish, R72–80,104–110 | Logical Barrier checks | Current distinct Recovery authority and established applicable prerequisites; recovery event plus legal materialization/publication | Preserve original owner; reacquire/consume capacity; scoped evidence | No new ordinary admission or H change. Missing final proof stays UNKNOWN. Test stale epochs, unproven absence and restoration |
| Existing Candidate resolution, R83–88 | Exact duplicate Record reuse, no P1 model | D8 matching event; exact bytes/custody; retained P0/P1 relations | P1 non-owning RESOLVED_EXISTING, P0 unchanged, own settlement only | Same current access/continuation rules. Test equality, unavailable/purged bytes, independent ACK and no creator transfer |
| D9A completion, L27–45, Q89–117 | No current E/S/W path | Proven exact non-entry and accepted failure event, S and W | Atomic failure/settlement/Witness/accounting | Cut is not non-entry proof. Test incomplete prefixes, duplicate S/W and lost reply |
| Close, L49–77 | Session CLOSING, snapshot of local Promises, local totals | Stream-local Cut then authoritative history/obligation verification | Immutable H, legal close proof only | Timeout releases nothing; reentrant Close does not await its own still-active synchronous ancestor. Test sibling admission and late outcomes |
| Reconcile, X9–31 | Missing Record + logical barrier can return absence | Original transaction/Invocation identity and applicable authoritative proof | Read-only resolution unless separately authorized event | A new barrier does not prove prior ambiguous transition disposition. Test committed/not-committed/unknown separately |
| Recovery loop, X34–80; N101–119 | Advances logical epoch then pages publications | Separate Recovery/control/physical/final-barrier responsibilities | Only supported current-epoch events and one-time publication | No invented new ordering. Test stale actor, late completion and refusal without required proof |
| Finalization, L81 onward | Current V1 manifest/counting | V2 replay, scoped ownership/storage checks, accepted classification rules | Immutable versioned manifest; no repair/recount of V1 | Physical Fence alone is not finalization. Test incomplete Journal, divergent Ledger, unknown and unaccounted publication |
| Backend transactions, Q89–120 | Commit ambiguity quarantines; failed rollback rethrows original error | Explicit proven rollback versus uncertain disposition | Expired Tx handles; no reuse of unusable connection | Ordinary error code must not become definitive REJECTED after rollback failure. Test before/after COMMIT and failed rollback |

AP2/AP3 entry prerequisites remain independent Root T_ENTRY before Intent and continuous independently acquired Shared ownership. Synchronous JS nesting does not make a direct operation a Coordinator child. Missing synchronous entry service means no dispatch/Prepare under guessed authority.

AP4 does not acquire new-work Entry Authority, Coordinator Slot or admission number. Persisted identity selection is not itself authorization.

## 9. Failure, retry, rollback and compatibility strategy

* Before COMMIT, rollback is definitive only after actual successful ROLLBACK on a usable connection.
* Once COMMIT is attempted, or rollback fails, disposition is UNKNOWN until authoritative inspection. Invalidate handles and quarantine/dispose the connection; do not return a normal definitive Sink rejection from the original error code.
* Preserve the computed attempt/event identity in owned local state before the commitment boundary. Do not dispatch an uncertain admission or allocate another identity as an implicit retry.
* A fresh authorized connection inspects the same Invocation/event/receipt and verifies all fields. Exact duplicate returns the committed fact and reapplies no effects. Conflicting content rejects.
* If original caller linkage was lost, do not manufacture continuity from sequence, digest, timing, FIFO or similarity. Recovery can select the durable attempt without treating a new caller as that attempt.
* Keep local tasks and custody charged while they can still complete. Timeout/cancellation does not release them. Explicit unresolved handoff cannot conceal a running task.
* Do not roll back V2 by opening it with the V1 writer or removing guards. Revert code only with V2 writer admission stopped and repository disposition established. Retain V2 data for compatible authorized inspection/recovery.
* A failed fresh creation may be discarded only when noncommit and absence of accepted obligations are established. Otherwise retain it for reconciliation.
* No in-place historical conversion, automatic Projection repair, cloned lineage, counter rewind or reassignment of canonical owner is permitted.

## 10. Required Replit verification plan and acceptance criteria

No tests or probes were executed for this design.

After explicit implementation/test approval, use only the existing Replit environment and the exact approved isolated Node runtime. First verify the runtime/API prerequisites against the existing qualification test's required identity. A generic `node` resolving to a different executable is not equivalent qualification.

From `artifacts/rahal`, the intended runner scopes are:

```
node --experimental-strip-types --test lib/rawEvidence/persistence/namespace.test.ts lib/rawEvidence/persistence/repository.test.ts lib/rawEvidence/persistence/recovery.test.ts lib/rawEvidence/persistence/lifecycle.test.ts lib/rawEvidence/persistence/sqlite.node.test.ts
node --experimental-strip-types --test lib/rawEvidence/persistence/qualification.node.test.ts
```

These are future commands, not receipts. The first package may use test files in a dedicated ignored scratch directory in this same workspace; no external infrastructure or application database is needed. Use the required native SQLite runtime, never another database or a mocked SQL interpreter for native FK/trigger/COMMIT semantics.

| Test group | Required expected result | Finding acceptance scope |
|---|---|---|
| Exhaustive transition vectors | Every legal event derives the complete expected Projection; every invalid prior state/field mutation rejects in Core and SQL | Finding 2 reducer kernel |
| Journal legality versus image agreement | Self-consistent but illegal Journal+Ledger images cannot commit; missing/extra/type-invalid fields reject | Finding 2 database enforcement |
| Numbering and races | Two connections sharing one verified file serialize admission/Cut; exact ordinary prefix, one immutable H, no sibling closure | Findings 1/2 transaction boundary |
| Scoped FKs and initialization | Admission event creates Ledger legally; cross-namespace references, broken head, orphan ownership and incomplete deferred creation fail | Finding 2 relational integrity |
| Ride scheduling | First standalone Prepare commits a real parent+PREPARED child; ordinal remains unallocated; failures leave neither new row; existing counter reused once | Finding 2 parent timing |
| Prepare/Publish retry | Same identity and bytes reuse canonical Record/receipt; no second publication counter, ordinal or accounting conversion | Findings 2/3 persistence |
| D8 | P1 non-owner, P0 unchanged; exact equality/custody required; purged/unavailable is not equality; no fabricated original ACK | Finding 3 common, policy-independent cases |
| D9A E/S/W fault sweep | COMMIT of any incomplete E/S/W prefix fails; full supported branch commits exact mapping once; unsupported non-entry remains uncertain | Finding 4 atomicity, not physical non-entry qualification |
| Resource arithmetic | Deterministic noncircular charge; every separate allocation counted; overflow/underflow reject; cumulative paths/concurrent obligations protected | Findings 1/2/4 logical accounting only |
| Prepared visibility | At every transaction boundary an accepted obligation is either PREPARED or visible as published-unsettled/unresolved; clean Close cannot pass early | Findings 1/2 accounting visibility |
| Ownership and reentrancy | Ready Slot exists before dispatch; nested call has its own charge; no self/ancestor drain wait; timeout and late completion preserve ownership | Findings 1/5 local lifecycle only |
| Entry isolation | Missing/stale/mismatched Root/private Frame refuses; direct operation cannot borrow Coordinator context; continuation has identity but not expired authority | Finding 5 consumer boundary, not physical guarantee |
| Transaction failures | Real known rollback differs from COMMIT ambiguity and failed rollback; unusable connection never yields definitive nonacceptance | Findings 2/6 disposition |
| Recovery | Stale actor rejects; absence without required proof remains UNKNOWN; original Invocation reconciled without recapture/ACK fabrication; recovery numbers do not alter H | Finding 6 consumer boundary only |
| Compatibility | Existing V1 unmodified; no V2 relabeling; V2 guard/schema mismatch rejected; historical receipt/incarnation rewriting fails | Findings 2/6 history boundary |
| Sequence-dependent additional Coordinator | No default A/B outcome or unsupported conflict/match classification; branch remains explicitly unresolved and unactivated | Finding 7 not closed |
| Native qualification | Completed file-backed SQLite trigger/FK, crash/reopen and cross-connection tests on the admitted exact runtime; full runner exit recorded | Finding 8 only for actual executed scope |

Ordinary Replit Node tests can establish pure reduction, local ownership and admitted native SQLite semantics once executed. They do not establish Linux OFD/Helper ownership, physical Adapter-entry exclusion, power-loss durability, mobile semantics or production participation.

If the exact required runtime/API is unavailable, report its observed mismatch and run only independent pure tests that do not purport to prove the missing native semantic. Do not substitute another runtime/database or relax the test fingerprint.

Package acceptance requires all implemented-scope checks to complete successfully, all unsupported entry/recovery conditions to remain fail-closed, and explicit reporting of unexecuted qualification classes. No aggregate claim may combine separate receipts into a run that did not occur.

## 11. What approval would authorize next

Approval would authorize proposing/executing only the allowlisted isolated implementation and the agreed Replit test scope. It would not authorize production wiring, physical Helper qualification, a Recovery-order decision, Sequence A/B selection, application migration or protected-code changes.

The package closes neither the original nine Findings nor Health. Its deliverable is a tested persistence kernel with explicit consumers' preconditions and no silent bypasses. Broader activation remains prohibited until its entry, physical capacity, Recovery and runtime prerequisites are independently satisfied.
