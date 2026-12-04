# A40.12 — incomplete production implementation

This is NOT completion of the Owner directive or final U2 acceptance.
Actual authenticated Owner-to-Guardian-to-VFS opening remains unwired.
Independent local implementation remains; external provider authority is not
the only unfinished condition. U2 OPEN, U3/U4 NOT ACTIVATED, official 25%.

Production: corrected consume() to check reference deletion before clearing
the handle or advancing state. Unified deletion retains uncertain references,
quarantines further use and permanently retains the slot/module charge.
Reviewed create, bind, invalidate, finalize and module teardown: acquisition
failures retain ambiguous charges, failed External creation never manually
finalizes a potentially published handle, module registration uncertainty
cannot recycle the image, teardown refuses further context use. Callback
argument status is checked, and transaction serial overflow is checked before
increment. The object host is still NOT a sqlite3* or Guardian authority.
The actual Owner wrapper's cleanup now checks native invalidation and database
close independently and preserves uncertain release across repeated close().
An uncertain database close invokes the native revocation-only quarantine,
which retains database/statement references and arena/module charges across
GC. Loading an older host without this cleanup entry is refused. Quarantine
cannot issue a transaction, host grant, reservation or Guardian authority.
This corrects a release-reporting defect, not the missing production opening
chain. Wrapper syntax was checked; no full API or transitive typecheck was run.

BUILD VERIFIED: changed N-API host only.
TEST VERIFIED: real N-API lifecycle, invalidation, live External retention,
GC slot reuse, missing-issuer refusal, and actual environment teardown only.
The changed native quarantine was exercised with all sixteen live contexts,
then GC and repeated invalidation; their slots remained charged.
No failed napi_delete_reference runtime injection was used. consume() cannot
reach BOUND29 without the absent actual Core issuer; failure branch coverage
is NOT claimed. No unchanged historical VFS batch or final acceptance ran.
No SQLite fixture, bootstrap connection or live database was opened here.

The exact retained Node source confirms SQLITE_OPEN_URI for both actual Owner
construction and backup destination construction. This does not register a
VFS or supply Guardian authority. No fake native host, SQL/JS authority setter,
default-VFS replacement, second engine or unsupported Node layout was added.

source/ preserves the ending relevant source/static tree and all new source
files. complete-source.diff is against the actual preserved descendant HEAD.
baseline.json explicitly distinguishes clean entry evidence from later capture.
All other tracked file hashes, including protected areas, are preserved.
Initial interactive exploration predates this command harness: full raw
transcripts for those earlier shell calls were NOT exported. commands.json
and numbered stdout/stderr contain every child command run by this delivery
harness, including builds, runtime checks and final preservation inspection.
This limitation is not represented as complete transcript coverage.

source-sha256.json binds exported source/reference bytes. Exclusions list
private agent files, credentials, databases, dependencies/caches, historical
generated artifacts and non-source data. No private note contents exported.
reference-inputs contains exact SDK headers; the compiled addon is review
evidence, not runtime selection, application admission or native materialization.
See unresolved-dependencies.json and integration-status.json for exact gaps.
