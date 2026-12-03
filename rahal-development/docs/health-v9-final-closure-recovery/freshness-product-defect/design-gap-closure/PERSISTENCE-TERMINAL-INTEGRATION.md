# Persistence and terminal integration

Active H and review-only C aliases: `CANONICAL-FIDELITY-LEDGER.md`. No activation or new terminal policy.

## Output ordering

| Boundary | Active source | Required design / candidate reference |
|---|---|---|
| Initial calculation | H:174 outside final transaction, no immutable C0 | Protected admitted capture, fixed T, private input, unchanged detached calculation |
| Access/epoch | H:186–193, then no C* | Current access/epoch/admission plus complete protected C* comparison |
| Snapshot / canonical lookup | H:194 legacy hash lookup | Equality FIRST; C actions:70–88 compares before advisory identity arbitration/lookup |
| Snapshot insertion | H:196–200 | After equality; canonical format/epoch/version/identity, no inferred legacy bridge |
| Duplicate arbitration / winner | H:199–201 | Same protected decision covers initial and conflict-winner reread; C actions:81–104 illustrates ordering |
| Category insertion | H:202–205 same transaction | Only for inserted snapshot; exact complete category set. C actions:115–120 validates winner completeness |
| LIVE_ONLY | Not present in active H | C actions:121–129 only after admitted equality and valid winner; older same-bucket instant yields live result at original exact T, no retiming or history change |
| History persistence | Snapshot/categories are retained history | No update/recalculate/backfill of old snapshots; purge remains separately authorized scope |
| COMMIT | H delegates transaction promise | Owned executor acknowledges terminal before delivery, preserves knowledge on later disposal failure |

Existing winner + differing C*: reject **before lookup**, not reuse winner, not LIVE_ONLY. Older instant + equal admitted material/current access: only approved LIVE_ONLY behavior; stored winner retains its original calculatedAt. Candidate canonical storage assertions/format are not established in active legacy schema.

Snapshot/category insertion is atomic under the transaction if rollback/commit is known; concurrent independent tampering is not repaired by a transaction label. No snapshot/category output side effect before comparison. G's owner-state initialization/classification and middleware's separately committed access checks are non-Health-output effects that must be declared; they cannot be said to roll back with a later phase.

## Exact error/outcome map

Candidate `C/lib/healthPhaseExecutor.ts:15–21,250–277,305–341` records phase, outcome, SQLSTATE, operation and abort observation; current H:284–290 instead maps known configuration/context/access errors and otherwise generic HEALTH_UNAVAILABLE 503. **No complete active freshness-terminal mapping exists.** Preserve the adopted state machine; do not invent a new HTTP code or turn 503 into rollback evidence.

| Cause / observation | Required application outcome | Rollback / disposal / delivery |
|---|---|---|
| C mismatch / admission invalid before output | Controlled domain failure only if terminal phase is known; otherwise UNKNOWN | Candidate names HEALTH_INPUT_CHANGED / HEALTH_ADMISSION_FAILED, not proof they are active. Roll back phase; no lookup/retry/fallback |
| Access/epoch lost | Existing authorized access/not-found failure semantics with terminal truth retained | No stale DTO. Known commit followed by expiry denial stays COMMITTED internally, not retroactive rollback |
| NOWAIT or lock timeout, SQLSTATE 55P03 | Controlled failed phase if acknowledged rollback; otherwise UNKNOWN | Preserve actual cause/operation; no automatic retry |
| Statement cancellation 57014, deadlock 40P01, serialization 40001 | Same failed-phase/terminal distinction | Do not assume Health is always chosen victim; no new retry loop |
| Unique violation 23505, FK 23503, check 23514 | Failed phase unless the exact approved ON CONFLICT winner path handled the conflict before error | Not permission to bypass equality or salvage a partial snapshot |
| Successful COMMIT acknowledgement | COMMITTED; success only if DTO/admission/delivery checks also valid | Release healthy lease only after phase closure and no in-flight work |
| COMMIT command returns ROLLBACK | ROLLED_BACK, failure | No stored success |
| Commit sent, ACK missing/transport uncertain | UNKNOWN | No replay, winner lookup, assumed rollback or success. Destroy unsafe lease; record persistence ambiguity |
| Rollback sent, ACK missing | UNKNOWN unless another definitive terminal ACK already established outcome | Sending rollback is not proof of no commit |
| Failure before BEGIN dispatch | NOT_STARTED where actually established | Late pool acquisition disposed; not retroactively allowed to dispatch |
| Connection failure during active work | Known terminal if definitive ACK already received, otherwise UNKNOWN | Poison/revoke capability; no unsafe connection release |
| Late query/pool/provider callback | Cannot reopen phase or publish result | Candidate bounded/poison checks:220–277,304–336. Integration proof still required; callback completion is not new authority |
| Client disconnect/no response | Delivery absent; DB outcome retained separately | Does not prove cancellation, rollback or no persistence. No stale payload on another channel |
| Disposal failure after known terminal | Retain known terminal plus disposal error | Do not downgrade acknowledged commit to “no writes”; no success if delivery invalid |

Bounds must be evidence-qualified across acquisition, statements, phase and cleanup. No arbitrary numeric timeout is introduced. Native SQLSTATE alone classifies cause, not terminal certainty.

## Six guarantees remain separate

Calculator correctness is unchanged numerical behavior; freshness is full protected input equivalence; application concurrency is native/source-writer coverage; maintenance is bounded conflict behavior; provider autonomy is an explicitly unproved boundary; terminal authority is acknowledged COMMIT/ROLLBACK or UNKNOWN. None substitutes for another.

REINDEX may conflict before or after relation preclaims, during loader or output index work. Fail bounded, roll back when outcome can be established, otherwise UNKNOWN. No global maintenance fence, invented retry or source mutation to accommodate the provider.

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
