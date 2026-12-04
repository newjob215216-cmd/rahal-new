# RAHAL P2.12 U2 — connected local construction

## Baseline and scope

Live entry: `6ef7787487cca239837987a0b5f3fcbd10954976`.
Parent: `88a50c3563541b1f97cc24d9d423df5617c38edf`.
The clean 4,846-file entry exactly matched the accepted ownership-join source manifest. No archive was restored. This package includes **4,852 complete current source files**, all **15 changed files (10 production, 5 test/fixture)**, six added files, incremental and cumulative complete diffs, original before-images, current source hashes, current-input builds, raw success/failure logs, runtime identities and populated matrices.

No source deletions, Git state writes, network calls, hosted CI, Main promotion, API/workflow restarts, production database/R2 access, deployment, migration, production Guardian/Owner/Inspector launch or production Store/SQLite open occurred. Fresh isolated file-backed SQLite **fixtures** were deliberately opened for the new cases; this is not production admission.

## Connected production changes

### B/C/D — actual VFS SHM cleanup

`proxySharedA420.node.h`: the actual xShmUnmap caller now attempts every known owned VMA and consumes its descriptor once even after an identity refusal, a failed UNMAP_BEGIN, or an earlier independent munmap failure. Previously uncertainty returned before local cleanup, and one failed munmap stranded subsequent independent mappings.

Successful local cleanup is **not** Guardian settlement. An uncertain path never emits UNMAP_END, never resets/recycles its record, never releases its MAIN parent/canonical storage, and never retries an ambiguous address/descriptor on another close. Failed munmap addresses are retained exactly. Actual backing-device/mount/seal/inode checks are unchanged.

### C/F/I — actual mutation statement and native parent lifetime

`privateConnectionA29.node.ts` now invokes `executeOwnedStatement` around its real db.prepare/bind/run path. The actual statement is closed before native.consume can delete its strong reference. Prepare, execution or close failure prevents completion. Parent connection retirement follows the close attempt; operation/close/parent errors are preserved with the existing cleanup algebra.

`connectionHostA29.node.c`: central expiry previously explicitly protected pending reads but could delete a pending mutation reference during invalidation/GC/rollback. It now retains any outstanding statement reference, PREPARE/SEALED/BOUND mutation, or pending read as uncertain, including its database/module/arena custody. Normal acknowledged statement close -> consume remains available. No Core capability, DML admission or application opening gate was enabled.

### D/E — exact uncertain mapping ownership

`mappingEvidenceA33.node.ts`: invalidation no longer discards exact segment ownership. The existing invalidation history retains original backing/descriptor generations/inherited origins, serializes BigInt coordinates safely, and shares the existing segment ceiling with active entries. Exec records address-space replacement; an old unshared MM moves to uncertain custody, not physical-release accounting. Failed unmap/remap records remain live and explicitly unproved. Parent/child mappings and canonical descriptor lineage are preserved.

No COW byte claim, kernel identity substitution, trusted mapping promotion or mount-zero exception was added. No UFFD/mount/device probe was repeated.

### E/H — existing publication family reaches its actual filesystem effects

`runtimeReceiptIO.node.ts` forwards the existing encoder family to `runtimeReceiptCustody.node.ts`. The actual publisher checks that family before opening parent/staging/payload descriptors, creating the quarantine directory, durability calls and exclusive hardlink publication. Its already-charged encoder sink is not wrapped in an invalid reentrant scope or double-charged for bytes. Cleanup still consumes owned descriptors when the budget is poisoned. Existing exclusive publication, retained quarantine, identity and no-unlink semantics remain intact.

Zero-byte acquisition checks mean no explicit JS payload buffer at that effect, **not** zero Node/kernel/metadata physical cost, reservation or remote allocation.

### A/B/H — provider control-descriptor inheritance

`providerJournalA432.node.h`: the existing pre-I/O pin path now requires FD_CLOEXEC on both actual authenticated journal descriptors. It does not mutate incoming descriptor flags, provision new control storage, alter journal format, invent provider authentication, or equate local fallocate with remote reservation. Original intent/replay/release semantics are unchanged.

### E/G — source-bound model and physical checks

`runtimeAllocationProof.node.ts` retains the same **130 semantic IDs**. Four changed publication anchors and affected input hashes are refreshed; the connected statement scope is bound as input 28. `catalogAllocationProof.node.ts` binds the current private caller. No historical inventory is regenerated; no native grant/global physical maximum is inferred.

New file-backed tests use the unmodified **V2_RETAINED_SCHEMA_SQL**, a test-only public SQLite extension running on that exact connection's API, and the actual statement-scope helper. They exercise real native prepare/step/finalize, retained FK failure at COMMIT, rollback and fresh retry, duplicate-write/close failure, WAL reader snapshot/checkpoint contention, foreign_key_check and integrity_check.

The deferred-FK witness uses a clearly marked fixture-only `defer_foreign_keys` pragma against an actual retained immediate FK; it does **not** claim the schema declares that FK deferred, change any production SQL/Guard requirement, or disable foreign keys. Component inputs do not authenticate production admission.

## Validation and failed attempts

- Strict current transitive TypeScript: zero diagnostics.
- Current Guardian, combined reader/VFS and native host compile under strict warnings, supported N-API headers and fresh source-binding facts. This is tooling compilation, **not frozen-runtime load/native qualification**.
- Four new native SHM cleanup controls, including partial failure and uncertainty.
- Five real two-file descriptor-flag checks; no provider bind or request.
- Six new native mutation-expiry/GC controls; accepted read test cases are not run.
- Six new JavaScript integration tests, including actual retained-schema file-backed SQLite and publication-family refusal/success.
- Current populated resource/catalog consumer: 130 identical semantic site IDs, 28 runtime inputs, 13 catalog inputs; accounting remains incomplete.
- git diff --check passed.

Two fixture construction attempts failed and remain fully included. Renaming old C main removed its special implicit return, caught by -Werror. The replacement exact stub prefix then exposed unrelated N-API linker entries because its build omitted the already accepted function/data section context. The final build reuses that exact strict context, with no warning or undefined-reference suppression. Production builds passed. Classification and causal receipts are in TEST_RESULT_CLASSIFICATION.json; no failed receipt is replaced by a PASS label.

No accepted 86-query suite, unchanged historical batch, accepted allocator/preinit study, unchanged kernel probe, hosted CI or U2/U3/U4 acceptance was rerun.

## Remaining conditions and exact missing inputs

This is connected source progress across A–J, **not a claim that every remaining U2 requirement is complete**. RESIDUAL_DEPENDENCY_MATRIX.json carries exact current paths, line locations and hashes:

1. Whole-engine source-bound finite process/actor/heap/result/metadata overlaps and an authenticated native Owner/Inspector resource grant remain incomplete. Project-owned scopes and 130 reviewed sites do not bound hidden Node/SQLite/kernel allocations or global actor multiplicity.
2. The accepted unsupported frozen same-engine allocator/preinitialization handoff is unresolved; a supported documented exact-runtime hook and finite native grant are missing. Hidden symbols, shutdown and a second engine are not substitutes. That study was not reopened.
3. The actual trusted Core issuer remains disabled. No positive Owner open or capability is fabricated.
4. Qualified complete runtime/actor/DSO/backing identity and COW evidence remain required. The previously observed anonymous mount-zero and mapping device identity refusals remain. This wave does not produce kernel proof.
5. Actual authenticated Replit provider reserve/release contract, trust provenance, quantity bounds, terminal receipts and cold reconciliation evidence have not been supplied.
6. All ten categories still require complete operational preventive resource coverage, physical maxima/lifetimes and verified provider settlement. Local descriptor release never establishes global physical retirement.
7. Operational Guard Oracle approval and the fully qualified physical Inspector/catalog acceptance are absent. Fixture integrity and the preserved accepted 86-query receipts are not that approval.
8. Final integrated U2 acceptance and independent full evidence review are not performed. Later units cannot activate.

The package preserves accepted original->Scratch dual backup, Reader owned query flow/definitions, canonical native roles/R39 joins, A432 intent/replay semantics, R39 obligations, category definitions, frozen A402/A403/A418 layouts, runtime pins, SQL/Guard definitions/approvals, Health V9/V2, Task #8, API/mobile/workflow configuration and all historical evidence. Every eligible source file outside the exact 15-path change set is byte-identical.

## Integrity

Both full diffs are reconstructed in memory against retained original bytes and matched to final source; no git apply/index is used. Every ZIP member is CRC/SHA-256 checked. The previous 89,991,483-byte source archive remains verbatim at SHA-256 `b37531282266ff909df791da492ee44b2aecf00035459fdb7f40798f778935b8`; it is not recursively nested again. Actual retained accepted raw evidence/matrices/report contents are included separately.

**U1=CLOSED; U2=OPEN; U3/U4=INACTIVE; admission=CLOSED; native materialization=REFUSED; capacity=NOT_RESERVED; accounting incomplete.**
