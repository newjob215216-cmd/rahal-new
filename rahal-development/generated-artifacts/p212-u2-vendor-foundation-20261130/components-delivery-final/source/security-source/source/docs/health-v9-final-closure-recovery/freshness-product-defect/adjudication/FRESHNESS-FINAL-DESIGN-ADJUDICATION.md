# Final freshness design adjudication

**B. DESIGN INSUFFICIENT — MORE DESIGN REQUIRED.**

Plan only. No implementation authorization is issued. The conditional two-phase direction remains useful, but current source does not prove the required invariant. This is not a finding that broader architecture is necessarily required.

## Evidence boundary

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-FRESHNESS-REMEDIATION-ADJUDICATION-AND-_1791303437843.txt`.

Use the source-bound inventory in `../FRESHNESS-DEFECT-ANALYSIS.md`, sections 1–5, as an incorporated part of this adjudication. Its H/M/G/S/I/E aliases denote active source; C denotes the **review-only** tree under `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/`. Candidate code is not proof of production integration. The retained qualification witness is not rerun here.

Active H:173–207 was rechecked: initial calculation still precedes transaction; access/epoch precede lookup, but C* does not exist. Candidate executor/protection were also rechecked. No database-installed facts were acquired.

## Twenty determinations

| # | Determination |
|---|---|
| 1 | C0 must contain precisely the admitted Option B projection: format/version/motorcycle, ownership epoch/start, time bucket, exact mileage, maintenance status/knowledge/currentMileage/items/nextMaintenance/breakIn/thresholds/history/conflicts/discrepancies, safe evidence and safe history. Item/completion/metadata/occurrence/provenance fields are enumerated in active S:34–92 and the incorporated analysis section 4. Exact T and trusted owner/configuration/context are separately bound guards, not invented fingerprint members. |
| 2 | Capture before Health calculation, inside a protected coherent source-read phase replacing H:174's unprotected load. Maintenance-derived material must be produced at the same fixed T. |
| 3 | Retain private copied canonical bytes and detached numerical input; callers receive neither mutable authority nor a self-asserted receipt. Candidate live-admission:128–169 illustrates private copies/WeakMaps; raw producer admission remains unresolved. |
| 4 | C* must repeat M:63–107 motorcycle/configuration/fact-source-version selection; M:108–134 conflict selection; M:144–203 all-record occurrence summaries/anchors; H:85–91 ownership, H:115–120 direct services, H:125–139 active history; then unchanged maintenance/evidence construction H:92–148 and the approved projection. Preserve query ordering, limits, predicates and timestamp origins. M's capped display history is not a substitute for summaries. |
| 5 | Yes, reconstruction needs protection through final persistence, not just a final reread. Otherwise a writer can commit immediately after its last read. |
| 6 | Conditional necessary coverage: catalog predicates via SHARE locks over configurations/sources/versions/facts/conflicts (candidate also includes extracted chunks); motorcycle root, complete existing maintenance/history/ownership children; owner/user plus complete entitlement/subscription/garage access set. Parent FOR UPDATE plus verified immediate enabled FKs must prevent inserts/reparenting. Complete rows and phantom protection are both necessary. Exact minimal lock order is not yet proved. |
| 7 | The same protection must remain held for initial lookup, unique arbitration, winner reread, snapshot/category writes and final transaction outcome. Releasing it after equality defeats the guarantee. |
| 8 | Native locks can cover ordinary source DML from sync/ride mileage, maintenance, history, catalog, ownership/transfer/deletion and billing/access writers if their complete targets/constraints/order are verified. Source examples: sync:115,319; ownership:50–68; G:35–129. No complete writer roster or victim-safety proof is established here. |
| 9 | Ordinary direct DML respecting verified native locks is a possible narrower guarantee. Disabled/bypassed FKs/triggers, privileged direct SQL, schema changes, provider maintenance/autonomous behavior and unknown issuers are not universally covered. |
| 10 | NOWAIT/lock-timeout errors must terminate without retry, with native cause retained and acknowledged rollback where possible. Bounds need approved evidence, not guessed milliseconds. Timeout does not prove that another writer cannot be a deadlock victim. |
| 11 | Acknowledged rollback removes transaction-local snapshot/category and access-reconciliation effects. It does not undo already committed middleware/bootstrap phases. Lost rollback acknowledgement cannot be promoted to known rollback. |
| 12 | Lookup only after equality/current access. Arbitrate exact approved format/epoch/version/identity; complete winning categories must be verified. Active H:201's lookup is not a canonical winner protocol. Do not reuse legacy hashes by inference. |
| 13 | Keep snapshot and all categories in one owned transaction; category error aborts it, never commits partial output. Atomicity alone does not establish freshness or category completeness of an existing winner. |
| 14 | Freshness rejection cannot become LIVE_ONLY success. The admitted unchanged-input, older same-bucket winner case is distinct; preserve exact T without rewriting the stored winner. Candidate actions:125–126 is after comparison. |
| 15 | Commit sent without definitive ACK remains UNKNOWN; no success, assumed rollback, automatic replay or winner fallback. Active route's generic 503 does not classify the database outcome. |
| 16 | Revalidate owner/deletion/access/epoch and admission in the protected current phase; require equality in addition. Subscription expiry uses current authorization time, not fixed calculation T; row locks alone cannot freeze clock expiry. |
| 17 | With complete verified lock/predicate/FK protection, covered ordinary writers cannot commit a relevant mutation in the last-read-to-write window. Present active source lacks that protection; candidate coverage and assumptions remain unproved. |
| 18 | Narrow native-lock/owned-phase integration may close this window without broader architecture, but minimal order, producer fidelity and writer/implicit-lock proof are outstanding. Broader architecture is not established as necessary. |
| 19 | Current architecture cannot guarantee the invariant. Candidate intent and byte comparison do not prove complete admitted current material or bounded terminal behavior. |
| 20 | Minimum exact change cannot honestly be approved yet. H loader and persistence regions are necessarily implicated, plus trusted admission/protection/executor and possibly Health-specific ingress. See scope document; no permitted editing list is issued. |

## Decisive unresolved source obligations

1. **Producer fidelity:** active S's decoded-Date proof differs from the raw-query path described in the retained policy. Candidate live-admission:118–126 still constructs a decoded-date proof. Prove the actual selected producer and precision-preserving representation; do not normalize timestamps to make admission succeed.
2. **Isolation:** candidate executor:290–295 comments READ COMMITTED but sends plain `BEGIN`; that excerpt does not explicitly select isolation. Require an established/verified session isolation or explicit transaction-local selection in a later authorized design. An old repeatable-read snapshot could invalidate the final-currentness argument.
3. **Lock order/implicit work:** candidate protection:4–50 locks target before owner state and initializes owner state. Existing G:178–181 initializes/locks owner state first. Explicit NOWAIT does not settle implicit initialization/FK/index waits or deadlock-victim safety. Parent/FK predicate coverage and actual constraint metadata remain proof obligations.
4. **Storage and outcome:** active migration 0012:23 declares legacy uniqueness; candidate canonical discriminator/storage assertions are not installed facts. Executor:305–336 distinguishes ACK states and UNKNOWN, but integration, delayed callbacks, poisoning and output delivery still need complete proof.

## Options adjudicated

All are evaluated for the same invariant; no mechanism solves calculator correctness, canonical freshness, application concurrency, maintenance conflicts, provider autonomy and terminal authority simultaneously.

| Dimension | Final reread only | Protected capture → detached calculation → fresh protected current phase | Single protected transaction |
|---|---|---|---|
| Guarantee | Detect visible earlier differences only | Conditional complete protected equivalence before every output decision | Conditional stable capture through calculation/output |
| Proof obligation | Cannot close post-read race alone | Full producer/dependency/lock/isolation/terminal proof | Same proof plus longer lock-hold/expiry justification |
| Race remaining | Hybrid reads and after-read mutation | Unproved protection/producer/implicit-lock/expiry boundaries | Same, plus prolonged contention |
| Lock scope | Existing owner lock insufficient | Catalog predicate and scoped parent/complete-child/access coverage | Same complete coverage |
| Transaction scope | Existing final transaction | Separate coherent capture/current owned phases | Capture through output in one transaction |
| Application writers | Unprotected canonical writes | Conditional native-lock coverage; no universal advisory participation assumed | Same; greater contention exposure |
| Maintenance | Unbounded implicit waits remain | Qualified local bounds needed; no universal REINDEX fence | Same limitation |
| Commit unknown | Must remain UNKNOWN | Owned terminal classification needed | Same requirement |
| Implementation surface | H loader/final check | H + admission/protection/executor + scoped ingress | H + same helpers, different phase placement |
| Protected files touched later | H necessarily; no calculator | H necessarily; exact helper activation unresolved | H necessarily; calculator must remain unchanged |
| Schema impact | None solves missing protection | Canonical storage compatibility unresolved | Same compatibility issue |
| Migration impact | None proposed | No migration authorized; separate disclosure if required | Same |
| Test impact | Post-read counterexample rejects option | Full matrix in adversarial document | Same plus long-hold and phase-contract controls |
| Broader architecture | Additional protection required | Not proven necessary, not excluded by evidence | Not proven necessary; departure from detached direction requires approval |
| Decision | REJECT as insufficient | WITHHOLD sufficiency until listed gaps resolved | WITHHOLD; not a narrower proven remedy |

**Invariant retained:** persistence only when complete immutable admitted C0 equals fresh protected C*, current authorization/ownership/access/admission remain valid, and no Health persistence side effect precedes that decision. No generic revision coupling, silent retry, partial categories, stale success or history mutation.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
DESIGN INSUFFICIENT — MORE DESIGN REQUIRED
```
