# Health client consistency — minimum remediation design

## Scope, evidence and status

Documentation only. No defect is fixed or runtime-verified. This independent Plan B work does not depend on successful ID56. Phase 4N.49 remains OPEN; ID56 BLOCKED / NOT QUALIFIED; IDs50–55 retain only recorded sandbox closure; IDs57–59 NOT STARTED; support PENDING; route/auth feasibility NOT PROVEN; ID56 native qualification NOT EXECUTED. Health remains OPEN. No closed gate is reopened.

Evidence labels: **Observed** means inspected source, not runtime execution; **Deduction** is a possible sequence implied by it; **Proposal** is future work; **Policy** is a recorded owner decision; **Unresolved** requires review, not an invented default.

Prior finding basis: `docs/health-v9-offline-audit/OFFLINE-HEALTH-IMPLEMENTATION-AUDIT.md`, sections 4 and findings O02/O05/O07; `OFFLINE-HEALTH-CONTRACT-GAPS.md`, sections 2–4. Their then-unselected policy questions are historical, not today's policy state.

Current policy basis: `docs/health-v9-master-architecture-plan/h2-offline-owner-policy/H2-OFFLINE-OWNER-DECISION-RECORD.md`, core rules and Q01–Q16; `h3-policy-architecture-adjudication/H3-OFFLINE-AUTHORITY-BOUNDARY.md`, sections 3–5. Q01/Q15 permit approved informational last-known output, Q08 mandates withholding on known denial, Q09/Q10 govern observed transfer/deletion, Q11 forbids invented TTLs, Q12 retains fresh identity/access/epoch before current authority while deferring the exact calculation trigger. The H3 document retains unresolved field/lineage/storage engineering dependencies.

Paths abbreviated below: **C** = `artifacts/rahal/context/`; **L** = `artifacts/rahal/lib/`; **S** = `artifacts/rahal/app/health/[bikeId]/index.tsx`; **API** = `artifacts/api-server/src/routes/healthIntelligence.ts`. All citations refer to inspected working source, not the separate candidate tree in `docs/health-v9-final-temporal-implementation/b/`. That tree must not be edited or silently treated as deployed.

## F1 — resource/request protection differs from Passport

**Observed:** `C/HealthContext.tsx:53–62` captures account generation and account cleanup epoch. `L/healthPhase9.ts:9–16` compares only account/generation. `L/healthCacheLifecycle.ts:5–29` has account epochs and account-serialized writes, not resource/request generations. The snapshot merge checks motorcycle identity (`healthPhase9.ts:29–41`); it does not check current ownership context. Account switching clears memory (`HealthContext:181–197`), and hydration marks cache stale (`:199–225`, `healthPhase9:18–26`). These existing safeguards must be preserved, not described as absent.

Passport supplies the missing comparison, not an automatic policy template: `L/passportCacheLifecycle.ts:66–82` tracks account/resource/request; `:275–291` rejects obsolete work, invalidates on denial and withholds private output. `C/GarageContext.tsx:359–367,741–752` notifies Passport on observed motorcycle pull changes/deletion, not Health. `S:59–87` hides the ordinary Health screen when Garage no longer contains the bike, but does not revoke its cached association or cancel a response. `S:70–75` stores history using an unguarded `.then(setHistory)` and does not reset it on resource switch.

**Deduction:** same account starts Health(A); deletion/transfer of A is observed; the account epoch remains unchanged; A's old response writes back. Same-ID restore/reacquisition may expose that cache. A→B screen navigation can also admit A's late history into B's screen. An account switch rejects provider work, but screen-local history is not synchronously cleared and may remain visible until a new history response. These are client privacy/association defects, not evidence of a server authorization bypass.

**Proposal:** extend the Health-specific lifecycle with account + motorcycle resource generation and request tokens. On observed denial/transfer/deletion, synchronously revoke display/association, invalidate outstanding work and queue durable resource eviction under the existing account lock. Guard hydration, memory, durable writes and screen continuations. A screen switch cancels its own presentation/history work; it need not evict another bike's valid informational cache. A resource revocation invalidates all channels for that resource. Local generations are cancellation identities, never server ownership epochs or access grants.

Account A→B→A must continue to reject the first A generation. Ownership A→B→A needs actual new server authority, not a matching account/bike ID. Missing server epoch/lineage proof cannot be invented client-side; retain unknown/unavailable association until the approved admission contract can establish it. No new claims, token scheme or server epoch API is selected here.

**Policy boundary:** rejecting obsolete work and withholding on observed revocation is determined by Q08–Q10. Exact persisted lineage format, legacy cache acceptance and durable cleanup failure recovery need engineering review under Q04/H3. Passport's rule that all offline private bytes are unavailable must not replace Health's approved informational policy.

## F2 — refresh/authorization failures leave displayed content

**Observed:** `HealthContext:94–120` clears the snapshot only for 404/409. Other refresh errors, including 401/403/423, retain it with `stale:true`; only React state is updated, not `cacheRef` or durable cache. `:149–158` recalculation failures leave the previous cell and its stale flag unchanged; a no-status error sets global offline state. `:162–177` history failures retain screen-local history. `S:153–164` gates the cached/offline badge on `stale`, and `:206–219` displays trends from independent local state. `isOffline` and `lastError` are global, so success for bike B or history can obscure failure for A.

**Deduction:** a fresh-looking cached score survives recalculation denial; refresh denial can show private content merely marked cached; no-status storage/parse errors may be misclassified as offline. A retained screen history can survive denial. 404/409 currently share a null-cell behavior even though not-found, conflict and other errors are not equivalent authority outcomes.

**Proposal:** model resource availability/access separately from information freshness, operation outcome, storage outcome and connectivity. Current known 401/403/423 denial must withhold all private score/categories/explanation/history for that resource and invalidate pending work; a session-wide verified failure may invalidate the account, but do not infer scope solely from one status. Observed not-found/deletion similarly withholds without claiming which hidden server reason occurred. Keep 409 as conflict/unavailable, not fabricated access denial or successful fresh null data. Preserve server status/code and avoid changing server error precedence.

On transient transport/server failure, remove any current-authority presentation and retain only the last-known fields permitted by the reviewed Q01/Q04/Q07/Q15 contract, with original T/version/provenance. Do not make all failures denial or erase permitted informational utility. Denial remains sticky across offline uncertainty; only a new valid, separately admitted result can supersede it. Isolate latest and history channel errors and per-resource state so unrelated success cannot clear them.

Validate responses before replacing a cell; reject malformed/partial/mismatched output without exposing a mixture of old and new categories or changing history. A matching motorcycleId alone is not completeness or authority validation. Validate the existing wire shape; do not invent STORED/epoch/terminal evidence absent from the wire contract. An obsolete recalculation must not return an actionable `saved` success (`:131` currently does); a future internal discarded outcome must preserve the distinction from server UNKNOWN, failure and acknowledged result. Consumer changes belong to the bounded implementation review.

**Policy boundary:** withholding known denial, truthful uncertainty and no cache-created authority are determined. Exact offline field allowlist, representation of authentic result disposition and storage cleanup contract remain H3 engineering prerequisites; this plan does not choose them. Actual failed durable eviction must be reported as incomplete, with display blocked—not claimed as completed erasure.

## F3 — older same-account response overwrites a newer response

**Observed:** refresh `HealthContext:66–93` and recalculate `:124–148` independently capture the same account identity, await network, then unconditionally merge into the same motorcycle cell. The account storage lock serializes writes in arrival order, not request order. `:210–216` hydration has no request-start guard. `L/healthPhase9.ts:29–41` performs replacement, not ordering. Callbacks use `motorcycles` but dependencies at `HealthContext:122,160` omit it, potentially retaining an old context tuple; the server remains responsible for authoritative catalog resolution.

**Deduction:** R1 starts, R2 starts and completes, then R1 completes; R1 becomes the visible/durable latest cell. This includes GET versus explicit recalculation, older failures overwriting new status, history requests, and hydration arriving after a request has begun.

**Proposal:** one monotonic presentation request sequence per account/resource for all operations that replace the latest result; a separate history sequence for history contents, sharing resource revocation. Capture account/resource/request/input generations before dispatch. Check before and after each await, inside the storage lock before write, and before memory/status/outcome publication. Hydration must not replace a cell changed or requested since its read started. Use current dependencies or a current resource ref when constructing request parameters.

Latest-started wins is a proposed UI sequencing rule only: it prevents a superseded operation from replacing the selected result; it does not prove the winning response is newer in server T or authorize it. If R2 fails, R1 must not be promoted as an automatic fallback. Preserve any separately permitted preexisting informational cell, truthfully marked. An older observed denial can conservatively revoke still-active resource access even when obsolete for presentation; a subsequent release requires a new admission after that revocation. Ignore cross-account/old-resource-epoch denials. This avoids both stale-success resurrection and treating request order as chronology of server authorization. Review this fail-closed concurrency choice explicitly during implementation review.

Cancellation is an optimization, not the guard: aborted requests and already-issued storage writes can still finish. If revocation occurs after a durable write is issued, queue cleanup after it and suppress memory publication. Remount/process-death handling must not grant availability from leftover bytes.

**Policy boundary:** obsolete work cannot restore authority; sequencing mechanics are policy-independent engineering. The client cannot choose a new server T, compare device arrival times as server freshness, resume UNKNOWN, or claim exact freshness from request order. Missing server metadata remains unavailable proof, not a reason to change Option B.

## F4 — local input changes do not reconcile Health cache

**Observed:** Health subscribes to account identity and account cache cleanup (`HealthContext:192–225`), not maintenance/history/mileage mutations. `C/MaintenanceContext.tsx:250–265,405–423,449–465` completes/replays maintenance or queues pending intent and updates maintenance state, without Health notification. `C/HistoryContext.tsx:209–225,252–267` applies/replays event commands and refreshes history, without Health notification. `C/GarageContext.tsx:692–712,907–931` changes local mileage/ride state; `:354–380` reconciles sync observations. No Health invalidation hook is present in these inspected providers.

**Deduction:** accepted service/history data or optimistic mileage can coexist with a Health cell still marked `stale:false`. A Health request started before the change can later clear a naive stale marker. Pending local intent is not an accepted server input, but its coexistence makes a bare “current” interpretation ambiguous.

**Proposal:** a narrow account/resource Health-consistency notification at actual mutation/reconciliation boundaries. Track local pending/conflicted intent separately from acknowledged server-input changes. Increment an input-observation generation and invalidate the current-result association on affected factual changes; do not mutate the immutable result itself. Guard responses against that captured generation. Rejection/discard of local intent clears only its pending marker, not server freshness debt; an empty outbox is not canonical equivalence. Restart must recover pending/reconciliation status from existing durable domain stores or a reviewed persisted invalidation marker; do not create a Health queue.

Place notifications after durable local acceptance and after acknowledged server acceptance, before unrelated overview/history refresh can fail. Pull/replay/correction/deletion paths must notify too; retain account/resource guards on late acknowledgements. Use conservative “may affect Health / needs reconciliation,” not client recomputation, generic revision identity or inferred numerical change. Schedule-only edits, OCR text or upload bytes are not automatically accepted V9 evidence.

**Critical scheduling boundary:** `L/healthPhase9.ts:44–46` treats any stale cell as refreshable; `S:64–68` requests on that condition. The current Health GET is not calculation-free: `API:298–301` routes through `handleCurrent`, which calls `calculateAndPersist` at `:279–283`. Therefore wiring mutation → stale → existing effect is NOT the minimum safe fix: it could introduce calculation/retry policy. Separate presentation invalidation from an allowed request trigger before adding notifications. Preserve explicit user actions without inventing automatic mutation, reconnect, resume, failed-write or generic-sync triggers. Failure-induced repeated effect dispatch must be prevented, not replaced with a new retry schedule.

**Policy boundary:** detecting invalidation, withholding current claims and tracking pending facts are determined. Whether/when to perform a new calculation automatically remains Q12/P1-deferred; no queue, automatic UNKNOWN retry, automatic recomputation or server-current claim on reconnect is authorized. Exact reauthorization coordinator and offline field/storage contract remain dependencies. Do not permanently prohibit a future owner-approved trigger.

## Shared implementation boundaries and invariants

Future client-only first slice, subject to separate authorization:

| File/module | Smallest later change |
|---|---|
| `C/HealthContext.tsx` | guarded operation/hydration commits; per-resource/channel state; explicit discarded/error outcomes; current parameter capture |
| `L/healthCacheLifecycle.ts` | resource/request/input invalidation and serialized cleanup; preserve account cleanup isolation |
| `L/healthPhase9.ts` | presentation-state validation and trigger separation, without a calculator or canonical identity mapper |
| `S` | hide denied content; guarded/reset history and operation continuations; truthful informational state; no stale-driven implicit retry |
| `C/GarageContext.tsx` | narrow observed deletion/transfer/restore/input-change notifications; do not alter domain commands, outboxes or ownership authority |
| `C/MaintenanceContext.tsx`, `C/HistoryContext.tsx` | narrow local-intent and accepted/reconciled mutation notifications only |
| Health tests and screen tests | failure schedules in companion test plan; no Passport policy replacement |

Review actual transfer acceptance/restore callers and all Health consumers before editing; instrument only Health notifications at existing successful observation boundaries. Do not widen into new backend routes, auth, sync algorithms, candidate source, migrations or lifecycle command changes. If missing wire authority/epoch/disposition evidence prevents compliant presentation, record the precise dependency and withhold the unsupported claim; a separately authorized contract review is required, not fabricated metadata. Localization changes are limited to already-approved semantic distinctions once exact wording/field contract is reviewed.

Preserve frozen 9.0.0 scoring, Option B canonical identity, exact server T, full same-T equivalence/current access, ownership epochs, immutable history, STORED/LIVE_ONLY distinction, acknowledged terminal authority, UNKNOWN handling, and server C0/C*. Cache locks/generations are neither DB protection nor proof of these rules. LIVE_ONLY never becomes history; successful local storage is never server COMMIT. AI/presentation/cache cannot create authority. Subscription may affect legitimate access but cannot change Health truth. No TTL/lease, local calculator, Health outbox, credential work or change to closed gates.

## Adversarial challenge and readiness

Counterexamples require more than an added sequence number: R2 denial then R1 success; old denial after newer success; mutation during network or storage; resource removal/reacquisition with identical IDs; account A→B→A; history A delivered on B; hydration racing refresh; storage parse failure mistaken for network failure; one bike clearing another's error; pending intent discarded before an older request completes; reconnect triggering repeated stale effects. The companion matrix assigns each an expected guarded outcome and unresolved dependency.

Design is ready for a separately authorized implementation review of these bounded mechanics. It is not unconditional implementation approval: exact offline fields/lineage/lifecycle and missing authority representation need review; Q12 automatic calculation trigger remains deferred. No proposed correction proves a runtime fix, global confidentiality, exact-time server qualification or Health closure.
