# Callback/domain coverage

The five distinct callback selector maps remain intact. No universal raw-row contract was added.

## Implemented additional scope: sync clear

Source: `artifacts/api-server/src/routes/sync.ts:574–582`.

`clear-privacy-contract.cjs` validates exact selected-row projections:

| Selector | Projection fields | Fresh accessible clear effect |
|---|---|---|
| passport.revocation | id, motorcycleId, revokedAt, updatedAt | Null revocation becomes now; existing timestamp preserved; updatedAt becomes now |
| sale.archive | id, motorcycleId, status, updatedAt | ACTIVE becomes ARCHIVED; non-ACTIVE unchanged |
| transfer.revocation | id, motorcycleId, status, revokedAt, updatedAt | ACTIVE becomes REVOKED, coalesced revocation time and updatedAt; non-ACTIVE unchanged |
| component_evidence.unlink | id, motorcycleId | Selected links removed |

Exact row fields reject extra owner/epoch/Health fields rather than treating them as permitted writes. Unique IDs and motorcycle scope are required. Scope includes owner/epoch as expected selection context, not verified ownership. Fresh changes require expected eligible=true. Replay/rollback/duplicate project no changes.

For each positive effect, independent attacks cover missing effect, invented effect, duplicate row, wrong motorcycle, extra Health field, locked scope and cross-callback use. Retained revocation, inactive sale and replay positives are separate.

Native selection completeness is not proved. The contract cannot establish that supplied before rows include every affected database row; that depends on blocked observation ingestion.

## Remaining unsupported contracts

- Sync mutate: ride/entity/maintenance/Y row transitions beyond prior scalar mileage constraints.
- Sync clear: motorcycle/entity tombstones, revision/Y and receipt rows beyond scalar epoch and the four privacy projections above.
- Raw ride: full ride/session/discard audit/Y/receipt row effects.
- Motorcycle create: permanent/private identity and ownership row, initial mileage event, configuration/profile, service/history, generated ID/time, Y/receipt.
- Legacy ride create: ride/generated/Y/receipt rows beyond scalar duplicate/mileage guards.

These legitimate shapes still fail explicitly rather than accept arbitrary objects. Owner/epoch/history/configuration/service/receipt correctness across all five callbacks is consequently **not complete**.

One earlier permissive path was removed: UNCHANGED no longer allows arbitrary complex before/after objects through solely because they compare equal. Supported scalar mileage/epoch shapes are checked; unsupported complex shapes remain unsupported even when unchanged.
