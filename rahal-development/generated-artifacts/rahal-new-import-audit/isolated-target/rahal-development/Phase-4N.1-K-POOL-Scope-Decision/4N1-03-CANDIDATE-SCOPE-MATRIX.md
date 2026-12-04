SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Candidate scope matrix

All entries below are **design assessments, not implemented or qualified**. Scope is ordered by authority introduced, not merely file count. “Covered” means the stated design has a source-supported enforcement point and still needs later qualification.

## Candidate definitions and exact prospective files

| ID | Candidate / responsibility | Files that would change later |
|---|---|---|
| R0 | Retain route-only choreography and clarify errors | At most `artifacts/api-server/src/routes/{sync,ride,garage}.ts`; no new lease authority. Insufficient. |
| W1 | Correct the existing Drizzle transaction wrapper's lease lifecycle | Logical vendor target D `node-postgres/session.js:180–194`; a reproducible vendor patch would additionally require repository package/patch registration and lockfile changes, not an ephemeral node_modules edit. No patch artifact is created here. |
| W2 | Application-owned, explicit D1 transaction executor using the existing pool and driver; **recommended** | New `lib/db/src/transactionDisposition.ts`; a narrow export in existing `lib/db/src/index.ts`; five entry-closure bindings in existing `artifacts/api-server/src/routes/sync.ts`, `ride.ts`, `garage.ts`. Total prospective production set: five files, two beyond the prior route boundary. |
| P3 | W1 or W2 plus pool-level fail-closed disposition enforcement | W2 set or W1 patch set plus installed P `index.js` via a maintained package patch/fork and package/lock registration. Broader, conditional on a demonstrated inability of supported release/removal APIs to honor the contract. |
| G4 | Transaction owner + pool + driver protocol changes | P3 scope plus installed G `lib/client.js`, potentially `lib/query.js` and `lib/connection.js`, and corresponding maintained packaging. No evidence presently makes this necessary. |
| I0 | Evidence-only instrumentation, not production disposition | A separately authorized isolated qualification fixture only, outside production; current `.qualification/phase4n/runner.cjs` remains unchanged. Not a remediation candidate. |

Vendor symbols D/P/G/Q are expanded in report 02. W1 is fewer logical behavior locations but changes a vendor implementation, affects all its users, and carries upgrade/build-variant obligations. W2 is the smallest targeted **application-owned authority expansion**, not a claim to be the fewest possible changed bytes.

## Failure coverage

Legend: **Y** = design covers through stated lifecycle ownership; **Q** = requires precise supported-runtime qualification; **N** = cannot guarantee it; **Obs** = can observe only. Y never means PASS.

| Requirement | R0 | W1 | W2 | P3 | G4 | I0 |
|---|---|---|---|---|---|---|
| Prevent next-borrower contamination | N | Y/Q | Y/Q | Y/Q | Y/Q | Obs |
| Failed BEGIN after checkout | N | Y: move into lease guard | Y: guard starts at checkout | Y with owner | Y with owner | Obs |
| Rollback rejection / queryable aborted client | N | Y: unsafe removal | Y: unsafe removal | Y | Y | Obs |
| Lost rollback ACK | N | Y: never clean-release on uncertainty | Y: same | Y | Y | Obs |
| Fatal connection loss | Not full accounting | Y/Q: remove, stop | Y/Q: remove, stop | Y/Q | Y/Q | Obs |
| Delayed ReadyForQuery / pending exchange | N | Y: retain lease or remove | Y: retain lease or remove | Y with owner | Y | Obs |
| Release/finalization failure | N | Q: exact-once ownership and vendor postconditions | Q: same; no blind second release | Q: may be needed if public contract cannot ensure removal/accounting | Q: not unlimited tolerance of a broken runtime | Obs |
| Pool accounting | N; BEGIN gap | Y/Q: exactly one lease terminal action | Y/Q: same | Y/Q | Y/Q | Obs |
| All other ambiguous termination | N | Fail closed, Q by family | Fail closed, Q by family | Same | Same | Obs |
| Configured supported query/connect timeout | Not full safety | Q: treat rejection as uncertainty, not ACK | Q: same | Same | Same | Obs |

ACK loss without a timeout/error may leave a query pending. Holding the lease excludes reuse, but does not establish bounded caller termination or pool availability. No arbitrary deadline is added; a later design must identify actual supported termination/cancellation signals and separately qualify liveness. This limitation applies to every Y above. Fault injection into pool internals that violates the declared vendor contract cannot be assumed solved by W1/W2; report 05 states the escalation criterion.

## Normal behavior, dependencies and principles

| Candidate | Normal successful behavior | Retry? | Reset/recycle? | Timeout? | Schema/global coordination? | New abstraction / portability / principle assessment |
|---|---|---|---|---|---|---|
| R0 | Unchanged | No | No | No | No/No | No abstraction; portable but violates next-borrower safety for the observed path. |
| W1 | Preserve BEGIN, callback, COMMIT/ROLLBACK and result; acknowledgement governs release | No | No SQL reset; remove only unproven/broken leases | No invented deadline | No/No | No new app API, but maintained vendor delta. Portable only on declared package contract. Compatible if properly qualified; wider implicit reach is undesirable. |
| W2 | Same successful SQL order/results/isolation, plus disposition proof; no extra normal reset/query | No | Targeted physical eviction for unproven state, not reset/reuse or whole-pool flush | No invented deadline | No/No | One narrow executor abstraction, no writer manager. Uses portable PostgreSQL/pg contracts; compatible with principles under report 06 constraints. |
| P3 | Same goal, greater shared-pool reach | No | Individual eviction; no automatic pool flush | Not inherently | No/No | Vendor/pool policy expansion, no current necessity. Risks affecting unrelated producers. |
| G4 | Same goal, largest semantic/maintenance risk | No | Individual eviction | Not inherently | No/No | Driver-specific protocol work only if required evidence emerges; not a Replit workaround. |
| I0 | Production unchanged | No | No recovery allowed | No production timer | No/No | Isolated observation is portable when it preserves actual native semantics; cannot satisfy K-POOL-01 by itself. |

“Individual eviction” is an explicit exception to retaining a client: without clean termination proof, reusing it contradicts K-POOL-01, while holding it forever does not solve accounting/availability. It is not chosen to make a test pass. Do not discard every ordinary business error if a full rollback and idle acknowledgement are proven.

## Selection constraints

W2 may not silently replace the application's entire DB export, change Health's executor, modify D4/H5, alter helpers/domain suffixes, or create a generic recovery API. If the later file-level design cannot preserve the needed Drizzle transaction/query semantics inside the five-file set, return for scope review rather than widening it.

Release failure, no-signal ACK loss and native queue/removal behavior remain explicit proof obligations. This phase identifies the smallest owner boundary; it does not assert that a candidate implementation already satisfies every matrix row.
