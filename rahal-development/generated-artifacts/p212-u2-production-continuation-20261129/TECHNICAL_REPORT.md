# RAHAL P2.12 U2 — production integration continuation

## Status, separately
| Status | Result |
|---|---|
| SOURCE COMPLETE | **NO** — connected production increments delivered; L1–L8 still have local work/dependencies |
| BUILD VERIFIED | **YES, scoped only** — owning TypeScript context, actual Guardian/host compilation and current source-binding header |
| TEST VERIFIED | **YES, changed paths only** — receipts below; not admitted production runtime or complete unit acceptance |
| UNIT CLOSED | **NO** — U2 OPEN; U3/U4 NOT ACTIVATED |

Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED;
accounting.complete=false; A22 remains REFUSED. U1 remains CLOSED.

## Baseline reconciliation and preservation
Actual entry/exit HEAD `3dd95389d9c45d3cc78e61e1b15bb9ce058d0b3a`; parent `824a3344244ea1ac205a6c2c53ebc5c04a98bb62`; branch `chore/dev-workspace-auth-hardening`;
committed tree `35e378a5a4f5bbe1ffc04aea47a4c3fef62707aa`; index SHA-256 `d309c86bcd80fb9b3c75699e2eabd5a3912d4f112d6b3a9635932fce82135ed8`.
The Owner-stated HEAD is this live checkpoint's parent. Every one of the previous
package's 4799 source entries matched, including the retained 18-file
increment. Its ZIP still hashes to `db84df34b781c206c9b750b9f847711bd820204322e324073c06c79ee0792f98`.
No historical archive was restored. No Git state was written.
Refs, parent graph, index entries/flags/checksum and empty staged diff matched
entry/exit. 16 existing files modified; 5 files added; no deletion.
All 4783 other eligible baseline entries matched.
No authenticated remote query, CI dispatch, API restart, deployment, migration,
provider/R2/live-database access, Store/SQLite open or positive actor/session launch.
The current workspace is Main Version development, not Main integration/promotion.

## Production implementation
1. **Receipt custody**: the actual `emitRuntimeReceipt29 → writeRuntimeReceipt →
   publishRuntimeReceipt` chain now validates and hashes the bounded output before
   I/O, writes under a new private 0700 staging directory, pins parent and stage
   directories through proc-FD paths, verifies the created file, drains short
   writes, compares exact two-pass SHA-256 and size, fsyncs, and closes the payload
   before atomic exclusive hardlink publication. No rename-overwrite or pathname
   deletion is used. Payload/parent/stage descriptor numbers are consumed once;
   ambiguous close is never retried.
2. **Failure custody/recovery**: every post-creation failure returns an immutable
   local quarantine description with created dev/inode, parent/stage identities,
   bytes, publication and close/durability observations. Stage is retained on
   failure **and success**, so no false physical-release claim. Read-only recovery
   checks actual identities and reports absent/same/different destination; it
   grants no deletion, release, overwrite or reuse authority. Retrying after an
   unpublished failure creates a new stage and preserves previous evidence.
   An existing or post-link uncertain destination remains occupied, never erased.
3. **Guardian producers**: both real named and SQLite-temp creation callbacks now
   use one connected finalization path. It performs materialization, sync/physical
   identity, committed checkpoint and pool adoption before giving a result to its
   caller. Every failure marks both local object and canonical obligation
   quarantined. Actual DELETE now follows local release with exact metadata
   retirement before successful completion; it never calls terminal `r39_destroyed`.
4. **Metadata/recovery**: checkpoints additionally bind actual object dev/inode/
   mount/FD before the durable callback. Cold recovery checks accepted reservation,
   object, epoch, physical identity, source token and **all** memory/storage category
   charges; it cannot manufacture dimensions from a combined byte count. Unknown
   inventory remains quarantined. No A403/A402/A418 serialized layout changed.
5. **SHM/holders**: real traversal now validates MAIN reservation/generation plus
   namespace/epoch relation before accepting old/current backing graphs. Null and
   malformed graph roots refuse. This is not complete kernel/all-actor closure.
6. **Runtime/loader**: observer counters/limits/cache/closure are now actual private
   fields, not writable JavaScript lookalikes. Native host N-API authorizer checks
   scalar construction status instead of returning an uninitialized value.
   Real host loading retains loading/quarantine state before dlopen, prevents
   reentry/retry after uncertainty, validates all 12 required exports without
   invoking getters, and installs only after pin verification. Cached Guardian
   registration rechecks its inherited pin without opening another SQLite anchor.
7. **L1 review**: exact-source manual runtime/custody/native/loader review increased
   from 61 to 101 sites. Hash, loader, directory and hardlink effects are now visible
   to the scanner. Four exact dynamic build imports have individual non-admitting
   dispositions. There are 1188 discovered sites:
   713 source-reachable and
   475 unresolved, NOT dead.
   1087 sites remain outside this runtime
   review; catalog review remains separately recorded by the real consumer.
   Existing fixed inventory approvals remain 2; no automatic approval was added.

## Receipt security/capacity limits
The quarantine design never performs a check-then-unlink on either final or
staging names. Identity replacement can cause refusal/retention, not deletion of
the replacement. Exclusive link cannot overwrite an existing destination.
The private directory excludes other UIDs; hostile same-UID writers are not a
security boundary that Node pathname APIs can establish. Identity mismatch during
publication is reported as uncertain quarantine, not successful custody.
Quarantine directories and successful stage hardlinks remain charged. Their
aggregate retry/global/allocator/kernel cost is UNKNOWN and explicitly included
in the existing maximum-live graph. A retained artifact is not free capacity.
No approved finite production receipt policy was supplied. The retained launcher
still refuses BEFORE trace/input/output I/O; no fixture policy was borrowed.
Local filesystem publication is **not** an authenticated Guardian reservation.
WorkerFiles/Other remain refused until legitimate native producers and custody
authority exist. There is no fabricated provider receipt, deletion confirmation,
operational Guard approval or successful admission.

## Verification receipts — do not add overlapping counts
- First coherent group: **82/82** JavaScript tests passed, scoped TypeScript zero
  diagnostics, Guardian/host syntax passed, **59/59** native predicate/direct-refusal
  assertions, source-check-a34 **10** and a35 **13** source cases.
- Second changed dependency group: **27/27** receipt/loader/semantic tests passed;
  scoped TypeScript zero diagnostics; current native compiler/header **59/59**.
- Catalog-binding correction: **8/8** semantic tests passed, including populated
  real-consumer plus stale-loader negative; scoped TypeScript zero diagnostics.
- Final changed fault-evidence file: **15/15** receipt tests; **12**
  independent JSONL records with actual stage identities, hashes and sizes.
- Final model consumer exported all applicable catalog/runtime groups; final
  inventory/source-binding identity `85bdfd8f17d455b8f957c0ea68799ee35afffb7d9107d29dab98089c5d4cddf1`.
- Final native source-binding header regenerated, Guardian and host syntax passed,
  current-input native fixture rebuilt and **59/59** assertions passed.
- `git diff --check` passed. No full historical or integrated U2 acceptance run.
  Native predicate/direct-refusal execution is NOT Native Qualification.
Source-extracted loader tests substitute ONLY a throwing/malformed in-memory
dlopen boundary; the real process.dlopen, DSO load and SQLite constructor are never
called. Native fixtures call real invalid-argument/pre-admission production
functions but never start Guardian/Owner or manufacture provider admission.

### Preserved first failures
Both evidence-export failures are retained: an exporter syntax mistake, then
the real consumer's correct stale-catalog-source refusal after the loader edit.
The latter was fixed by reviewing/rebinding the exact changed source and adding
the populated-consumer regression; no refusal was suppressed. Raw stderr and
command receipts remain in the package. Passing earlier optional/default source
checks were not represented as proof of the unexecuted populated branch.
The initial packaging attempt also refused exclusive creation over an original
before-image already captured at entry. Existing bytes were independently
compared, not overwritten. Its shell-response excerpt is labeled as an excerpt,
separately from automatically captured raw command stderr.

## Remaining dependencies — local work is not all external
`model-final/remaining-dependency-matrix.json` records exact source locations,
hashes, missing input and impact for L1–L9, receipt custody and provider authority.
Full reachable allocation semantics/implicit allocation interception/global
maximum-live proof remains incomplete. Complete distinct ten-category producer,
holder, recovery and terminal paths, dynamic pool/alias reuse, all-holder kernel
closure, trusted Inspector and dual-handle production Backup are not complete.
L7 physical acceptance and L8 exact Guard approvals/Permit conflict remain open.
External requirements remain the authenticated provider reserve/verify/release/
recovery contract and provenance; admissible exact kernel backing/COW identity;
approved finite receipt policy and missing Owner-governed decisions. No invented
period, receipt, Oracle approval, runtime identity or terminal meaning fills them.
L9 remains design-review only. This delivery does **not** exhaust independent local
work, finish L1/L2/L3, run final acceptance or close U2.

## Delivered contents
`source/` contains 446 complete relevant source/input files.
`SOURCE_DIFF.patch`: 21 paths from the preserved live entry.
`CUMULATIVE_FROM_APPROVED_PARENT.patch`: 33 paths from `b67ce9af78cfbdd0c2965334c04129eee22c10cf`.
Both diffs independently reconstruct every current byte. Before-images, absence
records, before/after full eligible manifests, hashes, baseline identities,
current-input compiler dependencies, authority sources, raw attempts and receipts,
six-category graph, ten-category lifecycle matrix, metadata/recovery matrix,
actual caller crosswalk, quarantine JSONL and preservation evidence are included.

### Exact incremental files
- `artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/guardianServiceA415.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/runtimeObserverBudget.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptCustody.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptIO.node.ts`
- `scripts/p212/allocation-inventory-a402.mjs`
- `scripts/p212/allocation-reachability.mjs`
- `scripts/p212/integrated-storage-metadata.test.c`
- `scripts/p212/native-loader-failure.test.mjs`
- `scripts/p212/production-lifecycle-wiring.test.mjs`
- `scripts/p212/receipt-custody.test.mjs`
- `scripts/p212/receipt-test-policy.mjs`
- `scripts/p212/runtime-semantic-inventory.test.mjs`
