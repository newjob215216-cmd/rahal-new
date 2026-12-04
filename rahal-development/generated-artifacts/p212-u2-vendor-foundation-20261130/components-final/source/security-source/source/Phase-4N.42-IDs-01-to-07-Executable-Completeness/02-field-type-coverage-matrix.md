# Field/type coverage matrix

The complete expanded matrix is [`evidence/coverage-matrix.json`](evidence/coverage-matrix.json). It lists each actual executable test key, its registry module, assertion count and manifest-assertion count. No wildcard or aggregate count satisfies a cell.

## Physical fields and command values

| ID | Individually tested fields |
|---|---|
| 01 | id, motorcycleId, name, mileageInterval, timeIntervalDays, lastCompletedMileage, lastCompletedAt, nextMileage, nextAt, sourceId, reminderThresholds, createdAt |
| 02 | id, motorcycleId, scheduleId, completedMileage, completedAt, providerName, verification, partsUsed, oilType, cost, notes, receiptUrl, evidenceTier, receiptDate, invoiceFingerprint, ocrEvidence, maintenanceRuleId, maintenanceRuleKey, maintenanceEventKey, performedWork, completionOperationId, calculationMetadata, workshopId, provenance, createdAt |
| 03 | id, motorcycleId, liters, price, mileage, fuelType, recordedAt |
| 04 | id, motorcycleId, category, amount, mileage, description, occurredAt |
| 05 | id, motorcycleId, name, brand, partNumber, installedAt, installedMileage, price, photoUrl, notes |
| 06 | id, motorcycleId, documentType, name, storageKey, mimeType, isPrivate, createdAt |
| 07 | id, ownerId, motorcycleId, objectPath, mimeType, declaredName, declaredSize, status, actualSize, detectedMimeType, checksum, providerGeneration, expiresAt, completedAt, consumedAt, createdAt |

Each field has separate physical and request/baseline-input cases for **canonical, missing, null, undefined, empty, string, number, boolean, object, array, malformed and extra**. Command-field handling is not inferred from output-row validation. For claim fields, “request” denotes the supplied claim baseline, not permission for a client to author an upload claim.

Examples of exact cells:

- `01/request/name/malformed`: encoding failure through the manifest.
- `02/request/partsUsed/object`: source-supported JSON handling.
- `03/request/liters/number`: numeric projection.
- `04/physical/amount/number`: wrong physical representation.
- `05/request/photoUrl/null`: explicit absence of consumption.
- `06/request/storageKey/null`: required-field failure.
- `07/request/checksum/string`: malformed physical claim metadata rejection.

UPDATE retention/default behavior has its own `update-request` cells for non-attachment fields. Attachment-bearing update/delete/no-op branches remain exercised in the reproduced 1,467-check suite; the new branch cells independently enforce required child/Y/publication/receipt effects for all four branches.

## Identifiers and numeric boundaries

Each ID separately tests identifier canonical strings, empty strings, whitespace variants, numbers, booleans, objects, arrays, boxed primitives, coercible objects and inherited properties. Structurally similar identifiers cannot substitute for the established identity. Whitespace is not silently trimmed to make another identity equivalent.

Every listed numeric field separately tests integer, fraction, zero, negative, minimum, maximum, numeric string, NaN and infinity. PostgreSQL integer bounds are −2,147,483,648 and 2,147,483,647. Declared numeric precision supplies monetary and liters bounds. These are storage limits, not invented product rules.

Claim sizes use the actual positive-bigint constraint and the schema's `mode: "number"` decoding. The maximum test uses the number representation of signed bigint maximum; it does **not** claim that JavaScript preserves its exact integer precision.

NaN/infinity JavaScript values and undefined are tested as non-JSON fixture inputs, not represented as valid JSON wire values. A noncanonical primitive is not automatically an error: source-supported text/numeric coercions have positive expectations.

Source anchors: `contracts40/child-rows.cjs`; `artifacts/api-server/src/routes/sync.ts:204–342`; `lib/db/src/schema/rahal.ts:990–1012`. Source physical constraints and client allowlists remain separate.

**Named field suite:** 2,963 checks / 2,991 assertions, zero missing cells and zero failed cells.
