# Health V9 broader exact-diff review

**REVIEW ONLY. UNAPPLIED. NOT A COMPLETE ACTIVATION PATCH.**

The owner authorized preparing the broader proposal, not modifying protected source, running migrations, resuming the failed campaign or applying Main.

## Deliverables

* [Exact nine-file diff](broader-prerequisites.patch)
* [Original/proposed file hash manifest](broader-manifest.json)
* [Static check evidence](static-check.json)
* [Comparison-only first draft](health-freshness-guard.patch)

The combined diff is not a rewrite of the calculator. Its reproduction command is:

```sh
node docs/health-v9-runtime-diff-review/prepare-broader-review.mjs
```

That script reads protected source and writes **only this review directory**. It opens no database, applies no patch and refuses ambiguous source anchors. Generated `.staging` files are copies for exact diff/static checking, not production files.

## Exact proposed file changes

| Future target | Proposed change | Activation status |
|---|---|---|
| `src/lib/canonicalHealthIdentitySchema.ts` in API | Tagged raw-query timestamp cells; separate raw-query capture proof; retain the decoded-Date fixture boundary | Non-activating serializer proposal |
| `src/lib/canonicalHealthIdentity.ts` in API | Validate ownership, completion and evidence source-kind consistency; require exact completion-ID source coverage | Non-activating serializer proposal |
| `lib/db/src/schema/rahal.ts` | Explicit format field, canonical/legacy partial unique indexes and format/digest checks | Describes final schema, not additive-only state |
| `lib/db/migrations/0064_health_identity_format_additive.sql` | Add `identity_format` with initial `LEGACY` constant default and checks; retain old global key | Future **separate** additive phase |
| `lib/db/migrations/0065_health_identity_format_cutover.sql` | Create two partial unique indexes, drop old global key and remove insertion default | **BLOCKED** pending actual cutover controls |
| `src/routes/healthIntelligence.ts` in API | Make existing legacy lookup, insert, conflict and winner paths format-explicit; winner additionally checks epoch | **Compatibility stage only**, not canonical activation or a freshness repair |
| `docs/health-v9-source-timestamp-fidelity-adjudication.md` | Proposed §13 amendment correcting the actual raw-query source premise | Policy review only |
| `src/lib/healthFreshness.ts` in API | Private immutable C0 bytes, exact C* comparison, bound principal and pinned execution instant | New comparison seam, not wired |
| `src/lib/healthCanonicalSnapshotStore.ts` in API | Format/epoch-scoped canonical lookup and winner handling; actual access/epoch recheck; guard invocation; snapshot/categories on supplied transaction | New store seam, not wired; protection/admission preconditions remain external |

`0064`/`0065` are proposed next filenames based on the present repository. They have **not** been added to the real migration directory, journal or generated Drizzle metadata. Recheck numbering before any authorized implementation.

## 1. Proposed timestamp contract

Example canonical-only cell:

```json
{
  "kind": "postgres-query-text",
  "path": "maintenance_records.completed_at",
  "value": "2026-10-05 00:36:49.123456+00"
}
```

Ownership uses the distinct `motorcycle_ownerships.started_at` path.

The captured literal is encoded unchanged. It is not trimmed, padded, converted to Date/UTC or reduced to milliseconds. Equal parsed instants with different admitted source literals remain different material.

**Do not feed these cells into the calculator.** Numerical V9 and maintenance continue receiving their original Date/string arguments. The future certified loader must build the numerical input and canonical projection from the same source collection.

### Explicit proposed eligibility restrictions

The new raw-query candidate supports known ISO PostgreSQL timestamptz rendering, valid years **0001–9999**, valid calendar/time/offset fields, at most six fractional digits and finite Node parsing. Unsupported DateStyle, infinity, BC/expanded years, unknown producer or unsupported offset spellings deny canonical eligibility without repairing the value.

These are **proposed eligibility restrictions**, not approved changes to Health numerical truth. Some legacy records could remain readable while not eligible for new canonical persistence. Review that consequence before implementation.

Existing decoded-Date fixtures retain their actual old source kind and wire representation. They do not prove the live raw-query producer. The reserved format remains `health-v9-option-b-1`; numerical calculation version remains **9.0.0**. No deployed canonical-format population was inferred or queried.

Installed API dependencies observed from package metadata: **drizzle-orm 0.45.2 / pg 8.22.0**. The new proof binds that specific raw-query contract. Its literals still require independent caller evidence; no client assertion, field spelling or Date.parse success establishes provenance.

Current raw completion/history paths need the SQL-column tag as well. Genuine JSON producer strings retain their original admitted JSON kind. The proof map must cover exactly every included completion ID; evidence proof remains positional and ordered.

## 2. Storage and legacy compatibility

The selected schema direction follows the existing H5 design:

* `identity_format text NOT NULL`, only `LEGACY` or `health-v9-option-b-1`.
* Same digest column; no invented prefix.
* Legacy unique key: motorcycle, numerical version, digest.
* Canonical unique key: motorcycle, ownership epoch, numerical version, format, digest.
* Canonical format requires `9.0.0` and lowercase 64-character hexadecimal digest.
* Literal partial-index predicates in conflict targets, not `ON CONFLICT ON CONSTRAINT`.
* Additive constant default classifies old rows without UPDATE, backfill, result/fingerprint recomputation or disabling immutable triggers.
* Cutover removes the insertion default, requiring explicit format on every new write.

Passport/history presentation readers remain unchanged. They may present authorized saved historical results; presentation is not canonical reuse. No old row receives a canonical format, no legacy bridge is created, and no missing historical context becomes a saved UNKNOWN dimension.

The legacy route diff deliberately retains legacy fingerprint behavior during the compatibility stage. It does **not** adopt generic revision as new canonical authority, remove the existing freshness defect or authorize continued legacy writing after canonical activation.

### Do not run the migration pair as one automatic batch

1. Additive legacy-only phase: old global index stays, canonical writes disabled.
2. Compatible reader/writer binary: explicit format queries; still legacy-only.
3. Evidence-backed exclusion/drain of all old binaries/readers and compatible rollback control.
4. Separately approved transactional index/default cutover.
5. Verify actual schema/index/check/default/immutability state, then activate only qualified canonical runtime.

This concrete draft creates both partial indexes **inside the fenced cutover**, rather than prebuilding them in the earlier legacy-only phase of the adjudication's concept. That proposed ordering change keeps creation/drop/default removal in one transaction, but increases cutover work/lock time. It requires explicit review and native qualification; neither ordering has been implemented.

Dropping the global index breaks unmodified old conflict targets. Dropping the default breaks omitted-format inserts. Neither guarantees old cached readers are fenced. The shared privileged credential and process-local in-flight map do not prove fleet fencing.

**Current operator/fleet controls are unresolved.** No custom flag, gateway, role change or imaginary deployment facility is offered as proof. The cutover SQL is a proposal, not executable approval. Logical old result fields remain unchanged; physical DDL rewrite/lock behavior must be qualified on the target server.

## 3. Canonical comparison and store behavior

The comparison seam captures private copied canonical bytes and primitive scope/time values. It rejects changes in complete admitted material, trusted principal or pinned evaluation instant. Generic revision is not in its strict canonical schema.

The store seam:

* Requires the actual raw-query proof and ownership timestamp cell.
* Uses the supplied transaction to recheck current accessibility and ownership epoch/start.
* Invokes C0/C* comparison before lookup or insertion.
* Requires the copied numerical result's version/instant to match the capture.
* Uses the complete canonical key for both initial lookup and conflict winner.
* Writes categories only for a newly inserted snapshot.
* Rejects missing winners or incomplete/wrong/duplicate category sets; fetches up to 11 rows so an extra category is not hidden by a limit of 10.
* Does not catch failures, retry automatically or fall back to a legacy snapshot.
* Returns private rows to the future DTO adapter; adds no public ID/proof/format fields.

**Conditional, not an atomicity receipt:** this seam does not create the transaction, establish bounded settings, prove native locks, build admitted input or confirm rollback/commit. Passing a plain DB object or an unprotected/mixed capture is not permitted. Its caller must hold qualified protection through acknowledged commit and handle unknown transport/commit outcomes honestly.

## 4. Remaining pieces before a complete runtime diff

The new canonical store is intentionally **not imported/called by the live route**. The demonstrated frozen runtime defect remains unfixed.

Still required:

1. **Certified live admission adapter:** dependency-local metadata admission/quarantine, original lineage, actual query/type/version/ISO-rendering proof, ordered timestamp tagging, and a demonstrable numerical-result/C0 link. Do not construct `proven` literals from raw loader success.
2. **Consistent capture and protected reconstruction:** immutable C0, complete same-instant C* reload, actual access/epoch revalidation and native protection against application writers, inserts/reparenting and zero-child/correction phantoms.
3. **Qualified bounded connection:** both capture/persistence and earlier middleware/initialization/reconciliation queries; no pool escape. The 1 ms mechanism observation is not an adopted runtime value.
4. **Failure mapping:** internal native SQLSTATE, confirmed aborted state/rollback and no partial persistence; no retry or stale fallback. Commit/transport uncertainty must not be labeled rollback.
5. **Readiness/cutover enforcement:** real metadata validation, compatible writer set and rollback implementation; do not infer readiness from migration journal or constraint names alone.
6. **Independent oracle source integration and new byte fixtures:** retain decoder fixtures as fixtures, qualify actual producer strings independently, and add raw-query/JSON/derived/exceptional-path cases without deriving expected results from the SUT.
7. **Authorized regression and full closure campaign:** paired pristine operation control, exact failed operation-path attack, writer/maintenance/HTTP cases, all cumulative/extended populations, full actual catalog, adversarial/API/mobile/typecheck/build checks.

This list is not permission to skip mandatory gates. It explains why the bundle must not be applied as the finished fix.

## 5. Static verification and disposition

The combined nine-file patch passes `git apply --check` **without application**.

An in-memory proposal overlay checked six TypeScript files with **TypeScript 5.9.3**: six syntax outputs, zero proposed-file/global/other-source diagnostics after supplying the API's installed Node types and existing pino-http augmentation. The initial checker configuration failure is retained in `static-initial-check.json`; it was missing those type contexts, not an executed Health result.

This is **not** a complete configured API/mobile typecheck, a database migration test, a numerical oracle result or a Health PASS. No proposed source was imported/executed; no database was opened. PostgreSQL DDL/index inference and rollback behavior remain unexecuted.

All **1,763 protected baseline hashes** still match. No production addition, migration registration, calculator change, historical mutation, Main application or campaign escalation occurred.

**Review recommendation:** review the tagged-source eligibility and format-separated transition first. Do not authorize applying this entire bundle yet. The complete admission/protection/readiness diff remains necessary before requesting a surgical runtime implementation authorization.

Task remains active. **Health NOT CLOSED / NOT COMPLETE / NOT PASS.**
