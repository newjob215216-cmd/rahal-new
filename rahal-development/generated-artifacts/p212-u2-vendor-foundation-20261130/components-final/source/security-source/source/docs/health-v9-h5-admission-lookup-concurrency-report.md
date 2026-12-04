# Health V9 — H5 Admission / Lookup / Reuse / Concurrency

**H5: BLOCKED at the required schema-transition stop condition.**

Deployment-control result: **BLOCKED** in `health-v9-deployment-fence-migration-execution-adjudication.md`; neither complete old-binary/session fencing nor executable migration execution separation is established. No H5 implementation or test facts below have changed.

Subsequent separate schema adjudication: **BLOCKED**; see `health-v9-canonical-lookup-schema-adjudication.md`, §§10–18. It specifies the format/partial-index design but leaves enforceable old-binary fencing and implementation-versus-automatic-migration-execution separation unresolved. The historical H5 implementation/test facts below are unchanged.

## 1. Outcome and files changed

Created:

- `docs/health-v9-canonical-lookup-schema-adjudication.md`
- `docs/health-v9-h5-admission-lookup-concurrency-report.md`

No production, H4, test, schema, migration, mobile or Passport files changed. No partial canonical activation or production admission seam was added.

The current schema lacks a positive canonical-format storage boundary. Replacing the old digest alone would not establish canonical provenance. Recommended format-column/key changes require separate schema approval. Even a no-DDL storage-tag alternative is an unapproved dual-format storage contract covered by the brief's stop condition.

## 2. Current route and authoritative sources

Source alias **A**: `artifacts/api-server/src/routes/healthIntelligence.ts`.

| Current source/path | Evidence and future capture constraint |
|---|---|
| Request principal | A handleCurrent:268–297 uses server-authenticated owner; error/access semantics must stay unchanged |
| Motorcycle/mileage/configuration | `routes/maintenance.ts:60–78` selects owner-matching undeleted motorcycle, exact DB numeric mileage and saved configuration; request view context is not substitute configuration |
| Ownership epoch/start | A:85–90 selects CURRENT ownership for motorcycle/owner, direct timestamptz decoding; preserve exact epoch and approved decoded Date scalar |
| Maintenance | A:92–100 invokes the existing calculator once with actual asOf, numeric mileage, saved facts/conflicts, selected calculationHistory and established severe conditions |
| Calculation history | `routes/maintenance.ts:145–204` selects JSONB occurrence anchors and summaries; do not substitute general direct-query history at lines 135–143 |
| Maintenance evidence | A:103–113 constructs ordered schedule/completion evidence; skip/label/category/verification derivations remain frozen |
| Direct service evidence | A:115–120 uses the same ordered bounded records; direct Date timestamps, original IDs, mapped provenance and selected order survive |
| Active event history | A:125–138 selects event types after tombstone/correction composition, ordered by created_at/id and bounded to 200 |
| Coverage evidence | A:140 appends the existing system-derived evidence; no timestamp default |
| Actual calculation | A:144–148 passes actual asOf/mileage/evidence/conflicts/warnings/uncertainty to frozen V9 |
| Derived dates/bucket | Existing maintenance output ISO dates; A:143/159 uses floor-to-900000-ms bucket, not replacement calculator time |
| Old digest | A:149–159/47 hashes broad JSON.stringify material including revision and raw metadata; **not equivalent** to the approved admitted projection |

**Terminology distinction:** maintenance.history is calculation-history completion material. Top-level safeHistory in the existing envelope is the ordered active **event-type string sequence** from A:125–157. Neither may be replaced with the general service-history read model or with the other. Event IDs govern ordering upstream but are not newly appended to safeHistory; selected completion/evidence IDs remain in their approved fields.

Current loadCalculation returns result and old digest, not a complete admission-capture object (A:161–164). A future surgical route integration must retain the exact local execution material rather than independently querying/recalculating it.

## 3. H4 contract and genuine proof requirements

Inspected `canonicalHealthIdentity.ts`, its schema/encoding modules, admitted metadata adjudication and caller contract. H4 remains closed and isolated.

Its proof literals describe trusted prerequisites. They do not establish them. H5 production proof establishment is **not implemented**, because the schema stop was reached first.

Future server mechanisms required before constructing that context:

| Prerequisite | Required authoritative establishment, not a client flag |
|---|---|
| Authorization | Server principal plus actual accessible motorcycle/current owner and captured CURRENT epoch; final locked revalidation remains mandatory |
| Complete execution | Successful frozen maintenance/Health execution using this captured material; no previous result or insufficient-status shortcut certifies dependencies |
| Admission | Dedicated server adapter derives exact anchor states from the captured source and proven whole-execution dependency context, including preliminary guards |
| Lineage | Original admitted source pointers established from captured records; type shape alone is not historical provenance, no current-rule replacement |
| Source boundary | Capture origin tracked at actual construction sites: direct service Date versus completion JSON string, not inferred from client tags |
| Decoder/version | Server runtime/dependency/parser contract established independently; do not merely hardcode the expected text into a proof object |
| Repeated completion coherence | One admitted projection for the same captured completion across history/items/nextMaintenance; H4's consistency guard remains |

If proof fails, no canonical identity/reuse/insert. Do not interpret arbitrary raw metadata inside H4, accept client “proven” flags, or use a legacy digest/result fallback.

This table specifies obligations, not a claim that a complete production dependency tracer or lineage validator now exists.

## 4. Capture consistency

Current A:174 loads/calculates before the final persistence transaction at A:184. Maintenance, direct evidence and active history are separate queries. This is not an established single repeatable-read database snapshot.

Future identity must describe the same captured execution that actually produced the result—including the existing multi-query behavior—not secretly assemble a second “cleaner” state. Preserve selected rows/order, actual numeric values, raw JSON timestamp spellings, direct Date scalars and derived outputs from that execution.

Do not independently recalculate maintenance for admission. How a future adapter proves consumed versus excluded anchors without inventing another calculator still requires implementation and real execution-path tests; no declarative proof object closes that obligation.

## 5. Authorization, transfer and deletion

- `lib/garageAccess.ts:122–129` resolves motorcycle by owner, ID and deletedAt-null, then applies existing garage access rules.
- `garageAccess.ts:178–182` locks the existing sync-owner-state row with `FOR UPDATE`.
- A:184–195 holds that owner lock while resolving access and comparing CURRENT ownership ID against the captured epoch before either reuse or insert.
- `routes/ownership.ts:428,454–468` transfer confirmation takes owner locks, ends the old ownership and inserts a fresh CURRENT epoch.
- `routes/garage.ts:710–736` deletion takes the owner lock through lockSyncOwner and tombstones the motorcycle, revoking public representations.

Existing access/not-found behavior: null route result → 404 MOTORCYCLE_NOT_FOUND; locked resource → existing 423; existing configuration/input errors retain their mappings; unhandled operation failure → existing 503 HEALTH_UNAVAILABLE (A:268–297). No new authorization response is invented.

Required future behavior: a transfer/deletion committed before final locked validation denies the stale request; a transaction holding the approved lock can finish before a later transfer obtains it. Returning to the same owner does not revive an old epoch ID. Digest equality never overrides these checks.

These are code-grounded current lock boundaries and future canonical requirements, not newly executed canonical race evidence.

## 6. Current persistence and concurrency

A:167–170 looks up exact motorcycle/epoch/version/old fingerprint.

A:197–204 inserts with `ON CONFLICT (motorcycle_id,calculation_version,input_fingerprint) DO NOTHING`, then selects a winner and writes categories only for the insert winner. Snapshot/category insertion is one transaction; error must roll back both.

The immediate existing winner query omits explicit epoch (A:201); the final persisted lookup includes it. A future canonical winner query must use its entire approved format/epoch key rather than copy an old query mechanically.

A:209–223 also coalesces process-local in-flight work by owner/motorcycle/request dimensions. This is not cross-process canonical uniqueness and cannot replace a PostgreSQL constraint.

Current immutable/history behavior and authorized purge exception remain unchanged.

## 7. Proposed future transaction order

Not implemented:

1. Resolve initial server authorization/access and current epoch.
2. Capture the authoritative material along the frozen load path.
3. Execute maintenance/Health once, preserving actual asOf.
4. Establish admission, source/decoder and lineage facts.
5. Build admitted projection and invoke H4.
6. Begin final persistence transaction; acquire existing owner lock.
7. Revalidate access, undeleted state and exact captured epoch.
8. Lookup **known canonical format** with full motorcycle/epoch/version/digest key.
9. Reuse only that candidate; otherwise insert under the approved DB unique key.
10. Resolve only that unique-key canonical winner; create categories only for a new snapshot.
11. Commit and return the persisted immutable result.

Lock duration remains the final validation/persistence phase, not arbitrary long calculation time. Transaction isolation/retry behavior must be tested against the approved schema; no SERIALIZABLE or repeatable-read rewrite is introduced here. Errors/failed winner lookup roll back. Retry must repeat necessary access/epoch checks; no stale in-flight authorization certificate.

## 8. Lookup, coexistence and idempotency blockers

See the companion schema adjudication for all options, exact existing key, recommended explicit format column, index transition and rollback concerns.

Identical fully admitted canonical captures must converge to one database-enforced winner. Different identities must not merge by equal Health results. Raw metadata roots may converge only through the approved independently established admitted projection. Direct milliseconds and raw JSON strings keep their different identity boundaries.

A legacy-only match supplies no canonical proof. A future approved transition may create a fresh canonical row while preserving old history, not relabel/reuse the old row. No transition is activated here.

**Remaining H5 blockers:**

1. Separately approved explicit format storage, uniqueness/conflict-target migration or alternative dual-format storage decision.
2. Genuine production admission/capture and proof establishment, not H4 context assertions.
3. Surgical authorized route integration preserving final access/epoch locks and frozen execution.
4. Real PostgreSQL/HTTP concurrency, race, retry, rollback and admission verification after that implementation.

No schema decision is silently implemented to bypass these blockers.

## 9. Test inventory and exact results

The brief's stop condition supersedes implementation/testing beyond the schema boundary. No new H5 tests were created, and no canonical production path exists to test.

| Required matrix | Status |
|---|---|
| A–E cold/reuse/replay/two/three-plus concurrency | NOT RUN; no canonical storage path |
| F/G same result-distinct identity; legacy coexistence | NOT RUN |
| H–M transfer/deletion cold/cached, away-back, duplicate ownership races | NOT RUN |
| N–P invalid metadata, unknown admission, missing lineage proof | NOT RUN against production admission |
| Q–V ordering/membership, timestamp and admitted-state identity changes | NOT RUN as H5 API/DB tests |
| W–Z DB conflict winner, rollback, retry, concurrent retry after transfer | NOT RUN |
| `pnpm --filter @workspace/api-server run typecheck` | PASS, exit 0 |
| API build | NOT RUN; no runtime code change/activation |
| Architecture/static source/schema inspection | Completed; references above |
| Migration/source diff check | No migration/schema/production changes |
| Protected bytes/hashes | All five equal HEAD; exact values below |
| Documentation whitespace | PASS |

Existing H4's 45 tests and seven cross-runtime vectors remain historical closed-gate evidence, not H5 concurrency proof and were not rerun to manufacture an H5 PASS. Existing legacy race tests likewise cannot certify a new canonical path.

No production DB query/write, migration execution or concurrency experiment was performed.

## 10. Protected hashes and brief correction

The supplied `healthEngine.test.ts` hash has **67 hex characters**, including a duplicated fragment, so it is not a SHA-256 representation. The actual 64-hex value below matches HEAD and the previously recorded H4 value; the file is unchanged. No file was edited to “match” the typo.

| File | Verified SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

## 11. Final decision

**BLOCKED — H5 CANONICAL ADMISSION / LOOKUP / REUSE / CONCURRENCY.**

Stopped before production code or migration under the explicit schema-change/dual-format-storage condition. The next required approval is the canonical lookup storage/schema transition described in the companion report.

No partial activation, legacy bridge, historical rewrite, H6/H7/H8 or final Health closure.