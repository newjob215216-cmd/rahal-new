# Implementation authorization — NOT ISSUED

**Decision B: DESIGN INSUFFICIENT — MORE DESIGN REQUIRED.**

The brief makes an actionable implementation package conditional on demonstrated sufficiency. That condition is not met. No production files/functions are permitted to change, no tests are authorized, and no qualification, migration or Main apply is authorized.

## Required next design evidence

1. Resolve exact producer/admission/decoder representation against approved path-specific timestamp policy. Supply an exact capture-to-calculator-to-byte dependency proof, not caller “proven” literals.
2. Establish explicit fresh-current transaction isolation. Candidate plain BEGIN must not inherit an unexamined old-snapshot mode.
3. Supply complete lock/constraint/predicate and writer-order proof, including owner initialization, all access rows, new child/reparent and catalog phantom paths. Identify ordinary application writer coverage precisely; do not claim universal participation.
4. Resolve bounded implicit FK/index/uniqueness/maintenance conflicts and callback/connection lifecycle without arbitrary timeout or hidden retry. Separate writer-victim safety from eventual Health abort.
5. Resolve canonical storage discriminator/unique-key compatibility without assuming candidate migrations are deployed. Any required migration needs separate explicit approval and immutable-history compatibility review.
6. Supply exact function/file diff scope and full preservation hashes, terminal outcome mapping and focused test/native-case plan. Only then reconsider sufficiency.

## Abort and rollback contract for a later approved remedy

- Equality/admission/access/epoch failure occurs before any snapshot/category lookup or insertion; terminate, do not retry.
- Transactional failure requests rollback through owned bounded execution when safe. **Acknowledged** rollback establishes no committed transaction-local output.
- Connection loss/commit ACK loss can leave outcome UNKNOWN; no zero-write/rollback assertion without evidence. Do not reuse the unsafe lease or look up a winner to turn uncertainty into success.
- No pre-admission Health output side effect. Existing access/bootstrap effects must be explicitly identified and scoped; never pretend previously committed middleware effects roll back with current work.
- If code changes are later rejected, use an explicitly approved code restoration process. Never delete/rewrite historical snapshots as “rollback,” and no rollback action is taken here.

## Success criteria for later reconsideration

Complete immutable C0 and fresh protected C* use the same approved canonical projection and exact T; equality plus current authorization/access/epoch/admission is established before every persistence decision; covered material cannot mutate through write/terminal boundary; all categories atomic; valid duplicate/winner/STORED/LIVE_ONLY behavior preserved; conflict/connection/late-callback outcomes remain bounded and truthfully classified. No formula, identity-policy, history, AI, G11/G49 or generic-revision changes.

Calculator correctness, canonical freshness, application concurrency, maintenance conflict handling, provider activity and terminal commit authority each require their own evidence. Evidence for one cannot discharge another.

Cloud SQL/RDS remain candidates. Provider selection/provisioning cannot be used to imply the source defect is fixed. The next step is the narrowly specified design proof above, not implementation or another population run.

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
