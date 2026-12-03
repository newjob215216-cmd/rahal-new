# D1/D4 interaction

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

| Concurrent operation | Interaction with proposed existing-O Health protection |
|---|---|
| Owner-first receipt command | If command owns O, Health must reject a conflicting nonwaiting scoped acquisition, not wait on I. If Health owns O, command cannot progress to fresh I. Replay terminal branch remains outside Health |
| Motorcycle create | Fresh O-first protects population once fully deployed. Existing I-first remains a writer-cycle risk; Health never helps by acquiring I |
| Legacy ride create | Actual callback must join O-first; completed preflight does not count |
| Bootstrap | New U insertion can precede O. Missing-O Health rejects; existing-O Health blocks O continuation but must not request that bootstrap's U |
| Username/email | Health acquires neither U nor unique keys. B1 native contention remains outside Health; no assumed native acyclicity |
| Deletion | Existing O blocks O-first deletion before child cleanup. Health must not later acquire I/U and complete a reciprocal dependency |
| Transfer | Sorted owner set may wait for Health O; Health cannot acquire transfer credential/I resources in response |
| Access reconciliation | Health requires protected complete access population, billing/time guards and no bootstrap helper; no Health CR/proposal/outbox involvement |

D1 changes no catalog issuer. Therefore owner-first command surgery does not solve D4 catalog predicate or output uniqueness protection. Likewise D4 cannot resolve D1 by taking I or U.

Fixed B1 retains native username/email schedules. C2/C3 permits clean committed new insertion, never restoration of old authority. These do not authorize automatic retry, global locks or new owner generation fields.
