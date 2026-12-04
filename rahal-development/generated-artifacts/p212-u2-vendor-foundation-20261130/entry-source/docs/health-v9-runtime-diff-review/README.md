# Health V9 exact-diff review — non-activating prerequisite

**DRAFT FOR REVIEW. NOT APPLIED. NOT A COMPLETE RUNTIME FIX.**

## Broader proposal now available

The owner subsequently authorized broader review preparation only. See [the nine-file proposal](BROADER-REVIEW.md) and [its exact diff](broader-prerequisites.patch). Timestamp/schema/store compatibility is now proposed concretely; live admission, bounded protection and cutover controls remain unqualified and are not disguised as implementation-ready.

The owner chose exact-diff review before protected edits. No Health runtime, serializer, schema, migration, client, tests or configuration has been edited. No database qualification was resumed after the genuine persistence violation.

## Exact artifact and scope

`health-freshness-guard.patch` proposes one new production module:

`artifacts/api-server/src/lib/healthFreshness.ts`

Its exact candidate contents are also available as `healthFreshness.ts` **in this documentation directory only**. The production path does not exist.

This helper:

* Takes already-admitted material and existing trusted capture proof; it does not manufacture either.
* Uses the existing Option B serializer. It does not make generic revision an identity input.
* Copies C0 bytes privately and retains primitive scope/time values, avoiding exposed mutable Buffer or Date state.
* Requires C* byte equality, the identical trusted principal and the identical pinned execution instant.
* Checks that C0's bucket agrees with the pinned instant.
* Throws `HEALTH_INPUT_CHANGED` on scope/material mismatch, with no automatic retry or fallback.
* Leaves ownership/access checks, source admission and physical protection with the trusted caller.

**It is not wired to the route. It does not repair the demonstrated live-runtime race by itself. Do not approve it as full Health closure or apply it expecting that outcome.**

## Correction to the previous proposed scope

The earlier report described a route/admission-helper fix while reserving any schema/encoding changes for separate review. Source inspection confirms those reserved changes are prerequisites, not optional follow-up polish.

A safe complete runtime diff cannot honestly be limited to the two route functions.

### Blocker A — producer/representation mismatch

`canonicalHealthIdentitySchema.ts` declares:

* `ownership.startedAt`: decoded `Date`.
* Direct decoded evidence timestamps or admitted RFC3339 strings.
* Completion/history `completedAt`: admitted timestamp text.

`healthIntelligence.ts:86–91,120–125` and `maintenance.ts:136–142,197–200` consume raw-query row values. The production-query timestamp mismatch was already demonstrated; `healthV9Oracle/sourceAdmission.ts:3–13` explicitly refuses to relabel ORM strings as decoded Dates.

The new helper deliberately does not bypass this. Passing raw production strings to the existing serializer does not establish canonical admission.

Required separately reviewed proposal:

1. Amend the source-timestamp policy for the proven raw-query producer.
2. Define exact tagged source cells and caller proofs for direct ownership, direct service and raw completion/history paths; preserve original lexemes and microseconds without normalization.
3. Coordinate the schema/serializer and independent-oracle boundary with that contract, retaining old Date fixtures as their actual source kind rather than treating them as live-query proof.
4. Produce the live loader's admission projection, including dependency-local metadata admission/quarantine and original lineage.

Affected modules: `canonicalHealthIdentitySchema.ts`, `canonicalHealthIdentity.ts`, the live Health capture adapter, and the independent oracle's source-admission path. None has been changed.

### Blocker B — canonical storage discrimination

`healthIntelligence.ts:167–206` still uses the original three-column fingerprint key, without an identity-format column. Equal legacy/canonical digest text must not establish canonical reuse.

The exact selected **design**, not implemented schema, is in `docs/health-v9-canonical-lookup-schema-adjudication.md:132–241`:

* `identity_format text NOT NULL`, only `LEGACY` and `health-v9-option-b-1`.
* Initial legacy default for additive classification without UPDATE/backfill.
* Legacy partial uniqueness retaining the old three-column scope.
* Canonical partial uniqueness including motorcycle, ownership epoch, calculation version, format and digest.
* Explicit full-scope canonical lookup/conflict target.
* Remove the insertion default at compatible-writer cutover.
* Keep original snapshot result/fingerprint bytes and history unchanged.

Consequently, activation needs coordinated migration/schema and writer/reader diffs. A canonical digest cannot simply replace `inputFingerprint` in the old queries.

Exact deployment fencing remains an unresolved part of that prior design. The present privileged shared credential is not evidence of a fleet/read fence. No workspace gateway or global PostgreSQL change is proposed.

### Blocker C — actual bounded protection and error path

The 1 ms observation is only a native mechanism candidate. No safe production setting has been selected.

The complete runtime diff must cover both capture and persistence transactions, preliminary Health middleware queries, source/output relation preclaims, owner/root/complete-child protection and implicit index/FK/uniqueness/commit waits. It must demonstrate same-connection execution, application-writer safety and acknowledged rollback; unknown commit/transport outcomes remain unknown.

Putting `SET LOCAL` only around the final INSERT, or calling `loadCalculation` again without protection, cannot meet the required contract. The comparison helper does not claim to provide those locks.

## Required full-route integration, not yet drafted as an applicable patch

Once the source, storage and bounded-policy prerequisites are resolved:

1. Pin the execution instant and trusted principal before any admission DB work.
2. Obtain consistent protected C0 and calculator input from the same loaded sources.
3. Call the comparison helper with independently established admission/execution/source proof.
4. In the final bounded transaction, acquire qualified protection and revalidate current access/epoch.
5. Reconstruct C* at the original instant using the identical approved projection; call `assertCurrent`.
6. Use only the explicit canonical-format key to reuse or insert; write categories atomically for the newly inserted row.
7. Keep protection through acknowledged commit. Reject mismatch/lock failure without writing or automatic retry.

No legacy hash comparison, parsed-millisecond shortcut, output-equality shortcut or revision guard substitutes for these steps.

## What was checked for the initial comparison-only draft

* Patch shape/applicability was checked without applying it.
* Candidate TypeScript was syntax-transformed in memory only; this is not a typecheck, test or runtime qualification.
* Protected baseline hashes were compared.
* No runner, DB case, API/mobile suite, oracle or population gate was rerun.

## Disposition

The requested **complete safe-to-apply protected-runtime diff is not ready**. This is an exact review draft for the comparison primitive, with the scope insufficiency made explicit—not an implementation authorization request.

The subsequent **producer/representation and format-separated storage proposal** is now available in [BROADER-REVIEW.md](BROADER-REVIEW.md). Bounded runtime integration and qualification are still outstanding. No protected source or migration may be applied merely because either review draft was delivered.

Task remains active; Health NOT CLOSED, NOT COMPLETE and NOT PASS.