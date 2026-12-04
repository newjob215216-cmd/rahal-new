# F-04 — exact null preservation

The deferred primitive-holder INSERT now uses pure `serializeResponse(actor)` from `response.cjs` instead of `JSON.stringify(actor.response ?? {})`.

- An explicitly supplied null serializes as JSON null.
- Empty/populated objects and empty arrays preserve their exact JSON shape.
- Only an absent response property receives the existing empty-object default.
- Explicit undefined and values that do not round-trip unchanged through JSON are rejected.

The existing primitive writes a jsonb response; its prior JSON serialization already supported arrays. No new wire response type or production replay behavior was introduced.

Pure tests cover null, empty object, populated nested object, empty array, omitted response and explicit undefined. The primitive module was syntax-checked but **not imported, constructed or executed**. Its SQL, command flow and production semantics are unchanged. There is no DB-backed null replay proof in this phase.
