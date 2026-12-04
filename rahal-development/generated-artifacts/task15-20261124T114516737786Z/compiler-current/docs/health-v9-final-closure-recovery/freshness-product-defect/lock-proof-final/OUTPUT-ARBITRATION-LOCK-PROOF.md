# Output arbitration proof

Active `routes/healthIntelligence.ts:167–207`: owner/access/epoch check → snapshot lookup → categories → INSERT ON CONFLICT(motorcycle_id,calculation_version,input_fingerprint) DO NOTHING → inserted row or winner SELECT → categories only for inserted row → final DTO lookup, in one ordinary transaction. It does not use canonical format arbitration or C* equality.

Review candidate `b/artifacts/api-server/src/lib/healthPhaseActions.ts:75–120`: equality → pg_try_advisory_xact_lock of canonical key → epoch/format-aware lookup FOR UPDATE NOWAIT → INSERT/DO NOTHING → winner reread/category integrity. This ordering is useful but not proof against nonparticipating issuers.

## Dependency absent from a root-only argument

Snapshot INSERT may reserve/check output uniqueness before checking motorcycle FK. Thus:

```text
Health holds motorcycle FOR UPDATE
Other output writer owns an uncommitted matching unique key
Other writer awaits motorcycle FK KEY SHARE
Health tries same output identity, waits for unique owner
```

UUIDs can differ and the identity index still conflicts. ON CONFLICT does not remove waiting. The exact writer must be capable of bypassing the same owner/advisory lock: active same-owner Health normally serializes through owner state, so this schedule is **not asserted against two identical active current-route invocations**. It remains material for mixed/compatibility output issuers until excluded or natively fenced.

## Smallest output-specific candidate tested by this analysis

Before taking source/parent row locks, acquire SHARE ROW EXCLUSIVE NOWAIT on `health_category_results`, then `health_snapshots` in that fixed order. All normal INSERT/UPDATE/DELETE of either output relation requires conflicting ROW EXCLUSIVE; existing output DML rejects Health before C*, and later output DML cannot reserve a competing key until Health releases. This serializes Health output transactions relation-wide, with a real throughput cost; it does not redesign other writers.

Retain the gates through COMMIT. Equality remains before any identity lookup/arbitration. The first lookup is a nonauthoritative miss/hit until current scope and exact key are checked; then any advisory arbitration uses **try**, not waiting. Winner reread uses the same canonical predicates. No categories are written by a loser.

New snapshot/category FK parents must be Health-held (motorcycle) or inserted by the same transaction (snapshot). Existing read-only FOR UPDATE lockers are not excluded by the output relation mode; a winner row lock must therefore remain NOWAIT if needed. Immutable winners may be read without claiming that relation locking blocks all tuple readers.

This closes the particular speculative-output-DML cycle after successful output gates, under ordinary DML constraints. It is not a global index/REINDEX fence and not yet a complete integration proof with catalog/source/owner gates.

## Attacks and disposition

| Attack | Source-level answer |
|---|---|
| Same key, different IDs | Identity index arbitrates independently of PK; gates prevent competing output DML after acquisition |
| Same random ID, different key | PK uniqueness can fail; UUID probability is not proof. Fail transaction, do not silently reassign/retry |
| Category duplicate | Category unique index enforces one per snapshot/category; unexpected duplicate is failure, not partial-success permission |
| Winner after conflict | Require same format/epoch/version/key and complete category set; never a looser fallback |
| Stale winner/C* mismatch | Reject before lookup/output; output locking cannot repair stale C0 |
| Epoch mismatch | Reject, even if old active unique key lacks epoch; canonical and legacy paths must remain separate |
| Older stored instant | No retiming/history update; only already-approved LIVE_ONLY rules after full current admission |
| Loser/winner ordering | Loser cannot insert categories; gates and common transaction protect atomicity, not transport ACK certainty |
| Output purge | Ordinary DELETE conflicts with gates. Purge can hold P first, so acquire gates before P and use NOWAIT for later row locks; do not wait while closing the cycle |

Unresolved activation condition: all output issuers and transitive trigger/index operations must fit this declared DML scope, and the complete combined acquisition sequence must be checked. Output gates alone do not warrant final A.
