# Publication, Y and receipt relationships

The new comparison primitive distinguishes DOMAIN_EFFECT, PUBLICATION_EFFECT and RECEIPT_EFFECT. It is not itself a generic callback oracle: only a callback-specific model can establish its required list. Arbitrary caller-authored required lists prove nothing about source completeness.

## Implemented coupled subsets

**Sync non-ride child:** derives child mutation, optional claim consumption, separate sync entity/change payloads and mandatory receipt response. Missing or extra effects reject. A correct receipt does not excuse a wrong domain projection.

**Legacy receipt-bearing ride:** actual insertion requires ride, conditional motorcycle mileage, two publications for the ride and two for the motorcycle. Source helper default clearEpoch is zero. Domain duplicate requires no domain/Y writes and a duplicate response in the new operation receipt. The outer operationId remains unprefixed; receipt key is ride-create-prefixed.

**Raw saved Trash:** only requirement flags are implemented; they are not accepted as physical Y or receipt rows.

## Required roles

`required-effects.cjs` defines logical roles for selected branches across five callbacks, rejects unknown/missing/extra roles and rejects empty supplied lists when a required contract is nonempty. It preserves that raw SAVE has no Y. This is an inventory validator, not a full required physical-effect manifest.

Branch flags/counts still come from a descriptor. Complete derivation from request/baseline data remains unfinished. Receipt-free domain duplicates and complete replay/rollback paths must not be forced through this restricted model.

## Generated values

`identity-reservation.cjs` separates supplied private ID, generated UUID private ID, generated public ID and reservation outcome. It checks bounded attempts and never requires unrelated IDs to be equal. Sync private identity must be supplied. Reservation rows can survive a successful existing-row conflict resolution; terminal collision failure rolls back expected retained reservations.

No generator is called by the fixture to fabricate native IDs. The model does not establish native issuance, cross-operation generation provenance or all conflict branch coverage.

## Ordering and accounting

Array order compares selected expected sequences, not wall-clock or transaction ordering evidence. Legacy source writes its receipt response before its Y publications; the current separate dimensions do not prove that statement order. Transaction accounting is unchanged and is never inferred from domain/Y/receipt presence.
