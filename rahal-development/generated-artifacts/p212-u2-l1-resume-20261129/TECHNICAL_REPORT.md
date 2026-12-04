# RAHAL P2.12 U2 — L1 resume and connected storage hardening

## Exact result and limits

Actual production source changes were implemented in allocation handling, structural
decoding, canonical storage validation and pre-intent metadata planning.
This delivery does **not** complete L1–L8, the whole-engine semantic review, ten-category
production integration, or U2. Remaining local work is not presented as an external-only
blocker. U1=CLOSED; R3/R4/R5/U2=OPEN; U3/U4=INACTIVE; application admission=CLOSED;
native materialization=REFUSED; capacity=NOT_RESERVED; accounting incomplete.

No mandatory integrated acceptance was run: source completion has not been established.
No positive actor, Guardian/Owner, approved Node executable, SQLite/N-API or provider
session was launched. Pure fixture executables and the tooling Node were run only for
the focused checks described below, not as frozen-runtime qualification.

## Baseline reconciliation

- Entry and exit HEAD: `736db84ec966e9cbf286a484809f064dd0292eaa`.
- Direct parent: `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`. Live descendant was preserved, never restored from an archive.
- Branch: `chore/dev-workspace-auth-hardening`.
- HEAD tree: `f3203bfcb76bdc8b9f8ee720f012433126b52311`.
- Index SHA-256: `1bbea6afd64795be1bd3a66da1df101737b019c72e0857ed9455bccb09923364` (unchanged).
- Previous approved runtime-pin package SHA-256 reverified:
  `dc40072e8a1a164efdb3949dbaad2c020dffdc8fb3e63cdd4a596ef722dccfdc`.
- Previous accepted source manifest's 4,787 entries matched at entry.
  Current manifest has 4790 entries: 10 modified and 3 added.
- Local refs, full commit graph, raw index entries/flags and staged diff matched exactly.
  No remote audit or synchronization was attempted. No Git writes, workflow/configuration
  changes, deployment, migration or live database/provider requests were made.
- Eligible source paths outside the 13-file change set matched exactly. This includes
  frozen/protected Health sources, SQL definitions and historical tracked evidence.
  Older generated evidence directories were not rewritten; only the prior runtime ZIP
  was independently rehashed, not every pre-existing generated artifact.

## Production changes

1. `boundedObservation.node.ts`: validate digest type and canonical SHA syntax before
   receive allocation/hash/read effects; apply the same non-coercing digest rule to the
   incremental receiver/scanner; allocate the retained 87-entry offset table only after
   frame-header validation.
2. `catalogBinary.node.ts`: enforce maintained wire-body and header-row ceilings; enforce
   cumulative row and width limits before row construction, and cell/row byte limits
   before string conversion; reject digest coercion before hash allocation. Select
   destinations without a temporary selector array per table projection (27 per complete
   frame), preserving all 86 routing identities. No byte-format, SQL or Store opener changed.
3. `resourceProofA33.node.ts`: remove the unjustified global CatalogArena maximum of one.
   Per-invocation payload is not a global actor/retainer maximum.
4. Existing `catalogAllocationProof.node.ts`: extend, rather than replace, the maintained
   model to 13 exact-hash producer sites, six source-bound A22 categories, actual decoder
   checks, actor/symbol provenance, overlap and cleanup-retainer edges. Escaped BinaryCell
   references retain the receiver backing. Unknown overheads, global multiplicities and
   physical reclamation stay null/unproved; no admission credential is produced.
5. Refresh the existing payload/review bindings only for the changed actual sources.
   The inventory still reports 1,069 discovered sites and two registered reviewed sites.
   A 13-site semantic slice is not complete inventory review or finite whole-engine cost.
6. `storageSitesA403.node.h`: require one canonical operation, not a combined operation
   mask; refuse unbound `<module>` dynamic producers; make dynamic leaf generation use
   the same producer validator. Preserve valid SHM predicate behavior. WorkerFiles/Other
   stay deny-only; no producer purpose, provider receipt or external capacity was invented.
7. `localStorageA40.node.h`: reject null context/category substitution and bound native
   leaf length before reservation, journal, create or truncate effects.
8. `metadataLifecycleWave2.node.h`: reject non-binary anonymous modes and placeholder
   producers before provider verification or pending metadata intent. Preserve the
   actual SOURCE Recovery caller, including its legitimate anonymous baseline path.
   No persisted structure, A403/A402/A418 layout or new registry/arbiter was introduced.

## Focused verification and provenance

- Current focused JS/static suite: **41 passed, zero failures/skips**.
- Current compiled native site-predicate fixture: **16 checks, zero failures**. It
  calls only actual pure predicates/name formatting, not provider or Guardian APIs.
  Its source catalog is generated from current source hashes, not fabricated authority.
- Current Guardian and Native Host: `cc -fsyntax-only`, warnings as errors, both clean.
- Scoped strict TypeScript, maintained ES2022/ESNext/Bundler context with the owning
  workspace Node declarations: **baseline 0/current 0 diagnostics**. No emit or source
  import/launch. Exact compiler/options/inputs are in `compile-only.json`.
- Full incremental and cumulative diffs independently reconstructed every changed file
  byte-for-byte against before-images, entirely in memory. `git diff --check`: clean.
- All commands and stdout/stderr for current focused/build checks are included.
- Initial negative regressions were preserved: L1 six failing cases out of eight;
  storage six failing predicates out of sixteen. The first compile context lacked
  workspace Node types and exposed two genuine new readonly-target errors, corrected
  without suppression. An invented NodeNext context then reported unchanged baseline
  TS1470 errors; the final context matches the maintained native source-check command.
  All original failing/context receipts remain separately named; none was relabelled PASS.
- The two R3 trace hashes remain exact, without repeating their unchanged test batches.
- Node/library files were only read/hashed and ELF-inspected. Independent hash tools
  agree; individual approved-identity matches are recorded, not assumed. No runtime
  exports, loaded support path, SQLite version/source ID execution, N-API loading,
  mapping identity or COW acceptance is claimed by these source checks.

## Remaining work and missing authority/evidence

The complete row-level inventory is `allocation-inventory-current.json`; the exact
producer/retainer/category model is `resource-matrix.json`. `ten-category-catalog-matrix.json`
contains all ten actual descriptor contents, source lines/hashes and acceptance state.
`remaining-dependency-matrix.json` covers every L1–L9 requirement and distinguishes
local source work, exact Owner decisions and authenticated provider/kernel evidence.

### L1 — SOURCE_INCREMENT_NOT_COMPLETE

Finish semantic disposition of all 1,069 discovered creator sites (only two registered reviewed). The 13 selected catalog sites are not 13 newly approved inventory sites. Establish actor/image/global multiplicity, library/startup/kernel costs and all cleanup retainers without substituting payload caps for allocation proof.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts:31`, `artifacts/rahal/lib/rawEvidence/persistence/inspectionMemory.node.ts:7`

### L2 — SOURCE_INCREMENT_NOT_COMPLETE

Bind actual creation/copy/recovery/cleanup producers and whole obligations for all ten categories. WorkerFiles/Other remain placeholder, deny-only entries, not implemented producers. Supply authenticated provider reserve/verify/release provenance; no local byte allocation or source catalog is provider authority.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/storageSitesA403.node.h:13`, `artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h:95`

### L3 — SOURCE_INCREMENT_NOT_COMPLETE

Complete/review dynamic pool, temp parent-child alias, identity, recovery and terminal reuse composition. The new producer/mode validation is only pre-intent hardening. Preserve SOURCE Recovery named/anonymous controls; do not treat bootstrap metadata or acknowledgement as complete dynamic metadata authority.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h:102`, `artifacts/rahal/lib/rawEvidence/persistence/markerLifecycleWave3.node.h:55`

### L4 — NOT_COMPLETED_OR_QUALIFIED_BY_THIS_BATCH

Complete independent actor/FD/OFD/VMA/SQLite/loader holder accounting and SHM retirement proof. ACK/close/death/path absence is not physical release or authenticated provider release. Preserve mapping-device mismatch refusal.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h:26`

### L5 — NOT_COMPLETED_OR_QUALIFIED_BY_THIS_BATCH

Complete/review MAIN/WAL/SHM source capability, Guardian-issued Inspector/Worker, sessions, descriptor custody, close/reap and joined resource/catalog/profile/namespace admission. No positive session or SQLite open was attempted.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts:189`, `artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.ts:29`

### L6 — NOT_COMPLETED_OR_QUALIFIED_BY_THIS_BATCH

Finish/review the production readonly original-MAIN and separate writable-Scratch composition, Guardian destination, same-engine backup consistency, identity/limits and cleanup. A retained qualification fixture is not positive production handoff.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:467`

### L7 — DEFERRED_REQUIRED_ACCEPTANCE_NOT_REPEATED

Required 9-table/46-explicit-index/8-autoindex/39-FK physical catalog, adverse cases, metadata/cleanup and qualified same-engine evidence remain deferred. Reuse historical six-edge evidence only with exact source/runtime equivalence. This batch does not establish source completion or accepted physical equality.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts:63`

### L8 — OPEN_OWNER_DECISIONS_AND_ACCEPTANCE

Controlling plan records 76 candidates, 75 missing exact approvals and the Permit DELETE naming conflict. Trace hashes were preserved, not retested. Obtain exact G1-G10 definitions/dispositions and conflict decision before operational acceptance.

Sources: `scripts/p212/guard-test-trace.node.ts:190`

### L9 — DESIGN_REVIEW_ONLY_NOT_ACTIVATED

Current Head/Genesis/Recovery design review remains separate. No new registry, admission arbiter, or A403/A402/A418 persisted layout was introduced.

Sources: `artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h:44`

## Archive contents and preservation

`source/` contains the complete current Raw Evidence and P2.12 tooling source trees,
plus every incremental/cumulative changed file and reproducibility package inputs.
It is not an archive of the unrelated full application, transfer binaries or historical
database artifacts. Full application baseline hashes remain in the source manifests.

`before-images/` contains every changed entry-baseline file's exact original bytes.
`before-approved-parent/` binds the complete cumulative diff to the accepted parent.
New files' original absence is explicit in `absent-before.json`.

`SOURCE_DIFF.patch` includes untracked new files as well as tracked changes.
`CUMULATIVE_FROM_APPROVED_PARENT.patch` includes preserved prior runtime-pin changes.
No patch was applied, no branch reset/restored, and no index or Git object was written.
`CONTENTS_SHA256.json` binds archive entries. The archive's own size/SHA-256 are in
the separately delivered ZIP receipt; including its own final hash internally is
not possible without changing that hash.
