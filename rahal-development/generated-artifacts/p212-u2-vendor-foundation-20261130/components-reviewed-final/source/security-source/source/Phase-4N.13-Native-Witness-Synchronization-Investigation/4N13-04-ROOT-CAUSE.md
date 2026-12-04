# Current witness failure root cause

**Established fixture synchronization limitation:** cases:46 resolves entered immediately after tx.execute returns its pending operation. cases:54–57 then permits the independent observer query to run, with no server-state barrier in between.

The local gate in primitives.cjs is a plain one-shot Promise resolver. It has no relation to network flush, Execute receipt, native function evaluation, lock queue insertion or visibility to another backend.

The synchronization lost is therefore:

```text
client initiated operation
  → local entered gate opens
  → observer may query now

missing prerequisite:
target native lock request is already queued
```

The one-shot native assertion is a safety guard, not a readiness wait. It correctly refused to inject when the required witness was missing. Its inability to wait for readiness is the limitation; weakening the assertion would remove the protection.

The retained native timeline proves the race actually happened. It does not prove a product executor failure, a missing BEGIN acknowledgement or a PostgreSQL lock visibility bug.

## Additional specificity limitation

observer:23–27 captures activity and locks in separate statements. observer:36–37 checks any Lock wait and any ungranted advisory row for the target PID. It does not correlate those observations to the intended lock key, exact database/lock tag or known blocker.

That omission is not an observed wrong-lock incident here. It matters for any future readiness design: a generic advisory-wait event must not authorize termination of a backend waiting on some other key.

The current SQL snapshots are not an atomic lock-and-terminate operation. Even an improved readiness signal must retain the blocking session and revalidate the exact target rather than promise impossible permanent state from an earlier sample.
