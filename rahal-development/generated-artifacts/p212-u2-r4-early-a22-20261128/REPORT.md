# RAHAL U2 R4 — early canonical A22 ordering correction

## Scope and result

Completed the authorized bounded ordering correction. **R4 and U2 remain OPEN.**
SOURCE_CHANGED, TYPECHECKED, AFFECTED_BOUNDARY_TESTED; NOT ACCEPTED/QUALIFIED.

The factory now calls canonical requireWholeInspectionMaterialization29(memoryBudget)
as its first executable statement, before its lazy session import:
`artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts:187`.
Direct beginProductionInspectionSession now requires memoryBudget and executes
the SAME canonical check first, before inherited image selection, selector work,
token/state retention or native acquisition:
`artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.ts:29`.
No second policy, caller complete/ready/reserved flag or successful admission
mock was introduced. The factory and direct issuer each defend their own entry;
while evidence is incomplete, execution stops at the first canonical throw.

The entire post-Guardian prepareProductionInspection function remains
AST-text-identical, including current(state), productionPreflightR4, the
subsequent canonical A22 verification and RETAINED_UNCERTAIN/AggregateError
handling. Its updated comment only clarifies that this is re-verification.
No release shortcut, native code change, reservation destruction or lease
creation is inferred from the early error's original safeToCleanup property.
The source still intentionally retains actual post-acquisition uncertainty.

## Exact baseline and reconciliation

|Field|Entry and exit, identical|
|---|---|
|Branch|chore/dev-workspace-auth-hardening|
|HEAD|41720ed98c741922091dd8bc765d536597bd3ad6|
|Parent|e02714693d5d467424e67aff6ad4d48e49872a95|
|Committed tree|88917d64fb61182f19d09c6309d0d8fe75cb1dc1|
|Index SHA-256|86db7e8c9dd76822e2b2e8a7d3ddb03f1e996a2033fa768f084cd6fa4e36c2ea|

The live HEAD is a direct descendant of the reported e02714693d5d467424e67aff6ad4d48e49872a95.
Its 4,777 eligible source entries match the reviewed package exactly before
edits. No actor/UI checkpoint author was inferred; no archive was restored.
Entry working tree was clean. Exit has precisely three unstaged modifications;
there are no staged changes, added source paths or index writes.
Entry/exit Umbrella identities, raw refs, parent graph, index entries/flags,
working/staged diffs and scoped manifests are included.

The previous R4 ZIP remains SHA-256
`14bba48283cbaa9003ae9ff1f07d5fa75d82ccafbcb48f996d245f86288be216`.
CRC and all 1,069 listed member hashes passed before edits.
All eight canonical skills were loaded in full; all eight GitHub mirrors are
byte-identical at entry and exit, with SHA-256s in before/after-skills.json.
The current Owner directive is the narrow authority over standing Git-write
permissions; OWNER_AUTHORITY_TABLE.json records the scope.

## Previous 21 paths and exact diff

PREVIOUS_TWENTY_ONE_PATHS.json gives prior, entry and exit SHA-256 for every
previous path. Eighteen remain byte/mode-identical. The other three are the
explicitly authorized maintained descendants below, NOT claimed unchanged.
All original 21 before-images are preserved. Missing unchanged script originals were materialized from verified historical ZIP members matching the captured entry hashes; BEFORE_IMAGE_MATERIALIZATION.json records exact paths and provenance. Packaging initially failed on the absent script before-image (Evidence Failure / CONFIRMED); the partial outputs and generator are preserved. No source or passing check was changed or repeated. Every previous R3/R5 path is
unchanged; five prior R4 paths are unchanged. No path was removed or restored.

|Changed path|Before SHA-256|After SHA-256|
|---|---|---|
|artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts|769d6120473035dc069bc00575d0f1ba6499e25a02f9b862e9092f688ce32551|d0811ba3d4b9335c0752f41e068a2f92bbe23ac68f96b5f980301ee81b21edba|
|artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.test.ts|2f7485d47ad193f1ed72516383e4034675bca80f6ed4eacd0cf5d0d102b6d19d|5a0737ff1c752498296c61c3a06b440f5e88f4f151b3ff969d50e1e11269975d|
|artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.ts|0d1a5bc4156d30ec82f04240228c49fa8a43c207afe80a1bd775927f657dbb78|a147e191c26489769d49a0948b0658d4f6da42462c8b6ff3f597f5ee1ba97bf6|

The complete exact Git source diff is included as complete-source.diff,
alongside actual changed files and current bounded U2 source context.
The 4,774 other eligible source entries are unchanged. Native C/H, canonical
A22 policy/terms, R39, runtime pins, SQLite schemas, persisted layouts, Guard
SQL, Store opening, Health and other protected application areas are unchanged.

## Required ordering proofs

|Criterion|Status|Evidence|
|---|---|---|
|A22 before inherited image|PROVEN|Calibrated actual V8 count: 1 known negative witness, 0 early-entry calls; first-statement AST|
|A22 before root selection|PROVEN|Poisoned root/timeout selectors untouched; nonexistent and real disposable roots return exact A22|
|A22 before native acquire|PROVEN|Direct canonical throw before image selection; native callsite remains in original unreachable tail|
|No TS token/retained session|PROVEN|Original token creation and retained assignment are entirely after direct throwing check; repeated calls return no token|
|No native lease creation/retention|PROVEN_FOR_EARLY_ENTRY|Zero production resolution + no reachable native call; after-refusal raw probe reaches peer check beyond active/lost/ref guards|
|No SQLite opening|PROVEN|Zero constructor audit records under isolation preload; all three fixture roots removed|
|Exact error/unknown terms|PROVEN|Original A22Refusal prototype/constructor/message/safeToCleanup and six structured terms; early check outside catch|
|Direct begin cannot bypass|PROVEN|Required memoryBudget parameter, direct canonical first statement, invalid/omitted/fabricated budget rejected|
|Post-Guardian check remains|PROVEN_SOURCE_ONLY|Entire prepareProductionInspection AST text unchanged, including second verification and uncertainty catch; positive execution NOT RUN|
|Store refusal unchanged|PROVEN|Original factory and throwBeforeOpening29 AST text unchanged; maintained exact-gate test passes|

AST proof requires the literal canonical call to be the first body statement
in BOTH entry points. In begin, every subsequent statement is identical to
the original function body; therefore all token creation and retained-slot
assignment occur only after admission. Its budget parameter is required,
with no default/caller bypass. An empty module-level registry is not a session;
no claim of zero JS allocations is made. Original post-acquisition logic,
all unrelated factory/module statements and exact Store refusal are unchanged.

The runtime profiler runs in-process, without a network listener. Across three
direct begin calls and three factory calls, zero production inherited-image
resolutions occurred. One explicit negative resolver witness AFTER those calls
calibrates the actual V8 counter: total=1, known witness=1, entry calls=0.
No module/function mock or successful canonical admission is involved.
The raw native probe is separately labeled and runs AFTER refusal measurements;
its private-peer refusal occurs after the actual native active/lost/reference
guard, confirming no retained native acquisition. Other native tests remain
honest raw negative boundaries, not evidence that native C implements A22.

No Guardian process is started by these entrypoints/tests. No claim is made
that this correction stops an already-running actor launched externally.
The real future production launcher remains a separate unqualified integration
prerequisite, not substituted by a fixture launcher.

## Focused results, reuse and preserved failures

* Approved Node26.13.0 affected maintained suite: **14 passed, 0 failed**.
* Directly affected strict TS5.9.3 noEmit roots: zero diagnostics, plus actual
  AST order/preservation checks. Node22 was tooling only.
* git diff --check: passed. No hosted CI, actor launch, SQLite open,
  native rebuild or qualification ran.
* Unchanged native helper artifact and C/H/include identities verified against
  its prior successful receipt; it was reused for the original negative N-API
  tests. No native compile/protocol/R5 batch was rerun. Actual historical
  compile/test receipts and artifacts are included, clearly labeled prior.
  The old Guardian compile is NOT promoted to a current TS-binding/qualification
  receipt. PER_CASE_RESULTS.json lists all fourteen current cases.

First run: 10 passed, 4 failed due a NEW TEST DEFECT, not production admission.
The new oracle split the message on ';', but one canonical term contains ';'.
The exact message assertion had already passed. Original terms/policy were
left unchanged; only structured-term comparison was corrected.

Second run: 13 passed, 1 failed due another NEW TEST OBSERVER DEFECT. It
unconditionally required a wholly uncalled module in V8 coverage, but it was
not reported. That absence was not taken as proof of zero calls. The final
test adds one controlled real negative witness and REQUIRES the exact counter,
so it cannot pass on absent coverage or an extra production resolution.

Both first failures, source runner versions, raw stdout/stderr, exit codes and
explicit triage records are preserved unchanged. Production code did not need
repair between attempts. Only the affected test file and directly affected TS
checks were repeated after their inputs changed. Final production/test inputs
have not changed since passing checks. A short lesson was appended to existing
ignored agent tooling memory, not application/Git source.

## Runtime, originals and cleanup

Before/after test execution, hashlib plus sha256sum verified approved Node:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
Approved retained support library:
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
Resolved paths, ELF headers, inode/device/size and actual loaded support path
and hash are recorded. LD_LIBRARY_PATH remained command-scoped. Mapping
backing identity is NOT inferred. No runtime pin was changed.

All current runs used allowlisted credential-free child environments and
canonical random 0700 test roots. Five successful final raw-file fixtures
preserve MAIN/WAL/SHM/lock bytes and recorded identities/times across refusal.
There were zero SQLite constructor audit records, including in-memory.
Final root and both empty failed-run roots were removed with exact conditional
cleanup, never recursive unknown-object deletion or canonical capacity release.
No live database/provider/R2 access, migrations, service restart or deployment.
No current SQLite engine result is claimed from a test that opened no database.

## Remaining R4 prerequisites and gate state

The bounded ordering defect is corrected. The production chain still lacks
accepted preventive A22/whole-engine maximum-live evidence. It must continue
to refuse before acquiring any new production session through these APIs.
Actual Owner startup/runtime/image binding, trusted source topology and
quiescence/close-effects proof, same-engine Guardian-routed bounded Backup,
registered Scratch identities/page envelope, Scratch-only profile/limits/
preflight/physical comparison and independent cleanup/original verification/
terminal lease release remain unqualified connected integration work.
REMAINING_R4_PREREQUISITES.json preserves the detailed prior matrix and marks
only this ordering correction; it does not turn source construction into
acceptance. Local engineering gaps are not relabeled as external blockers.
Provider authority and operational Oracle/runtime evidence remain independent
missing inputs; no capacity receipt or readiness was fabricated.

U1=CLOSED preserved. R3/R4/R5/F02/U2=OPEN. U3/U4=INACTIVE.
Application admission=CLOSED; native materialization=REFUSED;
capacity=NOT_RESERVED; accounting.complete=false.
Positive authenticated session, R4 acceptance, integrated U2 acceptance and
Native Qualification are **NOT RUN**, never PASS.

Hosted CI for this uncommitted candidate: NOT RUN; no dispatch, retry, workflow
change or network call. No stage/commit/push/reset/restore/rebase/amend/cherry-pick,
Main promotion or Git-internals write occurred. Local refs and graph remain
identical; remote tips were not reobserved and no synchronization is claimed.

This complete bounded package contains 419 actual current U2 context
files, all changed source, full diff/before-images, exact input and preservation
manifests, all 21 path hashes, eight skill mirror hashes, raw attempts/triage,
calibrated runtime/ordering/cleanup evidence and the remaining-prerequisite matrix.
