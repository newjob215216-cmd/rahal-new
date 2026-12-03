# Candidate implementation and oracle

## Continuation implementation

Expanded dispatch uses `complete: "sequence"`, `"wrapper"` or `"parser"`. Expanded cells are bound to the appropriate boundary, preventing smaller legacy candidates from satisfying full obligations.

Independent expected rows include every parent, mileage, profile, maintenance, entitlement, Y/publication and completed-receipt field represented by the source contract. Per-field deletion attacks operate against those literals. Input substitutions, branch-specific mutations and generated-capture substitutions are independent from implementation output.

The create sequence executes actual fixture state changes in order. Maintenance history retains prior rows and appends the generated maintenance row; the guard compares mileage against both the current motorcycle and the maximum prior maintenance mileage for that motorcycle. It does not invent chronological sorting or reject an older service date.

Existing-before and existing-after parent results skip initial mileage, service and publication but still attempt configuration-profile insertion and optional receipt completion. Receipt-free creation/service keeps completionOperationId null. Profile conflict leaves the existing profile untouched.

The wrapper models planned probe abort as a source control-flow event, not native rollback evidence. Late failures retain attempted-stage projections and explicitly report committed effects as **NOT ESTABLISHED**. Neither successful fixture projections nor synthetic captured IDs prove native commitment or issuance.

Expected values are constructed in independent vector/case files, never by calling the implementation to obtain the oracle. Trace evidence separately records implementation output after validation. Repeated mandatory suites are reported as executed assertions, not unique business scenarios.

## Original candidate limitations (historical; addressed by continuation)

`manifest.cjs` executes selected projections; `vectors.cjs` independently authors expected literals and hashes. Expectations are not obtained from the implementation function. Input/oracle object sharing is rejected.

Implemented examples:

- Initial mileage contextual hash/source/operation, selected fields and insertion-conflict response.
- Existing-parent service skip.
- Configuration-scoped profile statement and conflict no-op.
- Existing INCLUDED entitlement no-insert projection.
- Existing-row result with optional receipt-response update; created publication branch is coded but not yet fully qualified.
- Historical receipt contextual match/mismatch, preserving historical owner data without applying a new ownership gate.
- Prepared ride with Date-valued start, microsecond string end, null route point and extra telemetry; explicit null route rejected.

The parser retains Date values in the prepared result and uses a separate JSON projection for the retained payload validator. This does not establish all source-supported parser behavior; notably identity validation inherited from the retained validator still needs comparison against the raw source parser.

These boundaries do not yet compose the complete create sequence. Full persisted defaults, generated captures, service history, entitlement baselines, complete response wrappers and late failures remain unqualified. They are fixture implementation gaps, not native-environment blockers.
