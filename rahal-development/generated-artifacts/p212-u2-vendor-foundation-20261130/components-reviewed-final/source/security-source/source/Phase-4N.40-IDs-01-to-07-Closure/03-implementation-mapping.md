# Implementation mapping

All paths below are new qualification-only files beneath `.qualification/phase4n24/contracts40/`.

| File | Responsibility |
|---|---|
| `child-rows.cjs` | Six physical row schemas, writable fields, defaults, nullability, date/integer/numeric/text/boolean parameter representations; retained fields on updates |
| `authority-input.cjs` | Existing forbidden command-field vocabulary and envelope traversal; no scoring or authority assignment |
| `child-manifest.cjs` | Closed child callback manifest; scope, preclaim guards, garage access, revisions, immutable markers, attachments, row effects, Y, publication and receipt relationships |
| `cases.cjs` | 24 independently authored INSERT/UPDATE/DELETE/NO-OP cases with separate domain/publication/receipt JSON literals |
| `harness.cjs` | Test-only fixture formatting and independent request hashing; not imported by validators |
| `closure-check.cjs` | Branch, negative, substitution, precedence, codec and attachment controls against the actual new manifest validator |
| `isolation-check.cjs` | Pre-load module allowlist and forbidden module tests |
| `completeness-check.cjs` | Explicit seven-ID incomplete gate; successful gate assertions do not mean closure |

## Source contracts

Paths in this table are relative to `artifacts/api-server/src/`, except schema/driver paths.

| Source | Contract represented |
|---|---|
| `routes/sync.ts:24–29` | Missing/invalid expected revision versus stale revision |
| `routes/sync.ts:69–104` | Fresh operation claim, request hash and optional legacy `operation_hash` column |
| `routes/sync.ts:151–202` | Owner state, authority precedence, receipt boundary and clear epoch |
| `routes/sync.ts:204–275` | Child allowlists, ownership, access, prior Y, immutable maintenance, evidence and date normalization |
| `routes/sync.ts:287–309` | Attachment lookup and conditional consumption |
| `routes/sync.ts:310–342` | Distinct row operations, collision, non-ride mileage exclusion, Y, publication, response and receipt |
| `lib/garageAccess.ts:35–106` | Purchased slot aggregate, subscription status/expiry, classification and access |
| `lib/privateHistory.ts:202–227` | Resource-specific date normalization |
| `lib/evidenceAuthority.ts:63–88` | Evidence field/label denial, including nested component commands |
| `lib/odometerAuthority.ts:49–94` | Existing mileage-authority command denial |
| `lib/measurementAdjudication.ts:55–78` | Existing adjudication command denial |
| `lib/healthEligibility.ts:184–205` | Existing eligibility command denial vocabulary only |
| `lib/syncPrimitives.ts:5–13` | Retained request canonicalization and hash rule |
| `lib/db/src/schema/rahal.ts:262–305,696–710,765–805,896–938,990–1018,1248` | Receipt/Y/change/owner-state schemas, six child schemas, upload claims and restricted maintenance reference |
| Installed `pg@8.22.0`, `lib/utils.js:9–90` | JSON-compatible parameter-to-text encoding; inspected as text, not imported |

`STORAGE_CONSTRAINT` and `EMPTY_UPDATE` are qualification outcome categories for zero committed effects. They are **not claims about public HTTP error codes**.

The validators model more cases than the independent vectors have established. That distinction is why no ID is marked CLOSED.
