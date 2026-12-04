# 4G — Bootstrap/deletion contract options

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

**No policy selected.** In particular, C1 is not silently preferred because it sounds conservative.

## Existing source versus policy

`artifacts/api-server/src/routes/account.ts:96–117` performs U UPSERT then O INSERT atomically. Deletion at 511–592 owns O, refuses any retained ownership, then deletes dependent state, I at 580, O at 583 and U at 591. `lib/privateHistory.ts:258–270` fixes dependent deletion order.

Current bootstrap can wait for a deletion and then insert U. The 4E L proposal is not implemented, and INSERT DO NOTHING's result would not establish whether an earlier account existed at request arrival. Source has no account-generation/tombstone mechanism. This package does not create one.

## Offered contracts

* **C1 — Delete-wins:** define overlap as bootstrap accepted by the server before a concurrent successful deletion commits and not yet finally resolved at that commit. Such bootstrap must fail; it is not fresh creation and must not retry. Owner must ratify this observable overlap definition. Enforcing it across processes with existing state is unproved.
* **C2 — Bootstrap-wins:** an authenticated concurrent bootstrap that actually inserts U after successful deletion may create a clean account. “Wins” does not mean restoring deleted state, ignoring uniqueness or overriding a deletion-retention refusal. No automatic retry is included.
* **C3 — Linearization at user insertion:** actual successful U insertion, made durable by transaction commit, defines the new account boundary. Conflict/update of an existing U is continuation, not a new account. “Generation” here is a policy concept, not a new column or claim that the same identity can be technically distinguished across lifetimes.

C2 authorizes the overlapping creation outcome. C3 additionally specifies its decision event. They are related but not interchangeable; choosing C2 still requires ratifying the creation boundary. No source-supported C4 with stronger guarantees is established.

## Twenty required cases

| Case | C1 | C2 | C3 |
|---|---|---|---|
| Existing U/no O | Continue if no successful overlapping deletion; otherwise fail | Existing-account continuation allowed | Existing U continuation, not new generation |
| Existing U/O | Same | Same existing profile update | Same |
| Deletion owns O | Must not return overlapping bootstrap success if deletion wins | May wait; only actual post-delete insertion permits fresh creation | Insertion/commit determines outcome |
| Pending U deletion | Cannot treat later insertion as authorized new account for overlap | Later insertion may create clean account | Committed insertion is new boundary |
| Initial INSERT waits | Delete commit requires overlap failure | May resume to actual fresh insertion | Wait outcome determines continuation vs insertion |
| INSERT loses | Existing branch must still obey delete-wins; stale existence not enough | Existing branch is continuation, not forced recreation | Conflict result is not new generation |
| INSERT wins after deletion | Must fail/roll back, no automatic recreation | Legitimate clean creation if commits | New account at committed insertion |
| Second bootstrap | Must independently classify overlap; no retry shortcut | PK winner creates; others may continue that account | Only insertion winner defines boundary |
| Transfer | Retained ownership still blocks deletion; no bypass | Same | Same |
| Receipt claim | Cannot manufacture U to replay | Deleted I not restored; new command requires fresh authorization | Same; old text key can be reused after actual receipt deletion |
| Account history | Existing retained histories protected by deletion guard | No deleted history restoration | No historical rebasing into new generation |
| Username | No overlap recreation; original successful deletion removes local handle | New U has no previous username; old handle not reserved | Same; insertion does not reclaim handle |
| Email | Verification/uniqueness unchanged | Verified email may be assigned subject to B policy | Same |
| Ownership epochs | No epoch rewrite | No recovered prior ownership or automatic new bike epoch | Same |
| clearEpoch | Existing value not reset by continuation | New O starts at source default 0; old client requests still need scrutiny | Same; policy generation not encoded in receipt or epoch keys |
| Privacy | Strong deletion finality goal; enforcing overlap unresolved | Must not restore receipts, locations, uploads, credits or private data merely from identity match | Same; generation label is not new access authority |
| Account identity | External authenticated principal remains; deletion does not prove external identity deletion | Same immutable external user ID may identify a newly created local U | Conceptual lifetime differs; stored identity ID remains same |
| History survives? | Only records legitimately retained under existing retention rules | Never resurrect deleted rows; external/audit retention not globally promised erased | Same |
| Can account be recreated? | Overlapping bootstrap cannot; a later explicit new creation policy must be separately distinguished | Yes, by admitted insertion winner | Yes, by committed insertion |
| Resurrection or new account? | Overlap re-creation forbidden resurrection | Explicitly accepted new account, not historical restoration | New account by declared linearization; cannot retroactively rename restored state |

## Costs

| Option | Semantic/privacy/availability tradeoff | Concurrency and graph | Scope and schema |
|---|---|---|---|
| C1 | Strongest overlap deletion finality; denies otherwise successful bootstrap; no replay/no-op substitute | Requires reliable overlap knowledge; neither stale read nor FK alone supplies it; parent-first can create N1 | Not established as surgical or schema-free. Durable lifetime/coordination may be needed, but no mechanism is proposed or authorized |
| C2 | Accepts clean re-creation after deletion under same principal; must be clear to owner/end user | Does not itself resolve R3 or U uniqueness; no retry | Closest to a source-permitted outcome; no schema inherently required; later ordering design still needed |
| C3 | Precise committed-insertion boundary, not request-arrival deletion priority | Avoids pretending conflict observation is a lease; does not prove acyclicity | No schema required for policy label alone; enforceable cross-lifetime distinction is unproved without additional state |

C1's failure code, C2's creation acknowledgment and C3's distinction from continuation require owner approval; existing generic storage errors are not automatically the desired policy. None restores old I or replays deleted commands, alters transfer epochs, or expands Health's locks. All eventual implementations require later native qualification. Future affected boundaries only: account bootstrap/deletion and their existing U/O/I/child lifetime contract.
