# C* protection design

Aliases and source ledger: `CANONICAL-FIDELITY-LEDGER.md`. No implementation or native proof.

## Narrow design resolutions

**Fresh-read requirement is resolved as a design requirement:** the current phase must begin a new explicitly READ COMMITTED transaction (or verify that exact isolation before any source observation). Candidate executor:290–298 uses plain BEGIN and settings, not an explicit isolation selection. Do not interpret its comment as enforcement.

All required protection must be established **before** collecting the first C* source. Then every READ COMMITTED query sees a consistent protected source set: covered writers cannot commit changes to that set between queries. This is a native-lock argument conditional on full predicate/constraint coverage, not a claim that READ COMMITTED itself supplies a multi-query snapshot.

Capture C0 in its own coherent protected phase, detach bytes and numerical input, complete that phase, calculate unchanged V9 once, then fresh protected current phase at identical T/context. Retaining an old repeatable-read snapshot across phases is rejected.

## Necessary protection and proposed order for further proof

| Order | Protection | Why / unresolved assumption |
|---|---|---|
| 1 | Native relation preclaims, deterministic common order, NOWAIT | Avoid entering a row-lock sequence behind incompatible relation locks. Exact list includes catalog and all source/access/output relations. Does not preclaim every index or FK lock. |
| 2 | Catalog SHARE locks: configurations, sources, versions, facts, conflicts; extracted chunks for lineage proof | Prevent new matching rows and activation/reparenting, not just returned rows. Wider than target bike, compatible readers; all catalog mutation writers must be inventoried. |
| 3 | Owner-state/access serialization and user/root row protection | Existing writers often use owner state before motorcycle; candidate target-first order is not simply approved. Initialization may do unique/FK work. Need exact compatible order including transfer's two owners and account purge. |
| 4 | All owner's garage-access-relevant bike rows, target ownership/maintenance/history rows, subscription/entitlement rows, deterministic IDs | Complete existing rows, not loader limits. User/target parent FOR UPDATE and verified immediate enabled FKs needed for insert/reparent phantom protection. |
| 5 | Revalidate authorization/epoch/admission; collect entire C* and compare private bytes/context | Not a pre-lock read; source receipts must bind this exact transaction. |
| 6 | Identity arbitration, winner lookup, snapshot/categories and terminal decision while retaining protection | No lock release after comparison; expiry/delivery check also required. |

This is a proposed acquisition sequence, **not a proved minimal compatible order**. Candidate protection:4–50 instead starts target row before catalog/user/owner state. Existing G:178–181 inserts/locks owner state before other work. Initializing an absent owner-state row and FK/unique acquisition can still wait even if later row locks use NOWAIT. Do not change other writers or invent a trusted gateway to make this order appear proved.

## Last-read race

Unprotected: C* read → writer commits changed maintenance/mileage → Health inserts old result. Equality was true only before the writer.

Conditionally protected: C* read while root/complete children/catalog predicates protected → ordinary conflicting DML cannot commit until protection released → Health lookup/write/commit under same protection. If Health cannot acquire/retain valid protection, it fails before output. Parent locks alone miss updates/deletes to existing child rows; child locks alone miss inserts; both require verified actual FK behavior. Direct administrators that disable constraints remain outside the claim.

Multiple-source reads are coherent only if every consumed/predicate dependency is covered before the first read. A positive root lock does not establish that. New matching catalog records, correction anti-join rows, all-record summaries and access-capacity phantoms are critical.

## Maintenance and failure limits

Catalog SHARE and relation ROW EXCLUSIVE preclaims are not a universal REINDEX/index fence. Implicit locks can arise on owner-state initialization, FK validation, uniqueness, category insertion and commit. Future bounded owned execution must use evidence-qualified local budgets; no numeric timeout is selected here.

NOWAIT/lock timeout/statement cancellation/deadlock are explicit failure causes, not stale success. Roll back when safe and require acknowledged outcome; loss of transport yields UNKNOWN where terminal cannot be established. Deadline expiration is not proof of rollback. A short timeout alone does not prove another application writer cannot become the deadlock victim.

The gap narrows to exact shared lock order/initialization and predicate coverage plus genuine connection/terminal integration. No broader architecture is proved necessary, but the post-read race is **not yet unconditionally closed within a complete application-writer contract**.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
DESIGN INSUFFICIENT — MORE DESIGN REQUIRED
```
