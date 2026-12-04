# 4E — cross-owner and cleanup compatibility

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Source: `ownership.ts:29–63,415–543`. Confirmation initially reads recipient I without reservation, discovers routing, then locks sorted distinct issuer/recipient O, Q, P, access/capacity and current E before atomic recipient claim. Credential/privacy/epoch/P/Y/audit/response changes commit together. Keep this protocol unchanged.

| Required scenario | Current fact and candidate disposition |
|---|---|
| A→B | Both O sorted before Q/P/E; recipient I only. A+D single-owner fresh commands cannot hold I before their own O; no new recipient-only preliminary lock for transfer |
| B→A | Retire B's E and create new A E; O clearEpoch is separate, not automatically incremented by transfer |
| A→B→A | Old A I key can still exist. Keys are not epoch scoped; old response is not fresh acceptance or a second mileage increment |
| Simultaneous opposite transfers | Same complete sorted owner set; do not weaken to target-first or recipient-first. New U-first coordination C would require a separate proof and is rejected |
| Old-owner receipt | Transfer does not delete all I. Source redacts component transition operation fields at 498, not shared I keys |
| New owner same text | Different owner means distinct I unique key; still fresh authorization required on miss |
| Old-owner replay after return | Raw early-replay behavior remains historical response at its permitted point; maintenance/components/legacy preflight retain earlier current checks |
| Partial cleanup | E retirement/new E, private sessions/audit deletion, sale archival, component evidence/redaction, P owner update and response are one tx (`466–541`). No partial commit introduced |
| Account deletion after transfer | Retained historical E still triggers `account.ts:519–523`. “No current bikes” does not make deletion eligible |
| Bootstrap after transfer | L changes no P/E or receipt namespace; existing O→U update only. Do not reset clearEpoch, username state or account history |
| Legacy route during transfer | Original preflight may finish before transfer; actual fresh command rechecks P owner/access after O. D must not move replay before the preflight. Both garage callbacks included, not just preflight helper |
| Ride/create during transfer | Fresh candidate owns O before I, then retains ride's P-before-existing-S recheck and current garage capacity/configuration checks; transfer cannot bypass O. Old matching raw receipt may still replay before target checks |
| Maintenance during transfer | Existing O/workshop/P/state checks before I retained. No early replay shortcut; evidence/mileage authority unchanged |

## Cleanup and visibility

Motorcycle purge (`garage.ts:156–214`) is P-first, no O; it deletes C/X and dependent records with authorized purge flags. Saved-ride purge (`ride.ts:566–604`) is R→Y→existing I response redaction across owners→R delete. Account deletion is O→dependent/I/O→U, with retained-E denial. These remain distinct actors.

Storage cleanup (`storage.ts:131–156`) discovers original owners by ordinary reads, sorts them, then acquires O/rechecks references. Private-object job claim (`privateObjectCleanup.ts:86–106`) is a completed statement before callback; no artificial J→O lock spanning the provider phase. Credit recovery O→CR/proposal remains unchanged.

Candidate D does not prove privacy equivalence merely by preserving transfer cleanup. A read during uncommitted receipt deletion can return an old payload that current unique arbitration would wait to resolve; a read around ride response redaction can choose a different visible response version. These are the exact remaining replay-lifecycle adjudications, not authority to return private history to a new owner.

## Outcomes by risk

* **New owner-order inversion:** none established for A+D's one-owner callbacks against unchanged sorted transfer. C-U introduces a parent/owner inversion and is not adopted.
* **Replay change:** stable ordinary hits can preserve route-specific behavior; deletion/redaction/late arrival cannot yet be claimed equivalent.
* **Privacy regression:** not implemented; candidate cannot be approved until replay/redaction timing is adjudicated. No old-owner response is transferred to a recipient I.
* **Cross-owner key collision:** identical text alone does not collide because owner_id differs. Global U email/username uniqueness is a different cross-account resource and remains open.
* **Epoch regression:** no candidate epoch reset/key rewrite; fresh commands retain existing route-specific access/E checks.
* **Duplicate acceptance:** fresh claim/domain/response remain one tx; read miss never authorizes execution. Rollback and lost ACK retain existing distinctions. A second matched receipt returns data, not reapplied mileage/service.

This is scoped source reasoning, not a global acyclicity or runtime privacy PASS.
