# Health-specific protection remedy

Source inventory and global dependency graph remain in `../final-gap-adjudication/FINAL-WRITER-LOCK-COVERAGE.md`. No writer is redesigned here.

## Strategy comparison

| Strategy | Conclusion |
|---|---|
| Health-only advisory coordination | Serializes Health callers only; ride/import/purge do not participate. Insufficient writer exclusion |
| Root row plus reread | Misses existing maintenance/history updates and catalog phantoms. Insufficient |
| Lock all source relations against all DML | Could simplify predicate exclusion but expands contention across every owner/catalog writer. Not demonstrated narrowest; still cannot universally preclaim implicit index/maintenance locks |
| Scoped complete rows plus catalog predicate locks, retained to terminal | Selected candidate. Protects actual ordinary-DML source set without changing writer implementations, conditional on FK/schema and acquisition proof |

## Exact candidate acquisition protocol

Use a fresh owned READ COMMITTED transaction, never the prior phase snapshot. Before loading C0 or C*: transaction-local timestamp profile; then deterministic native relation preclaims NOWAIT; catalog SHARE locks in lexical relation-name order (`manufacturer_extracted_chunks`, `manufacturer_fact_conflicts`, `manufacturer_facts`, `manufacturer_source_versions`, `motorcycle_configurations`, `motorcycle_sources`); owner-state initialization/owner lock; user/access-root protection; all owner access-relevant motorcycle rows ordered by ID; complete target ownership, maintenance and history populations ordered by ID; subscription/entitlement rows. Verify actual table names and lineage relations against the installed schema before issuing SQL.

Relation preclaims use ROW EXCLUSIVE NOWAIT in lexical order on `billing_entitlements`, `billing_subscriptions`, `health_category_results`, `health_snapshots`, `maintenance_records`, `motorcycle_history_events`, `motorcycle_ownerships`, `motorcycles`, `rahal_users`, `sync_owner_state`. These are the review-only `healthProtection.ts` source relations, reordered before row acquisition. This compatible relation mode is **not writer exclusion**; row/FK/catalog protection supplies exclusion. It also does not preclaim every index.

Hold parent FOR UPDATE locks that conflict with immediate FK insertion/reparent checks, and complete child locks that block existing updates/deletes. Do not lock only latest 500/200/24 loader results. Protect all-record occurrence aggregates, correction anti-joins, CURRENT ownership and owner-wide garage classification. Unsupported/disabled/deferred constraint behavior invalidates admission.

This defines the candidate resource boundary, **not an approved complete lock ordering**: owner-state initialization can acquire unique/user FK locks before explicit NOWAIT, and subsequent output work can request implicit locks. Those residuals are why the final gate remains B.

## Writer conflict map

All inside writers below can overlap detached calculation; if complete protection succeeds they cannot commit relevant ordinary DML after C*. Before acquisition they may win, requiring C* mismatch detection. Active code does not yet provide this guarantee.

| Writer / existing order | Conflicting Health resource | Cycle / victims |
|---|---|---|
| Health current/recalculate O→access→snapshot/category | O, source rows, canonical output unique key | Identity arbitration can wait; both transactions potentially victims unless a nonwaiting complete order is proved |
| Maintenance O→access→workshop→QR→P→operation claim→M | P, all M, access/catalog | O/P alignment helps; operation uniqueness and workshop/FKs remain transitive dependencies |
| Ride operation claim→P→session→ride→P mileage | P and source FKs | Existing-session branch is P before session, not reverse. Unique claim precedes P; no global owner-first assumption |
| Sync operation claim→O→dispatch | O/P/M/history as dispatched | Opposes maintenance O→operation claim where keys overlap; later hash rejection does not remove earlier wait |
| OCR O→proposal→access→P→M/credits | M/P/access | Shared credit/proposal helper order unresolved; both Health and writer victimhood cannot be ruled out |
| History O→P→history insert | P/history plus correction predicate | Complete row + insertion fence required; parent alone misses child edits |
| Config/garage owner-first edits | P/configuration/all access bikes | Access reconciliation writes other bikes; target-only locking fails |
| Catalog admin/import source/version/fact/config DML | Catalog SHARE predicates | NOWAIT denies contested acquisition; partial acquisition and external index locks still matter |
| Transfer sorted owners→credential→P/epoch | Owner/access/P/epoch | Health must not acquire P then O. A→B→A rejected by epoch, not owner string |
| Account delete O→dependent deletes | O/P/children/output | Broad FK/purge dependency requires full order proof |
| Garage retention P→cleanup/outbox→categories/snapshot→children | P/children/output | Owner lock cannot cover this writer. Parent exclusion necessary; implicit output/index dependencies remain |
| Billing O→subscription/entitlements/access | Owner/user/access rows | Expiry also advances without a writer; final clock-based access check required |
| Documents/AI/media/credit/ride cleanup | O/proposal/credits/outbox/ride dependencies | No direct physical-health authority; confirmed factual paths above inside. Shared lock dependencies cannot be ignored |
| Workshop admin workshop→QR | Shared verification locks with maintenance | No retrospective completed-evidence rewrite; transitive lock participant |
| Simulator/import-repair utility | P/configuration/children according to actual command | If production-capable, inside; capability/order unresolved, not silently excluded |

Uncontrolled privileged SQL, migration/compatibility utilities and test issuers are outside the normal application claim only when excluded from the accepted runtime. Ordinary DML still obeys native locks; disabling constraints or autonomous maintenance is not universally fenced. Excluding an actually enabled production utility would be unacceptable.

Transaction lifetime ends only at authoritative terminal completion. NOWAIT failure before output is controlled only with known terminal cleanup. Implicit FK/index/unique wait or deadlock requires bounded qualified execution and potentially UNKNOWN; never assume Health, rather than the writer, is selected victim. No arbitrary numeric timeout or automatic retry is proposed.

For every inside writer row above, both Health and the writer remain possible deadlock victims where the unresolved implicit edges participate. No row is certified victim-free. A source-reading argument cannot choose PostgreSQL's victim; a local timeout is not proof that the writer cannot be aborted first.

**Exact residual design work:** enumerate and resolve owner-state bootstrap implicit locks, output-key/index acquisition and production utility capabilities. The source graph does not yet prove a noncyclic complete protocol. A narrow candidate exists, but calling this protection fully proved would be false.
