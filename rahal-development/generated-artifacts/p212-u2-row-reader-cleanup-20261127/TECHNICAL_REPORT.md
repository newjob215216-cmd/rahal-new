# Bounded R4 row-reader failure cleanup

## Disposition and authority

SOURCE_CHANGED / FOCUSED_TESTED / COMPILED. Not an observed runtime leak fix,
native SQLite runtime qualification, R4 closure or U2 closure.

The active bounded Owner directive is
attached_assets/Pasted-You-are-continuing-the-approved-RAHAL-P2-12-U2-engineer_1795782248327.txt.
All eight canonical skills were reread and their mirrors compared byte-exact.
The Owner Decision Register and direct-Main protocol were consulted.

| Authority | Permitted operation | Unresolved boundary |
|---|---|---|
| Current bounded Owner directive | Four-path source correction, focused tests, scoped types and native compilation | No Git writes, publication, actors, production or qualification |
| Existing cleanup convention | Preserve primary errors and aggregate cleanup errors | Not a release/admission authority |
| Existing runtime directives | Preserve pins | Conflicting runtime pin authority remains BLOCKED |
| P2.12 LOCKSTEP | U1 inherited CLOSED; U2 OPEN | U3/U4 NOT ACTIVATED |

## A. Entry and ending identity

The required starting branch, HEAD, parent, tree, index and clean status matched
exactly before implementation. All 4,755 Wave4 manifest paths matched.
The ending committed identities, index bytes, index flags, staged diff and refs
match entry. The intentional ending worktree is dirty with two modified
production files and two added test files, nothing staged. Full records follow.

## E. Actual call graph and original failure path

integratedWorkerSource29 -> rowWorkerSource28 -> maintained inspectionProcessA24
Worker -> acquirePrivateRowWire28 -> acquirePrivateRowBody28 -> private same-engine
catalog UDFs. The transforms and actual Worker source remain unchanged.

The actual Worker loads/configures its private Reader, starts its read transaction
and calls the row stream. scalar() prepares each calling statement, executes
get() and closes it through withInspectionCleanup. The native Reader separately
owns s->stmt: next() prepares each fixed parameter-free projection (there are no
caller SQL parameters to bind), returns a projection header and then steps/copies
rows. The JS calling statement and native retained projection statement are
different resources. Closing the former did not finalize the latter.

Originally, JS failure after begin/partial next, invalid frame/receipt, arena or
hash work, sink decoding or comparison escaped without a private native abort.
Only native fail()/EOF or eventual UDF destruction finalized s->stmt. No runtime
leak was observed. The normal EOF and initial inventory paths also ignored a
finalize return code.

## E/F. Correction and state transitions

- The existing withInspectionCleanup now encloses begin through final JS result
  validation/construction. It is armed before begin: get or statement.close may
  fail after native work. Pre-profile failure has no acquired projection.
- A single private DIRECTONLY a28_catalog_cleanup(integer) UDF is registered on
  the existing private Reader connection, using the same Reader ownership.
  It has no public TypeScript export, connection, host or resource authority.
  Arity is also correct in both partial-installation unregistration paths.
- Normal mode 0 requires validated native completion, consistent private state
  and no retained projection. It leaves state 4 usable for the existing private
  shared-object observation. Repeated normal cleanup does not re-finalize.
- Abort mode 1 irreversibly poisons further begin/next/finish and consumes only
  the Reader's retained statement. Repeated abort does not re-finalize.
- A single finalize_statement28 detaches the pointer BEFORE sqlite3_finalize,
  tracks active finalization and retains the first finalization error.
  Native fail, EOF, cleanup and destroy reuse this function.
- EOF finalization error is now terminal, not a successful next projection/EOF.
  Initial inventory finalization failure also prevents successful begin.
- finish after abort, premature finish, invalid cleanup and finalization errors
  cannot publish new chunks or completed receipts.
- Destroy consumes only its refcount, refuses repeated underflow/reentry and
  clears the private arena only at its final retained registration destructor.
- The owning Worker still closes its transaction/connection outside the capture
  cleanup. A failure escapes before ready/output publication. No lease, VFS,
  R39 reservation, provider capacity or persisted record is released here.

State summary:

| Event | Native projection ownership | Completion/output |
|---|---|---|
| prepare in next | Reader owns statement | No completed result |
| partial chunk | Reader retains statement | Bounded chunk only |
| successful projection EOF | Pointer consumed once, finalize checked | Next projection only on success |
| native/JS rejection | Abort attempted; pointer consumed by native cleanup | Original failure, never a JS result |
| finalization error | Sticky failure; pointer never reused | No new completed receipt |
| valid finish + JS validation | No retained projection, state 4 | Result returned only after successful cleanup |
| repeated cleanup/destroy | No second finalize | No resumed capture |

The shared helper preserves non-Error values, including false/null/0/undefined.
If cleanup also throws, AggregateError.errors retains [primary, secondary].
With no primary, the cleanup failure is thrown unchanged. A cleanup invocation
that itself cannot execute is not proof of physical teardown; errors propagate
and closure/release must remain unconfirmed. No successful physical-release
claim is made, including for fatal/OOM/connection errors not exercised here.

## G/H. Checks and preserved failures

| Check | Result |
|---|---|
| New maintained-JS lifecycle tests | 20 PASS |
| Directly affected cleanup/scalar regressions | 62 PASS |
| Combined pure-test run | 82 PASS, 0 FAIL, 0 skipped |
| Actual maintained C callbacks, stub SQLite API | 16 cases PASS; zero SQLite opens |
| Deliberately missing JS cleanup | Expected unsafe ownership detected by assertions |
| Deliberately omitted native cleanup | Expected assertion failure, process exit -6; raw log retained |
| Reader and combined extension compilation | PASS with -Wall -Wextra -Werror |
| Native fixture and negative-control compilation | PASS with warnings as errors |
| Relevant strict TypeScript 5.9.3 diagnostics | 0 current and 0 baseline diagnostics |
| git diff --check | PASS |
| Canonical scoped source snapshot | 254 files; verification EXACT MATCH |

The C fixture includes the full maintained catalogReaderA28.node.c, not a
reimplementation of fail/next/finish/cleanup/destroy. It invokes these actual
callbacks through a controlled SQLite API table. Profile, statement and result
dependencies are fixtures; no SQLite engine is linked/opened. It exercises
partial capture; native step failure; abort; valid/premature/repeated finish;
repeated destroy/abort; finalization errors with and without an earlier error;
reentrant cleanup/destroy; and the inventory finalize-error refusal.

The JS suite extracts exact maintained declarations using the existing TS AST/
VM pattern. It executes actual scalar/body/wire/cleanup control flow. Wire data
and structural comparison dependencies are controlled, not physical catalog
observations. It covers chunk/receipt/sink/comparison rejection, get/statement
close failures, false-valued primary reasons, simultaneous cleanup failure,
cleanup-only failure, and teardown before simulated connection close.

First execution: 81/82, one failure caused by using the isolation preload on a
test asserting SQLite had never been imported. The preload explicitly requires
node:sqlite. TRIAGE-01 records the proven mismatch before switching to the
existing pure runner argv. No assertion was weakened. The first preload's
SQLite target log was absent: no database opens were recorded.

Unscoped canonical manifest creation refused its documented aggregate budget
(exit 3). An improperly ungated verify then refused the missing snapshot
(exit 3). Both failures are preserved. TRIAGE-02 records the cause before using
a fresh bounded scope; no tool, limit or exclusion policy was changed.

Ordinary tooling was Node v22.23.5, TypeScript 5.9.3 and GCC 16.2.0. Node22 is
NOT evidence for the approved Node26 executable. Exact command arrays, source
bindings, executable hashes, raw stdout/stderr and exit codes are appended and
included individually. The two compiled extensions were NOT loaded.

## I. Preservation

Only the two production paths and two test additions below changed. All other
4,753 baseline source paths match original SHA-256. Both Worker transforms and
inspectionCleanup are unchanged. Skills/mirrors, protected Health V9/V2,
Task8, Phase1/2, migrations/schema, mobile/API, runtime pins, provider contracts,
A403/A402/A418 persisted formats, RESERVED predicates, G1-G10 operational
acceptance, R39 and production configuration remain unchanged.

No branch/ref rewrite, staging, commit, push, fetch, merge, workflow dispatch,
deployment, migration, app/API restart, Guardian/Owner/Worker launch, live
database/provider/R2 call or Main promotion occurred.

## J. Limits / NOT VERIFIED

Actual same-engine SQLite registration/execution/destructor behavior, actual
connection close under SQLite/OS faults, the full authenticated Worker/Guardian
chain, real leak measurements, Node26 loading/ABI and native qualification
remain NOT VERIFIED. Approved-runtime execution remains BLOCKED on pin
reconciliation. No fatal/OOM shutdown or concurrent SQLite teardown behavior is
claimed from the controlled tests. Hosted Actions applicability to this
unpublished local worktree is NOT VERIFIED.

U2 stays OPEN, U3/U4 NOT ACTIVATED; application admission CLOSED, native
materialization REFUSED, capacity NOT_RESERVED and accounting incomplete.

## B/C. Exact source inventory and hashes


### artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts

Before: `f39b52b24dec1e481acf72a4cedd55b165d5e7646777d896b95923d74636b8a4`

After: `14b81ea1b648e47f3926a2edbc83ba4e072a335a74f4e629088517fc4be4dcd6`

### artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c

Before: `f0099315077ca09d7d1218618e176cbfc26d6a11d2f534a8903975e8d300d1c5`

After: `0a4ed3fb0c3852287e17aa461125901c98a0d1bd5472a14852be291d88a9facd`

### artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.ts

Before: `ABSENT (new file)`

After: `e62caa065b0a8822a1ccf2ae1e102243e9beb8f3b8aec31b14011038e6b8d050`

### artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c

Before: `ABSENT (new file)`

After: `a2374907b6a4a69e5c63f011fd3ac337e32a88c22aebec1434b17ea03547a580`

## Entry identity
```json
{
  "head": "ccf139bfaf2b49bb590a047a9e5c42e5422da3d8",
  "parent": "b3113bd8c215ddd267cd47a47f8b94e78520d849",
  "tree": "0f9efb9461315154739c8220cc80b8114157dd2b",
  "branch": "chore/dev-workspace-auth-hardening",
  "indexSHA256": "d1ca42d9c7ba0d0a36ac5382f5e7f56b9cd048425a5d0d9a44ffb874a756586d",
  "stagedSHA256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "flagsSHA256": "37ff87e1799227e7dd23cd712ba453c7b3f424bbb61fea2cea4f6f039ad6cffc",
  "refsSHA256": "2da3b3a1d24958aad944938a8e5ece0ab771578843fc815def8211b01fcaedf3",
  "status": ""
}
```

## Ending identity
```json
{
  "head": "ccf139bfaf2b49bb590a047a9e5c42e5422da3d8",
  "parent": "b3113bd8c215ddd267cd47a47f8b94e78520d849",
  "tree": "0f9efb9461315154739c8220cc80b8114157dd2b",
  "branch": "chore/dev-workspace-auth-hardening",
  "indexSHA256": "d1ca42d9c7ba0d0a36ac5382f5e7f56b9cd048425a5d0d9a44ffb874a756586d",
  "stagedSHA256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "flagsSHA256": "37ff87e1799227e7dd23cd712ba453c7b3f424bbb61fea2cea4f6f039ad6cffc",
  "refsSHA256": "2da3b3a1d24958aad944938a8e5ece0ab771578843fc815def8211b01fcaedf3",
  "status": " M artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts\n M artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c\n?? artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c\n?? artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.ts\n"
}
```

Ending 4,757-path content fingerprint: `06157de429eb194efdc9b12a2a414c256d25581ec0676957f4e9de9684f7e2b4`.

## Exact recorded commands and exit codes

### changed-types.json
```json
{
  "command": [
    "node",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/typecheck.mjs"
  ],
  "exitCode": 0
}
```

### combined-compile.json
```json
{
  "command": [
    "cc",
    "-std=c11",
    "-O2",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-mtls-dialect=gnu",
    "-I",
    "generated-artifacts/p212-a34/sqlite-sdk",
    "-I",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
    "-DRAHAL_SOURCE_BINDING_HEADER=\"/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings-final.h\"",
    "-DRAHAL_A30_REGISTERED_CLEANUP",
    "-fPIC",
    "-shared",
    "artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c",
    "-o",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/combined.so",
    "-ldl"
  ],
  "exitCode": 0
}
```

### compiler-identity.json
```json
{
  "command": [
    "cc",
    "--version"
  ],
  "exitCode": 0
}
```

### diff-check.json
```json
{
  "command": [
    "git",
    "--no-optional-locks",
    "-c",
    "core.fsmonitor=false",
    "-c",
    "core.untrackedCache=false",
    "-c",
    "diff.autoRefreshIndex=false",
    "diff",
    "--check"
  ],
  "exitCode": 0
}
```

### focused-pure-tests.json
```json
{
  "command": [
    "node",
    "--experimental-strip-types",
    "--test",
    "artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.ts",
    "artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts",
    "artifacts/rahal/lib/rawEvidence/persistence/scalarCleanup.node.test.ts"
  ],
  "exitCode": 0
}
```

### focused-tests.json
```json
{
  "command": [
    "node",
    "scripts/p212/run-isolated-tests.mjs",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/focused-js",
    "artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.ts",
    "artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts",
    "artifacts/rahal/lib/rawEvidence/persistence/scalarCleanup.node.test.ts"
  ],
  "exitCode": 1
}
```

### native-fixture-build.json
```json
{
  "command": [
    "cc",
    "-std=c11",
    "-O2",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-mtls-dialect=gnu",
    "-ffunction-sections",
    "-fdata-sections",
    "-I",
    "generated-artifacts/p212-a34/sqlite-sdk",
    "-I",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
    "-DRAHAL_SOURCE_BINDING_HEADER=\"/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings.h\"",
    "artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c",
    "-Wl,--gc-sections",
    "-o",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/lifecycle.elf",
    "-ldl"
  ],
  "exitCode": 0
}
```

### native-fixture-final-build.json
```json
{
  "command": [
    "cc",
    "-std=c11",
    "-O2",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-mtls-dialect=gnu",
    "-I",
    "generated-artifacts/p212-a34/sqlite-sdk",
    "-I",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
    "-DRAHAL_SOURCE_BINDING_HEADER=\"/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings-final.h\"",
    "-ffunction-sections",
    "-fdata-sections",
    "artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c",
    "-Wl,--gc-sections",
    "-o",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/lifecycle-final.elf",
    "-ldl"
  ],
  "exitCode": 0
}
```

### native-fixture-tests.json
```json
{
  "command": [
    "/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/lifecycle-final.elf"
  ],
  "exitCode": 0
}
```

### negative-build.json
```json
{
  "command": [
    "cc",
    "-std=c11",
    "-O2",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-mtls-dialect=gnu",
    "-ffunction-sections",
    "-fdata-sections",
    "-I",
    "artifacts/rahal/lib/rawEvidence/persistence",
    "-I",
    "generated-artifacts/p212-a34/sqlite-sdk",
    "-I",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
    "-DRAHAL_SOURCE_BINDING_HEADER=\"/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings-final.h\"",
    "-DROW_READER_SOURCE=\"/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/catalogReader-no-cleanup.c\"",
    "artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c",
    "-Wl,--gc-sections",
    "-o",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/no-cleanup.elf",
    "-ldl"
  ],
  "exitCode": 0
}
```

### negative-tests.json
```json
{
  "command": [
    "/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/no-cleanup.elf"
  ],
  "exitCode": -6
}
```

### reader-compile.json
```json
{
  "command": [
    "cc",
    "-std=c11",
    "-O2",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-mtls-dialect=gnu",
    "-I",
    "generated-artifacts/p212-a34/sqlite-sdk",
    "-I",
    "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
    "-DRAHAL_SOURCE_BINDING_HEADER=\"/home/runner/workspace/generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings-final.h\"",
    "-fPIC",
    "-shared",
    "artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c",
    "-o",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/reader.so",
    "-ldl"
  ],
  "exitCode": 0
}
```

### scoped-verify-manifest.json
```json
{
  "command": [
    "python3",
    "-B",
    "scripts/rahal_source_manifest.py",
    "verify",
    "--manifest",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/scoped-working-snapshot.json"
  ],
  "exitCode": 0
}
```

### scoped-working-manifest.json
```json
{
  "command": [
    "python3",
    "-B",
    "scripts/rahal_source_manifest.py",
    "create",
    "--output",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/scoped-working-snapshot.json",
    "--scope",
    "artifacts/rahal/lib/rawEvidence/persistence",
    "--scope",
    "scripts/p212/allocation-inventory-a402.mjs",
    "--scope",
    ".agents/skills",
    "--scope",
    ".github/skills"
  ],
  "exitCode": 0
}
```

### source-bindings-final.json
```json
{
  "command": [
    "node",
    "--input-type=module",
    "-e",
    "import fs from \"node:fs\";import crypto from \"node:crypto\";import {inventory402,bindingHeader402} from \"./scripts/p212/allocation-inventory-a402.mjs\";const r=inventory402();const h=bindingHeader402(r).replace(\"r402_source_bindings[]=\",\"r402_source_bindings[] __attribute__((unused))=\").replace(\"r403_all_sources[]=\",\"r403_all_sources[] __attribute__((unused))=\");fs.writeFileSync(\"generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings-final.h\",h,{flag:\"wx\"});console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,headerSHA256:crypto.createHash(\"sha256\").update(h).digest(\"hex\"),sites:r.sites.length,scope:\"COMPILE_BINDING_NOT_ADMISSION\"}));"
  ],
  "exitCode": 0
}
```

### source-bindings.json
```json
{
  "command": [
    "node",
    "--input-type=module",
    "-e",
    "import fs from \"node:fs\"; import crypto from \"node:crypto\"; import {inventory402,bindingHeader402} from \"./scripts/p212/allocation-inventory-a402.mjs\"; const r=inventory402(); const h=bindingHeader402(r).replace(\"r402_source_bindings[]=\",\"r402_source_bindings[] __attribute__((unused))=\").replace(\"r403_all_sources[]=\",\"r403_all_sources[] __attribute__((unused))=\"); fs.writeFileSync(\"generated-artifacts/p212-u2-row-reader-cleanup-20261127/source-bindings.h\",h,{flag:\"wx\"}); console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,headerSHA256:crypto.createHash(\"sha256\").update(h).digest(\"hex\"),sites:r.sites.length,admission:\"UNCHANGED_REFUSED\"}));"
  ],
  "exitCode": 0
}
```

### verify-manifest.json
```json
{
  "command": [
    "python3",
    "-B",
    "scripts/rahal_source_manifest.py",
    "verify",
    "--manifest",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/canonical-working-snapshot.json"
  ],
  "exitCode": 3
}
```

### working-manifest.json
```json
{
  "command": [
    "python3",
    "-B",
    "scripts/rahal_source_manifest.py",
    "create",
    "--output",
    "generated-artifacts/p212-u2-row-reader-cleanup-20261127/canonical-working-snapshot.json"
  ],
  "exitCode": 3
}
```

## D. Exact complete diff

See complete.diff, including both new test files.
