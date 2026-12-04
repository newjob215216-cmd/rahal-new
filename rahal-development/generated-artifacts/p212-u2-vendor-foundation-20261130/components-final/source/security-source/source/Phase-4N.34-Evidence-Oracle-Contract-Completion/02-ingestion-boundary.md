# Evidence ingestion — explicitly BLOCKED

`native-boundary.cjs` defines separate concepts:

- EXPECTED: planned requirements.
- SYNTHETIC: in-memory fixture data.
- OBSERVED_NATIVE: needs independently authenticated native producer.
- RETAINED_NATIVE_EVIDENCE: needs independently validated retained source.
- ADJUDICATED: needs verified observations and case-specific reconciliation.

`ingestObservationInput` does not create an authoritative observation. It returns exactly BLOCKED / TRUSTED_INGESTION_SOURCE_UNAVAILABLE / UNPROVEN / nativeProofVerified=false / runtimeAuthorized=false. It creates no ingestion identity.

This is the brief's permitted stopped portion, not outcome A. Caller input is not a producer.

## Exact unavailable boundary

The existing deferred `native-observer.cjs` returns query results, wait-graph/session metadata and owner snapshots. It is not connected to an ingestion mechanism that independently binds a result to actor, command, operation, lease, invocation and transaction lifecycle. The retained pool helper is single-lease-oriented. Neither creates the required authoritative record for the corrected multi-actor model.

No trusted native source or retained-source mapping has been installed in the new module. Supplying a producer callback/reference from the same caller would merely relocate the trust problem. Reading a file named by that caller or allocating a UUID would not establish provenance.

A future qualification-local producer design may be possible without production instrumentation. That is not proven impossible here. Its authority must be established independently before it can mint records; if doing so requires prohibited instrumentation/native execution, that portion must remain stopped for separate authorization.

Tests cover all five concept labels, evidenceSource, PID, backend PID, command ID, xid, proof status, provenance, retained reference, observed=true and forged ingestion identity. Every candidate returns the same explicit blocked state, never a native record.
