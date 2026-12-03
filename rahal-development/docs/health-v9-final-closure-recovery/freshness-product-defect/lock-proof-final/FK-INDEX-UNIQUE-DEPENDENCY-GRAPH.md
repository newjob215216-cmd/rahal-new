# FK, index and unique dependency graph

**SOURCE-LEVEL LOCK SEMANTICS, not RUNTIME-PROVEN LOCK BEHAVIOR.**

Source: `lib/db/src/schema/rahal.ts` declarations for the relations below; migrations `0001_sync_foundation.sql`, `0007_wild_apocalypse.sql`, `0010_shiny_naoko.sql`, `0011_omniscient_vance_astro.sql`, `0012_phase9_health_snapshots.sql`, `0036_authorized_health_snapshot_purge.sql`, `0047_phase1_garage_data_foundation.sql`. Review-only canonical indexes are in temporal candidate `b/lib/db/migrations/0064_health_identity_format_additive.sql` and `0065_health_identity_format_cutover.sql`.

FK labels below use exact column mappings rather than inventing installed constraint names. Primary keys mean declared keys, not introspected catalog state.

## Nodes and constraint edges

All rows inherit: reading uses ACCESS SHARE; SELECT FOR UPDATE uses ROW SHARE plus FOR UPDATE tuple protection; INSERT/UPDATE/DELETE uses ROW EXCLUSIVE and row/index work. FK checks on inserted/changed keys normally take parent FOR KEY SHARE. Unique checks may wait on transactions/speculative insertion; they are not simply row FOR UPDATE locks on an index. Parent key delete/update may require checking/locking children. Catalog reading alone does not acquire every FK listed.

| Child/source → parent/target constraint | PK / unique / partial index nodes | Phase and actors; wait/cycle exposure |
|---|---|---|
| sync_owner_state.owner_id→rahal_users.id | owner_id PK | Health preparation, all owner helpers; unique→user FK cycle demonstrated separately |
| motorcycles.owner_id→rahal_users.id; configuration_id→motorcycle_configurations.id ON DELETE SET NULL | id PK; motorcycles_rahal_motorcycle_id_unique | Capture/current row exclusion; garage/transfer/import/account; parent/config→root reverse dependencies |
| motorcycle_ownerships.motorcycle_id→motorcycles.id; owner_id→rahal_users.id | id PK; motorcycle_ownerships_one_current_unique WHERE status='CURRENT'; motorcycle_ownerships_id_motorcycle_unique | Epoch reads/locks versus transfer insert/update; root/owner FK and CURRENT partial uniqueness |
| maintenance_records.motorcycle_id→motorcycles.id; schedule_id→maintenance_schedules.id; maintenance_rule_id→manufacturer_facts.id; workshop_id→workshops.id | id PK; maintenance_records_operation_unique; maintenance_records_invoice_fingerprint_unique | Complete source population versus completion/OCR/import; global invoice uniqueness is not scoped by motorcycle |
| motorcycle_history_events.motorcycle_id→motorcycles.id; created_by→rahal_users.id; (correction_of,motorcycle_id)→same table(id,motorcycle_id) | id PK; motorcycle_history_events_operation_unique; motorcycle_history_events_id_motorcycle_unique | Capture/current active-composition predicate versus history writer; self-FK and outside-window corrections |
| billing_subscriptions.user_id→rahal_users.id ON DELETE CASCADE | id PK; billing_subscriptions_provider_reference_unique | Access reads/locks, billing/account; uniqueness plus user FK |
| billing_entitlements.user_id→rahal_users.id ON DELETE CASCADE | id PK; billing_entitlements_user_source_kind_unique | Access population and insertion protection; billing/account |
| motorcycle_configurations: no declared outgoing FK | id PK; motorcycle_configurations_normalized_key_unique | Catalog predicate lock; importer/config writers; incoming P SET NULL action matters |
| motorcycle_sources.motorcycle_id→motorcycles.id | id PK; motorcycle_sources_manufacturer_checksum_unique | Catalog SHARE versus admin/import; **catalog writer can need root FK**, so catalog is not independent of P |
| manufacturer_source_versions.source_id→motorcycle_sources.id | id PK; manufacturer_source_versions_source_number_unique, manufacturer_source_versions_source_checksum_unique | Catalog membership/activation, admin; source/version order |
| manufacturer_extracted_chunks.source_version_id→manufacturer_source_versions.id | id PK; manufacturer_extracted_chunks_version_index_unique | Lineage proof reads/protection; extraction/import |
| manufacturer_facts.source_id→motorcycle_sources.id; source_version_id→manufacturer_source_versions.id; source_chunk_id→manufacturer_extracted_chunks.id | id PK | Catalog selection and lineage; admin FK chain |
| manufacturer_fact_conflicts.fact_id, conflicting_fact_id, resolution_fact_id→manufacturer_facts.id | id PK; manufacturer_fact_conflicts_pair_unique | Conflict selection/admin resolution; multiple parent rows |
| health_snapshots.motorcycle_id→motorcycles.id | id PK; active health_snapshots_input_unique(motorcycle_id,calculation_version,input_fingerprint) | Output INSERT's unique reservation→root FK; not protected by UUID generation |
| health_category_results.snapshot_id→health_snapshots.id | id PK; health_category_snapshot_category_unique(snapshot_id,category_id) | Output category inserts and purge; snapshot FK plus category uniqueness |
| sync_operations.owner_id→rahal_users.id | sync_operations_owner_operation_unique(owner_id,operation_id) | Transitive ride/sync/maintenance receipts; not a Health canonical input |
| rahal_users: parent root | id PK; email unique; rahal_users_username_canonical_unique | Health owner protection, account/admin; user key lock cannot be inferred from table name |

Canonical **proposed**, not active: `health_snapshots_legacy_input_unique` applies only identity_format=LEGACY; `health_snapshots_canonical_input_unique` covers motorcycle/epoch/version/format/fingerprint for canonical format. Old index removed only at separately authorized cutover. These cannot be treated as simultaneously installed active arbiters.

No exclusion index is declared on the directly enumerated Health relations in the inspected schema. That is not evidence that deployed DDL or transitive tables contain none. Ordinary nonunique indexes (including history/order indexes) do not arbitrate identity, but reads/writes still acquire index relation locks that can conflict with maintenance.

## Single resource dependency graph

```text
U(user) ←FK— O(owner state) ←unique wait— owner helper
U ←FK— P(motorcycle) —FK→ K(configuration)
U/P ←FK— E(epoch; CURRENT partial unique)
P/facts/schedule/workshop ←FK— M(maintenance; operation/invoice unique)
P/U/H(source event) ←FK— H(correction; operation unique)
U ←FK— billing access
P ←FK— catalog source ←FK— version ←FK— chunk
source/version/chunk ←FK— fact ←FK— conflict
P ←FK— X(snapshot; PK + active OR canonical arbiter)
X ←FK— C(category; PK + snapshot/category unique)
U ←FK— I(sync-operation unique)

Health candidate: preparation O/U → catalog/table preclaims → P/E/M/H/access
                  → C* → X arbitration → X INSERT → C INSERT
Actual writers:   I→O/P (ride/sync); O→P→I/M (maintenance);
                  sorted O→P/E (transfer); P→C/X/children (purge);
                  catalog DML→P FK (catalog source creation).
```

## Status of edges

- Proven semantic incompatibilities: FOR UPDATE conflicts with another transaction's KEY SHARE; SHARE conflicts with ROW EXCLUSIVE; SHARE ROW EXCLUSIVE conflicts with ROW EXCLUSIVE and itself. Use these facts, not relation names.
- Scoped existing child rows alone do not exclude new inserts; target parent FK protection alone does not exclude existing child edits. Both are required.
- Proposed owner-state gate addresses its unique/FK pair. Proposed output relation gates address X/C speculative uniqueness. Neither proves all source predicates protected.
- Unresolved: complete inherited/cascade/trigger graph during source/admin/account/cleanup operations; exact enabled immediate FK state; source helper execution that mutates access rows while partially protected; issuer cutover capabilities. The source graph above is complete for the enumerated direct declared constraints, **not claimed complete for all transitive executable dependencies**.
- Scope-validation/immutability triggers exist in 0047, catalog applicability/verification triggers in 0005, and component scope/cleanup triggers in 0057/0060. Health does not calculate component wear; shared purge/cascade participation still matters. Trigger presence is not evidence that its entire transitive locking behavior has been covered.
- Direct SQL/DBA/REINDEX/provider/autonomous actors remain outside the application guarantee. No catalog query or runtime lock trace was executed to fill these gaps.

## Trigger edges distinguished from row-lock edges

`0036_authorized_health_snapshot_purge.sql` replaces `reject_health_snapshot_mutation` with a local-setting check returning OLD for authorized purge, otherwise raising. That body does **not** query another table; do not invent an extra FK/row-lock edge from this Health immutability trigger.

`0047_phase1_garage_data_foundation.sql:151–181`, `rahal_validate_foundation_scope`, SELECTs motorcycles for owner scope, and motorcycle_evidence for mileage/evidence-link scope. These are plain SELECTs: ACCESS SHARE relation dependencies and MVCC reads, not FOR UPDATE tuple locks. They can meet DDL conflicts, but they do not alone establish a Health-parent tuple-lock cycle. The foundation evidence/assets/profile/mileage rows are transitive writer nodes, not extra V9 canonical inputs.

Invoice and operation uniqueness are writer dependencies; Health does not INSERT maintenance_records. Their presence therefore does not prove Health waits on those indexes. A cycle assertion needs a connected Health acquisition path, not merely two constraints in the same graph.

Likewise, a nullable catalog source motorcycle FK establishes a **possible linked-source** dependency, not proof every manufacturer import writes a non-null motorcycle_id. `routes/manufacturerKnowledge.ts:146–149,405` explicitly handles linked sources; a proposed cycle involving creation must use a branch that actually supplies that link.
