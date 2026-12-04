# Adversarial dependency proof

No runtime schedules executed. “Removed conditionally” refers to the specific edge under standard declared constraints and successful proposed gates, not overall closure.

| Attack | Source feasibility / implicit edge | Victim and stale-output conclusion |
|---|---|---|
| Health user→owner INSERT; writer owner unique→user FK | Possible with review candidate prefix and active insert-first owner helper | Either victim; later NOWAIT insufficient. Targeted owner gate removes this pair conditionally |
| Health P→O; writer O→P | Candidate target-first order versus owner-first commands | Explicit cycle if waiting; row NOWAIT removes its requested wait, not initializer implicit wait |
| Health output gate→P; purge P→output DML | Real purge order | Health must NOWAIT P; controlled failure only with known cleanup. Waiting P would complete cycle |
| Health P→snapshot unique; writer snapshot unique→P FK | Possible for noncoordinated output issuer; not asserted for identical serialized owner-helper routes | Either victim; output gates remove concurrent DML unique owner before root locking |
| Health catalog SHARE→P; writer P→catalog ROW EXCLUSIVE | Material if a root-held branch mutates catalog; full branch inventory needed | OPEN; do not assert a runtime cycle solely from relation names |
| Catalog source INSERT→P FK; Health P→catalog SHARE | Declared motorcycle_sources FK and candidate order | Potential cycle; NOWAIT catalog gate rejects its own edge if used before waiting |
| Sync operation unique→O; maintenance O→operation unique | Actual opposite order; collision namespace feasibility must be established | OPEN source-level potential. Later body-hash mismatch does not erase uniqueness wait |
| Existing child edit vs parent-only protection | Child UPDATE may not reacquire unchanged FK key | Can change canonical source after C* without waiting on P; complete child locks required |
| New child vs existing-row-only protection | FK key check/reparenting | Can enter predicate after C*; parent key protection or source relation exclusion required |
| Partial result locks vs hidden summary/correction rows | M all-record aggregate; H anti-join outside returned window | Material stale result possible; lock complete population/predicates |
| Same-key different UUID snapshots | Independent identity index | UUID not protection; winner/loser rules and output gates required |
| Category partial/duplicate | Category FK and unique constraint | Transaction failure must not publish partial success; category completeness checked on reuse |
| Old format or epoch winner | Active index differs from proposed canonical partial index | Reject incompatible winner; no fallback |
| Existing tuple-only reader under relation gate | ROW SHARE can coexist with SHARE ROW EXCLUSIVE | Gate does not exclude FOR UPDATE readers; explicit row requests need NOWAIT or a proved no-wait path |
| REINDEX / DBA / provider | Outside application scope; index relation locks may conflict | No victim or maintenance-safety guarantee; known failure or UNKNOWN per frozen terminal rules |
| Runtime old/incompatible issuer | Capability not fully established | OPEN, not dismissed as source absence; no final A until excluded or covered |

No timeout value proves which participant dies first. PostgreSQL deadlock detection may abort either; a Health abort prevents that transaction's new output if rollback is known, but writer victimhood remains a product side effect. A connection/ACK failure is not proof of rollback. This report does not redefine terminal rules.
