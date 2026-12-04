# F-02 — accounting separation

## Pass: dimensions are separately supplied

`accounting-schema.cjs:3–27` defines separate callerKnowledge, databaseTruth, connectionDisposition and poolOwnership vocabularies. Helpers validate supplied values; they do not derive caller knowledge from DB state, DB truth from connection state or ownership from liveness.

Fresh pure probes accepted:

- UNKNOWN caller with COMMITTED DB.
- UNKNOWN caller with ROLLED_BACK DB.
- Confirmed ROLLBACK with UNKNOWN disposition.
- COMMITTED DB with REMOVED connection and NONE ownership.
- UNKNOWN pool ownership.

The reproduced suite also covers KNOWN_FAILURE caller with UNKNOWN DB. Confirmed ROLLBACK with COMMITTED truth is rejected because the same transaction cannot have both terminal dispositions (`:22–25`). Removed with pool/actor ownership and leased with pool/none ownership are explicitly rejected (`:26–27`). These are consistency constraints, not implicit assignments.

## R-01 — HIGH, validated shape is not evidence provenance

`validateRecord:30–41` checks nonempty strings and positive PID but requires no event source, native command record, backend observation, wait edge, receipt result or evidence authority. `evidence.cjs:37–42` permits native-wait, backend, command-result, domain and HTTP events with the same generic record shape.

A pure probe copied descriptor expectations into supplied records, added synthetic backend identities plus observed=true/evidenceSource=NATIVE, recorded native-wait without any wait evidence, and passed assertCompleteAccounting. The capture still says NOT_ADJUDICATED—there is no automatic PASS—but its native-named records can carry unsupported observations. This violates the requested false-evidence boundary.

The expected roles/identities are only compared to the descriptor, not independently observed (`evidence.cjs:12–14`). Declarative holder/waiter labels therefore cannot prove actual native roles.

## R-06 — MEDIUM, reconciliation gaps

The same actor/transaction can change COMMITTED truth to ROLLED_BACK in a later record; no transition validation rejects it. Conversely, transactionId is immutable (`evidence.cjs:17–18`) even though `accounting-schema.cjs:36–39` explicitly permits initially unassigned null. A later assigned xid is rejected. A legitimate unknown-to-known refinement and an impossible terminal reversal need different treatment.

Commands are reserved before all collision validation (`evidence.cjs:20–26`), so a rejected correlation can leave internal command state changed. This is a source-level exception-atomicity concern; no production command was issued.

Remedy proposals only: typed provenance/event schemas, independent source correlation and transactional validation-before-recording; explicit reconciliation for monotonic terminal facts and scoped xid assignment. Preserve all four independent dimensions.
