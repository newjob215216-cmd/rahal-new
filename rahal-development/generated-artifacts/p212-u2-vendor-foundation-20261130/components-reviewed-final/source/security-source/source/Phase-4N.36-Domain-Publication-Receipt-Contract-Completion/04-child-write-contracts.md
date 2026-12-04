# Child-write contracts

`sync-child.cjs` accepts only sync-mutate and six explicit non-ride child types. History and unknown types reject. The input is a canonical expected baseline/patch, not an HTTP request or database capture.

Parent ID/owner/deletion status, child ID/motorcycle, prior Y owner/type/ID/revision, fresh clearEpoch, closed writable fields and expected immutable status are checked independently. Existing child or deletion requires prior revision. Attachment paths require an owner/bike/path-matched completed, unconsumed, unexpired claim with MIME metadata.

The model requires:

1. Claim consumption when an attachment is present.
2. Exactly the corresponding child projection.
3. A sync-entity projection.
4. A separate append-only sync-change projection.
5. A receipt whose response uses the modeled child payload/revision.

Delete publication uses the deleted row, or source fallback `{id,motorcycleId}` if absent. Existing Y conflict update preserves clearEpoch; insert uses current clearEpoch.

The independent expense fixture has literal domain/Y/receipt values. Missing/duplicate/substituted child, wrong parent scope, stale epoch, fabricated Y, wrong receipt and wrong domain with correct publications/receipt reject. Assertions explicitly confirm that the latter publications and receipt stayed unchanged.

The module admits additional schemas but they are **not fully independently qualified**. It does not cover sync rides, complete database defaults, all evidence guards, all timestamp captures or full callback classification side effects. Parent existence is not claimed to prove child success.

The additional sync-update-check suite uses separately authored UPDATE and DELETE domain/Y/receipt literals. Existing Y clearEpoch is preserved. Immutable maintenance is derived from maintenanceRuleKey, maintenanceEventKey and completionOperationId instead of accepting a caller-provided immutable boolean; each marker has an independent rejection check.

Clear is not granted arbitrary child deletion. Its source-specific evidence unlink remains in the previous strict privacy contract. Selection rules are separately tested in `clear-selection.cjs`.
