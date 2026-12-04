# 4E — U/O lifecycle design

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Actual constraints and R3

`schema/rahal.ts:46–62` under `lib/db/src/` defines U PK, unique email and unique usernameCanonical. O (`302–307`) has owner PK and immediate declared U reference. A missing U is not equivalent to a missing O. Account bootstrap's verified identity/profile validation (`account.ts:44–92`) precedes one tx U UPSERT→O INSERT (`96–117`). Do not change the trusted-email/authentication contract.

Deletion uses O at 516, denies **any** retained ownership at 519–523, then ordered dependent deletion (`privateHistory.ts:258–270`), including I at 580, O at 583 and U at 591.

R3 is legitimate for an initialized **empty** account: deletion holds O; bootstrap updates U; deletion deletes O; bootstrap's O INSERT waits the pending unique-key deletion; deletion's U DELETE waits bootstrap U. No Health involvement. A retained-bike fixture cannot establish this schedule because its deletion is denied.

## Candidate L — insertion outcome, not unlocked existence inference

One future bootstrap transaction, after unchanged external identity/profile validation:

1. Attempt U INSERT with exactly the existing create fields, **ON CONFLICT(id) DO NOTHING**, returning whether this transaction actually inserted the row. Do not UPDATE an existing U at this step.
2. If inserted: own the new U, initialize O, return the same profile shape; preserve atomic U+O rollback. This is the real new-user branch, not a stale SELECT prediction.
3. If not inserted: initialize/lock O through the existing owner boundary, then perform the original profile-field update on the existing U and return the same shape. Do not reset clearEpoch or username state. Do not UPSERT a replacement U after a concurrent deletion.
4. If U disappeared before O's FK check or final existing-user update: fail/roll back; missing-row handling and its error precedence require adjudication. No invented retry or auto-resurrection.

The initial existing-key DO NOTHING is not a retained U profile tuple update. Its uniqueness wait occurs before this transaction holds O. For new U, existing committed O for an absent parent is excluded by the declared FK; this does **not** say concurrent O initializers can ignore parent visibility/FK failure.

This cuts the specific **existing-U update-held-while-requesting-O** R3 prefix. It does not prove all U index schedules acyclic. Isolation assumptions must remain current-read compatible; a cached absence or repeatable stale branch is not substituted for INSERT RETURNING.

## Alternatives rejected or incomplete

| Design | Defect |
|---|---|
| Blind O-first bootstrap | New account O FK fails before U exists |
| Delete U first | Children/FKs remain; parent deletion is not simply reorderable |
| Lock U FOR UPDATE first in deletion, then O | Existing writer can hold O and later request UF through I/E/BIL insertion. Deletion holds U waits O; writer holds O waits U: **N1**, even with different receipt IDs |
| Lock U KEY SHARE then upgrade after O | Compatible initial locks do not serialize; blocking upgrades against other holders can create new waits. H4's NOWAIT upgrade is Health-specific, not permission to copy a global protocol |
| Bootstrap U and O in separate committed transactions | Breaks original U+O/profile atomicity; partial account can survive second-phase failure |
| SELECT U exists, then choose branch | Races with deletion and concurrent creation; source does not establish a durable existence decision |
| L insertion-outcome split | Smallest defensible candidate here; conditional R3 cut, but concurrent deletion/error and cross-account unique-index behavior remain open |

## All ten lifecycle cases

| Case | L behavior / limitation |
|---|---|
| 1. Existing U/no O | No initial U UPDATE; O initializer arbitrates uniqueness and UF, locks O, then updates profile. Concurrent initializer can win; no reset of epoch |
| 2. Existing U/O | Initial conflict-do-nothing → O → U profile update. Opposes no delete O→U prefix for the same owner |
| 3. Brand-new U | Actual INSERT winner owns new U → O; U/O commit or rollback together. Other bootstrap waits U key before holding O; an independent child initializer cannot assume visibility of uncommitted U |
| 4. Empty account eligible for delete | O arbitrates existing branch. Deletion between initial U conflict and O can remove parent; candidate fails rather than recreates U. Exact response/timing versus current UPSERT unresolved |
| 5. Retained ownership denied delete | Same O and retained-E guard; do not move denial after cleanup or weaken retention. No successful-delete R3 fixture here |
| 6. Concurrent bootstrap retries | New-U winner at PK, existing branch at O. Profile values still applied atomically; ordering under concurrent different profiles is not promised last-arrival order |
| 7. Concurrent delete retries | Existing delete remains O-first. First may delete U/O; later initializer may fail UF. Do not change this into unconditional idempotent 204 |
| 8. Bootstrap versus transfer | Existing branch takes one O then U update; transfer takes sorted both O before Q/P/E/UF. Keep sorted order and both initialized-account checks. Parent tuple/index interactions remain in graph |
| 9. Bootstrap versus maintenance/import | Same owner O serialization; maintenance/import retain own authorization/epoch/state checks. New U creates no motorcycle or permission to import after clear |
| 10. Bootstrap versus access reconciliation | Same owner O prevents concurrent existing-owner profile branch versus helper body; profile changes are not capacity grants. Reconciliation still only changes allowed P fields |

## R4 — user uniqueness cannot be omitted

Mounted username route (`account.ts:181–200`) locks its own U, checks cooldown/window, then updates the globally unique usernameCanonical. Choose two initialized, cooldown-eligible accounts with distinct valid handles a and b. Both submit legitimate authenticated requests to claim the other's handle; denial is expected if occupied, but that does not exclude intermediate waits.

Under ordinary immediate unique-index update semantics, both UPDATEs may install their own new tuple versions before completing index checks. A's uniqueness check of b then waits B's in-progress old/new tuple outcome; B's check of a waits A's. Source schedule:

```text
name-A: U(A) update → unique(b), dependent on transaction B
name-B: U(B) update → unique(a), dependent on transaction A
```

This is a **source-derived reachable candidate native wait cycle**, not a runtime observation. It needs no O, I, invented FK or provider assumption. SELECT FOR UPDATE on each own row is real; ordinary availability lookups elsewhere do not reserve the names. Unique-error mapping at 205–207 occurs after the index check, not before the possible wait.

The expanded design cannot certify this U-participant subgraph acyclic without adjudicating that collision schedule. L and all four R2 families leave it unchanged. B classification for username payload alone does not remove its U locks from the relevant application graph.

Email is also globally unique. L's existing profile update and current UPSERT can contend across accounts on email keys; verified identity must not be replaced with caller assertions. Exact feasible email-transition cases require a separate, bounded user-uniqueness analysis; no unsupported claim that the identity provider prevents every database collision. Username R4 does not depend on that uncertainty.

## Disposition

R3 has a bounded **conditional design cut**, not an implemented fix. Remaining design: insertion-outcome bootstrap's deletion-race/error contract and cross-account username/email uniqueness collision handling, preserving existing authentication, cooldowns, uniqueness and rollback. No schema fields, global gate, arbitrary timeout, retry policy or Health lock expansion is proposed.
