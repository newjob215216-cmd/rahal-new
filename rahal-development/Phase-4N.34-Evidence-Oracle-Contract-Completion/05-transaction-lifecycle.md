# Verified transaction-ID progression

Native UNKNOWN → verified observation → KNOWN remains **BLOCKED** with ingestion.

`refineNativeTransaction` does not mutate the supplied context or accept a caller-supplied ingestion record. It validates basic context shape then returns the explicit blocked result.

Independent tests supply:

- Caller-assigned xid with observed=true.
- Xid/identity copied from another actor.
- Another lease.
- Another invocation.
- Contradictory null xid / terminal DB claim.
- Fabricated ingestion identity.

Every attempt leaves the context unchanged and returns UNPROVEN/false. These tests prove that the stopped native boundary cannot be bypassed by those declarations; they do not demonstrate successful authoritative refinement.

Existing synthetic null→known behavior, cross-actor transaction/lease/backend/invocation checks and terminal monotonicity remain in the Phase 4N.33 suite and passed again. No synthetic refinement can produce a native observation through the new boundary.

Caller knowledge, DB truth, disposition and pool ownership remain independent. No UNKNOWN value is promoted to success.
