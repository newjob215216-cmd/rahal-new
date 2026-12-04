# Ownership transfer privacy

Motorcycle facts survive ownership transfer; owner-private metadata does not.

## Component visibility policy

Component type and profile relationships, profile version, slot, brand, part
number, OEM classification, fitment status and provenance, lifecycle state,
installation/removal dates and mileage, and validated mechanical parameter
overrides remain part of the motorcycle's transferable history when their
profile inputs are bounded numbers, booleans, or enumerated values. Instance
overrides for unrestricted `string` inputs are owner-controlled free text and
are removed on transfer, including from historical transition snapshots.
The recipient must not be shown a potentially private string as a verified
mechanical fact; the baseline and exact-configuration assignment remain intact.

The component's `source` text, instance and assignment override reasons,
evidence links, owner/actor attribution, ownership epoch, operation
identifiers/hashes, and serial number are owner-private. In particular, serial numbers are **not**
considered transferable mechanical facts: they can identify a particular
physical unit and the existing History projection already excludes them. The
transfer projection replaces `source` with the generic
`WITHHELD_ON_OWNERSHIP_TRANSFER` marker and clears `serial_number`. If an
instance or assignment override reason existed, it is replaced with the same
marker; this preserves the required source field and database profile
invariant when an override requires a reason without disclosing the original
owner's text. Bounded mechanical override values remain intact; unrestricted
instance strings do not. Configuration assignment overrides come from the
shared catalog, not an individual owner's instance, and remain transferable.

Transition rows remain as internal lifecycle audit records. Their
owner/actor/epoch attribution, evidence links, operation receipts, and
unstructured details are removed at transfer, while transition order,
operation, revisions, effective coordinates, and before/after mechanical
snapshots remain. Owner IDs, ownership epochs, source notes, serial numbers,
instance/assignment override reasons are also removed from both snapshots.
History exposes a lifecycle-only view of transitions and continues to omit
serial numbers and owner-private notes.

Before transfer, the current owner may access their own component metadata
through the authorized component APIs. That permission ends with the
ownership transfer; it does not follow the motorcycle to the recipient.