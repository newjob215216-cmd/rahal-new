# 4F — Deletion and response visibility

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Exact source boundary

`routes/account.ts:511–592`: O acquired; transaction-local purge flags; **any retained ownership** denies deletion; dependent cleanup; I DELETE at 580; sync changes/entities; O DELETE at 583; billing events/purchases/entitlements/subscriptions, slots/subscriptions, motorcycles; U DELETE at 591. `lib/privateHistory.ts:258–270` executes callbacks sequentially. All commit or roll back together. There is no externally committed intermediate I-gone/U-present stage in this deletion transaction.

An empty initialized account can pass the ownership guard. “No currently owned motorcycle” does not imply eligibility after transfer.

`routes/ride.ts:566–604`: lock expired R; redact sync entities/changes; ordinary SELECT matching I responses across **all owners** by officialRide/row/entity/top-level ride ID; UPDATE each I.response by owner/operation; delete R. No I key or request hash rewrite. This worker does not acquire O. Response read and rewrite are not a global receipt authorization mechanism.

## Required outcome table

“Legal replay” below means allowed by the existing route's earlier gates and matching hash, not universally current authorization. C/E mean their existing-hit probe; after probe rollback their fresh branch has the late-result limitation.

| Event | Current claim/read | R-A | R-B | R-C / R-E | R-D |
|---|---|---|---|---|---|
| Old committed I, no contender | Replay or mismatch after claim then SELECT | Replay/mismatch at SELECT | Same result with new tuple lock | Original behavior | Early variant A; mandatory O variant adds owner work |
| Pending deletion of I | Unique arbitration waits deleter; commit can lead to new claim/FK error; rollback permits old replay/mismatch | May immediately return old committed response/mismatch | Wait; commit removes matching row, rollback returns old | Original arbitration before any fresh probe release | Early variant A; post-O waits deletion |
| Pending redaction | Claim/read follows existing index/version behavior; ordinary response SELECT can read old committed version; no “always blocks” claim | Can return old committed response | Wait on redactor, then updated or rolled-back version | Same old protocol on hit | Early/late snapshot differs |
| Deletion committed before read/claim | I and U absent; no replay; new I fails FK unless separately recreated account exists | Miss then O FK failure | Same | Probe I FK failure | O FK failure |
| Redaction committed before observation | Match returns redacted response; mismatch still hash based | Redacted response | Redacted response | Redacted response | Redacted if observed after commit |
| New command after deletion | Cannot create U; FK failure, not authenticated bootstrap | Same, but O may fail first | Same | I probe may fail first | O may fail first |
| Same command after deletion | Receipt no longer exists; no right to replay; parent failure | Same | Same | Same | Same |

If deletion begins **after** replay reads a response, that data can already be in application memory when deletion commits. No current code revokes an HTTP response retroactively. The compatibility issue is choosing a different observation/wait point, not claiming such delivery is impossible today.

If only O is absent but U and I remain, stable early replay remains possible. If U is gone while a committed I remains, that contradicts the declared I→U FK under valid source constraints; do not invent a normal “orphan receipt” mode.

## Commit versus rollback schedules

* Delete holds O and removes I uncommitted. R-A can return old I regardless of the subsequent delete outcome. R-B waits. R-C/E waits in the old claim. Commit means disappearance/parent failure; rollback restores replay opportunity.
* Fresh duplicate during delete cannot infer absence from a SELECT. Final atomic claim is mandatory; after committed deletion it cannot perform domain work without U.
* Different-body duplicate during delete can mismatch immediately under A; current unique claim can instead wait deletion and then fail FK. Equal HTTP generic failure classes would not prove equal precedence.
* Redaction commit replaces only response. Same hash must replay the redacted response when that is the observed committed version; different hash still mismatches. A fresh command with a different key still needs current target authorization/state and cannot recover a purged ride by using the old response.
* Redaction rollback leaves original response. A pre-rollback read was committed-old, not dirty; nevertheless its timing may differ from a locking-hit design.

The authority contract is route-specific: maintenance/current component access before replay, raw receipt routes' earlier replay, and transfer's early/read-under-owners sequence must remain separate. “Historically visible” is not “currently authorized.”
