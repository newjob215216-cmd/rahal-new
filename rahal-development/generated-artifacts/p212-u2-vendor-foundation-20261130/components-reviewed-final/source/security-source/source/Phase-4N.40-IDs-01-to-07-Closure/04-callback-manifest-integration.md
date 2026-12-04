# Callback manifest integration

The new validator is no longer merely a hash or mileage helper. It accepts a closed manifest with these separate slots:

| Dimension | Required relationship |
|---|---|
| Scope | EXPECTED/unobserved, sync-mutate, operation, owner, ownership context, entity type and identity |
| Owner state | Conditional default-epoch insert; no invented write when already present |
| Classification | Retained independent classification validator; explicit conditional writes |
| Child | Exact table, operation, before row and after row; DELETE and absent-row NO-OP are distinct |
| Claim | Full supplied row snapshots and only the source consumption changes |
| Claim outcome | NOT_REQUESTED, CONSUMED, NO_MATCH_AT_UPDATE or ROLLED_BACK |
| Y | Exact revision/payload/timestamps; insert uses owner clear epoch, conflict update preserves prior Y epoch |
| Publication | Independent generated cursor, owner/entity/operation/revision/payload and SQL timestamp |
| Receipt claim | Fresh operation row with empty response and independently checked request hash |
| Final receipt | Final serialized response and optional legacy operation hash |
| Mileage | Typed NOT_APPLICABLE/NON_RIDE_CHILD result; vehicle mileage writes forbidden |
| Rollback | Every committed effect slot is null; callback cannot pass using fabricated child/receipt/publication success |

Unknown root effects, omitted required slots and cross-dimension substitutions reject.

## Hash integration

The manifest calls the existing `contracts39/semantic-input.cjs` `bodyHash` rule. It does not duplicate that implementation. Every successful receipt claim and final receipt must match that rule for the actual request.

Object insertion order and JSON whitespace do not change identity. Additional fields, including presentation-looking fields **inside the raw request body**, do change identity because the source hashes the whole body. They cannot be silently discarded. Key aliases are additional keys, not replacements for identity-relevant fields.

The test-only hash implementation is separate. Its initial use of sorted objects was corrected before final verification: JavaScript re-enumerates integer-like object keys numerically. The independent token encoder now preserves the source's lexical key ordering, and full-manifest tests exercise `"10"` versus `"2"`.

## Important source asymmetries

- An absent child delete with a live matching prior Y produces a NO-OP child effect but still publishes the fallback identity row and advances revision.
- An absent child delete without prior Y conflicts; it is not universal success.
- Explicit attachment resubmission still requires a usable claim; there is no unconditional “same URL” exemption.
- A conditional claim update that matches zero rows does **not** cause a source-mandated rollback. The manifest requires NO_MATCH_AT_UPDATE and no fabricated claim write while qualifying the remaining source path as EXPECTED.
- Claim expiry is checked during selection, not rechecked in the update predicate.
- Record mileage is not authoritative motorcycle mileage.

Historical replay and other IDs remain outside this phase. No complete five-callback closure or overall readiness is claimed.
