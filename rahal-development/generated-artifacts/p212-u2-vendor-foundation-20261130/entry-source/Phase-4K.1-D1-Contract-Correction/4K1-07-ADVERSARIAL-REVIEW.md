READ-ONLY DOCUMENTATION CORRECTION · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Adversarial consistency of the written correction

This is the requested **desk-level contract assessment**, not a code/test/runtime review result. Installed source was inspected only; no fault execution or qualification code exists from this phase.

## Attacks and contract responses

| Attack on interpretation | Corrected written response | Remaining later obligation |
|---|---|---|
| “Caller receives error, so the shared client is safe” | Reports 01/02 separate caller outcome from next-borrower safety; no such inference | Prove actual clean state or safe non-reuse/disposition under supported fault behavior |
| “Private abort survived; ignore possible release failure” | Continuation requires complete normal wrapper completion and positively clean planned rollback; finalization error stops | Qualify release/error timing and checkout disposition |
| “ROLLBACK threw; catch the original planned object anyway” | Only exact invocation-private qualified boundary permits continuation; rollback failure/UNKNOWN never translated into sentinel | Future local source conformance and fault evidence |
| “BEGIN failure executes finally, so checkout always accounted” | D:184 precedes try/finally; reports 01/02 explicitly require failed-BEGIN accounting | Qualify both known failure and ACK-loss cases |
| “Queryable/ready boolean means idle transaction” | Installed client tracks transaction status separately; pool does not test it; reports 01/02 forbid readiness-as-proof | Actual transaction/client disposition correlation, not added production guards |
| “Fatal removal proves all failure classes safe” | Fatal path is one class; queryable errors, timeout and delayed messages are separate A–I rows | Class-specific supported driver/transport evidence |
| “Lost ACK can later be retried because rollback probably happened” | UNKNOWN remains absorbing for automatic request flow; later cleanup may protect pool but not restart request | No retry/fresh continuation; final commit ambiguity kept separate |
| “No timeout is explicitly configured in source, so omit F” | Applicable configuration not inferred from a connectionString or code default; row F requires supported/present applicability evidence | Document exclusion or qualify actual conditional path; no timeout added |
| “Peer rollback proves I am new” | PI-02/04/09 require this waiter's returned insertion row; another peer may win first | Actual per-waiter INSERT/R evidence |
| “JSON null/empty/malformed response is a NEW marker” | Report 04 forbids every payload-based inference; matching remains existing | Raw/ORM helper transformation and payload trap qualification |
| “Missing after conflict means try fresh” | Original absent-row/error behavior retained; no repair claim or new failure normalization | Per-route missing/conflict schedules and wrappers |
| “Initial probe NEW can decide final NEW” | Probe insertion is deliberately abandoned; final independently arbitrates after O | Final result independence under peer commit/rollback |
| “Multiwaiters must have one ever-NEW probe” | Sequential NEW probes may each roll back; only retained same-key final commit/durable effect is unique | Report 03 distinguishes provisional outcomes from durable effects |
| “Commit a new probe to demonstrate PI-08” | Forbidden. Committing holder must be valid final transaction or labeled native fixture | Qualification scope must not contradict protocol |
| “Two new same-owner finals directly race on I” | They normally serialize first on O; PI-06 separates reachable holders from primitive fixtures | Prove actual route order; label primitive evidence honestly |
| “Use an old writer as holder after activation” | EX10 unchanged; no unsafe coexistence is authorized to manufacture a test | Separately authorized negative/primitive cases, not live deployment |
| “Need pool fix? Hide it in tiny route helper” | Report 05's stop/new-scope rule prohibits implied reset/recycle/wrapper/fourth-file machinery | If actual evidence demonstrates necessity, request new scope; no workaround now |
| “A written correction implies runtime qualifies / source edits allowed” | Report 06 leaves G2/G4/G5/G6/G7 closed/unrun | Separate implementation-authorization review, source conformance, qualification and activation |
| “Rewrite old reports so the historical B disappears” | Only eight new files permitted; operative narrow addendum preserves prior evidence | Baseline SHA256 comparison and exact inventory |

D/P/C/Q source aliases above are defined in report 01. Claims about native outcomes remain qualification requirements, not established facts.

## Compatibility with owner-approved D1

* Initial committed matching receipt stays terminal replay. None of the correction requires later O/ownership/delivery reauthorization.
* NEW evidence and qualified full rollback strengthen proof of the already-approved path, not its semantics.
* Loss of priority, peer wins, late O failure/contention, clean recreation and statement-time receipt remain accepted.
* No U/account bootstrap, generation/key/status/schema change or historical Health authority restoration.
* UNKNOWN remains terminal. Protecting a future borrower is a separate prerequisite, not permission to restart the failed caller.
* Optional-no-I paths, legacy preflight once, frozen request values and original live suffix remain unchanged.
* Exactly three potential production files; actual need for another mechanism returns to the owner rather than silently widening scope.
* EX10 remains full fence/drain, independent of pool qualification.

## Written-correction completeness check

| Required correction condition | Evidence in this package |
|---|---|
| Named mandatory K-POOL-01 | Report 01 §2 and report 06 §§3/6 |
| Every abnormal state A–I | Report 02, nine individual rows including applicability/accounting |
| Caller vs next borrower | Report 01 §3, report 02 acceptance rules, report 06 evidence packet |
| Probe/final PI-01–PI-10 | Report 03 complete matrix/stage/reachability distinction, report 06 §4 |
| Independent NEW; no shape/null inference | Report 04 operative clause/five exact source claim forms |
| No hidden authorization | Reports 05/06 permission ledger and stop rules |
| Conditional three-file validity | Report 05 exact boundary decision; report 06 failure gate |
| No contradiction with approved semantics | Compatibility assessment above, no new semantic exception |

## Desk conclusion

The two specified written defects are addressed with acceptance conditions rather than recovery design. No unresolved **written-contract** contradiction was found in the bounded correction. Actual K-POOL-01 and PI behavior remains **NOT RUN / UNPROVEN**, not solved by documentary assessment.

Nothing here establishes that safe abnormal client reuse is already guaranteed, that outside-boundary changes will never be required, or that implementation/activation is authorized.
