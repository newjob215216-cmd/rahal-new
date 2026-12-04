# Row-effect schema

## Expectation input

Exact required fields:

`dataClass, observed, callback, effectType, scenario, context, before, input`

`dataClass` must be EXPECTED; observed must be false. Scenario is FRESH, DUPLICATE, REPLAY or ROLLBACK. Context requires ownerId, motorcycleId, ownershipEpoch, nullable operationId, 64-character lowercase hex requestHash, nonnegative integer clearEpoch and explicit now.

Each callback/effect pair has a closed input structure. The maps do not fall back to another callback or accept a wildcard effect.

## Candidate projection

Exact required fields:

`dataClass, observed, callback, effectType, resource, expectedOperation, identityRelation, ownershipRelation, expectedMutation, expectedNonMutation`

Identity contains motorcycleId/entityId. Ownership contains ownerId/ownershipEpoch. Mutation contains before/after. Non-mutation declares Health and unlisted resources. This declaration is an expectation, not an observation of those tables.

The recipe derives the expected projection from the separate expectation input, then compares the entire candidate. A candidate cannot add resource fields or effect types. Missing fields, alternate callbacks, duplicate entries and missing declared entries fail. Objects with inherited prototypes, getters on checked properties, hidden extras and symbol extras are rejected. JSON arrays must be dense, ordinary arrays with data elements.

## Limits

- `validateRowEffectSet` checks a declared list; it does **not** derive the complete required callback effect list. A caller omitting the same effect from both lists is not detected.
- Field coverage is projection-specific, not full-row coverage.
- Some before-row fields are checked for shape/JSON rather than complete domain typing; the fixture is not a general decoder for database rows.
- Knowledge-profile conflict state and other input facts are expected inputs, not trusted runtime observations.
- Receipt JSON is supplied independently. No whole-result domain-to-response derivation exists.
- The legacy label-only EXACT path still fails closed; it is not automatically upgraded by these exports.

These are explicit completion defects, not reasons to declare the projections a native oracle.
