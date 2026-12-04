# RAHAL U2 — five remaining deferred relationships

## Exact live baseline and bounded source scope

Entry and exit HEAD: `59932024f2691a2da62d021145a3ba8d49369951`. Parent: `a738d82f978701e662e8c1b1c96028c90a051c8d`.
Tree: `622953974ac661b25f7b59e225d9be6ddde1e72e`. Branch: `chore/dev-workspace-auth-hardening`.
Index SHA-256: `e6b6d0be8ddd4ca0f9c95266ba4a6ff66cc5eb814752b4533bf7fb05e90282fe`.

The live HEAD is a direct descendant of the previously reported HEAD, with
exactly the previously delivered source across all 4,773 eligible files.
No archived file was restored. The actor who created that pre-existing commit
was not inferred. The prior archive's full SHA-256, CRC and all checksummed
members were verified before editing. RECONCILIATION.json records the proof.

Only `artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts` changed:
before `d6eb2ec9ee84fcf8230f5637a6ab3fc4f988f2ee68f42dc035bd25ef92312f7e`;
after `8b75ce5827996e4ce0f75379ae77fafa646197e31dda0866ce13ad1e56e30a10`.
All twelve other original paths and 4,772 other source entries are unchanged.
The complete unified diff, exact changed-file before-image and after-image,
whole-source manifests and all thirteen path hashes are included.

Existing runtime helper and test/loop bodies remain byte-identical:
51 old top-level statements and all 15 old function declarations were checked.
Only two existing destructuring imports gained bindings from modules already
loaded, and the erased statement binding type now admits Uint8Array, necessary
for an actual STRICT BLOB record. New runtime helpers/cases are appended.
No retained-schema, model, Guard SQL, production callback, pin or layout changed.

## Actual schema and relationship evidence

Each new edge is tied to the exact descriptor, complete actual sqlite_schema
table SQL versus retained SQL, declared deferred clause, full ordered PRAGMA
mapping and its dynamically derived FK ID. Its named UNIQUE parent index,
column order, BINARY collation and ascending key direction were independently
checked against real PRAGMA index_list/index_xinfo.

|Child table|Ordered child columns|Named parent key|Actual FK ID|Evidence|
|---|---|---|---:|---|
|permits|creating_invocation_id,required_creator_adapter_admission|invocations_adapter_admission_parent|3|new PASS|
|records|owner_permit_id,lifecycle_state,stream_id,session_id|permits_active_identity|3|new PASS|
|records|owner_permit_id,confirmed_phase,stream_id,session_id|permits_phase_identity|2|new PASS|
|records|preparing_invocation_id,preparation_event_id,stream_id,session_id|journal_invocation_scope_identity|1|new PASS|
|records|publication_invocation_id,publication_event_id,stream_id,session_id|journal_invocation_scope_identity|0|new PASS|
|invocation_evidence|invocation_id,scope_key,session_id,stream_id,original_writer_epoch|invocations_scope_identity|11|prior evidence reused|

The source seed graph reuses namespace/admission builders and registered field
orders. It creates actual retained tables/rows with the full CHECK/generated
column/UNIQUE/immediate/deferred constraints enabled. It builds real BLOB bytes,
their actual SHA-256 and matching lengths. Its generated projection strings are
compared to the resulting SQL projections. Every seed commits FK-clean before
the measured transaction begins. There are no replacement tables or disabled
checks. foreign_keys=1 and defer_foreign_keys=0 are read back in every case.

For each measured stage foreign_key_check contains exactly one row for exactly
the derived target ID/table/parent. Resolution is not a NULL-key bypass: every
target component must be non-null and match exactly one parent tuple.

* Creator adapter: a REFUSED permit requires adapter=0 while the existing
  invocation still has NULL admission; the actual refusal event and matching
  invocation projection complete the tuple.
* Active state: the record becomes UNRESOLVED before its permit; completing the
  permit state and actual outcome event resolves the one active-state mismatch.
* Confirmed phase: a separately seeded UNRESOLVED lifecycle decouples active
  state from confirmed phase. The pending record reaches PUBLISHED while the
  permit is still PREPARED. An existing journal tuple temporarily keeps the
  *other* publication FK present; before COMMIT it is replaced by the new actual
  publication-event tuple, and the parent phase is completed. This is physical
  SQL-constraint isolation, NOT authorization of an intermediate production
  history or a claim that a PREPARATION event is production publication evidence.
* Preparation: the record references the exact absent next journal ID; inserting
  that actual event and updating the matching head/projections completes it.
* Publication: all other permit/record identities are made consistent first;
  only the missing next publication event remains. The actual new journal row
  completes it and its observed receipt fields match the fixture record.

Literal fixture commit IDs, table states and journal strings are ordinary SQL
test data. None is an authenticated provider receipt, operational Guard decision,
production Permit authorization or native acceptance.

## Ten new cases, one run, no repeated unchanged batch

|Case|Result|
|---|---|
|R5 five-edge: creator adapter / resolved COMMIT|PASS|
|R5 five-edge: creator adapter / rollback and exact retry|PASS|
|R5 five-edge: owner active state / resolved COMMIT|PASS|
|R5 five-edge: owner active state / rollback and exact retry|PASS|
|R5 five-edge: owner confirmed phase / resolved COMMIT|PASS|
|R5 five-edge: owner confirmed phase / rollback and exact retry|PASS|
|R5 five-edge: preparation event / resolved COMMIT|PASS|
|R5 five-edge: preparation event / rollback and exact retry|PASS|
|R5 five-edge: publication event / resolved COMMIT|PASS|
|R5 five-edge: publication event / rollback and exact retry|PASS|

Ten cases passed on the first attempt. Each relationship has a separate resolved
COMMIT case and an unresolved-COMMIT/rollback/exact-ID-retry case. All five failed
COMMITs independently produced extended SQLite error **787**, not an arbitrary
exception. Each failure left precisely that pending edge; a read-only independent
connection still saw the complete original database snapshot. Explicit ROLLBACK
restored every table/row/field, not just a count. Repeating the exact same IDs and
completing the parent then committed successfully.

Before COMMIT the observer always sees the seed, including after local resolution.
After COMMIT its complete nine-table snapshot equals the intended writer state.
Exact per-table row counts and journal event numbers/IDs exclude duplicate
effects; namespace/publication metadata counters remain equal to their seed.
The resolved case and independent rollback/retry case have identical final
snapshot digests for each edge. RAW_FK_EVENTS.json preserves all evidence.

The previous 20 file-backed and 20 pure results were reused, not rerun.
Their relevant code and old helper/test bodies are unchanged; their actual raw
receipts and original failures/provenance remain in previous-evidence and
previous-pure-evidence. The sixth Journal→Invocation edge retains its prior
success/failure/rollback/retry proof (FK ID 11). The prior immediate Session→Scope
INSERT-error-787 control remains source-identical and its result is retained.
Source-bound strict TypeScript 5.9.3 diagnostics: **0**. git diff --check passed.
Node22 was tooling only, never the SQLite fixture runtime.

## Runtime, isolation, SQLite and cleanup

Before execution and afterward, Python hashlib and sha256sum independently
verified both approved regular resolved ELF files, with readelf headers and
device/inode/size/path identities retained. Node26.13.0 executable SHA-256:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
The exact approved GCC12.2 libatomic path, resolved .1.2.0 and actual loaded
support path were checked; support SHA-256:
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
LD_LIBRARY_PATH was command-scoped. No config/global/Nix/runtime-pin change.
Loaded-path/hash evidence is not claimed as exact kernel backing-map proof.

All ten fixtures returned SQLite **3.54.0**, exact Source ID:
`2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
Their raw witnesses contain the actual SQL-returned identities, exact handle
counts and unchanged original-file digests.
All 30 connections closed; all 1249
explicitly prepared statements finalized. Each owned case directory was removed,
and the private canonical random 0700 root was removed after retaining its audit.
Every constructor target was within that root. Unknown objects were not deleted.
The child environment was an explicit non-secret allowlist without DB/provider
credentials. All original failed historical receipts remain unchanged.

Node emitted its existing MODULE_TYPELESS_PACKAGE_JSON warning. It is not a
test failure and no unauthorized package configuration change was made.

An initial packaging-only assertion confused 60 path-preflight audit entries
with 30 tracked connection handles. The retained fixture checks a path explicitly
and the retained constructor checks it again. The failed packaging script and
classification are preserved; packaging now requires exactly 60 entries over
20 paths (original twice, Scratch four times). No source or test receipt was
changed and no test was rerun for that evidence-assembly correction.

## Remaining R5 versus separate R4, F02 and authority gaps

All six deferred relationships now have bounded physical fixture evidence.
That closes this *inventory's missing edge coverage*, not R5 or U2.
The complete remaining matrix is REMAINING_R5_AND_SEPARATE_R4_MATRIX.json.
Broader required incompatible/legacy/boundary/adversarial/recovery and physical
Guard/trusted-chain acceptance remains distinct from these ten cases.

R4 remains separately OPEN: privateConnectionA29.node.ts:180 still refuses
V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED. No trusted Scratch lease,
Guardian/VFS-to-Owner handoff, actual production opener, actor or operational
Guard Oracle was added or exercised. guardDecisionRegister.node.ts:47 continues
to say consolidated review data is not operational approval. No provider
authority, capacity reservation/release or mapping/COW claim was fabricated.
These are outside this one-file test authorization, not reasons to claim PASS.

U1 CLOSED preserved. R3/R4/R5/F02/U2 OPEN. U3/U4 INACTIVE.
Application admission CLOSED; native materialization REFUSED;
capacity NOT_RESERVED; accounting.complete=false.

## Git, CI and preservation

Branch, HEAD, parent, tree, refs, graph, index raw bytes/entries/flags and staged
diff are unchanged. Entry was clean; exit has exactly one unstaged modified file.
No staging, commit, push, reset, restore, rebase, Git-internal write, Main promotion,
deployment, migration, live DB/R2/provider/cloud call, service restart, production
callback/Owner/Guardian/Worker launch or native qualification occurred.

The uncommitted candidate's hosted CI is **NOT RUN**. Workflow/CI inputs are
unchanged; no hosted inspection or dispatch was repeated. No Regression or U2
readiness workflow/status was invented. No current remote tip claim is made;
prior observations retain their original timestamps and are labelled historical.
Development publication remains BLOCKED pending a separate outgoing review.

The ZIP contains 415 current scoped U2 context source files, the exact
changed file and before-image, complete diff, authority/source identities,
4,773-file whole-source manifests, matrices and raw receipts. It is a complete
bounded source/evidence delivery, not a full historical monorepo copy.
