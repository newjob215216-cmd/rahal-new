# Freshness remediation options — not implementation approval

**CURRENT ARCHITECTURE INSUFFICIENT. DESIGN ONLY.** Source aliases and exact dependency inventory are defined in `FRESHNESS-DEFECT-ANALYSIS.md`.

## Separate guarantees

| Domain | Required claim | What does not establish it |
|---|---|---|
| A. Calculator correctness | Unchanged V9 numerical function over admitted detached input at exact T | Freshness byte comparison; no numerical oracle run here |
| B. Canonical freshness | Complete C0 equals protected C*, same T/scope, valid current access/epoch | Revision, equal output, hash alone, reread without protection |
| C. Application concurrency | Complete relevant writer overlap protected, Health yields under conflicts without unproved writer-victim behavior | Cooperating owner lock alone; timeout alone; assumed universal writer protocol |
| D. Database maintenance | Bounded failure with known terminal classification where possible | Table NOWAIT preclaims as universal index fence |
| E. Provider/autonomous activity | Explicitly evidenced supported scope and unknowns | Brand, quiet logs, locks supposedly binding unrestricted administrators |

## Option 1 — final complete reread and equality alone

- **Guarantee:** detects committed differences visible to the final reconstruction; rejects the recorded pre-transaction mileage schedule if capture and reconstruction are complete.
- **Exact boundary:** split H:80–165 into source/input capture and unchanged numerical execution; compare before H:194.
- **Race remaining:** mutation during multi-query reconstruction or after its last read and before write/commit. Under an old repeatable-read snapshot, committed changes can be invisible. A second read is not a freshness fence.
- **Database assumptions:** final reads actually observe current committed data on one known connection; assumption still insufficient alone.
- **Application-writer assumptions:** would require quiescence for the entire read-to-write window; not established.
- **Maintenance limitations:** ordinary queries can block on index/relation/implicit locks; no bound introduced.
- **Failure:** mismatch must throw/reject before lookup/insert and rollback any transactional side effects; no retry/fallback.
- **Frozen semantics:** can preserve calculator and Option B if implemented with exact approved projection; does not prove the invariant.
- **Implementation surface:** H loader/persistence seams and trusted canonical capture helper; no formula edits.
- **Proof required:** all source and post-read schedules, coherent capture and exact byte representation. **Not acceptable as a standalone remedy.**

## Option 2 — protected capture, detached calculation, fresh protected persistence

**Recommended direction for a separately approved surgical plan, conditional on proof; not ready to implement.** This follows the review-only C runtime/action boundaries rather than inventing a global gateway.

- **Guarantee:** conditional on complete source protection, C0 is coherent and immutable; C* is reconstructed at the same T after acquiring protection in a fresh transaction; byte/context/scope/epoch/access equality precedes every persistence/reuse decision. Protected sources cannot commit a material change until the final transaction releases protection.
- **Exact boundary:** capture scope/T before H:174; capture transaction and detached input replace its unprotected loader call; pure calculation outside DB phase; current transaction replaces H:184–207. Protect and reauthorize before fresh collection; compare before H:194. Candidate C runtime/live-admission/actions illustrate these seams.
- **Race remaining:** unknown/unprotected writers, incomplete child/FK/predicate coverage, session escape, invalid timestamp admission, access expiry and maintenance/terminal transport uncertainty. Each remains a gate, not an exception hidden behind equality.
- **Database assumptions:** fresh READ COMMITTED collection after all required locks; actual constraints/triggers/FKs/namespace and decoder behavior match the reviewed proof. Same physical transaction connection for all queries. Complete protection remains held through outcome, not released after comparison.
- **Application-writer assumptions:** ordinary DML honors native locks; enumerate actual writer lock ordering and mutation sets. No requirement that every writer adopt a new advisory protocol. Catalog SHARE protection prevents inserts/updates/deletes to catalog dependencies while held; root FOR UPDATE plus validated immediate FKs can protect child insertion/reparenting, and complete child row locks protect existing rows. These are conditional lock arguments, not installed facts.
- **Maintenance limitations:** candidate relation preclaims are not a universal REINDEX fence. Use justified transaction-local bounded conflict handling only after qualification; do not select the retained probe's 1 ms as production policy. Implicit FK/unique/initialization/commit waits and writer-victim safety require separate proof.
- **Failure:** mismatch/unprovable admission rejects before identity lookup or output writes; no retry or stale return. Known rollback means no transactional output; unknown terminal stays UNKNOWN, connection not reused as healthy, no winner recovery claimed.
- **Frozen semantics:** preserve V9, Option B, exact T, epoch/history, STORED/LIVE_ONLY and AI read-only; configuration/context validity is a separate guard, not a new canonical identity member. Legacy fingerprints remain immutable and cannot gain an inferred canonical bridge.
- **Implementation surface:** H; narrowly scoped admission/protection/owned-executor helpers; Health-specific middleware ingress if needed; explicit failure DTO contract. Candidate code is reference only, not authorization for full application or migration.
- **Proof required:** complete dependency/installed-constraint roster, authentic source-time fidelity, all application writers and lock schedules, terminal ACK/UNKNOWN, same-instant winner and LIVE_ONLY controls, no side effects before admission except separately declared transactional access/bootstrap effects.

### Required state sequence (design, not executable pseudocode)

1. Authenticate and detach trusted motorcycle/owner/request scope. Pin one server-authoritative T for calculation; never let a client select it.
2. In a bounded owned capture transaction, establish complete protection and current access/epoch, collect all dependencies at T, admit exact bytes C0 and detached numerical input. Do not commit Health output.
3. Complete the capture phase under acknowledged terminal rules. Execute unchanged calculator once on detached input. No canonical result reconstruction from output scores.
4. Enter a **fresh** protected current transaction. Revalidate access, owner, deletion, epoch E0 and context admission. Reconstruct complete C* with the same T and producer rules.
5. Require byte equality plus current scope/context/access guards. On failure, abort; do not look for a winning snapshot or convert to LIVE_ONLY.
6. Only now arbitrate identity and perform eligible lookup/insert/category creation. Keep every conflict-winner reread behind the same admission/protection. Validate full expected category membership.
7. Preserve exact stored timestamp. Same-bucket identity does not permit relabeling an older winner as exact T: only the approved LIVE_ONLY branch may represent the admitted current calculation without changing stored history.
8. Maintain protection and current-delivery checks through terminal authority. Current-time entitlement expiry remains separate from fixed numerical T. If commit ACK is lost, do not report stored success, rollback or retry.

## Option 3 — single protected transaction through calculation and persistence

- **Guarantee:** with the same complete protection and fresh observations as option 2, stable admitted input can be held throughout calculation, with final canonical/current authorization check before output.
- **Exact boundary:** wrap capture at H:174 through H:207 rather than calculating before the transaction.
- **Race remaining:** merely moving code inside `transaction` is insufficient; incomplete source locks and phantoms persist. Long-held locks enlarge contention/expiry exposure. Old snapshot isolation can conceal changes.
- **Database assumptions:** same complete lock/FK/predicate/connection assumptions as option 2; transaction atomicity alone supplies none of them.
- **Application-writer assumptions:** ordinary native-lock participation and qualified order; longer lock retention must not turn existing writers into victims.
- **Maintenance limitations:** identical implicit/index/REINDEX concerns, with longer critical section. No invented timeout.
- **Failure:** reject and rollback; unknown terminal remains unknown; no automatic retry.
- **Frozen semantics:** possible without formula/identity change, but compute-in-transaction ownership and expiry behavior need explicit approval against the existing detached-phase direction.
- **Implementation surface:** H plus protection/admission/executor, no calculator edits.
- **Proof required:** option 2 proof plus duration/contention/phase-contract justification. **Not preferred**: provides no advantage over complete option 2 protection and holds locks across pure computation.

## Rejected substitutions

Generic revision checks, output equality, copying C0 into C*, limiting reconstruction to mileage or selected rows, optimistic serializable isolation as “latest-state” proof, repeatable-read equality against an old snapshot, hidden retry, cached/winner fallback, universal advisory gateways and invented global maintenance fences are not remedies. Serializable schedules alone can order Health before another writer without proving the owner's final-boundary currentness requirement.

The recommendation is conditional because no present source mechanism has been demonstrated here to cover all writer/maintenance/provider cases. **Do not force a design through or claim protection against unrestricted direct SQL, trigger disabling, superusers or provider-autonomous activity.**

```text
Health V9 = OPEN
Freshness defect = OPEN
Population campaign = STOPPED
Catalog campaign = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Cloud SQL = CANDIDATE
RDS = CANDIDATE
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
```
