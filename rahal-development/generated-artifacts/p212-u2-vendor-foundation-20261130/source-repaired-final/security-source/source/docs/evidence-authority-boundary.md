# Evidence and verification authority boundary

This is a response-only foundation, not an independent verifier workflow or
closure of D03/D01. No database columns, historical labels, audit records,
idempotency payloads, calculation inputs or Health V9 artifacts are rewritten.

## Semantics

`evidenceAuthority` separately exposes source kind/recorded source, recorded
provenance, claimed subject, motorcycle scope, owner/epoch attribution where
actually present, extraction, verification, authority, and legacy labels.
An absent/redacted attribution stays null; it is never filled with the reader
or current owner. A component link claims that component, not the entire bike.
Configuration coverage is always `not_established`.

Verification is always `unverified`; authority is always `not_established`,
with null verifier and reason `NO_INDEPENDENT_VERIFIER_WORKFLOW`. Owner claims,
documents, workshop association, manufacturer labels and commercial/partner
relationships cannot change those values. Stronger stored labels remain in
their original fields and the separate legacy-label/provenance projection.
They are not authenticated by this foundation.

Only an actual OCR proposal has an extraction lifecycle and a COMMITTED
proposal establishes owner confirmation. That confirmation is not document
authentication or workshop/manufacturer verification. Maintenance
`VERIFIED_OCR` projects as `recorded_ocr`: the legacy tier can also come from
the alternate owner completion path, so it does not establish provider
extraction lineage. A receipt-looking client operation ID proves nothing.

## Covered surfaces

- Receipt OCR proposal creation/replay, cancellation, commit/replay and returned
  maintenance records.
- Maintenance history/overview, completion/replay, generic private maintenance
  and document responses, and corresponding sync read/mutation responses.
  Nested last-completion records are projected at the response boundary too.
- Mileage event/correction responses and their existing evidence-reference
  commands.
- Component detail `evidenceLinks`: joined against evidence motorcycle/owner
  and link motorcycle/owner/current epoch. No new standalone evidence CRUD
  endpoint exists. List/lifecycle component responses retain configurationTruth;
  evidence link details are obtained from the existing detail route.

AI document/sound analysis remains unavailable; vision prose does not write
evidence or grant authority. Existing public Passport/history presentation and
Health consumers retain their historical contracts; this foundation does not
reinterpret their legacy labels or change scoring.

## Authorization and compatibility

Explicit server-owned authority/verification fields and stronger provenance
assertions are rejected on these owner command surfaces, rather than silently
discarded. Existing component privileged-label 403 behavior is preserved.
The new denial is `403 EVIDENCE_AUTHORITY_FORBIDDEN`. The guard inspects only
command fields and the defined nested component command, not source text,
notes, OCR JSON or parameter values. `VERIFIED_OCR` remains a compatible
evidence tier, not a forbidden independent-authority claim.

Generic maintenance PATCH checks existing append-only status **before** this
guard. Sync does the same for its existing immutable-record predicate.
Established `409 PHASE7_MAINTENANCE_IMMUTABLE` and generic legacy maintenance
verification validation remain intact. No global router guard catches
unrelated ride, profile, fuel, expense or legacy maintenance errors.
Initial-service input during bike creation rejects explicit authority fields
without changing its owner-recorded service behavior.

OWNER_REPORTED/owner_recorded flows remain supported. No independent verifier,
approval endpoint, OEM authority or role-based exception is introduced.

## Privacy, deletion and retention

Projection happens only after the existing authorization and uses already
authorized rows. It performs no recovery of deleted/redacted attribution.
Transfer deletes private component evidence links; a recipient receives an
empty list, not former-owner source metadata or reconstructed transition links.
Garage clear, permanent purge and account erasure retain their existing
deletion ordering/guards; this feature stores no additional retention copy.
Maintenance/document sync projection uses the existing transfer-safe payload,
not a lookup of the original private record.

## Remaining gates and legacy limitations

D03 still needs approved independent-verifier eligibility, evidence
authentication, subject/attribute applicability, conflict/adjudication,
revocation, and transfer/retention policy. Existing privileged-label producers
and downstream legacy interpretations remain a compatibility/audit concern;
none is retroactively certified here. D01 still needs authentic, attributable,
approved manufacturer/domain evidence and applicability mappings. Association
or commercial status supplies neither. Health V2 is not implemented.

Focused tests cover provenance vs verification, extraction/confirmation,
workshop/manufacturer/commercial labels, forbidden input, and read-only
projection. PostgreSQL integration tests exercise owner claims, OCR replay,
maintenance immutable precedence, linked legacy evidence, transfer privacy,
garage clear, purge/account erasure and existing public/V9 regression checks.