# Workstream C — precise pending Owner decision request

**REQUEST ONLY — NOT AN OWNER DECISION, NOT APPROVED, NOT EXECUTABLE.**

Use this request only if no existing accepted positive binding is recovered in
the completed search. The search report separately states its exact coverage
and limits. This document does not approve the earlier Genesis/Lineage draft.

## Existing rule — not submitted for reapproval

W4I §4 already forbids startup when the original Source marker and settlement
refusal barrier are both absent without accepted recovery evidence.
ODR §6 already requires explicit RECOVER and Repository Control and rejects
PID disappearance, timeout or heartbeat loss as sufficient transfer authority.

## Decision requested — unresolved mechanism only

Identify the **existing approved record**, or decide the authoritative mechanism,
by answering these seven connected points:

1. **Trusted issuer and trust provenance.** Which principal is authorized to
   attest the initial/recovered state, what establishes that principal's trust,
   and how does its authority bind the relevant Owner and Repository Control
   authorization? For Recovery, identify the explicit RECOVER authorization.
2. **Durable representation and location.** Which approved durable evidence,
   at what authoritative location, establishes that state and remains
   independently verifiable when both Source marker paths are absent?
3. **Genesis versus Recovery.** What accepted evidence distinguishes genuinely
   authorized first initialization from a prior run with missing, deleted,
   partially written, replaced or restored evidence?
4. **Namespace, source and storage binding.** Which exact approved identities
   must match the Owner operation, namespace, source and backing storage;
   and what replacement/clone/restore changes invalidate the authorization?
5. **Generation and anti-rollback.** What independently trusted current
   generation/freshness evidence detects coherent but old storage or a
   replayed checkpoint, rather than accepting a candidate's own generation?
6. **Accepted checkpoint.** Which authoritative accepted journal sequence,
   checkpoint and outstanding-obligation state must be verified before
   recovery can authorize issuance? What proves the authorized initial
   case has no prior obligations?
7. **Exact authorization transition.** Which specifically accepted state
   transition permits new issuance after these bindings validate, and what
   must remain refused/quarantined if any binding is missing or uncertain?

No schema, persisted byte layout, filename, new marker, token format or signing
scheme is prescribed by this request. It is not a proposal to bypass existing
R39/provider checks, erase old obligations, retire the refusal barrier or treat
local cleanup as provider release.

Owner response and a separately scoped implementation authorization would be
required before changing production persisted semantics or startup code.
Even an approved mechanism would not itself prove implementation, acceptance,
qualification, capacity reservation or U2 closure.
