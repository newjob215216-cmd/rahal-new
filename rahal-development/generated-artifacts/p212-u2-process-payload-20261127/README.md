# Current delivery entries

Authoritative current-source checks use the **sealed-** prefix:

- `sealed-tests.*`, `sealed-types.*`, `sealed-model.*`
- `sealed-diff-check.*`, `sealed-manifest-{create,verify}.*`
- `sealed-preservation.json`, `sealed-accepted-model-preservation.json`
- `sealed-complete.diff`, `sealed-process-model.json`
- `sealed-source-manifest.json`, `sealed-after-source.json`

`source/` contains only actual current source; `before-images/` contains exact
entry bytes. `TECHNICAL_REPORT.md` explains the role scopes, unknowns, mutations
and source-iteration provenance.

In the ZIP, familiar names `complete.diff`, `preservation.json`,
`after-source.json`, `process-model.json`, `accepted-model-preservation.json`,
`workspace-source-manifest.json` and `static-summary.json` are aliases of their
current sealed counterparts. The earlier snapshots with those original names
are preserved byte-for-byte under `intermediate/`, not overwritten.

Initial `focused-tests.*`, `scoped-types.*`, `payload-model.*` and the subsequent
`final-*` receipts are retained with their own measured source hashes. They are
passing intermediate source revisions, not final bindings and not qualification.
The final expression metadata uses literal source, not the earlier abbreviation.

The ZIP's `SHA256SUMS.json` covers its actual archive entry names and contents,
including aliases and intermediate snapshots. ZIP CRC and every listed digest
are checked before presentation.

No runtime launches, children/actors, SQLite opens, native loading, Native
Qualification, provider calls, Git writes or gate closures are authorized by
these tools or their results.
