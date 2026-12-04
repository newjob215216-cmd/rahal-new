# Lifecycle and no-reuse evidence

`evidence/lifecycle-ledger.jsonl` contains one append-only **PRECREATION_STOP** event with unique non-secret campaign/lifecycle identifiers and an observation timestamp.

It records:

- Clerk environment and database identifiers: null.
- User/session IDs: empty lists.
- Resource creation timestamps and configuration fingerprints: empty.
- Retirement status: NOT_CREATED.
- Revocation/destruction acknowledgements: empty, not fabricated successes.
- Disposal deadline: null, because no resource/window exists.

A deadline must be explicitly assigned before any later creation; null is not permission for indefinite retention.

No transition to CREATE, ENVIRONMENT VALIDATION or READY FOR LATER QUALIFICATION occurred. No automatic REVOKE/DESTROY occurred. The ledger is a stop record, not an active disposable environment or completed lifecycle.

Before future admission, compare actual new resource identifiers against all retired identifiers. A collision must stop the campaign. No new provider identifiers exist here, so no successful no-reuse admission check is claimed. Preserve this event; append later evidence rather than rewrite it. File permissions alone are not claimed to enforce append-only semantics.

## Concrete unblock condition

Establish a provider-supported operator/management path with verified application create/delete authority and a separate approved secret-delivery mechanism, without accessing existing workspace/production credentials. An authorized operator's non-secret capability evidence can be used to resume preflight; credentials must never be pasted into chat/reports.

The existing owner authorization is sufficient in scope, but does not supply provider access. Do not repeat resource creation, invent credentials or replace the project's Clerk app to bypass this blocker.
