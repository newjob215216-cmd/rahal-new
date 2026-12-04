# Database dependency — design only

Disposable schema/seed **planning is independent of Clerk**. Actual Clerk-to-account mapping cannot be completed before genuine provider subjects exist. No database was created, started, connected, queried or seeded here.

Required schema planning must include the existing migration chain and its dependency closure, not a hand-built receipts-only facsimile:

- Account and motorcycle/configuration identity, ownership epochs and capacity/entitlement dependencies.
- sync_operations owner/operation uniqueness and account FK, sync_owner_state and clear epoch, sync_entities/sync_changes as applicable.
- Ride/session/official ride, mileage, service/maintenance/event and Y/resource tables actually touched by each callback.
- Existing middleware rate/access storage and all triggered/constraint dependencies.

This is a dependency inventory, not a verified minimal executable DDL package. Before any later provisioning, resolve exact migrations and seed closure against the unchanged schema and callback queries. Runtime catalog/READ COMMITTED/native identity verification cannot be replaced by reading DDL.

Source: `lib/db/src/schema/rahal.ts:46–63,158–219,262–307,696–712,765 onward`; Phase 28 report 05; current binding seed helper and observer constraint definitions.

## Identity/seed constraints

Genuine disposable Clerk userId → identical rahal_users.id → motorcycle owner_id → actual current motorcycle_ownerships row/epoch. Session identity, ownership epoch and clearEpoch remain distinct.

Prepare insertion-only account seed shapes with unique synthetic emails. Do not mint fake Clerk subjects as verified accounts, upsert historical authority, rename subjects to satisfy current qualification-prefix assertions, copy real IDs/data, invent old receipts or reuse retired operation IDs. User B remains a separate owner/control, not a second identity for User A.

Use existing catalog/configuration prerequisites and actual capacity/entitlement rules; no fabricated subscriptions, verified components or legacy promotion. Database schema preparation alone does not prove garage admission.

## Independence versus permission

An isolated DB can technically be provisioned without Clerk, but this phase permits only adjudication. The preceding setup stopped before *all* creation under its safety gate. Do not revive that failed run as implicit permission for DB-only provisioning. No DB is necessary for Path B's pure preparation; a later provisioning phase would need explicit execution scope and verified isolation/destruction/credential handling. Native qualification always requires its own separate authorization.
