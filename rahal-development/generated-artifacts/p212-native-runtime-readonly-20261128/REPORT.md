# RAHAL native runtime identity — read-only investigation

## Executive finding

**The available evidence supports a stale/transcribed fingerprint carried
through conflicting historical directives and unreconciled source declarations,
not two evidenced legitimate Node builds.**

The Owner-approved retained official executable is:

```text
0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b
```

The currently enforced executable fingerprint is:

```text
adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0
```

Both strings are 64 hexadecimal characters. They are **different digests**, not
alternate zero-padding or formatting of one digest. The second is a one-nibble
left rotation of the first, but that textual relationship alone is not evidence
about a binary. The archive, measurements, later Owner approval and Git history
provide the decisive evidence.

**No executable matching the second digest was found in the inspected locations
or archive entries.** This is a bounded inventory result, not proof about every
arbitrarily renamed, inaccessible, nested or external binary.

Two independent problems must not be conflated:

1. The production/source pins conflict with the later Owner-approved artifact.
2. The current GitHub Component job deliberately refuses native coverage
   without attempting the native runtime. Its recorded CI failure was not an
   observed execution of `REFERENCE_EXECUTABLE_MISMATCH`.

No fix, runtime replacement, build, test, qualification, commit, push or CI
dispatch/rerun was performed.

## Baseline and preservation

| Identity | Verified value |
|---|---|
| Local HEAD | `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5` |
| Tree | `efeff615638cac32668da2efbbe711ac50005cb7` |
| Parent | `93d4bd30a5da765a8ca7fa7f8beeae4d4613c056` |
| Branch | `chore/dev-workspace-auth-hardening` |
| Index SHA-256 before/after | `0a8190b8283c14aee0e6665dd8373bae0e39ce3180f095de82a3689726161260` |
| Working and staged diffs | Empty |
| Working tree | Clean |
| Source preservation | 4,784 entries match the publication baseline |
| Authenticated remote Development | Same exact HEAD |
| Authenticated remote Main | `f53eabb3c6a552b603d9d169a146281a765d2f86`, unchanged |

Read-only `git ls-remote` verified the current remote refs. No fetch, index
refresh, staging, commit, push, configuration update or history operation was
used. Only fresh ignored investigation evidence/report files were written.

## A. Evidence for both digests and their history

### Authority and evidence sequence

| Record | Fact and authority classification |
|---|---|
| `u2-a22-build-report.md:85–98` | Historical measured runtime report: Node 26.13.0 Linux x64, `0adde…ad1b`, support `39ee…e621`, SQLite 3.54.0 and exact Source ID. Evidence, not itself a new Owner decision. |
| Retained A24–A27 build/continuation reports | Continue recording the same executable digest beginning `0adde`. |
| A33 uploaded Owner directive, §3, lines 94–114 | Historical Owner instruction explicitly required `adde…ad1b0` and the rotated support digest `ee6c…2139`; it called the other receipt value incorrect. Do not conceal this original conflict. |
| `generated-artifacts/p212-a33/runtime-recovery-public-verifier/recovery.json` | Original recovery refused: expected `adde…ad1b0`, actual executable `0adde…ad1b`. Signed archive digest matched the A33 archive pin. |
| Owner response “Approve verified official executable” | Later Owner approval selects the verified official executable. This actual approval appears in the conversation and is bound to the retained recovery record. It is not inferred merely from a green check. |
| `scripts/p212/README-a33.md:27–49` | Preserved explanation of that supersession: subsequent recovery uses `0adde…ad1b`; the A33 executable literal is historical, not the current approval requirement. |
| `scripts/p212/owner-canonical-support-correction.md:1–31` | Explicit later Owner decision record: approved executable `0adde…ad1b`, canonical support `39ee…e621`; isolated U2 scope only. Matches the Owner's full support-correction message in this conversation. |
| A33 `owner-approved-executable/recovery.json` | New recovery verified the `0adde…ad1b` executable but remained refused pending support approval. It did not silently replace old receipts. |
| A33 `canonical-support-final/checkpoint.json` | Corrected pair verified; actual Node/SQLite/export/N-API observations recorded. Overall remained REFUSED because loaded support backing identity was unproved. |
| A34 uploaded Owner directive §2; A36.1 runtime section; A37.1 §18 | Explicitly restate `0adde…ad1b` and canonical `39ee…e621` after the A33 correction. A37.1 identifies that pair as the final frozen qualification baseline. |
| A40.21 runtime section and A40.22 uploaded Owner directive §3 | **A later, genuine Owner-level conflicting instruction**, not merely an agent claim: explicitly reasserts `adde…ad1b0` and `ee6c…2139`, calls `0adde…ad1b` malformed and orders active pin changes. Its signed archive pin nevertheless remains the archive containing `0adde…ad1b`. Preserve and disclose this contradiction. |
| Git commit `569e978c1369299d9a5b89c9e07e8ee00b0126fb`, 2026-11-23 12:59:01 UTC | Exact diff changes both `SqliteStore` and Guardian from `0adde…ad1b` back to `adde…ad1b0`. The raw full relevant diff is included. This is consistent with A40.22's literal instruction; it must not be described as an unexplained agent-only change. |
| Git commit `6de302dafe3882e29c2c60bd48b659d00cd3b58e`, 2026-11-23 21:07:07 UTC | Introduces CI inventory containing the latter executable literal. |
| Current `build-a422.py` and its retained reconciliation receipt | Follows A40.22's literal “OwnerPins”; records actual `0adde…ad1b` and `39ee…e621` as mismatches. This is evidence of the unresolved propagation history, not proof of a second binary. |
| Later Owner authority-reconciliation directive ending `1795652489226.txt`, §8 | Explicitly identifies `0adde…ad1b` as the approved expected executable recorded by the 26 November audit, describes A40.22's current literal as different/rotated, and orders a source-to-decision crosswalk without silently changing pins. |
| Later integrated-U2 directive ending `1795660561392.txt`, Workstream G | Restates the earlier LOCKSTEP `0adde…ad1b` digest and requires reconciliation of the conflicts, not silent rotation. |
| Main continuation ending `1795780870592.txt`, §6 | Requires distinguishing dates/authority/approvals of both values; changes no pin and does not grant a new runtime selection. |
| Recent reviewed-R5 fixture Owner directive ending `1795876486259.txt`, §6 | **Expressly approves `0adde…ad1b` for the bounded maintained fixture extension**, while prohibiting production runtime/actor launches, native qualification and runtime-pin edits. |
| R5 full fixture receipt | Measures actual `0adde…ad1b`, canonical support and exact SQLite identity; all 30 fixture tests passed within the bounded approved scope. Does not invoke the Store constructor. |

Thus there really was a historical Owner instruction to enforce the other
literal; this report does not erase it or blame source authors without that
context. The later reconciliation and recent explicit fixture approval support
the canonical retained bytes. They do **not** authorize this read-only
investigation to change production pins or execute qualification.

The relevant `0adde` approval continuity also appears in Git history for
`recover-runtime-a33.py` / `README-a33.md`, including commits
`26402d4bae1a4eaec08b19c24aed2273a0ee2fa3` and
`4afc5d155d7ef31a778b8229f0e37162ff39d848`.

Current tracked search found **70 references**: 40 to the canonical digest and
30 to the superseded literal. The latter references occur in 28 files. Some are
deliberately historical comparisons, package labels or quoted directives.
**This is not authorization for 30 automatic replacements.** The complete
path/line/text inventory is `fingerprint-references.json`.

The original final Frozen Specification is cited by the later Owner decision
record. This investigation does not pretend that the cited original document
was newly recovered or independently revalidated in full. The directly
available later Owner approval, decision record, signed archive and actual
measurements already bind the corrected pair.

### Interpretation

* **Two legitimate different builds:** not supported by any found binary,
  authenticated distribution entry or measured receipt for `adde…ad1b0`.
* **Source fingerprint transcription/stale-authority problem:** supported by
  signed archive contents, the conflicting A33/A40.22 literals, the
  correction/reconfirmation chain and the exact source diff. The current
  source still follows the A40.22 literal, whereas later reconciliation and
  fixture approval identify the actual retained canonical digest.
* **Incorrect historical runtime inventory:** contradicted for the measured
  `0adde…ad1b` identity by current dual-tool hashes and the archive member.
* **Other identity distinction:** none documented that makes an archive digest,
  headers digest, ELF build ID or SQLite Source ID interchangeable with this
  executable SHA-256.

The Git diff proves what changed, not why an author made the change. No
unsupported claim about intent or the precise original keystroke error is made.

## B. Available executable and search result

Exactly one extracted Node 26.13.0 ELF candidate was found:

```text
/home/runner/workspace/generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node
```

| Property | Evidence |
|---|---|
| Resolved path | Same exact path |
| Current SHA-256 | `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b` |
| Size | **150,319,296 bytes** |
| Reported version | **v26.13.0**, measured in retained A33 and R5 runtime receipts |
| Platform/architecture | Retained process observation `linux/x64`; current ELF is ELF64 x86-64 for GNU/Linux |
| ELF build ID | `eef1c3e7695be7db0509b7c8842fb218a7d67656` |
| Interpreter | `/lib64/ld-linux-x86-64.so.2` |
| Provenance | Retained official Linux-x64 distribution, signed checksum manifest, same executable member bytes, later Owner approval |
| Current investigation execution | **Not executed**, even for `--version`; current checks were static and historical version observations are labelled as such |

Python hashlib, coreutils `sha256sum` and OpenSSL agree on its current digest.

### Offline distribution verification

Retained official distribution archive:

```text
node-v26.13.0-linux-x64.tar.xz
34,083,252 bytes
d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997
```

The member `node-v26.13.0-linux-x64/bin/node` was streamed directly from the
archive without extraction. Its size/hash exactly match the extracted ELF.

An offline `gpgv` verification succeeded against the unchanged retained keyring:

```text
VALIDSIG C82FA3AE1CBEDC6BE46B9360C43CEC45C17AB93C
```

The verified manifest contains the exact distribution and headers archive
digests. Key provenance is the retained Node release-key/README evidence and
the Owner-approved official-artifact recovery, not a new online trust lookup.
No key was downloaded or imported.

Headers archive SHA-256:

```text
519e269c3e78bf513fdf53d2ab114b763173a7c9424bd477d4e182d782ea366f
```

### Search boundary

Searched named runtime candidates under the workspace, `.local`, `.cache`,
`/tmp`, `/opt`, `/usr/local/bin`, `/usr/bin`, plus a bounded `/nix/store`
26.13 candidate search. Dependency trees, Git internals and credential
directories were excluded. The search and exclusions are recorded exactly.

Examined **224 retained ZIP central directories**, with zero large members
named `node`. Archives were not overlaid/extracted into the live workspace.
The official `.tar.xz` executable member was separately hashed as above.
The other retained Node-named archives are matching headers and Node source,
not additional located executable builds.

**Answer:** no executable matching current source-required `adde…ad1b0` was
found. Only the canonical `0adde…ad1b` executable is evidenced in this inventory.

## C. Canonical pair and SQLite reconciliation

The corrected A33 pair, explicitly restated by A34/A37.1 and supported by
later reconciliation and recent fixture-specific approval, is:

* Node 26.13.0 Linux x64, executable `0adde…ad1b`.
* Support path:
  `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`
* Resolved support file:
  `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1.2.0`
* Support SHA-256:
  `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`
* Support size: **47,528 bytes**; current dual-tool hashes plus Python agree.
* SQLite **3.54.0**, full observed Source ID:

```text
2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3
```

A33's final corrected-pair receipt records `Database` and `Statement`
function exports, N-API **10**, and successful loading of the address addon
`bbe493dbff8fcb597e78f3a04d1196bd46fbfcbdc4becb8528bca97d442bfdf7`.
No native materialization function was invoked in that receipt.

It nevertheless records **REFUSED**, with loaded support mappings reporting
device `00:81` versus pathname stat device `132` (`00:84`), and denied exact
`map_files` backing access. Same pathname/inode/hash was not accepted as proof.
Those historical observations were not repeated or waived here.

The later R5 identity receipt independently records the same version/Source ID
and loaded canonical support path/hash. It does not close the mapping problem.
No SQLite connection or N-API load was performed in this investigation.

The canonical support decision permits only command-scoped `LD_LIBRARY_PATH`;
neither global environment nor Nix/project runtime configuration was changed.
This is qualification identity, not production runtime selection or deployment
advice.

## Exact current rejection points

### `sqlite.node.ts:1358–1378`

For a valid policy the `SqliteStore` constructor:

1. Checks `process.version === 'v26.13.0'`, platform `linux`, architecture `x64`;
   otherwise `REFERENCE_RUNTIME_MISMATCH`.
2. Hashes actual `/proc/self/exe` bytes and compares with `adde…ad1b0`;
   otherwise **`REFERENCE_EXECUTABLE_MISMATCH`**.
3. Requires `Database` / `Statement` function exports.
4. Requires file-backed use and validates resource limits.
5. Calls Guardian-registration preparation and the still-unconditional
   `V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED` refusal before the sole
   Store connection factory.

Static comparison proves the canonical executable cannot satisfy step 2.
That was not demonstrated by launching a Store in this investigation. Correcting
step 2 alone would not remove or satisfy the independent later opening gate.
The constructor does not directly establish the support-library mapping or
SQLite Source ID merely by hashing Node.

### `inspectionGuardianA27.node.c:646–656, 716–724`

The actual actor first evaluates the production source envelope and returns
**78** with `A403_ACTOR_SOURCE_ENVELOPE_UNPROVED` when that proof is absent.
This earlier refusal remains intact.

Only on the later `--bootstrap` path does it call
`r416_seal_image_limit(argv[4], "adde…ad1b0", 256*1024*1024)`.

`sealedImageA415.node.h:22–60` validates an absolute no-symlink regular input,
owner/link count/size, copies and hashes its bytes in bounded 64-KiB chunks,
compares the exact digest, verifies stable stat identity and seals the memfd.
A digest mismatch cleans up local descriptors and returns **-1**.
Guardian's following `owner-exec-pinned-inputs` check then refuses launch.

This compares supplied executable **bytes**, not its filename or claimed Node
version. No version, path alias or matching archive digest bypasses it. No
Guardian, Owner or production envelope was launched to exercise the branch.

## D. Why the 30/30 R5 receipt does not settle Store acceptance

The maintained `physicalCatalogFile.node.test.ts` explicitly says it is a
file-backed fixture, not a runtime pin verifier or trusted Inspector issuer.

Its actual path:

* Validates Node version and private fixture environment.
* Imports `node:sqlite` and creates `new sqlite.Database(...)` on authorized
  disposable fixture paths (lines 105, 131 and 219).
* Imports schema/profile/catalog constants and comparator functions from
  `sqlite.node.ts`.
* **Never constructs `new SqliteStore(...)`.** Importing a class definition does
  not execute its constructor or that constructor's hash assertion.

The retained surrounding R5 launch did independently hash the real executable
and support before/after and measure SQLite identity. Its 30 tests legitimately
prove the recorded fixture assertions under those inputs. They do not prove
that the incompatible current Store/Guardian pin accepts the executable, that
A22 preventive admission is complete, or that the connected production
Owner/VFS/Inspector lifecycle is qualified.

## E. What the current Component CI path is missing

**Actual same-SHA failure:** run `46184308694`, attempt 1, job
`141100651789`; original receipt `component-blocked-0.json`.

`scripts/ci/run.py:203–207` appends the native prerequisite blocker whenever
native paths are selected. It performs no runtime discovery, build or native
test for that selection. The ordinary setup chooses Node **22.23.5**.
Replacing a fingerprint alone therefore cannot make this job run native tests.
`native_inventory.tests` lists five historical native entrypoints; it does not
list the maintained `physicalCatalogFile.node.test.ts`. The inventory is data,
not an implemented executor of those tests or a complete current acceptance
matrix.

| Area | Available locally / source fact | Missing in the current hosted execution path |
|---|---|---|
| Runtime | Corrected official executable and signed archive retained locally; source/CI pin inconsistent | Approved immutable artifact provisioning and corrected maintained identity contract; ordinary `setup-node` Node 22 is not it |
| Support | Exact GCC 12.2 library retained locally; CI inventory has canonical support hash | Approved exact bytes, path/loader arrangement and full dependency identities on hosted environment; hard-coded Nix path is not established by an Ubuntu runner label |
| Headers/SQLite SDK | Approved headers and source/header receipts retained under ignored generated paths | Explicit provisioning/binding; Git checkout does not supply those retained build inputs |
| Native outputs | Historical and newer local builds have separate scopes | Complete current-source rebuilt host/extension/Guardian/tracer/worker images, source/ABI/engine bindings and reviewed build sequence |
| Build orchestration | `build-a422.py` is wave-specific, not a portable package build | Fresh output/entry manifests, source-binding header, before-layout context and robust current-input build wiring |
| Qualification runner | Historical A29 runner exists in source | Complete stable-source U2 acceptance command and current manifests, not simply `--execute` on an old runner |
| Trust/environment | Replit-only acceptance authority; unresolved mapping/COW/provider/Oracle/resource gates | Separate applicable Owner execution authority and actual exact kernel/filesystem/mapping/actor evidence; local allocations cannot invent provider guarantees |

### Exact retained build dependencies

`scripts/p212/build-a422.py` expects its output directory under
`generated-artifacts/p212-a422`; pre-existing `commands.json`, later `entry.json`
and `entry-source.zip`; source discovery/header generation; C compiler and
binutils; retained `p212-a34/sqlite-sdk` and A33 Node headers; TypeScript tooling;
and exact source/header closure. Its flags include C11, `-O2`, warnings as
errors, `-mtls-dialect=gnu`, `-fstack-usage`, and `-ldl`.

It audits old A33 Node/support literals, records mismatches and continues local
source construction. It is not an acceptance issuer. Its full body also
executes a compiled **pure source regression binary**, so invoking it casually
would not be a read-only or strictly compile-only operation. It was not run.

The retained SDK source archive SHA-256 is
`263f639ecfa7a17b49438d76cdbf9aff73179e3c7cb789da69b900718427fa2e`;
`sqlite3.h` / `sqlite3ext.h` match their retained approved header receipts.

`buildA29.node.mjs:17–18,44–45` instead expects the historical
`native-artifacts/a24/runtime/...` SDK layout and checks both stale Node and
stale support pins. It also bundles a generated worker and consumes the A27
build manifest. It is not interchangeable with the A422 build.

`qualificationRunA29.node.py:46–68` requires
`native-artifacts/a29/build/manifest.json` even for default reporting; that
manifest is absent at the current live location. Execution uses its `exactNode`
and historical run manifest, has an explicit list of unexecuted prerequisites,
and only selected old drivers. It is not the mandatory integrated current U2
acceptance suite. No absent manifest or historical pass was fabricated.

Some kernel/provider/Oracle inputs apply to complete qualification, not the
narrow physical-catalog fixture. They must not be used to imply that every
fixture requires a production lease.

## F. Safe implementation/infrastructure options — not executed

### Option 1: Authority-consistent source repair; retain Replit qualification

Recommended first engineering scope, only after authorization:

* Bind maintained consumers to the already corrected Owner executable/support
  identities with provenance; do not invent a new runtime decision.
  The implementation approval should explicitly reconcile A40.22's contrary
  active-pin instruction. Recent fixture-only approval is not production
  pin-edit permission.
* Review the complete pin inventory semantically: repair active checks/builds/
  registry consumers, preserve intentionally historical literals and receipts.
* Add focused regression protection against pin drift without accepting
  arbitrary binaries, removing hash checks, changing SQL or enabling admission.
* Separate portable build inputs from wave-specific historical entry manifests;
  regenerate current source/ABI/engine manifests through an approved build.
* Keep qualification execution/evidence in the designated Replit environment
  and retain existing A22, mapping, provider and LOCKSTEP gates.

**Risk:** a superficial three-file replacement leaves other hard-coded pins,
support checks, incompatible manifests and kernel gates unresolved. Full
acceptance still requires stable source and separately authorized execution.

### Option 2: Explicitly scoped external component fixtures

A separately authorized GitHub-hosted **non-qualification** fixture lane could
receive the exact approved, verified artifact set, use a reviewed compatible
loader/support arrangement and report its own hosted scope honestly.

**Requirements:** explicit Owner approval of that external scope, artifact
transport/trust and path/dependency contracts, applicable current source
correction, actual native build/load receipts, guarded disposable fixtures and
clear separation from Replit/U2 acceptance.

**Risk:** “component” naming must not conceal running the protected production
qualification path. A hosted fixture pass cannot close Replit mapping,
capacity, Oracle or U2 gates. No external fixture lane is authorized by the
current read-only instruction.

### Option 3: Change the qualification environment contract

Hosting full U2 acceptance on GitHub instead of Replit would require an
**explicit new Owner decision** superseding/reconciling the Replit-only
boundary, followed by exact approved runtime/support/build inputs, complete
runner and real native/kernel/filesystem/provider evidence.

**Risk:** broad contract and evidence change; an Ubuntu VM label is not
equivalent backing identity or capacity proof. It is not a minimum repair and
not recommended as the first response to this fingerprint inconsistency.

### Could the existing GitHub-hosted runner legitimately run the required path?

**Not as currently configured and authorized.** A33's earlier external-VM
candidate recommendation was constrained later by A37.1's Replit-only
qualification directive. Current CI documentation and readiness source
explicitly preserve that unresolved boundary. Merely choosing Ubuntu 24.04,
installing “Node 26”, copying an old native output, suppressing a device
mismatch or changing the expected hash would not satisfy it.

A future narrowly authorized external fixture is different from full Replit
qualification. The current evidence proves neither hosted artifact availability
nor successful ABI/kernel qualification.

## G. Recommendation and exact disposition

**Approve a narrowly bounded authority-propagation repair first, using the
already approved `0adde…ad1b` executable and `39ee…e621` support identity.
Do not obtain a different executable to satisfy the superseded literal.**

Then separately approve the smallest native component execution scope and
artifact/build wiring. Keep full qualification Replit-only unless the Owner
expressly changes that contract. Do not remove the CI refusal until its
production replacement actually runs the required source-bound checks.

No implementation is included in this report and no publication is authorized
or performed.

| Finding | Classification / disposition |
|---|---|
| Active source pin follows A40.22 but contradicts corrected/reconfirmed retained identity and recent fixture approval | Configuration/source authority divergence — **CONFIRMED by static evidence**, no current pin-edit authority |
| Canonical local executable bytes and signed archive provenance | **VERIFIED**, not runtime closure |
| Executable matching superseded source-required digest | **NOT FOUND within declared search boundary** |
| Previous R5 fixture tests | Historical **30/30 PASS**, scoped, not repeated |
| Current hosted native coverage | Runtime Failure / **BLOCKED / NOT RUN** |
| Whole runtime backing/COW/actor acceptance | **UNRESOLVED**, not retried |
| R3/R4/R5/U2 | **OPEN** |
| U3/U4 | **NOT ACTIVATED** |
| Application admission / native materialization | **CLOSED / REFUSED** |
| Capacity / accounting | **NOT_RESERVED / incomplete** |

Raw commands/outputs, input hashes, untouched source/authority/receipt copies,
full relevant Git diffs, search inventories and preservation records accompany
this report. No native executable, application, test suite or qualification
runner was executed. No Main/Production, database, R2, Guardian, Owner or
production lease was accessed.
