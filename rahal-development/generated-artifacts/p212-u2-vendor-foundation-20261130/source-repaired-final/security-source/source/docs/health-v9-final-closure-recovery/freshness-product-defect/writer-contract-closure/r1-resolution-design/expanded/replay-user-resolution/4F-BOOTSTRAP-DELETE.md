# 4F — Bootstrap and missing parent

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Current bootstrap `routes/account.ts:96–117` is U UPSERT→O INSERT in one transaction. Current deletion `511–592` is O→dependent/I/O deletion→U. L is proposed only: U INSERT ON CONFLICT(id) DO NOTHING RETURNING; actual insert winner U→O; existing-key outcome O→U profile UPDATE.

An inserted row belongs to the inserting transaction and can safely select its new-user branch. A **DO NOTHING existing-key result is not a durable parent lease**. It does not retain the existing profile UPDATE lock that the old UPSERT did.

| Required stage/case | L result and compatibility |
|---|---|
| Existing U, absent O | Attempt initializer with UF, then lock O and update U. Success if parent remains; no epoch reset |
| Existing U/O | Existing branch O→U update; specific R3 inversion cut |
| Existing U, delete begins after decision | Delete may remove U/O before initializer; result is stale decision, not permission to insert U |
| Delete owns O | L existing branch waits at O initialization/lock without owning U profile update |
| U deletion pending | Initial U conflict may wait deletion; if insertion actually succeeds after deletion, it is a new insertion outcome, not an “existing U” branch |
| Initial DO NOTHING | Reliably records that statement's result, not continued U existence |
| O initialization | Parent FK validates existence; if deleted, fails. Cannot silently fall back to bootstrap creation |
| Final profile UPDATE | Must require a returned existing U; zero rows cannot be reported as successful saved profile |
| Bootstrap commit | U+O creation or existing update atomic; no partial committed profile |
| Delete commit | Existing-branch parent may disappear; fail and roll back. Exact error remains unadjudicated |
| Delete rollback | Waiting branch may continue against original rows; rollback not equivalent to disappearance |
| Second bootstrap | U PK arbitrates actual creation, O existing branch serializes; second can race deletion in the same way |

## Newly explicit resurrection ambiguity

If bootstrap invocation begins while U exists but its **first INSERT** waits a pending deletion and then inserts after that deletion commits, L's returned “inserted” branch can create U/O again. Current UPSERT can also create after deletion. Neither a returned INSERT flag nor an ordinary preliminary SELECT distinguishes “legitimate new account” from “in-flight bootstrap recreating a deleted account” across all schedules.

Thus “no silent resurrection” cannot be proved merely by prohibiting fallback insertion in the existing branch. A second existence read has the same race. The source has no durable deleted-account generation/tombstone in this contract; adding one is out of scope. This is a concrete semantic boundary, not permission to add a schema field.

For a definitely existing branch that loses its parent, **failure with rollback** is the only conservative proposed outcome: no receipt exists to replay, no-op success misstates profile persistence, retry is forbidden. Mapping it to current ACCOUNT_STORAGE_UNAVAILABLE versus a new explicit deletion outcome needs adjudication. This proposal is not claimed identical to old UPSERT.

## Rejected alternatives

* U DELETE first violates child dependencies. Swapping O/U deletion alone does not remove other U child FKs.
* U FOR UPDATE first globally creates N1: writer holds O, tries new I/BIL/E UF; bootstrap/deleter holds U, waits O.
* U KEY SHARE then upgrade is neither exclusive uniqueness coordination nor proof against upgrade cycles. Even before upgrading, a retained parent KEY SHARE followed by waiting for O can cycle with deletion holding O and requesting U DELETE, which conflicts with that KEY SHARE. Parent existence cannot be leased this way while leaving deletion's order unchanged.
* Separate committed U then O breaks atomic creation.
* Automatic retry or final UPSERT can resurrect; neither allowed.
* Keeping old U UPSERT retains R3. FK enforcement ensures referential integrity but does not order every application's waits.

Transfer sorted O order and retained-E deletion denial remain unchanged. Existing account maintenance/import/access operations require their original O and domain checks; L confers no new authority. Resolve the lifecycle linearization contract for a bootstrap overlapping successful deletion, including initial-insert re-creation, before selecting an implementation.
