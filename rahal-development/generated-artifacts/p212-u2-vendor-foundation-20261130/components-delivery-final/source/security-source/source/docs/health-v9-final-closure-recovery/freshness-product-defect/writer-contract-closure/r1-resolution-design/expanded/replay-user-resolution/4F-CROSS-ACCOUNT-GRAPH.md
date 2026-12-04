# 4F — Cross-account dependencies

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

U(A/B) are distinct parent tuples; UN/UE are global username/email unique keys; O(A/B) are distinct owner rows; I(A,key) is owner-scoped. UF denotes actual child INSERT/update FK work, not every read or ON CONFLICT no-op. Unique checks can wait transaction outcomes even without an explicit FOR UPDATE.

| Actor | Source-derived retained transaction dependencies |
|---|---|
| Username A/B | own U FOR UPDATE→UN target→U update result (`account.ts:181–200`) |
| Email/bootstrap A/B | U PK/UE arbitration and profile update→O INSERT (`account.ts:98–116`) |
| Delete A/B | O→retained-E guard→children→I delete→O delete→BIL/P→U delete (`account.ts:516–591`) |
| Raw receipt A/B | I unique/UF→O for sync/clear; I/UF→P/S for ride (`sync.ts:181–198,541–545`; `ride.ts:142–164`) |
| Garage create/legacy ride | optional prefixed I/UF→O; legacy O preflight already ended (`garage.ts:299–315,874–893`) |
| Billing/entitlements | O→BIL unique/UF→access P (`billing.ts:139–182,296–300,344–346`) |
| Ownership transfer | sorted complete O(A,B)→Q→P/access→E/UF→recipient I/UF→private/Y (`ownership.ts:29–37,415–543`) |
| Admin provision | U FOR UPDATE→admin principal→admin audit UF (`lib/provisionAdmin.ts:10–40`); no O continuation |
| Other user children | Audit, subscriptions, upload claims, owner epochs, sale receipts, passport shares, component evidence have schema FKs; apply actual insert/update/delete branch, not conceptual ownership |

Constraint sources: `lib/db/src/schema/rahal.ts:46–62,262–271,302–307`; migrations `0000_baseline.sql`, `0001_sync_foundation.sql`, `0004_slow_patriot.sql`, `0018_phase14_billing.sql`, `0022_phase18_admin.sql`, `0052_public_usernames.sql`, `0057_component_lifecycle.sql`. None makes I depend on O or current E.

## Combined cycles

* **R3:** bootstrap existing U update→O; eligible empty-account delete O→U.
* **R4-UN:** A own U→UN(b) depends B; B own U→UN(a) depends A. Legitimate requests can reach updates even though successful swapping is not intended.
* **R4-UE:** analogous cross-email transition when trusted profile inputs permit it. Application does not implement global provider-account exclusion; do not assert external behavior proves impossibility.
* **N1 rejected:** proposed parent-exclusive-first actor U→O; ordinary O holder inserts I/BIL/E and waits UF. Distinct I text suffices. This is not fixed by changing receipt namespaces.
* **R1/R2:** raw I can equal complete short maintenance/garage constructed key; mismatching request hash is evaluated only after claim arbitration. All five fresh callback order changes must be simultaneous for the proposed cut.

## What is not an edge

Email verification, authentication and public discovery are not database locks. Admin list/activity reads (`routes/admin.ts:229–295`) do not update U/I. Username availability lookup does not reserve a name. Initial transfer routing reads do not retain Q/P locks. Same raw text under different owners does not share I; UN/UE remain global despite that separation.

Source searches found serving U mutation in account bootstrap/username/delete, development mock initialization, and existing-user admin provisioning lock. No enabled uncharacterized U mutator was identified. Test fixtures/migration DML are not promoted to ordinary serving writers; admitting an additional operator requires its real graph.

The shared-I search returned ten route files: account and ride perform deletion/redaction; admin reads activity; the eight claim-bearing files are sync, ride, garage, maintenance, history, components, ownership and manufacturerKnowledge. Issuers save their new responses inside the domain transaction. Owner initialization occurs in the shared garage helper, sync handlers, account bootstrap/import, ownership helper and guarded development mock; caller routes using the shared helper retain their own transaction boundaries. U reads in storage, AI, credit creation and simulator lookup are ordinary reads, not extra U mutation authorities.

No Health resource is added to this graph to solve these application cycles. Current database constraints prevent committed orphan children; they do not prove an acyclic acquisition order.
