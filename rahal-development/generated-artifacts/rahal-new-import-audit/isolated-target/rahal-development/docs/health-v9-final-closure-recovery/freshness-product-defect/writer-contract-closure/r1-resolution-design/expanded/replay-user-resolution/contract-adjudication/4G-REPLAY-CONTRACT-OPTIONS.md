# 4G — Replay contract options

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

**Owner choice is pending.** Options are contracts to adjudicate, not proposed code or an acyclicity finding.

## Current source

Paths are relative to artifacts/api-server/src. `routes/sync.ts:69–102,181–198` separates unique INSERT arbitration from a subsequent ordinary response read; initial status is applied with `{}`. Only committed rows are externally visible. Replay precedes new-command owner initialization/epoch equality, subject to existing authority/evidence gates. `ride.ts:140–164`, `garage.ts:299–315,856–893` retain distinct validation and replay points; legacy ride has an earlier committed access preflight. Maintenance `348–390` and components `143–157,223–239` require current target checks earlier. Deletion `account.ts:580–591` removes I/O/U atomically; ride retention `ride.ts:586–597` rewrites response across owners. Transfer `ownership.ts:415–464` uses early replay and a later recheck under sorted owners.

I references U, not O or current ownership epoch. A missing O does not invalidate a receipt by FK alone. These facts do not imply a single atomic claim/authorization/delivery event.

## Contracts offered, not selected

**A1 — Historical replay linearization:** honor the existing route's committed-receipt observation after its existing prechecks. Receipt delivery is historical acknowledgment, not new domain authority. Preserve existing arbitration/read behavior and error order as the compatibility target; this does not approve the 4F plain-SELECT replacement.

**A2 — Current-authorization replay:** every replay additionally requires current authority for the affected target at a defined server-side decision point. Proposed precedence for owner review: existing early malformed/auth/authority denials remain first; current-access denial precedes returning or comparing a stored payload that would disclose inaccessible state. This changes historical raw-route behavior. “Current authorization” is not automatically re-running every freshness/state-token check; owner must ratify that distinction and the targetless clear/creation cases.

**A3 — Committed receipt plus current safety:** retain historical acknowledgment but revalidate a defined minimum safety set: authenticated principal corresponds to receipt owner; U still exists; response is observed in its currently permitted redacted form; existing route-specific prechecks remain. This proposed safety set does **not** add universal current motorcycle ownership. Safety failure precedes payload/mismatch disclosure. The owner must explicitly accept old-owner delivery of retained, permitted historical content or add target ownership (which moves it toward A2).

No A4 is offered: current source establishes route-specific hybrids, not another complete general policy. None of A1–A3 has been selected.

## Fourteen required cases

| Case | A1 | A2 | A3 |
|---|---|---|---|
| Pending I insertion | Existing unique arbitration resolves outcome; SELECT absence is not clearance | No replay until committed receipt and current access decision | No replay until committed receipt and safety decision |
| Pending I deletion | Preserve old arbitration/read behavior, not a new early snapshot shortcut | Must define current-access decision relative to deletion; deny if absence established | Must define U/receipt safety decision relative to deletion; stale probe alone insufficient |
| Pending response redaction | Response at existing observation point; not delivery-time latest guarantee | Access alone does not sanitize response; redaction decision must also be bound | Redaction is explicitly a safety requirement at server decision point |
| Late commit after miss | Do not silently replace available historical replay/mismatch with owner failure | Current denial may precede a now-available receipt; explicit semantic cost | Safety denial may precede available receipt; accepted only by owner |
| Same key/different body | Original route mismatch and prechecks | Current denial before disclosure, then mismatch; changed precedence | Safety denial then mismatch; changed precedence |
| U exists, O absent | Stable early replay can avoid O | Must define current-access treatment without assuming O creation harmless | Missing O alone does not fail minimum safety set |
| U missing | Valid committed I cannot survive FK-backed completed deletion; no recreation | Deny, no bootstrap | Deny, no bootstrap |
| Old owner after transfer | Existing route gates determine return; raw and maintenance differ | Deny motorcycle replay if current authority lost | Historical delivery possible under minimum set; explicit privacy acceptance required |
| A→B→A | Old owner/key can replay old response, not reapply | Current ownership may permit historical receipt; epoch is not rewritten | Same retained key; no new epoch or mutation |
| Duplicate fresh commands | Original atomic claim/domain/response still required | Same; replay authorization is not permission for duplicate execution | Same |
| Response in memory when deletion commits | No retroactive revocation | Authority means last server decision, not delivery-time guarantee | Same; no recall after transmission |
| Deletion error precedence | Existing route outcomes retained, including gaps | Current denial can replace historical replay or mismatch | Safety denial can replace historical replay or mismatch |
| Replay is mutation? | Historical delivery, never domain re-execution | Historical delivery with current gate, not a new command | Historical delivery with safety gate |
| Establishes current authority? | No, except what earlier route checks actually established | Yes only for defined scope/time, not future actions | Only minimum safety assertions; not current motorcycle ownership |

## Costs and boundaries

| Option | Concurrency / availability / graph | Privacy / transfer | Scope and schema |
|---|---|---|---|
| A1 | Least semantic change; preserves difficult claim/read and late-result obligations; no graph closure implied | Preserves existing route-specific historical exposure | Potentially surgical only if original semantics can be preserved; no schema inherently required, feasibility unproved |
| A2 | More current dependencies and denial opportunities; missing/deleted targets reduce replay availability; new edges need design review | Stronger current-target restriction but changes old-owner receipt access; does not restore/revoke history | Several routes and targetless cases affected; no schema inherently required, not proven surgical |
| A3 | Limited safety checks may be smaller, but checks versus deletion/redaction still need a defined observation point | Bounded historical exposure; stronger redaction rule must not be described as already implemented | Potentially surgical once exact safety set fixed; no schema inherently required, feasibility unproved |

All retain authentication architecture, raw IDs, hashes, owner-scoped receipt identity, domain atomicity and official mileage authority. None requires Health to acquire I or other application resources. H4 remains a separate protected action. A2/A3 change historical **access/delivery semantics**, never historical Health snapshots. Later native qualification is required for any eventual implementation.

Future affected boundaries only: sync/ride/garage receipt handling, existing maintenance/component/transfer gates, account receipt retirement and ride response redaction. No edits or implementation snippets are authorized here.
