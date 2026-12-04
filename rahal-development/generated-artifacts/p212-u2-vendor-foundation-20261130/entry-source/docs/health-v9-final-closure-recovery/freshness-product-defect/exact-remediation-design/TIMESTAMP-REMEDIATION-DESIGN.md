# Health-local timestamp remediation

Proposal only. Source anchors: active `artifacts/api-server/src/routes/healthIntelligence.ts` (H):80–165,167–207; `routes/maintenance.ts` (M):59–204; `lib/canonicalHealthIdentitySchema.ts`:14–44,72,89; installed Drizzle 0.45.2 `node-postgres/session.js`:20–92. The prior `../final-gap-adjudication/TIMESTAMP-ADMISSION-FIDELITY.md` remains the field/type ledger, not an implementation.

## Exact proposed boundary

Add `artifacts/api-server/src/lib/healthTimestampAdmission.ts`, exporting proposed `admitHealthTimestamp(value, origin, receipt)` and `assertHealthTimestampProfile(receipt)`. Call at protected source-frame construction, before canonical projection, identically during capture and final reconstruction. Do not run it on every database field or in the calculator.

The helper is a **tagged representation validator**, not a universal timestamp-to-Date converter:

| Origin | Input / output contract |
|---|---|
| raw-query-timestamptz | Primitive raw string from a receipt-bound Drizzle execute result, expected OID 1184. Validate exact approved PostgreSQL raw grammar and finite representability; preserve every character/fractional digit. Reject unknown type, infinity, unproven session profile and unsupported grammar. Never `new Date(value).toISOString()` for canonical output |
| postgres-json-timestamp | Primitive JSON string from the receipt-bound aggregate anchor. Preserve approved captured spelling including offset and fractional precision; validate existing captured-date policy separately from raw grammar |
| decoded-date | Genuine Date from an explicitly approved typed decoder. Use intrinsic Date time/ISO methods, finite milliseconds only; retain the established decoded-Date policy without claiming recovery of discarded microseconds |
| derived-iso | Exact producer ISO milliseconds, including bucket and derived due dates. Require round-trip ISO spelling equality |
| absent | Only when the canonical field is optional and absent at source; null is not automatically absent |

Receipt binds query identity, selected field/OID or JSON producer, phase/connection, source profile and captured value. A caller-provided label is not proof. The review-only `healthPhaseExecutor.ts:61–126` receipt and `healthLiveAdmission` must be adapted together; the Date-only direct completion check must become origin-aware. Do not merely loosen the schema to accept arbitrary strings.

## Profile and precision

Before any source reads in each fresh owned transaction, set and verify transaction-local `DateStyle = ISO, MDY` and `TimeZone = UTC`; no global pool/Drizzle setting. This matches the review executor's existing proposed profile. Both phases use the identical profile receipt. This standardizes future raw/JSON producer output **before capture**, not by rewriting existing history or canonical strings afterward. Failure to establish the profile denies admission.

Declared PostgreSQL timestamptz columns have no reduced precision typmod and can retain six fractional decimal digits. Preserve up to microsecond resolution from raw/JSON sources; SQL value order remains PostgreSQL order. JS Dates and server T have millisecond resolution. Do not claim deployed schema matches without later schema qualification. Zero-padding, trimming zeros, replacing spaces/T, or converting offset spelling after capture are forbidden unless already required by the approved origin grammar.

M aggregate JSON output and H direct raw output are different approved origins even for the same database instant. Do not compare them with each other by string equality or merge them into one spelling.

Use the review-only schema's `validPostgresQueryTimestamp` (35–50) without expanding its domain: four-digit positive year; valid calendar date; space-separated hour/minute/second; optional 1–6 fractional digits; signed hour offset with optional minute/second components; valid bounded components and finite application parsing. Infinity, BC/expanded years and other DateStyle outputs fail admission. Preserve the original value in the approved `postgres-query-text` cell with its exact source path; JSON cells retain numeric-anchor/legacy-anchor branch, synthetic cells retain no-anchor branch. Origin cells belong only to canonical admission; the detached numerical input keeps its original calculator-compatible timestamp representation.

`canonicalHealthIdentity` must validate matching source proof for these cells, not merely accept the schema. The active function's current Date-or-string check is insufficient. Retain approved domain/version/encoding rules; do not hash a helper-specific new wrapper or change old decoded-Date identities.

## Exact participation

- H:85 ownership started_at → canonical ownership start → snapshot ownership_started_at. Raw representation retained in identity; PostgreSQL storage retains the instant, not lexical spelling.
- H:115 completed_at → direct safeEvidence recordedAt: raw origin.
- M:180–200 aggregate completed_at → maintenance history/lastCompletion and completion evidence: JSON origin; synthetic missing anchor uses derived ISO epoch.
- Metadata interval.dueDate → admitted existing source grammar; no profile-based repair of JSON metadata supplied earlier.
- Maintenance derived dueDate → derived ISO. Manufacturer anchorDate remains an indirect rule input, not a new root identity timestamp.
- H T→result calculatedAt, and bucket→identity: keep the original server T once, with exact millisecond semantic comparison for stored calculatedAt. No new clock during C* calculation.
- Snapshot/category lookup metadata, motorcycle created_at, history created_at and access expiry do not become new canonical timestamp members. SQL ordering and current-access predicates still require protection.

C0 and C* each encode their admitted origin-specific values through the existing Option B encoder. Compare full canonical bytes plus established scope/context guards; digest only indexes identity. Snapshot writes use original T and admitted ownership source value; never reconstruct C0 from stored timestamps or retime a winner.

**Remaining qualification/design condition:** verify the proposed ISO/UTC profile and receipt grammar against the adopted raw-path schema and every aggregate path before activation. Unknown origin/profile fails, not silent Date coercion. This is a local remedy specification, not active integration or runtime proof.
